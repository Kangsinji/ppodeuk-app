"""지자체 공중위생서비스평가 결과 CSV를 앱 목욕탕과 맞춰서, 위생 등급을 넣는 SQL을 만들어요.

사용법 (프로젝트 폴더에서):
  python scripts/match_hygiene.py

준비물:
  1) data/hygiene/ 폴더에 지자체 평가 결과 CSV를 받아 둬요.
  2) data/hygiene/sources.csv에 파일마다 한 줄씩 적어요.
       file,area,source,year,url,grade
       서울_강남구_2025.csv,서울 강남구,서울 강남구 공중위생서비스평가,2025,https://...,
     - area: 그 파일이 다루는 지역(시도 시군구). 이 지역 안의 목욕탕하고만 맞춰요.
     - year: 기준 연도. 공공데이터포털의 '데이터 기준일자' 연도를 적어요.
       평가 연도는 파일에 없는 경우가 많아서 짐작하지 않아요. CSV 안에 평가연도 칼럼이 있으면 그 값을 먼저 써요.
     - url: 출처 주소(https). 없으면 비워 둬요.
     - grade: 보통 비워 둬요. '최우수업소 명단'처럼 파일에 등급 칼럼이 없고 모두 같은 등급일 때만
       그 등급(최우수/우수/일반관리)을 적어요. 파일에 등급 칼럼이 있으면 파일 값을 써요.
  3) 사람이 직접 정한 결과는 data/hygiene/overrides.csv에 적어요.
       name,address,bath_id
     - name, address는 review.csv에 나온 값을 그대로 복사해요.
     - bath_id를 비우거나 '-'로 적으면 그 업소는 맞추지 않아요.

판정 규칙 (같은 지역 안에서):
  - 자동 확정: 주소(도로명+건물번호 또는 동+지번)와 상호가 모두 맞는 곳이 딱 한 곳
  - 확인 필요: 주소만 맞음 / 상호만 맞음 / 후보가 여러 곳 / 같은 해에 등급이 서로 다름
  - 실패: 후보 없음 (앱에 없는 곳이거나 폐업한 곳 등)
확인 필요·실패는 앱에 표시하지 않고 확인용 CSV로만 남겨요. 잘못 붙은 등급은 없는 것보다 나빠서예요.
DB를 직접 바꾸지 않아요. 만든 SQL은 팀과 공유한 뒤 Supabase SQL Editor에서 실행해요.
"""
from __future__ import annotations

import argparse
import datetime
from collections import Counter
from dataclasses import dataclass
from pathlib import Path

from bath_public_data import (DEFAULT_BATHS, ROOT, Bath, address_keys, compact, load_baths, names_match, pick_column,
                              pick_columns, read_csv, sql_text, write_csv)

HYGIENE_DIR = ROOT / 'data' / 'hygiene'
# 지자체마다 칼럼 이름이 달라요(2026-12 조사: 공공데이터포털의 지자체 평가 결과 파일들).
NAME_COLUMNS = ('업소명', '상호', '상호명', '업체명', '사업장명', '영업소명', '시설명')
ADDRESS_COLUMNS = ('소재지도로명주소', '도로명주소', '도로명전체주소', '소재지(도로명)', '영업소 주소(도로명)', '영업소 소재지(도로명)',
                   '업소소재지(도로명)', '영업소주소', '소재지지번주소', '지번주소', '소재지(지번)', '영업소 주소(지번)',
                   '업소소재지(지번)', '소재지전체주소', '소재지', '소재지주소', '주소', '업소주소', '업소소재지')
GRADE_COLUMNS = ('평가등급', '등급', '등급(구분)', '평가구분', '평가구분(등급)', '평가결과', '평가결과(등급)', '위생관리 등급',
                 '최종등급', '종합등급', '결과', '구분')
CATEGORY_COLUMNS = ('업종', '업종명', '영업종류', '업태', '업태명', '세부업종', '업종구분')
YEAR_COLUMNS = ('평가연도', '평가년도', '평가연월', '연도', '년도')
NUMBER_COLUMNS = ('관리번호',)

