# Fase 10 — Importes y segundo intento de fotos

DEC-100, 2026-12-07. Estado de entrega EN_REVISION; fase10 EN_PROGRESO,
fase9 EN_REVISION. Responsable: agente principal Backend/QA secuenciales;
sin revisor independiente. Aprobación de fase pendiente.
RF12/RF13 parciales, HU08, RNF02/03/06/07/10, RB05/06/08.

## Reporte humano y autorización
- Usuario confirma archivo guardado: comercio/fecha/total reconocidos, hora
  manual, revisión NO GUARDADO y cancelación/retirada correctas.
  Es declaración humana; no nueva prueba automatizada ni UAT general.
- Foto de Word con TIENDA ALFA/2026-12-07/USD20.05 aparece en preview;
  extracción vacía o parcial, finalmente comercio/fecha sin total.
- «Cambia, quiero que pueda reconocerlos sin probemas» autoriza investigar y
  corregir OCR con imágenes ficticias. No autoriza datos reales, proveedor externo,
  costes, guardado financiero ni publicación.
- No se leyó ni conservó la foto del usuario: causa exacta de ESA imagen aún
  desconocida. No atribuirle automáticamente desenfoque, moiré ni fallo de parser.

## Cambios y límites
- `backend/src/modules/receipts/ocr-values.ts`: normalizar solo espacios alrededor
  del separador decimal; admitir USD con símbolo dólar y USD/valor numérico
  completo en líneas contiguas. Sin cambiar dígitos, completar decimales,
  aceptar miles, deducir USD desde `$` ni escoger entre importes contradictorios.
- `backend/src/modules/receipts/ocr-image.ts` y
  `backend/operations/local-ocr-child.mjs`: segundo intento SPARSE usa
  gris/normalise/sharpen sigma1; solo si faltan campos, máximo dos lecturas
  dentro del mismo timeout15s/hijo. PNG acotado, dimensiones sin ampliar,
  metadatos retirados y buffers liberados.
- Se mantiene combinación conservadora de lecturas: datos contradictorios o
  un total etiquetado inválido pueden dejar null. La observación inicial de
  posible anulación NO se resuelve ignorando lecturas: se corrigen formatos
  válidos y se conserva defensa ante ambigüedad.
- Sin dependencias, API/contratos, frontend, APK, límites de entrada ni SQL nuevos.

## Comandos y resultados reales
1. `node --test tests/receipt-ocr.test.mjs` antes:12/13PASS, fallo reproducido
   en `USD 20 . 05` (null en lugar de20.05).
2. Primer `npm run build` bloqueado por política de npm.ps1. No se cambió
   política ni usó bypass; se ejecutó el comando Windows `npm.cmd`.
3. `npm.cmd run build`, pruebas dirigidas14/14PASS, `npm.cmd run lint`,
   `npm.cmd run typecheck`, `node --check operations/local-ocr-child.mjs`:PASS.
4. `node operations/verify-receipt-photo-variants.mjs --confirm-synthetic-photo-variants`:
   **7/7PASS**, [informe25823cff](phase-10-ocr-photo-variants-25823cff-9116-4edc-9870-dd39c45c9614.json).
   Tres líneas tipoWord, espacios decimales, USD$, moneda en siguiente línea,
   menor contraste+blur+inclinación+JPEG55 y negativos totalcontradictorio/sindecimal.
   Variantes generadas, NO fotos reales ni reproducción exacta del teléfono.
5. `node operations/verify-receipt-layouts.mjs --confirm-synthetic-receipt-layouts`:
   **5/5PASS**, [informe180a3259](phase-10-ocr-layouts-180a3259-e8ff-4d93-aba0-9dcd2332ff01.json).
   Fixturepreviewantigua sigue sincampos; no se oculta.
6. `node operations/verify-local-ocr.mjs --confirm-synthetic-local-ocr`: **4/4PASS**,
   [informecf31788d](phase-10-local-ocr-cf31788d-f663-4fe1-9508-0eeb9eeeb680.json).
7. `node operations/verify-receipt-api.mjs --confirm-synthetic-receipt-api`: **4/4PASS**,
   [informe98ad755b](phase-10-receipt-api-98ad755b-912f-4ca4-abaa-8442ae411776.json).
   Motorreal/APIinject, auth y BD dobles; sin socket/SQL/Android.
8. `npm.cmd test`: **265/265PASS**,0fallos/omitidas,26.518s; buildPASS.
9. `node --check backend/operations/verify-receipt-photo-variants.mjs` desde raíz:
   PASS. `git diff --check`:PASS, avisos CRLF preexistentes.

## Disponibilidad y siguiente paso
- API099 PID5920 existente, sin reinicio ni extensión del temporizador2h.
  HTTPS con CA/SNIlocalhost/rejectUnauthorizedtrue:live200/ready200/ocr401,
  CORS exacto https://localhost; reverseUSB3443 presente.
- El runner lanza un hijo nuevo por extracción, que importa dist actualizado:
  cambios disponibles para siguiente envío sin reinstalar APK ni reiniciar API.
- Humano debe repetir foto ficticia enfocada→preview→consentir envío→extraer,
  informar comercio/fecha/total o mensaje. Hora/categoría manuales.
  No guardar gasto. No declarar cámara resuelta antes de retest humano.
- No precisión universal garantizada, prueba real de foto nueva ni aprobación
  de fase; no commits/push/PR. Propuesta:
  `fix(receipts): handle spaced totals and enhance OCR retry`.
