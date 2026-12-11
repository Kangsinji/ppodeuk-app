import { readFile, writeFile } from 'node:fs/promises';

// Kakao responses are for live checks only. Never persist coordinates or emit backfill SQL.
const provinces = new Map(Object.entries({
  서울: '서울특별시', 부산: '부산광역시', 대구: '대구광역시', 인천: '인천광역시',
  광주: '광주광역시', 대전: '대전광역시', 울산: '울산광역시', 세종: '세종특별자치시',
  경기: '경기도', 강원: '강원특별자치도', 강원도: '강원특별자치도',
  충북: '충청북도', 충남: '충청남도', 전북: '전북특별자치도', 전라북도: '전북특별자치도',
  전남: '전라남도', 경북: '경상북도', 경남: '경상남도', 제주: '제주특별자치도',
  제주도: '제주특별자치도',
}));
const provinceNames = new Set(provinces.values());
const clean = (value) => value.normalize('NFKC').replace(/[‐‑‒–−]/g, '-').replace(/\s+/g, ' ').trim();
const [input, mode, ...args] = process.argv.slice(2);
if (!input || !['--audit', '--lookup'].includes(mode) || args.length !== (mode === '--audit' ? 2 : 1)) {
  throw new Error('Usage: node scripts/geocode-baths.mjs input.json --audit previous.sql report.json | node scripts/geocode-baths.mjs report.json --lookup source:id');
}

function addressParts(raw) {
  const normalized = clean(raw).replace(/\s*-\s*/g, '-');
  const [first, ...rest] = normalized.split(' ');
  const province = provinces.get(first) ?? first;
  if (!provinceNames.has(province)) return null;
  const body = rest.join(' ');
  const district = '((?:[가-힣]+[시군구] ){1,3})';
  const locality = '((?:[가-힣0-9]+(?:읍|면|동|리|가) )*)';
  const number = '(산?\\s*\\d+(?:-\\d+)?)(?=$|[ ,(]|번지(?:$|[ ,(]))';
  const road = body.match(new RegExp('^' + district + locality + '([가-힣0-9]+(?:대로|로|길)) ' + number));
  if (road && !road[4].startsWith('산')) {
    return { query: [province, road[1].trim(), road[2].trim(), road[3], road[4]].filter(Boolean).join(' '),
      key: ['road', province, road[1].trim(), road[3], road[4]].join('|') };
  }
  const parcel = body.match(new RegExp('^' + district + locality + number));
  if (!parcel?.[2]) return null;
  const plot = parcel[3].replace(/\s/g, '').replace(/-0$/, '');
  return { query: [province, parcel[1].trim(), parcel[2].trim(), plot].join(' '),
    key: ['parcel', province, parcel[1].trim(), parcel[2].trim(), plot].join('|') };
}

const data = JSON.parse((await readFile(input, 'utf8')).replace(/^\uFEFF/, ''));
const rows = mode === '--audit' ? data : data?.pending;
if (!Array.isArray(rows) || rows.some((row) => !row || !['public', 'curated'].includes(row.source)
  || typeof row.id !== 'string' || !row.id.trim() || typeof row.address !== 'string' || !row.address.trim()
  || ['name', 'db_address', 'road_address', 'lot_address'].some((field) => row[field] != null && typeof row[field] !== 'string'))) {
  throw new Error('Input must contain valid source, id, address and optional name/address columns.');
}
const rowKey = (row) => row.source + ':' + row.id;
const byId = new Map(rows.map((row) => [rowKey(row), row]));
if (byId.size !== rows.length) throw new Error('Duplicate facility IDs in input.');
const addresses = (row) => [...new Set([row.address, row.db_address, row.road_address, row.lot_address].filter(Boolean))];
const inKorea = (lat, lon) => lat >= 32.8 && lat <= 39 && lon >= 124 && lon <= 132.5;
const literal = (value) => "'" + value.replaceAll("'", "''") + "'";

