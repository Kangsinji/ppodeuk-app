import openpyxl, json, re
wb=openpyxl.load_workbook('data/ONGI_facility_data_with_stations.xlsx')
SHORT={'경기도':'경기','경상남도':'경남','서울특별시':'서울','부산광역시':'부산','전남광주통합특별시':'전남광주','경상북도':'경북','전북특별자치도':'전북','강원특별자치도':'강원','충청남도':'충남','대구광역시':'대구','인천광역시':'인천','충청북도':'충북','울산광역시':'울산','제주특별자치도':'제주','대전광역시':'대전','세종특별자치시':'세종'}
TYPES=['동네 목욕탕','사우나','사우나·찜질방','헬스장 사우나','한증막','호텔 사우나']
ST=json.load(open('data/stations_by_id.json'))
rows=list(wb['전국 목욕탕'].iter_rows(min_row=2,values_only=True))
seen=set(); out=[]
for r in rows:
    addr=(r[11] or r[12] or '').strip()
    key=(r[1],addr)
    if key in seen: continue
    seen.add(key)
    out.append([r[1].strip(), SHORT[r[3]], r[4] or '', TYPES.index(r[5]), r[6], addr, r[13] or '', 1 if r[10]=='있음' else 0, ST.get(r[0])])
cw=wb['큐레이션 13곳']; ch=[c.value for c in cw[1]]
FAC=['노천탕','냉탕','온천수','건식·습식 사우나','불가마·한증막','소금방','아이스룸','수면·휴게','식당·스낵','세신','수영복 착용 구역']
cur=[]
for r in cw.iter_rows(min_row=2,values_only=True):
    d=dict(zip(ch,r))
    note=re.sub(r'\s*효능 문구는 앱에 쓰지 않음\.?','',d['규정·주의'] or '').strip()
    clean=lambda v: '' if v in (None,'미확인') else str(v)
    cur.append({'id':d['ID'],'name':d['시설명'],'type':d['유형'],'area':d['지역'],'mood':d['분위기 태그'] or '',
        'min':d['최저 입장가(원)'],'price':clean(d['대표 이용권·요금']),'hours':clean(d['영업시간']),'off':clean(d['휴무']),
        'fac':[f+(' (조건부)' if d[f]=='조건부' else '') for f in FAC if d[f] in ('있음','조건부')],
        'note':note,'addr':d['주소'] or '','trust':d['신뢰도'],'date':d['조사일'].strftime('%Y-%m-%d') if d['조사일'] else ''})
json.dump({'types':TYPES,'baths':out,'curated':cur,'source':'행정안전부 목욕장업 인허가(공공데이터포털)'},open('data/baths.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(out), len(cur))