# 시도 표기를 시드 데이터의 짧은 이름으로 맞춰요. 광주와 전남은 '전남광주'로 합쳐져 있어요.
PROVINCE_ALIASES = {
    '서울특별시': '서울', '서울시': '서울', '부산광역시': '부산', '대구광역시': '대구', '인천광역시': '인천',
    '광주광역시': '전남광주', '광주': '전남광주', '전라남도': '전남광주', '전남': '전남광주', '전남광주통합특별시': '전남광주',
    '대전광역시': '대전', '울산광역시': '울산', '세종특별자치시': '세종', '세종시': '세종', '경기도': '경기',
    '강원도': '강원', '강원특별자치도': '강원', '충청북도': '충북', '충청남도': '충남', '전라북도': '전북',
    '전북특별자치도': '전북', '경상북도': '경북', '경상남도': '경남', '제주특별자치도': '제주', '제주도': '제주',
}


def normalize_grade(value: str | None) -> str | None:
    """'최우수업소(녹색등급)', '녹색', '우수' 같은 값을 최우수/우수/일반관리로 바꿔요."""
    text = compact(value)
    if '최우수' in text or '녹색' in text:
        return '최우수'
    if '우수' in text or '황색' in text:
        return '우수'
    if '일반' in text or '백색' in text:
        return '일반관리'
    return None


def in_area(bath: Bath, area: str) -> bool:
    """bath가 '서울 강남구' 같은 지역 안에 있는지 봐요."""
    tokens = area.split()
    if not tokens:
        return False
    province = PROVINCE_ALIASES.get(tokens[0], tokens[0])
    if province not in (bath.province, bath.province_full):
        return False
    return len(tokens) == 1 or compact(bath.district) == compact(tokens[1])


@dataclass
class Rating:
    grade: str
    year: int
    source: str
    url: str


@dataclass
class Decision:
    bath: Bath | None
    reason: str
    candidates: list[Bath]


def decide(name: str, addresses: list[str], candidates: list[Bath]) -> Decision:
    """한 평가 행을 지역 안 목욕탕들과 비교해요."""
    keys = set().union(*(address_keys(address) for address in addresses)) if addresses else set()
    by_address = [bath for bath in candidates if keys & bath.keys]
    by_name = [bath for bath in candidates if names_match(name, bath.name)]
    both = [bath for bath in by_address if bath in by_name]
    if len(both) == 1:
        return Decision(both[0], '자동 확정', both)
    if len(both) > 1:
        return Decision(None, '후보가 여러 곳', both)
    if by_address:
        return Decision(None, '주소만 맞음(상호 변경?)', by_address)
    if by_name:
        return Decision(None, '상호만 맞음(이전?)', by_name)
    return Decision(None, '후보 없음', [])


def override_key(name: str, address: str) -> str:
    return f'{compact(name)}|{compact(address)}'


def load_overrides(path: Path) -> dict[str, str]:
    if not path.exists():
        return {}
    headers, rows = read_csv(path)
    for column in ('name', 'address', 'bath_id'):
        if column not in headers:
            raise SystemExit(f'{path}: name,address,bath_id 칼럼이 필요해요.')
    return {override_key(row['name'], row['address']): row['bath_id'].strip() for row in rows}


