# Fase 10 — Fallo de extracción y expansión JPEG a PNG

DEC-103, 2026-12-07. Entrega EN_REVISION; fase10 EN_PROGRESO/fase9 EN_REVISION.
Agente principal Backend/QA secuenciales, sin revisión independiente.
RF12/13 parciales, HU08, RNF02/06/07/09/10, RB05/06.
Aprobación de fase pendiente.

## Reporte, autorización y límites de evidencia
- Propietario aclara que la foto aparece y falla **extraer campos**; «revisa»
  autoriza diagnóstico y corrección acotada con datos sintéticos.
- API099PID5920 y USB3443 presentes. Logoperativo existente muestra503 a
  2026-12-07T23:38:48.104Z/requestbdd503da…; no registra ruta/cuerpo/causa.
  Compatible con el reporte, pero NO prueba qué ocurrió con la foto concreta.
- No leer imagen/galería/cuenta, tokens ni EXIF del teléfono. No reconstruir
  datos reales ni presentar hipótesis como diagnóstico confirmado de esa foto.

## Defecto reproducido y corrección
- Entrada JPEG sintética2048×1536 válida: **2592241bytes**. La conversión
  anterior aPNG RGB genera **9178674bytes**, rechazados por límite interno5MiB.
  Puede fallar aunque el JPEG móvil y las dimensiones sean válidos.
- `.grayscale()` por sí solo sigue exportando PNG sRGB de trescanales conSharp;
  prueba exploratoria produjo6873786bytes. No basta para acotar el resultado.
- `backend/src/modules/receipts/ocr-image.ts`: salida explícita
  `.toColourspace('b-w').png()` en normalización y mejora del segundo intento.
  Resultado uncanal sin EXIF/ICC, mismas dimensiones; sin recortar documento,
  ampliar límites/tamaño/píxeles/timeout15s ni modificar importe/moneda/parser.
- `backend/tests/receipt-ocr.test.mjs`: prueba determinista de textura,
  fuente no modificada, ambosPNG deuncanal<=5MiB, dimensiones y metadatos.
- `backend/operations/verify-receipt-normalization.mjs`: flag sintético único,
  sin fotos/rutas delusuario/API/SQL; informes exclusivos y buffers limpiados.

## Comandos y resultados reales
1. Prueba dirigida antes del cambio:14/15PASS, falloOCR_INVALID_IMAGE.
2. `npm.cmd run build`, prueba dirigida15/15PASS2.284s,
   `npm.cmd run lint`, `npm.cmd run typecheck`:PASS.
3. `node operations/verify-receipt-photo-variants.mjs --confirm-synthetic-photo-variants`:
   **7/7OCRrealPASS**, [5375c734](phase-10-ocr-photo-variants-5375c734-b185-4788-9444-ebcb8e7fbb41.json).
4. `node operations/verify-receipt-layouts.mjs --confirm-synthetic-receipt-layouts`:
   **5/5OCRrealPASS**, [b2b78221](phase-10-ocr-layouts-b2b78221-baea-47d5-90f6-b827052324f9.json).
   Fixture antigua depreview sigue sincampos, no se oculta ni declara resuelta.
5. `node operations/verify-receipt-api.mjs --confirm-synthetic-receipt-api`:
   **4/4PASS**, [608a13c5](phase-10-receipt-api-608a13c5-e585-4f3d-8907-096a5c9a10be.json).
   APIinject/motorreales, autenticación/BD dobles; no HTTPS/Android/SQLreales.
6. `npm.cmd test`: **266/266PASS**,0fallos/omitidas,35.257s, buildPASS.
   Jobsh_252e279ef001bg1nw1W3OlG954completado.
7. Generadornuevo `node --check`PASS y
   `node operations/verify-receipt-normalization.mjs --confirm-synthetic-receipt-normalization`:
   [ed39791e](phase-10-receipt-normalization-ed39791e-372b-4d62-add3-a54424435bc7.json)
   PASS. Mismaentrada2592241, antiguoPNG9178674 frente auncanal
   normalizado3020520/mejorado3035358bytes. Ensayo deSharp, **no OCR** de ese ruido.
8. PostflightHTTPSestrictoCA/SNIlocalhost:live200/ready200/ocr401,
   CORSexactohttps://localhost y reverse3443presente. APIexistente sinreinicio
   ni extensión2h. Launcher099 iniciado21:52Z; comprobar vigencia si se retoma
   después de su plazo, sin asumir servicio permanente.

## Entrega y siguiente acción
- APK9a6d…281e instalado permanece intacto: no frontend/build/APK/instalación
  nuevos. El runner inicia hijo nuevo que importa distactualizado en siguiente
  envío; cambio de backend disponible sin reiniciar API.
- No dependencias/configuración/SQL/cuotas/consentimiento/logging nuevos,
  ni acceso a fotos/cuenta/finanzas, commit/push/PR o aprobaciónfase.
- Usuario reintenta **una vez** con foto ficticia/preview visible, comprobarOCR,
  consentimiento separado y extraer; informar si salen campos o mismoerror.
  Sin guardar gastos. No declarar resuelto su caso antes del retest.
- Si persiste, investigar otra causa con diagnóstico acotado. No elevar límites
  o desactivar controles para obtenerPASS. La precisión de reconocimiento es
  distinta del fallo de conversión corregido.
- Propuesta de commit: `fix(receipts): bound OCR PNG normalization to one channel`.
