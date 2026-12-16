// Draws the app icon (three rounded squares: red, yellow, green on dark) as PNGs.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};
function inRound(x, y, x0, y0, s, r) {
  if (x < x0 || y < y0 || x >= x0 + s || y >= y0 + s) return false;
  const cx = Math.min(Math.max(x, x0 + r), x0 + s - r), cy = Math.min(Math.max(y, y0 + r), y0 + s - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}
function icon(size, maskable) {
  const bg = [11, 11, 15], cols = [[239, 90, 90], [242, 201, 76], [60, 207, 116]];
  const scale = maskable ? 0.62 : 0.8;
  const sq = Math.round((size * scale) / 3.4), gap = Math.round(sq * 0.2), total = sq * 3 + gap * 2;
  const x0 = Math.round((size - total) / 2), y0 = Math.round((size - sq) / 2), rad = sq * 0.22;
  const rowLen = size * 4 + 1, raw = Buffer.alloc(rowLen * size);
  const corner = maskable ? 0 : size * 0.22;
  for (let y = 0; y < size; y++) {
    raw[y * rowLen] = 0;
    for (let x = 0; x < size; x++) {
      let px = [0, 0, 0, 0];
      if (inRound(x, y, 0, 0, size, corner || 0.0001)) px = [...bg, 255];
      for (let i = 0; i < 3; i++) if (inRound(x, y, x0 + i * (sq + gap), y0, sq, rad)) px = [...cols[i], 255];
      raw.set(px, y * rowLen + 1 + x * 4);
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
writeFileSync('public/icon-192.png', icon(192, false));
writeFileSync('public/icon-512.png', icon(512, false));
writeFileSync('public/icon-maskable-512.png', icon(512, true));
writeFileSync('public/apple-touch-icon.png', icon(180, true));
console.log('icons written');
