// No se ejecuta al importar; una imagen sintética, una llamada, sin API/SQL/APK.
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { loadConfig } from '../dist/config.js';
import { openAiBudget } from '../dist/modules/assistant/budget.js';
import { createGeminiReceiptOcr, prepareGeminiReceiptImage } from '../dist/modules/receipts/gemini-engine.js';
import { resolve } from 'node:path';

export function requireGeminiOcrTrial(args) {
  if (args.length !== 1 || args[0] !== '--confirm-one-synthetic-image-to-google-with-quota') {
    throw Error('EXPLICIT_GOOGLE_IMAGE_AND_QUOTA_PERMISSION_REQUIRED');
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let engine, image;
  try {
    requireGeminiOcrTrial(process.argv.slice(2));
    const config = loadConfig(process.env);
    if (config.receiptOcr !== 'gemini' || !config.receiptGemini) throw Error('OCR_GEMINI_NOT_CONFIGURED');
    const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="600">
      <rect width="1000" height="600" fill="white"/>
      <g font-family="sans-serif" font-size="40" fill="black">
      <text x="50" y="100">FACTURA FICTICIA - PRUEBA</text>
      <text x="50" y="200">COMERCIO: TIENDA SINTETICA</text>
      <text x="50" y="300">FECHA: 2026-12-08</text>
      <text x="50" y="400">MONEDA: USD</text>
      <text x="50" y="500">TOTAL: 20.05 USD</text></g></svg>`);
    image = await sharp(svg).png().toBuffer();
    // Mismo contador que runtime OCR, nunca el contador del chat ni sesiones anteriores.
    const budget = await openAiBudget(resolve('storage/receipt-gemini-budget'), config.receiptGemini.dailyLimit);
    try { engine = createGeminiReceiptOcr(config.receiptGemini, budget, { prepare: prepareGeminiReceiptImage }); }
    catch (error) { await budget.close(); throw error; }
    const result = await engine.extract(image, new AbortController().signal);
    console.log(JSON.stringify({ provider: 'google-gemini', synthetic_image: true, requests: 1,
      output_valid: true, expected_total_matches: result.candidates.total === '20.05',
      expected_date_matches: result.candidates.date === '2026-12-08', saved: false }));
    if (result.candidates.total !== '20.05' || result.candidates.date !== '2026-12-08') process.exitCode = 1;
  } catch {
    console.error('GEMINI_OCR_TRIAL_FAILED_OR_NOT_AUTHORIZED: revisa permiso, configuración, cuota y modelo. No se reintenta.');
    process.exitCode = 1;
  } finally { image?.fill(0); await engine?.close(); }
}
