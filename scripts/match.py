import openpyxl, math, re, json, collections
ST='data/subway_stations_20260630.xlsx'
SRC='data/ONGI_facility_data_original.xlsx'
LINE={'경부선':'1호선','경인선':'1호선','경원선':'1호선','장항선':'1호선','일산선':'3호선','안산과천선':'4호선','진접선':'4호선',
 '분당선':'수인분당선','수인선':'수인분당선','의정부':'의정부경전철','에버라인':'용인경전철','인천국제공항선':'공항철도','김포도시철도':'김포골드라인',
 '서울 도시철도 9호선':'9호선','수도권  도시철도 9호선':'9호선','도시철도 7호선':'7호선','수도권 경량도시철도 신림선':'신림선','수도권 광역철도 8호선':'8호선',
 '부산 경량도시철도 4호선':'부산 4호선','광주도시철도 1호선':'광주 1호선'}
def norm(l):
    l=l.strip()
    if l in LINE: return LINE[l]
    m=re.match(r'(부산|대구|대전) 도시철도 (\d)호선',l)
    if m: return f'{m.group(1)} {m.group(2)}호선'
    m=re.match(r'인천지하철 (\d)호선',l)
    if m: return f'인천 {m.group(1)}호선'
    return l
def hav(a,b,c,d):
    R=6371000; p1,p2=math.radians(a),math.radians(c); dp=p2-p1; dl=math.radians(d-b)
    return 2*R*math.asin(math.sqrt(math.sin(dp/2)**2+math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2))
raw=list(openpyxl.load_workbook(ST,read_only=True).worksheets[0].iter_rows(min_row=2,values_only=True))
# cluster: same base name within 700m
st=[]
for r in raw:
    base=re.sub(r'\(.*?\)','',str(r[1])).strip()
    lat,lon=float(r[9]),float(r[10]); ln=norm(r[3])
    for s in st:
        if s['base']==base and hav(lat,lon,s['lat'],s['lon'])<700:
            if ln not in s['lines']: s['lines'].append(ln)
            break
    else:
        st.append({'base':base,'lat':lat,'lon':lon,'lines':[ln]})
def label(s):
    n=s['base'] if s['base'].endswith('역') else s['base']+'역'
    return n
def lines(s):
    ls=s['lines']
    pre=[l.split(' ')[0] for l in ls if re.match(r'(부산|대구|대전|인천|광주) \d호선',l)]
    if len(ls)>1 and all(re.fullmatch(r'\d호선',l) for l in ls):
        return '·'.join(l[0] for l in sorted(ls))+'호선'
    return ', '.join(ls)
print('stations',len(raw),'clusters',len(st))
wb=openpyxl.load_workbook(SRC)
ws=wb['전국 목욕탕']
hdr=[c.value for c in ws[1]]; ci=hdr.index('가까운 지하철역')+1; la=hdr.index('위도')+1; lo=hdr.index('경도')+1
res={}; stats=collections.Counter()
for row in range(2,ws.max_row+1):
    lat=ws.cell(row,la).value; lon=ws.cell(row,lo).value
    if lat is None or lon is None: stats['좌표 없음']+=1; continue
    best=None
    for s in st:
        if abs(s['lat']-lat)>0.02 or abs(s['lon']-lon)>0.025: continue
        d=hav(lat,lon,s['lat'],s['lon'])
        if best is None or d<best[0]: best=(d,s)
    if not best or best[0]>1000: stats['1km 안에 역 없음']+=1; continue
    d,s=best; walk=max(1,round(d*1.25/67))
    txt=f'{label(s)} ({lines(s)}) 도보 약 {walk}분 · {int(round(d,-1))}m'
    ws.cell(row,ci).value=txt; stats['매칭']+=1
    res[ws.cell(row,1).value]=[label(s),lines(s),int(round(d))]
print(stats)
cw=wb['작성 기준']
cw.append(['가까운 지하철역','국가철도공단 전국도시철도역사정보(데이터기준 2026-06-30)의 역 좌표와 목욕탕 좌표의 직선거리로 가장 가까운 역을 찾음. 1km 안에 역이 없으면 빈칸. 도보 시간 = 직선거리 × 1.25 ÷ 분당 67m(어림값). 같은 이름의 역은 700m 안이면 하나로 묶고 노선을 함께 표기. 매칭일 2026-12-07'])
wb.save('data/ONGI_facility_data_with_stations.xlsx')
json.dump(res,open('data/stations_by_id.json','w'),ensure_ascii=False)
