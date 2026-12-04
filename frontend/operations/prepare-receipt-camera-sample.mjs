// Fixture PNG sintético, sin dependencias, scripts PowerShell o datos reales.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

if (process.argv.length !== 2) throw Error('NO_ARGUMENTS_REQUIRED');
const width = 720, height = 960;
const pixels = Buffer.alloc(width * height * 3, 255);
const glyphs = {
  A: ['01110','10001','10001','11111','10001','10001','10001'],
  B: ['11110','10001','10001','11110','10001','10001','11110'],
  C: ['01111','10000','10000','10000','10000','10000','01111'],
  D: ['11110','10001','10001','10001','10001','10001','11110'],
  E: ['11111','10000','10000','11110','10000','10000','11111'],
  F: ['11111','10000','10000','11110','10000','10000','10000'],
  G: ['01111','10000','10000','10111','10001','10001','01111'],
  H: ['10001','10001','10001','11111','10001','10001','10001'],
  I: ['11111','00100','00100','00100','00100','00100','11111'],
  J: ['00111','00010','00010','00010','10010','10010','01100'],
  L: ['10000','10000','10000','10000','10000','10000','11111'],
  M: ['10001','11011','10101','10101','10001','10001','10001'],
  N: ['10001','11001','11001','10101','10011','10011','10001'],
  O: ['01110','10001','10001','10001','10001','10001','01110'],
  P: ['11110','10001','10001','11110','10000','10000','10000'],
  R: ['11110','10001','10001','11110','10100','10010','10001'],
  S: ['01111','10000','10000','01110','00001','00001','11110'],
  T: ['11111','00100','00100','00100','00100','00100','00100'],
  U: ['10001','10001','10001','10001','10001','10001','01110'],
  V: ['10001','10001','10001','10001','10001','01010','00100'],
  Z: ['11111','00001','00010','00100','01000','10000','11111'],
  '0': ['01110','10001','10011','10101','11001','10001','01110'],
  '1': ['00100','01100','00100','00100','00100','00100','01110'],
  '2': ['01110','10001','00001','00010','00100','01000','11111'],
  '4': ['00010','00110','01010','10010','11111','00010','00010'],
  '5': ['11111','10000','10000','11110','00001','00001','11110'],
  '6': ['01110','10000','10000','11110','10001','10001','01110'],
  '.': ['00000','00000','00000','00000','00000','00110','00110'],
  '-': ['00000','00000','00000','11111','00000','00000','00000'],
  ':': ['00000','00100','00100','00000','00100','00100','00000'],
};
function black(x, y) {
  if (x < 0 || y < 0 || x >= width || y >= height) throw Error('FIXTURE_PIXEL_OUTSIDE_IMAGE');
  const index = (y * width + x) * 3;
  pixels[index] = pixels[index + 1] = pixels[index + 2] = 0;
}
function text(value, x, y, scale) {
  for (const char of value) {
    if (char !== ' ' && !glyphs[char]) throw Error('FIXTURE_UNKNOWN_GLYPH');
    const glyph = glyphs[char];
    for (let row = 0; row < 7; row++) for (let col = 0; col < 5; col++) {
      if (glyph?.[row][col] === '1') {
        for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) black(x + col * scale + dx, y + row * scale + dy);
      }
    }
    x += 6 * scale;
  }
}
for (let x = 24; x <= 695; x++) { black(x, 24); black(x, 935); }
for (let y = 24; y <= 935; y++) { black(24, y); black(695, y); }
text('COMPROBANTE FICTICIO', 48, 70, 5);
text('SIN VALIDEZ - SOLO PRUEBAS', 48, 150, 3);
text('TIENDA DE EJEMPLO', 48, 250, 4);
text('FECHA: 2026-12-04', 48, 325, 4);
text('MATERIAL DE ESTUDIO', 48, 440, 4);
text('USD 20.05', 48, 510, 4);
text('TOTAL: USD 20.05', 48, 650, 5);
text('NO REGISTRAR UN GASTO', 48, 800, 4);
const raw = Buffer.alloc((width * 3 + 1) * height);
for (let y = 0; y < height; y++) pixels.copy(raw, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3);
function chunk(type, data) {
  const name = Buffer.from(type, 'ascii'), content = Buffer.concat([name, data]);
  let crc = 0xffffffff;
  for (const byte of content) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  const result = Buffer.alloc(12 + data.length);
  result.writeUInt32BE(data.length, 0); content.copy(result, 4); result.writeUInt32BE((crc ^ 0xffffffff) >>> 0, result.length - 4);
  return result;
}
const header = Buffer.alloc(13);
header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = 2;
const png = Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', header),
  chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
const directory = new URL('../tests/fixtures/', import.meta.url);
mkdirSync(directory, { recursive: true });
writeFileSync(new URL('receipt-camera-synthetic.png', directory), png, { flag: 'wx' });
console.log(JSON.stringify({ file: fileURLToPath(new URL('receipt-camera-synthetic.png', directory)),
  width, height, bytes: png.length, sha256: createHash('sha256').update(png).digest('hex'), synthetic_only: true }));
