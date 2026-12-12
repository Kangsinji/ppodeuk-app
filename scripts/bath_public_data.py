"""목욕탕 공공데이터 스크립트(update_bath_status.py, match_hygiene.py)가 같이 쓰는 도구.

파이썬 기본 기능만 써서 따로 설치할 게 없어요.
"""
from __future__ import annotations

import csv
import io
import re
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_BATHS = ROOT / 'supabase' / 'seed' / 'baths.csv'
ENCODINGS = ('utf-8-sig', 'cp949')


def read_csv(path: str | Path) -> tuple[list[str], list[dict[str, str]]]:
    """공공데이터 CSV를 읽어요. UTF-8과 CP949(EUC-KR)를 차례로 시도해요."""
    data = Path(path).read_bytes()
    for encoding in ENCODINGS:
        try:
            text = data.decode(encoding)
        except UnicodeDecodeError:
            continue
        reader = csv.DictReader(io.StringIO(text, newline=''))
        headers = [h.strip() for h in reader.fieldnames or []]
        reader.fieldnames = headers
        rows = [{k: (v or '').strip() for k, v in row.items() if k is not None} for row in reader]
        return headers, rows
    raise SystemExit(f'{path}: UTF-8도 CP949도 아닌 파일이에요. 엑셀에서 "CSV UTF-8"로 다시 저장해 주세요.')


def _header_key(value: str) -> str:
    return re.sub(r'[\s_()·\-]', '', unicodedata.normalize('NFKC', value)).lower()


def pick_column(headers: list[str], candidates: tuple[str, ...], *, required: bool, what: str) -> str | None:
    """후보 이름 중 CSV에 있는 칼럼을 찾아요. 공백·괄호·밑줄 차이는 무시해요."""
    keyed = {_header_key(h): h for h in headers}
    for candidate in candidates:
        if (found := keyed.get(_header_key(candidate))):
            return found
    if required:
        raise SystemExit(f'{what} 칼럼을 찾지 못했어요. 후보: {", ".join(candidates)}\nCSV 칼럼: {", ".join(headers)}')
    return None


def pick_columns(headers: list[str], candidates: tuple[str, ...]) -> list[str]:
    """후보 중 CSV에 있는 칼럼을 모두 찾아요(주소처럼 여러 칼럼을 함께 볼 때)."""
    keyed = {_header_key(h): h for h in headers}
    return [keyed[k] for k in dict.fromkeys(_header_key(c) for c in candidates) if k in keyed]


def compact(value: str | None) -> str:
    """비교용 글자: 한글·영문·숫자만 남기고 소문자로 바꿔요."""
    return re.sub(r'[^0-9a-z가-힣]', '', unicodedata.normalize('NFKC', value or '').lower())


COMPANY_WORDS = re.compile(r'\(주\)|㈜|주식회사|유한회사|\(유\)|\(재\)|재단법인|사단법인')
NAME_SUFFIXES = re.compile(r'(불한증막|한증막|찜질방|사우나|목욕탕|목욕장|대중탕|온천|스파|휴게텔|랜드|탕)+$')


def name_core(name: str | None) -> str:
    """상호에서 회사 표기, 괄호 안 설명, '사우나'·'목욕탕' 같은 꼬리말을 빼요."""
    text = COMPANY_WORDS.sub(' ', unicodedata.normalize('NFKC', name or ''))
    text = re.sub(r'\([^)]*\)|\[[^\]]*\]', ' ', text)
    full = compact(text)
    core = NAME_SUFFIXES.sub('', full)
    return core if len(core) >= 2 else full


MASK_CHARS = '*＊○●◯□■'


def masked_match(masked: str, name: str) -> bool:
    """일부 글자를 *로 가린 상호('청*탕')가 name과 맞는지 봐요. 가리지 않은 글자가 2자 이상일 때만 판단해요."""
    text = COMPANY_WORDS.sub('', unicodedata.normalize('NFKC', masked))
    text = re.sub(r'\([^)]*\)', '', text)
    kept = [ch for ch in text if ch in MASK_CHARS or re.match(r'[0-9a-zA-Z가-힣]', ch)]
    if sum(ch not in MASK_CHARS for ch in kept) < 2:
        return False
    pattern = ''.join('.' if ch in MASK_CHARS else re.escape(ch.lower()) for ch in kept)
    target = re.sub(r'\([^)]*\)', '', COMPANY_WORDS.sub('', unicodedata.normalize('NFKC', name)))
    return re.fullmatch(pattern, compact(target)) is not None