if (mode === '--audit') {
  const [previous, reportPath] = args;
  const sql = (await readFile(previous, 'utf8')).replaceAll('\r\n', '\n');
  const blocks = sql.trim().split(/\n\s*\n/);
  if (blocks.shift() !== 'begin;' || blocks.pop() !== 'commit;') throw new Error('Unexpected legacy SQL transaction.');
  const counts = { public: { input: 0, matched: 0, pending: 0 }, curated: { input: 0, matched: 0, pending: 0 } };
  const matched = new Set();
  for (const block of blocks) {
    const parts = block.match(/^update public\.(baths|curated_baths) set latitude = ([\d.]+), longitude = ([\d.]+)\nwhere id = '((?:[^']|'')+)' and /);
    if (!parts || !inKorea(Number(parts[2]), Number(parts[3]))) throw new Error('Unexpected SQL or coordinate bounds.');
    const source = parts[1] === 'baths' ? 'public' : 'curated';
    const id = parts[4].replaceAll("''", "'");
    const key = source + ':' + id;
    const row = byId.get(key);
    const valid = row && addresses(row).some((raw) => {
      const address = literal(raw);
      const guard = source === 'public' ? '(address = ' + address + ' or road_address = ' + address + ')' : 'address = ' + address;
      return block === parts[0] + guard + '\n  and (latitude is null or longitude is null or (latitude = 0 and longitude = 0));';
    });
    if (!valid || matched.has(key)) throw new Error('Unexpected address, ID, duplicate or update guard.');
    matched.add(key);
    counts[source].matched++;
  }
  const pending = rows.filter((row) => {
    counts[row.source].input++;
    if (matched.has(rowKey(row))) return false;
    counts[row.source].pending++;
    return true;
  }).sort((a, b) => Number(b.source === 'curated') - Number(a.source === 'curated')).map((row) => {
    const queries = [...new Set(addresses(row).map((address) => addressParts(address)?.query).filter(Boolean))];
    return { ...row, name: row.name ?? null, queries,
      reason: queries.length === 0 ? 'unrecognized_address' : 'legacy_match_failed_needs_review' };
  });
  await writeFile(reportPath, JSON.stringify({ counts, previousMatches: [...matched], pending }, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(counts));
} else {
  const row = byId.get(args[0]);
  const key = process.env.KAKAO_LOCAL_REST_API_KEY?.trim();
  if (!row || !key) throw new Error('Known source:id and KAKAO_LOCAL_REST_API_KEY required.');
  const raw = addresses(row);
  const parsed = raw.map(addressParts).filter(Boolean);
  const keys = new Set(parsed.map((address) => address.key));
  if (!keys.size) {
    console.log('unrecognized_address');
    process.exit(0);
  }
  async function search(endpoint, query, options = {}) {
    const url = new URL('https://dapi.kakao.com/v2/local/search/' + endpoint + '.json');
    url.search = new URLSearchParams({ query, ...options });
    const response = await fetch(url, {
      headers: { Authorization: 'KakaoAK ' + key }, signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error('Kakao Local HTTP ' + response.status);
    return response.json();
  }
  const matches = new Set();
  let sawResults = false;
  let incomplete = false;
  let invalidCoordinates = false;
  function check(result, getMatches) {
    incomplete ||= result.meta?.is_end !== true;
    sawResults ||= result.documents.length > 0;
    for (const doc of result.documents) {
      for (const candidate of getMatches(doc)) {
        if (!candidate || !keys.has(addressParts(candidate.address_name)?.key)) continue;
        const lat = Number(candidate.y);
        const lon = Number(candidate.x);
        if (inKorea(lat, lon)) matches.add(lat + ',' + lon);
        else invalidCoordinates = true;
      }
    }
  }
  for (const query of new Set([...raw, ...parsed.map((address) => address.query)])) {
    check(await search('address', query, { analyze_type: 'exact' }), (doc) => {
      // Kakao may give slightly different coordinates for the parcel and the building.
      // Use the coordinate of the address type that the facility record matches.
      return [doc.road_address, doc.address];
    });
  }
  if (!matches.size && row.source === 'curated' && row.name?.trim()) {
    for (const query of new Set(parsed.map((address) => address.query))) {
      check(await search('keyword', clean(row.name) + ' ' + query), (doc) => {
        if (clean(doc.place_name).toLowerCase() !== clean(row.name).toLowerCase()) return [];
        return [doc.road_address_name, doc.address_name].filter(Boolean).map((address_name) => ({
          address_name, x: doc.x, y: doc.y,
        }));
      });
    }
  }
  const reason = incomplete ? 'incomplete_results' : matches.size > 1 ? 'conflicting_coordinates'
    : invalidCoordinates ? 'invalid_coordinates' : matches.size === 1 ? 'unique_match'
      : sawResults ? 'address_or_name_mismatch' : 'no_results';
  console.log(reason);
}
