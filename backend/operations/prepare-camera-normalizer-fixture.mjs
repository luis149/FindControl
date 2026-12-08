// Solo imagen interna para pruebas del decoder Android; ninguna foto del usuario.
import sharp from 'sharp';
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

if (process.argv.length !== 3 || process.argv[2] !== '--confirm-synthetic-camera-normalizer') throw Error('SYNTHETIC_CAMERA_FIXTURE_REQUIRED');
const directory = new URL('../../frontend/.tools/camera-normalizer-fixtures/', import.meta.url);
const target = new URL('camera-108mp.jpg', directory);
mkdirSync(directory, { recursive: true });
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="12000" height="9000"><rect width="100%" height="100%" fill="white"/><g font-family="Arial" font-size="320" fill="black"><text x="500" y="1000">COMERCIO: TIENDA ALFA</text><text x="500" y="1800">FECHA: 2026-12-07</text><text x="500" y="2600">TOTAL: USD 20.05</text></g></svg>';
const image = await sharp(Buffer.from(svg), { limitInputPixels: 200_000_000 }).jpeg({ quality: 90 }).toBuffer();
try {
  const hash = createHash('sha256').update(image).digest('hex');
  if (existsSync(target)) {
    if (createHash('sha256').update(readFileSync(target)).digest('hex') !== hash) throw Error('EXISTING_FIXTURE_DIFFERS');
  } else writeFileSync(target, image, { flag: 'wx' });
  console.log(JSON.stringify({ synthetic: true, width: 12000, height: 9000, bytes: image.length, sha256: hash }));
} finally { image.fill(0); }
