export function prepareReviewPhoto(base64: string): Uint8Array<ArrayBuffer> {
  const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
  if (bytes.length > 5 * 1024 * 1024) throw new Error('5MB 이하의 사진을 선택해 주세요.');
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('사진을 JPEG로 읽지 못했어요.');

  // Strip metadata segments before the first JPEG scan, keeping color profiles.
  const clean = new Uint8Array(bytes.length);
  clean.set(bytes.subarray(0, 2));
  let written = 2;
  let offset = 2;
  while (offset + 3 < bytes.length && bytes[offset] === 0xff) {
    const start = offset++;
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === 0xda) {
      clean.set(bytes.subarray(start), written);
      return clean.slice(0, written + bytes.length - start);
    }
    const length = (bytes[offset] << 8) | bytes[offset + 1];
    const end = offset + length;
    if (length < 2 || end > bytes.length) break;
    if (marker !== 0xe1 && marker !== 0xed && marker !== 0xfe) {
      clean.set(bytes.subarray(start, end), written);
      written += end - start;
    }
    offset = end;
  }
  throw new Error('사진 파일을 읽지 못했어요. 다른 사진을 선택해 주세요.');
}