def names_match(a: str | None, b: str | None) -> bool:
    """두 상호가 같은 곳을 가리키는지 봐요. 꼬리말만 다른 경우나 일부 글자를 가린 경우도 봐요."""
    if a and any(ch in MASK_CHARS for ch in a):
        return masked_match(a, b or '')
    if b and any(ch in MASK_CHARS for ch in b):
        return masked_match(b, a or '')
    full_a, full_b = compact(COMPANY_WORDS.sub('', a or '')), compact(COMPANY_WORDS.sub('', b or ''))
    if len(full_a) >= 2 and full_a == full_b:
        return True
    core_a, core_b = name_core(a), name_core(b)
    if len(core_a) >= 2 and core_a == core_b:
        return True
    shorter, longer = sorted((core_a, core_b), key=len)
    return len(shorter) >= 3 and shorter in longer


# '청계천로 지하 400'처럼 도로명과 번호 사이의 '지하'도 건너뛰어요.
ROAD = re.compile(r'([가-힣0-9]+(?:로|길))\s*(?:지하\s*)?(\d+(?:-\d+)?)')
LOT = re.compile(r'([가-힣0-9]+(?:동|리|가))\s*(\d+(?:-\d+)?)(?!\d)')


def address_keys(address: str | None) -> set[str]:
    """주소에서 '도로명+건물번호'와 '동+지번'을 뽑아요. 영수증 인증(receipt.ts)과 같은 규칙이고, '지하'를 건너뛰는 것만 달라요."""
    if not address:
        return set()
    text = re.sub(r'\([^)]*\)', ' ', unicodedata.normalize('NFKC', address))
    keys: set[str] = set()
    # 번호의 '-'는 남겨요. 지우면 12-34와 123-4가 같아져요.
    if (roads := ROAD.findall(text)):
        keys.add(compact(roads[-1][0]) + roads[-1][1])
    if (lots := LOT.findall(text)):
        keys.add(compact(lots[-1][0]) + lots[-1][1])
    return {key for key in keys if len(key) >= 4}


DATE = re.compile(r'(\d{4})[-./]?(\d{2})[-./]?(\d{2})')


def parse_date(value: str | None) -> str | None:
    """20240501, 2024-05-01, 2024.05.01 같은 날짜를 2024-05-01로 바꿔요. 날짜가 아니면 None이에요."""
    match = DATE.match((value or '').strip())
    if not match:
        return None
    year, month, day = (int(part) for part in match.groups())
    if not (1900 <= year <= 2100 and 1 <= month <= 12 and 1 <= day <= 31):
        return None
    return f'{year:04d}-{month:02d}-{day:02d}'


def sql_text(value: str | int | None) -> str:
    """SQL 값으로 바꿔요. 작은따옴표는 두 번 써서 안전하게 넣어요."""
    if value is None or value == '':
        return 'null'
    if isinstance(value, int):
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"


@dataclass
class Bath:
    id: str
    name: str
    province: str
    province_full: str
    district: str
    addresses: list[str]
    keys: set[str] = field(default_factory=set)


def load_baths(path: str | Path = DEFAULT_BATHS) -> list[Bath]:
    """앱 목욕탕 목록(기본: supabase/seed/baths.csv)을 읽어요."""
    _, rows = read_csv(path)
    baths = []
    for row in rows:
        addresses = [a for a in (row.get('road_address'), row.get('lot_address'), row.get('address')) if a]
        bath = Bath(row['id'], row['name'], row.get('province', ''), row.get('province_full', ''),
                    row.get('district', ''), addresses)
        for address in addresses:
            bath.keys |= address_keys(address)
        baths.append(bath)
    return baths


def write_csv(path: str | Path, headers: list[str], rows: list[dict[str, object]]) -> None:
    """엑셀에서 바로 열리도록 UTF-8(BOM)로 저장해요."""
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    with open(path, 'w', encoding='utf-8-sig', newline='') as file:
        writer = csv.DictWriter(file, fieldnames=headers)
        writer.writeheader()
        writer.writerows(rows)
