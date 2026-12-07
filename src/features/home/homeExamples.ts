export const covers = [
  { tile: '#BFE9DD', character: 'mint' },
  { tile: '#FCD9EA', character: 'pink' },
  { tile: '#FFF0B8', character: 'yellow' },
] as const;

export function exploreCategory(category: string | null) {
  if (!category) return null;
  if (/온천|스파/.test(category)) return '온천·스파';
  if (category.includes('목욕탕')) return '대중목욕탕';
  return /사우나|찜질/.test(category) ? '사우나' : null;
}
