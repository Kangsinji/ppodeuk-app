"""행정안전부 목욕장업 인허가 CSV로 앱 목욕탕의 영업 상태(영업중/휴업/폐업)와 폐업일을 갱신하는 SQL을 만들어요.

사용법 (프로젝트 폴더에서):
  python scripts/update_bath_status.py data/raw/목욕장업.csv --checked-on 2026-12-10

- --checked-on: 내려받은 데이터의 기준일. 상세 화면에 "○○ 기준"으로 보여요.
- 앱 목욕탕 ID(PB-관리번호)와 CSV의 관리번호를 맞춰요. 이름·주소 비교가 필요 없어요.
- 결과: SQL 파일(supabase/updates/)과 확인용 CSV. SQL은 팀과 공유한 뒤 Supabase SQL Editor에서 실행해요.
- DB를 직접 바꾸지 않아요.
"""
from __future__ import annotations

import argparse
from collections import Counter
from pathlib import Path

from bath_public_data import (DEFAULT_BATHS, ROOT, load_baths, names_match, parse_date, pick_column, read_csv,
                              sql_text, write_csv)

# 공공데이터포털 새 형식(MNG_NO 등)과 예전 LOCALDATA 형식(MGTNO 등) 이름을 모두 받아요.
ID_COLUMNS = ('관리번호', 'MNG_NO', 'MGTNO', 'mgtNo')
STATE_COLUMNS = ('영업상태명', 'SALS_STTS_NM', 'TRDSTATENM', 'trdStateNm')
DETAIL_COLUMNS = ('상세영업상태명', 'DTL_SALS_STTS_NM', 'DTLSTATENM', 'dtlStateNm')
CLOSED_COLUMNS = ('폐업일자', 'CLSBIZ_YMD', 'DCBYMD', 'dcbYmd')
NAME_COLUMNS = ('사업장명', 'BPLC_NM', 'BPLCNM', 'bplcNm')
SERVICE_COLUMNS = ('개방서비스명', 'OPNSVCNM', 'opnSvcNm')
MIN_MATCH_RATE = 0.5


def map_status(state: str | None, detail: str | None = '') -> str | None:
    """인허가 데이터의 영업상태를 앱 값으로 바꿔요. 판단할 수 없으면 None이라 바꾸지 않고 확인 목록에 넣어요.

    - 영업/정상 → 영업중, 휴업 → 휴업, 폐업 → 폐업
    - 취소/말소/만료/정지/중지: 상세 상태가 취소·말소·만료면 폐업, 정지·중지면 휴업. 상세가 없으면 판단 보류.
    - 제외/삭제/전출 등 그 밖의 값: 판단 보류.
    """
    s = (state or '').replace(' ', '')
    d = (detail or '').replace(' ', '')
    if '휴업' in s or '휴업' in d:
        return '휴업'
    if '폐업' in s or '폐업' in d:
        return '폐업'
    if any(word in d for word in ('취소', '말소', '만료')):
        return '폐업'
    if any(word in d for word in ('정지', '중지')):
        return '휴업'
    if s.startswith('영업') or s == '정상' or (not s and (d.startswith('영업') or d == '정상')):
        return '영업중'
    return None


def build(csv_path: Path, baths_path: Path):
    headers, rows = read_csv(csv_path)
    id_col = pick_column(headers, ID_COLUMNS, required=True, what='관리번호')
    state_col = pick_column(headers, STATE_COLUMNS, required=True, what='영업상태명')
    detail_col = pick_column(headers, DETAIL_COLUMNS, required=False, what='상세영업상태명')
    closed_col = pick_column(headers, CLOSED_COLUMNS, required=False, what='폐업일자')
    name_col = pick_column(headers, NAME_COLUMNS, required=False, what='사업장명')
    service_col = pick_column(headers, SERVICE_COLUMNS, required=False, what='개방서비스명')

    baths = {bath.id: bath for bath in load_baths(baths_path)}
    updates: dict[str, tuple[str, str | None]] = {}
    review: list[dict[str, object]] = []
    seen: Counter[str] = Counter()
    new_places = 0

    for row in rows:
        if service_col and row[service_col] and '목욕' not in row[service_col]:
            continue
        number = row[id_col].strip()
        if not number:
            continue
        bath_id = number if number.startswith('PB-') else f'PB-{number}'
        seen[bath_id] += 1
        status = map_status(row[state_col], row[detail_col] if detail_col else '')
        csv_name = row[name_col] if name_col else ''
        bath = baths.get(bath_id)
        base = {'id': bath_id, 'csv_name': csv_name, 'app_name': bath.name if bath else '',
                'csv_status': row[state_col], 'csv_detail': row[detail_col] if detail_col else ''}
        if bath is None:
            if status in ('영업중', '휴업'):
                new_places += 1
                review.append({'reason': '앱에 없는 영업 중인 곳', **base})
            continue
        if status is None:
            review.append({'reason': '영업상태 판단 보류', **base})
            continue
        if csv_name and not names_match(csv_name, bath.name):
            review.append({'reason': '상호가 다름(반영함)', **base})
        closed_on = parse_date(row[closed_col]) if closed_col and status == '폐업' else None
        updates[bath_id] = (status, closed_on)

    for bath_id, count in seen.items():
        if count > 1 and bath_id in baths:
            review.append({'reason': f'CSV에 같은 관리번호 {count}번(마지막 값 반영)', 'id': bath_id,
                           'app_name': baths[bath_id].name})
    for bath_id, bath in baths.items():
        if bath_id not in seen:
            review.append({'reason': 'CSV에 없음(바꾸지 않음)', 'id': bath_id, 'app_name': bath.name})

    match_rate = len(updates) / len(baths) if baths else 0
    return updates, review, match_rate, new_places, len(baths)


