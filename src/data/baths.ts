import raw from './baths.json';

// 행정안전부 목욕장업 인허가(공공데이터포털) 영업 중 5,765곳 + 에디터 조사 13곳
// baths 한 항목: [이름, 시도, 시군구, 업종 번호, 인허가 연도, 주소, 전화, 발한실(1/0), [가까운 역, 노선, 거리 m] | null]
export type Bath = [string, string, string, number, number, string, string, number, [string, string, number] | null];
export type Curated = {
  id: string; name: string; type: string; area: string; mood: string; min: number | null; price: string;
  hours: string; off: string; fac: string[]; note: string; addr: string; trust: string; date: string;
};

export const DATA = raw as unknown as { types: string[]; baths: Bath[]; curated: Curated[]; source: string };

export const HAY = DATA.baths.map((b) =>
  `${b[0]} ${b[1]} ${b[2]} ${DATA.types[b[3]]} ${b[5]} ${b[8] ? b[8][0] + ' ' + b[8][1] : ''}`.toLowerCase());
export const CUR_HAY = DATA.curated.map((c) => `${c.name} ${c.type} ${c.area} ${c.mood} ${c.addr} ${c.note}`.toLowerCase());
export const COUNT: Record<string, number> = {};
DATA.baths.forEach((b) => { COUNT[b[1]] = (COUNT[b[1]] || 0) + 1; });

export const YEAR = new Date().getFullYear();
export const walk = (st: [string, string, number] | null) => (st ? `${st[0]} 도보 약 ${Math.max(1, Math.round((st[2] * 1.25) / 67))}분` : '');
export const won = (n: number | null) => (n ? (n % 10000 === 0 ? `${n / 10000}만 원부터` : `${n.toLocaleString('ko-KR')}원부터`) : '요금 확인 중');
export const mapUrl = (q: string) => `https://map.naver.com/p/search/${encodeURIComponent(q)}`;

export const bathDetailHref = (source: 'public' | 'curated', place: number | string) => ({
  pathname: '/bath-detail' as const,
  params: { source, place: String(place) },
});
