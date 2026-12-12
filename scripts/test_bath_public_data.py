"""목욕탕 공공데이터 스크립트 테스트.

실행 (프로젝트 폴더에서):
  python -m unittest discover -s scripts -p "test_*.py"
"""
import csv
import tempfile
import unittest
from pathlib import Path

import match_hygiene
import update_bath_status
from bath_public_data import Bath, address_keys, compact, names_match, parse_date, sql_text

BATH_HEADERS = ['id', 'name', 'status', 'province', 'province_full', 'district', 'road_address', 'lot_address', 'address']
BATHS = [
    ['PB-3220000-202-2001-00001', '청수탕', '영업중', '서울', '서울특별시', '강남구',
     '서울특별시 강남구 테헤란로 123 (역삼동)', '서울특별시 강남구 역삼동 12-34', '서울특별시 강남구 테헤란로 123 (역삼동)'],
    ['PB-3220000-202-1995-00002', '(주)스파렉스', '영업중', '서울', '서울특별시', '강남구',
     '서울특별시 강남구 봉은사로 45', '서울특별시 강남구 논현동 200', '서울특별시 강남구 봉은사로 45'],
    ['PB-3220000-202-1990-00003', '행복사우나', '영업중', '서울', '서울특별시', '강남구',
     '서울특별시 강남구 도산대로 7', '서울특별시 강남구 신사동 5', '서울특별시 강남구 도산대로 7'],
    ['PB-5320000-202-2010-00004', '빛고을목욕탕', '영업중', '전남광주', '전남광주통합특별시', '북구',
     '광주광역시 북구 무등로 10', '', '광주광역시 북구 무등로 10'],
]


def write_csv(path: Path, headers, rows, encoding='utf-8-sig'):
    with open(path, 'w', encoding=encoding, newline='') as file:
        writer = csv.writer(file)
        writer.writerow(headers)
        writer.writerows(rows)


def read_reasons(path: Path):
    with open(path, encoding='utf-8-sig', newline='') as file:
        return [row['reason'] for row in csv.DictReader(file)]


class TextTools(unittest.TestCase):
    def test_compact(self):
        self.assertEqual(compact(' 청수탕(본점) '), '청수탕본점')

    def test_names_match(self):
        self.assertTrue(names_match('경포황토불한증막', '경포황토 불한증막'))
        self.assertTrue(names_match('(주)스파렉스', '스파렉스 사우나'))
        self.assertTrue(names_match('청수탕', '청수사우나'))
        self.assertFalse(names_match('행복탕', '행운탕'))
        self.assertFalse(names_match('탕', '탕'))

    def test_masked_names(self):
        # 경기 안산시 파일처럼 상호 일부를 *로 가린 경우
        self.assertTrue(names_match('청*탕', '청수탕'))
        self.assertTrue(names_match('청수탕', '청*탕'))
        self.assertTrue(names_match('대*보석사우나', '대승보석사우나'))
        self.assertFalse(names_match('청*탕', '청수사우나'))  # 글자 수가 다르면 다른 곳
        self.assertFalse(names_match('청**', '청수탕'))  # 보이는 글자가 1자뿐이면 판단하지 않음

    def test_address_keys(self):
        self.assertEqual(address_keys('서울특별시 강남구 테헤란로 123 (역삼동)'), {'테헤란로123'})
        self.assertEqual(address_keys('서울특별시 강남구 역삼동 12-34'), {'역삼동12-34'})
        self.assertNotEqual(address_keys('역삼동 12-34'), address_keys('역삼동 123-4'))
        self.assertEqual(address_keys(''), set())
        self.assertEqual(address_keys('서울특별시 중구 청계천로 지하 400'), {'청계천로400'})

    def test_parse_date(self):
        self.assertEqual(parse_date('20240501'), '2024-05-01')
        self.assertEqual(parse_date('2024-05-01 00:00:00'), '2024-05-01')
        self.assertEqual(parse_date('2024.05.01'), '2024-05-01')
        self.assertIsNone(parse_date(''))
        self.assertIsNone(parse_date('20241399'))

    def test_sql_text(self):
        self.assertEqual(sql_text("O'Brien"), "'O''Brien'")
        self.assertEqual(sql_text(None), 'null')
        self.assertEqual(sql_text(''), 'null')
        self.assertEqual(sql_text(2025), '2025')


class StatusMapping(unittest.TestCase):
    def test_map_status(self):
        cases = [
            ('영업/정상', '영업', '영업중'),
            ('영업/정상', '', '영업중'),
            ('휴업', '휴업', '휴업'),
            ('폐업', '폐업', '폐업'),
            ('취소/말소/만료/정지/중지', '직권취소', '폐업'),
            ('취소/말소/만료/정지/중지', '영업정지', '휴업'),
            ('취소/말소/만료/정지/중지', '', None),
            ('제외/삭제/전출', '전출', None),
            ('', '', None),
        ]
        for state, detail, expected in cases:
            with self.subTest(state=state, detail=detail):
                self.assertEqual(update_bath_status.map_status(state, detail), expected)