def to_sql(updates: dict[str, tuple[str, str | None]], checked_on: str, source: str) -> str:
    values = ',\n'.join(
        f"  ({sql_text(bath_id)}, {sql_text(status)}, {sql_text(closed_on)}::date)"
        for bath_id, (status, closed_on) in sorted(updates.items())
    )
    return (
        f'-- scripts/update_bath_status.py로 만들었어요. 원본: {source}, 기준일: {checked_on}\n'
        '-- 019_bath_status_hygiene.sql을 먼저 실행해야 해요. 앱에 있는 목욕탕만 바꾸고 새 목욕탕은 추가하지 않아요.\n'
        'begin;\n\n'
        'update public.baths as b\n'
        f'   set status = v.status, closed_on = v.closed_on, status_checked_on = {sql_text(checked_on)}::date\n'
        '  from (values\n'
        f'{values}\n'
        '  ) as v(id, status, closed_on)\n'
        ' where b.id = v.id;\n\n'
        'commit;\n'
    )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description='목욕장업 인허가 CSV로 영업 상태 갱신 SQL을 만들어요.')
    parser.add_argument('csv', type=Path, help='행정안전부 목욕장업 인허가 CSV')
    parser.add_argument('--checked-on', required=True, help='데이터 기준일 (예: 2026-12-10)')
    parser.add_argument('--baths', type=Path, default=DEFAULT_BATHS, help='앱 목욕탕 목록 CSV (기본: 시드 CSV)')
    parser.add_argument('--out', type=Path, help='SQL 파일 경로 (기본: supabase/updates/bath_status_<기준일>.sql)')
    parser.add_argument('--review', type=Path, help='확인용 CSV 경로 (기본: SQL 파일 옆 _review.csv)')
    args = parser.parse_args(argv)

    checked_on = parse_date(args.checked_on)
    if not checked_on:
        raise SystemExit('--checked-on은 2026-12-10 같은 날짜로 적어 주세요.')
    updates, review, match_rate, new_places, total = build(args.csv, args.baths)
    if match_rate < MIN_MATCH_RATE:
        raise SystemExit(
            f'앱 목욕탕 {total}곳 중 {len(updates)}곳({match_rate:.0%})만 관리번호가 맞아요. '
            '파일이 목욕장업 인허가 CSV인지, 관리번호 형식이 같은지 확인해 주세요. SQL은 만들지 않았어요.')

    out = args.out or ROOT / 'supabase' / 'updates' / f'bath_status_{checked_on}.sql'
    review_path = args.review or out.with_name(out.stem + '_review.csv')
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(to_sql(updates, checked_on, args.csv.name), encoding='utf-8')
    write_csv(review_path, ['reason', 'id', 'csv_name', 'app_name', 'csv_status', 'csv_detail'], review)

    counts = Counter(status for status, _ in updates.values())
    reasons = Counter(str(item['reason']) for item in review)
    print(f'앱 목욕탕 {total}곳 중 {len(updates)}곳 반영 ({match_rate:.1%})')
    print('  ' + ', '.join(f'{status} {counts[status]}곳' for status in ('영업중', '휴업', '폐업')))
    print(f'앱에 없는 영업 중인 곳: {new_places}곳 (추가하지 않아요)')
    for reason, count in reasons.most_common():
        print(f'  확인 목록 - {reason}: {count}건')
    print(f'SQL: {out.relative_to(ROOT) if out.is_relative_to(ROOT) else out}')
    print(f'확인용 CSV: {review_path.relative_to(ROOT) if review_path.is_relative_to(ROOT) else review_path}')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
