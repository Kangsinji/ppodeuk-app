const mintCover = require('@/assets/mascot/home-place-mint.png');
const pinkCover = require('@/assets/mascot/home-place-pink.png');

export const covers = [mintCover, pinkCover, mintCover] as const;

export function exploreCategory(category: string | null) {
  if (!category) return null;
  if (/온천|스파/.test(category)) return '온천·스파';
  if (category.includes('목욕탕')) return '대중목욕탕';
  return /사우나|찜질/.test(category) ? '사우나' : null;
}