class UpdateStatusScript(unittest.TestCase):
    def test_builds_sql_and_review(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            write_csv(tmp / 'baths.csv', BATH_HEADERS, BATHS)
            headers = ['개방서비스명', '관리번호', '영업상태명', '상세영업상태명', '폐업일자', '사업장명']
            rows = [
                ['목욕장업', '3220000-202-2001-00001', '영업/정상', '영업', '', '청수탕'],
                ['목욕장업', '3220000-202-1995-00002', '폐업', '폐업', '20240501', '스파렉스'],
                ['목욕장업', '3220000-202-1990-00003', '휴업', '휴업', '', '새이름찜질방'],
                ['목욕장업', '5320000-202-2010-00004', '취소/말소/만료/정지/중지', '', '', '빛고을목욕탕'],
                ['목욕장업', '3220000-202-2026-00099', '영업/정상', '영업', '', '새로생긴탕'],
                ['세탁업', '3220000-202-2026-00098', '영업/정상', '영업', '', '세탁소'],
            ]
            write_csv(tmp / 'mois.csv', headers, rows, encoding='cp949')
            out = tmp / 'status.sql'
            review = tmp / 'review.csv'
            code = update_bath_status.main([str(tmp / 'mois.csv'), '--checked-on', '2026-12-10',
                                            '--baths', str(tmp / 'baths.csv'), '--out', str(out), '--review', str(review)])
            self.assertEqual(code, 0)
            sql = out.read_text(encoding='utf-8')
            self.assertIn("('PB-3220000-202-1995-00002', '폐업', '2024-05-01'::date)", sql)
            self.assertIn("('PB-3220000-202-2001-00001', '영업중', null::date)", sql)
            self.assertIn("('PB-3220000-202-1990-00003', '휴업', null::date)", sql)
            self.assertNotIn('PB-5320000-202-2010-00004', sql)
            self.assertIn("status_checked_on = '2026-12-10'::date", sql)
            reasons = read_reasons(review)
            self.assertIn('영업상태 판단 보류', reasons)
            self.assertIn('앱에 없는 영업 중인 곳', reasons)
            self.assertIn('상호가 다름(반영함)', reasons)
            self.assertEqual(reasons.count('앱에 없는 영업 중인 곳'), 1)

    def test_refuses_unrelated_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            write_csv(tmp / 'baths.csv', BATH_HEADERS, BATHS)
            write_csv(tmp / 'other.csv', ['관리번호', '영업상태명'], [['9999999-000-2000-00001', '영업/정상']])
            with self.assertRaises(SystemExit):
                update_bath_status.main([str(tmp / 'other.csv'), '--checked-on', '2026-12-10',
                                         '--baths', str(tmp / 'baths.csv'), '--out', str(tmp / 'x.sql')])
            self.assertFalse((tmp / 'x.sql').exists())


class HygieneMatching(unittest.TestCase):
    def bath(self, row):
        return Bath(row[0], row[1], row[3], row[4], row[5], [a for a in row[6:9] if a],
                    set().union(*(address_keys(a) for a in row[6:9])))

    def test_normalize_grade(self):
        self.assertEqual(match_hygiene.normalize_grade('최우수업소(녹색등급)'), '최우수')
        self.assertEqual(match_hygiene.normalize_grade('황색'), '우수')
        self.assertEqual(match_hygiene.normalize_grade('일반관리대상업소'), '일반관리')
        self.assertIsNone(match_hygiene.normalize_grade('미평가'))

    def test_in_area(self):
        gwangju = self.bath(BATHS[3])
        self.assertTrue(match_hygiene.in_area(gwangju, '광주 북구'))
        self.assertTrue(match_hygiene.in_area(gwangju, '광주광역시 북구'))
        self.assertFalse(match_hygiene.in_area(gwangju, '서울 북구'))
        self.assertTrue(match_hygiene.in_area(self.bath(BATHS[0]), '서울 강남구'))

    def test_decide(self):
        baths = [self.bath(row) for row in BATHS[:3]]
        auto = match_hygiene.decide('청수사우나', ['서울 강남구 테헤란로 123'], baths)
        self.assertEqual((auto.reason, auto.bath.id), ('자동 확정', BATHS[0][0]))
        self.assertEqual(match_hygiene.decide('다른이름탕', ['강남구 테헤란로 123'], baths).reason, '주소만 맞음(상호 변경?)')
        self.assertEqual(match_hygiene.decide('행복사우나', ['강남구 압구정로 1'], baths).reason, '상호만 맞음(이전?)')
        self.assertEqual(match_hygiene.decide('없는탕', ['강남구 선릉로 9'], baths).reason, '후보 없음')

    def test_end_to_end(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            write_csv(tmp / 'baths.csv', BATH_HEADERS, BATHS)
            write_csv(tmp / 'gangnam.csv', ['업종', '업소명', '소재지', '평가등급'], [
                ['목욕장업', '청수사우나', '서울특별시 강남구 테헤란로 123', '최우수업소(녹색등급)'],
                ['목욕장업', '스파렉스', '서울특별시 강남구 봉은사로 45', '우수'],
                ['목욕장업', '새간판탕', '서울특별시 강남구 도산대로 7', '일반관리대상'],
                ['이용업', '청수이발', '서울특별시 강남구 테헤란로 123', '최우수'],
            ], encoding='cp949')
            write_csv(tmp / 'sources.csv', ['file', 'area', 'source', 'year', 'url'], [
                ['gangnam.csv', '서울 강남구', "서울 강남구 공중위생서비스평가", '2025', 'https://example.go.kr/a'],
            ])
            write_csv(tmp / 'overrides.csv', ['name', 'address', 'bath_id'], [
                ['스파렉스', '서울특별시 강남구 봉은사로 45', '-'],
            ])
            out, review = tmp / 'h.sql', tmp / 'review.csv'
            code = match_hygiene.main(['--sources', str(tmp / 'sources.csv'), '--overrides', str(tmp / 'overrides.csv'),
                                       '--baths', str(tmp / 'baths.csv'), '--out', str(out), '--review', str(review)])
            self.assertEqual(code, 0)
            sql = out.read_text(encoding='utf-8')
            # 출처는 번호를 붙여 한 번만 적고, 목욕탕 줄에는 그 번호만 적어요.
            self.assertIn("(1, '서울 강남구 공중위생서비스평가', 'https://example.go.kr/a')", sql)
            self.assertIn("('PB-3220000-202-2001-00001', '최우수', 2025, 1)", sql)
            self.assertNotIn('PB-3220000-202-1995-00002', sql)
            self.assertNotIn('PB-3220000-202-1990-00003', sql)
            reasons = read_reasons(review)
            self.assertEqual(reasons, ['주소만 맞음(상호 변경?)'])

    def test_sql_lists_each_source_once(self):
        # 같은 출처를 쓰는 목욕탕은 같은 번호를 써요. SQL Editor 한도(약 1MB)를 넘지 않게 줄이려는 거예요.
        a = match_hygiene.Rating('우수', 2026, '가 공고', 'https://a.go.kr')
        b = match_hygiene.Rating('일반관리', 2024, "나 '공고'", '')
        sql = match_hygiene.to_sql({'PB-2': a, 'PB-1': a, 'PB-3': b})
        self.assertEqual(sql.count("'가 공고'"), 1)
        self.assertIn("(1, '가 공고', 'https://a.go.kr')", sql)
        self.assertIn("(2, '나 ''공고''', null)", sql)
        self.assertIn("('PB-1', '우수', 2026, 1)", sql)
        self.assertIn("('PB-2', '우수', 2026, 1)", sql)
        self.assertIn("('PB-3', '일반관리', 2024, 2)", sql)

    def test_fixed_grade_for_list_without_grade_column(self):
        # '최우수업소 명단'처럼 등급 칼럼이 없는 파일은 sources.csv의 grade를 써요.
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            write_csv(tmp / 'baths.csv', BATH_HEADERS, BATHS)
            write_csv(tmp / 'best.csv', ['업종', '업소명', '소재지(도로명)'], [
                ['목욕장업', '청수탕', '서울특별시 강남구 테헤란로 123 (역삼동)'],
            ])
            headers = ['file', 'area', 'source', 'year', 'url', 'grade']
            write_csv(tmp / 'sources.csv', headers, [['best.csv', '서울 강남구', '강남구 최우수업소', '2026', '', '최우수']])
            out, review = tmp / 'h.sql', tmp / 'review.csv'
            args = ['--sources', str(tmp / 'sources.csv'), '--overrides', str(tmp / 'none.csv'),
                    '--baths', str(tmp / 'baths.csv'), '--out', str(out), '--review', str(review)]
            self.assertEqual(match_hygiene.main(args), 0)
            sql = out.read_text(encoding='utf-8')
            self.assertIn("(1, '강남구 최우수업소', null)", sql)
            self.assertIn("('PB-3220000-202-2001-00001', '최우수', 2026, 1)", sql)

            write_csv(tmp / 'sources.csv', headers, [['best.csv', '서울 강남구', '강남구 최우수업소', '2026', '', '']])
            with self.assertRaises(SystemExit):  # 등급 칼럼도 grade도 없으면 멈춰요
                match_hygiene.main(args)


if __name__ == '__main__':
    unittest.main()