def run(sources_path: Path, baths_path: Path, overrides_path: Path):
    headers, sources = read_csv(sources_path)
    for column in ('file', 'area', 'source', 'year', 'url'):
        if column not in headers:
            raise SystemExit(f'{sources_path}: file,area,source,year,url 칼럼이 필요해요.')
    baths = load_baths(baths_path)
    by_id = {bath.id: bath for bath in baths}
    overrides = load_overrides(overrides_path)
    ratings: dict[str, list[Rating]] = {}
    review: list[dict[str, object]] = []
    stats: dict[str, Counter[str]] = {}

    for source in sources:
        file = sources_path.parent / source['file']
        url = source['url'] if source['url'].startswith('https://') else ''
        area_baths = [bath for bath in baths if in_area(bath, source['area'])]
        if not area_baths:
            raise SystemExit(f"{source['file']}: '{source['area']}' 지역의 목욕탕이 없어요. area를 '서울 강남구'처럼 적어 주세요.")
        columns, rows = read_csv(file)
        name_col = pick_column(columns, NAME_COLUMNS, required=True, what=f"{source['file']} 상호")
        fixed_grade = (source.get('grade') or '').strip()
        if fixed_grade and not normalize_grade(fixed_grade):
            raise SystemExit(f"{source['file']}: grade '{fixed_grade}'를 읽지 못했어요. 최우수/우수/일반관리 중에서 적어 주세요.")
        grade_col = pick_column(columns, GRADE_COLUMNS, required=not fixed_grade, what=f"{source['file']} 등급")
        address_cols = pick_columns(columns, ADDRESS_COLUMNS)
        if not address_cols:
            raise SystemExit(f"{source['file']}: 주소 칼럼을 찾지 못했어요. 후보: {', '.join(ADDRESS_COLUMNS)}")
        category_col = pick_column(columns, CATEGORY_COLUMNS, required=False, what='업종')
        year_col = pick_column(columns, YEAR_COLUMNS, required=False, what='평가연도')
        number_col = pick_column(columns, NUMBER_COLUMNS, required=False, what='관리번호')
        counter = stats.setdefault(source['file'], Counter())

        for index, row in enumerate(rows, start=2):
            if category_col and row[category_col] and '목욕' not in row[category_col]:
                continue
            name = row[name_col]
            addresses = [row[column] for column in address_cols if row[column]]
            raw_grade = row[grade_col] if grade_col else fixed_grade
            grade = normalize_grade(raw_grade)
            year_text = (row[year_col] if year_col else '') or source['year']
            year = int(year_text[:4]) if year_text[:4].isdigit() else None
            address_text = ' / '.join(addresses)
            item = {'file': source['file'], 'row': index, 'name': name, 'address': address_text,
                    'grade': raw_grade, 'year': year_text}
            if not grade or not year or not 2000 <= year <= 2100:
                counter['등급·연도 읽기 실패'] += 1
                review.append({'reason': '등급·연도 읽기 실패', **item})
                continue

            # overrides.csv에는 review.csv의 name, address를 그대로 복사해서 적어요.
            chosen = overrides.get(override_key(name, address_text))
            if chosen is not None:
                if chosen in ('', '-'):
                    counter['직접 제외'] += 1
                    continue
                if chosen not in by_id:
                    raise SystemExit(f'overrides.csv의 bath_id {chosen}가 앱 목록에 없어요.')
                decision = Decision(by_id[chosen], '직접 지정', [by_id[chosen]])
            elif number_col and (number := row[number_col].strip()) and f'PB-{number}' in by_id:
                decision = Decision(by_id[f'PB-{number}'], '관리번호 일치', [by_id[f'PB-{number}']])
            else:
                decision = decide(name, addresses, area_baths)

            counter[decision.reason] += 1
            if decision.bath is None:
                review.append({'reason': decision.reason, **item,
                               'candidates': '; '.join(f'{bath.id} {bath.name}' for bath in decision.candidates[:5])})
                continue
            ratings.setdefault(decision.bath.id, []).append(Rating(grade, year, source['source'], url))

    final: dict[str, Rating] = {}
    for bath_id, items in ratings.items():
        latest = max(item.year for item in items)
        newest = [item for item in items if item.year == latest]
        if len({item.grade for item in newest}) > 1:
            review.append({'reason': '같은 해에 등급이 서로 다름', 'name': by_id[bath_id].name, 'year': latest,
                           'grade': ', '.join(sorted({item.grade for item in newest})), 'candidates': bath_id})
            continue
        final[bath_id] = newest[0]
    return final, review, stats


# Supabase SQL Editor는 약 1MB(1,048,576바이트)가 넘는 SQL을 실행하지 않아요.
SQL_EDITOR_LIMIT = 1024 * 1024


