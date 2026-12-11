import { readFile, writeFile } from 'node:fs/promises';

const [input, output] = process.argv.slice(2);
const key = process.env.KAKAO_LOCAL_REST_API_KEY?.trim();
if (!input || !output || !key) {
  throw new Error('Usage: node scripts/geocode-baths.mjs input.json output.sql (requires KAKAO_LOCAL_REST_API_KEY)');
}

const tables = new Map([['public', 'public.baths'], ['curated', 'public.curated_baths']]);
const rows = JSON.parse(await readFile(input, 'utf8'));
if (!Array.isArray(rows) || rows.some((row) => !row || !tables.has(row.source)
  || typeof row.id !== 'string' || !row.id.trim()
  || typeof row.address !== 'string' || !row.address.trim())) {
  throw new Error('Input must be an array of { source: "public" | "curated", id, address }.');
}

const literal = (value) => "'" + value.replaceAll("'", "''") + "'";
const addressKey = (value) => value.replace(/\s+/g, ' ').trim();
const queries = [];
for (const { source, id, address } of rows) {
  const url = new URL('https://dapi.kakao.com/v2/local/search/address.json');
  url.searchParams.set('query', address);
  url.searchParams.set('analyze_type', 'exact');
  const response = await fetch(url, {
    headers: { Authorization: `KakaoAK ${key}` },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Kakao Local returned HTTP ${response.status} for ${id}.`);
  const result = await response.json();
  const points = new Map();
  for (const doc of result.documents ?? []) {
    for (const match of [doc.road_address, doc.address]) {
      if (!match || addressKey(match.address_name) !== addressKey(address)) continue;
      const latitude = Number(match.y);
      const longitude = Number(match.x);
      if (!(latitude >= 32.8 && latitude <= 39 && longitude >= 124 && longitude <= 132.5)) continue;
      points.set(`${latitude},${longitude}`, { latitude, longitude });
    }
  }
  if (points.size !== 1 || result.meta?.is_end === false) {
    console.error(`Skipped ${id}: no unique exact address match.`);
    continue;
  }
  const [{ latitude, longitude }] = points.values();
  const sameAddress = source === 'public'
    ? `(address = ${literal(address)} or road_address = ${literal(address)})`
    : `address = ${literal(address)}`;
  queries.push(`update ${tables.get(source)} set latitude = ${latitude}, longitude = ${longitude}
where id = ${literal(id)} and ${sameAddress}
  and (latitude is null or longitude is null or (latitude = 0 and longitude = 0));`);
}

await writeFile(output, ['begin;', ...queries, 'commit;', ''].join('\n\n'), { flag: 'wx' });
console.log(`Generated ${queries.length} coordinate updates. Review the SQL before running it.`);