def to_sql(final: dict[str, Rating]) -> str:
    if not final:
        return '-- scripts/match_hygiene.py: 자동으로 확정된 위생 등급이 없어서 바꿀 내용이 없어요.\n'
    # 출처 이름과 주소는 목욕탕마다 반복돼서 길어요. 출처마다 번호를 붙여 한 번만 적고, 목욕탕 줄에는 번호만 적어요.
    rows = sorted(final.items())
    source_ids: dict[tuple[str, str], int] = {}
    for _, r in rows:
        source_ids.setdefault((r.source, r.url), len(source_ids) + 1)
    sources = ',\n'.join(
        f'  ({number}, {sql_text(source)}, {sql_text(url)})' for (source, url), number in source_ids.items()
    )
    values = ',\n'.join(
        f'  ({sql_text(bath_id)}, {sql_text(r.grade)}, {r.year}, {source_ids[(r.source, r.url)]})'
        for bath_id, r in rows
    )
    return (
        f'-- scripts/match_hygiene.py로 만들었어요 ({datetime.date.today().isoformat()}). 원본: data/hygiene/sources.csv\n'
        '-- 022_bath_status_hygiene.sql을 먼저 실행해야 해요. 여기 있는 목욕탕의 위생 등급만 바꿔요.\n'
        '-- 출처(s)에 번호를 붙이고, 목욕탕(v)마다 그 번호를 적었어요.\n'
        'begin;\n\n'
        'update public.baths as b\n'
        '   set hygiene_grade = v.grade, hygiene_year = v.year, hygiene_source = s.source, hygiene_source_url = s.url\n'
        '  from (values\n'
        f'{sources}\n'
        '  ) as s(source_no, source, url)\n'
        '  join (values\n'
        f'{values}\n'
        '  ) as v(id, grade, year, source_no) on v.source_no = s.source_no\n'
        ' where b.id = v.id;\n\n'
        'commit;\n'
    )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description='공중위생서비스평가 CSV로 위생 등급 SQL을 만들어요.')
    parser.add_argument('--sources', type=Path, default=HYGIENE_DIR / 'sources.csv', help='파일 목록 CSV')
    parser.add_argument('--overrides', type=Path, default=HYGIENE_DIR / 'overrides.csv', help='직접 지정 CSV')
    parser.add_argument('--baths', type=Path, default=DEFAULT_BATHS, help='앱 목욕탕 목록 CSV (기본: 시드 CSV)')
    parser.add_argument('--out', type=Path, help='SQL 파일 경로 (기본: supabase/updates/hygiene_<오늘>.sql)')
    parser.add_argument('--review', type=Path, default=HYGIENE_DIR / 'review.csv', help='확인용 CSV 경로')
    args = parser.parse_args(argv)
    if not args.sources.exists():
        raise SystemExit(f'{args.sources}가 없어요. 파일 맨 위 설명대로 sources.csv를 만들어 주세요.')

    final, review, stats = run(args.sources, args.baths, args.overrides)
    out = args.out or ROOT / 'supabase' / 'updates' / f'hygiene_{datetime.date.today().isoformat()}.sql'
    out.parent.mkdir(parents=True, exist_ok=True)
    sql = to_sql(final)
    out.write_text(sql, encoding='utf-8')
    write_csv(args.review, ['reason', 'file', 'row', 'name', 'address', 'grade', 'year', 'candidates'], review)

    for file, counter in stats.items():
        total = sum(counter.values())
        matched = counter['자동 확정'] + counter['관리번호 일치'] + counter['직접 지정']
        print(f'{file}: 목욕장 {total}건 중 {matched}건 매칭 ({matched / total:.0%})' if total else f'{file}: 목욕장 0건')
        for reason, count in counter.most_common():
            print(f'  {reason}: {count}건')
    print(f'위생 등급을 넣을 목욕탕: {len(final)}곳')
    size = len(sql.encode('utf-8'))
    print(f'SQL: {out.relative_to(ROOT) if out.is_relative_to(ROOT) else out} ({size:,}바이트)')
    if size > SQL_EDITOR_LIMIT:
        print('  경고: SQL Editor 한도(약 1MB)를 넘어서 대시보드에서는 실행되지 않아요.')
    print(f'확인용 CSV: {args.review.relative_to(ROOT) if args.review.is_relative_to(ROOT) else args.review}')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
