# Fase 10 — Campos vacíos en revisión física: diagnóstico y mejora acotada

DEC-097, 2026-12-04. RF12/RF13 parciales/HU08, RNF02/03/06/07/10, RB05/06/08.
Entrega EN_REVISION; fase10 EN_PROGRESO/fase9 EN_REVISION. Agente principal en
roles Backend/QA/Seguridad secuenciales, sin revisor independiente. Revisión
humana/aprobación de entrega pendientes, sin commit/PR/push.

## Reporte humano y alcance autorizado
- Tras APKd1c9eb18 instalado, humano recibe «OCR completado sin campos
  reconocibles» usando la imagen ficticia previamente copiada a Descargas.
  Luego informa resultado vacío al fotografiar un papel parecido a factura,
  no el ejemplo exacto. No se accedió a esa foto ni se conoce su texto.
- Propietario «hazlo» autoriza diagnóstico/corrección propuesta: reproducir con
  datos ficticios, separar lectura de texto de interpretación, no inventar
  campos ni crear gastos. No permiso para documentos personales/proveedores.
- Se confirma error de alcance anterior: cámara/preview positiva y OCR de
  imágenes limpias no acreditan OCR útil sobre fotografías variadas.

## Evidencia reproducida
- Fixture original `frontend/tests/fixtures/receipt-camera-synthetic.png`:
  resultado vacío reproducido en backend antes y después de la mejora.
  [Ensayo de formatos](phase-10-ocr-layouts-dcc795b5-d3b7-4a95-93b2-0a78f8e8c1b9.json).
- [Diagnóstico separado de fixture fija](phase-10-ocr-fixed-diagnostic-1e83d38b-3f8c-4a1a-9331-d9320422532a.json)
  con motor real: modos6/3/11 generan156/158/159caracteres respectivamente,
  confianza82/85/83 y cero candidatos. **Sí se reconoce texto**, pero no campos
  válidos. No es correcto concluir que «no lee nada» solo por null.
  No se guardó texto OCR crudo ni se extrapola confianza a exactitud.
  La explicación inicial de tipografía pixelada era hipótesis, no causa única
  demostrada. No se dispone del contenido OCR para identificar cada sustitución.
- Nuevas pruebas de parser antes del cambio:9/11PASS,2fallos. Reproducen
  rechazo de formato sin dos puntos/fecha con hora y valor en siguiente línea,
  aun cuando el texto ya era correcto: limitación demostrada de interpretación.

## Cambios
- `backend/src/modules/receipts/ocr-values.ts`: acepta separador `:`/`=`/
  espacio y valor en siguiente línea; aliases RAZON SOCIAL/NOMBRE COMERCIAL,
  FECHA DE EMISION/FECHA EMISION, VALOR TOTAL. Fechas con barras/guiones y año
  de cuatro dígitos; hora24h opcional no se autocompleta en movimiento.
- Importes exactos, coma/punto decimal, USD pegado o separado; `$`/importe sin
  moneda solo cuando documento declara MONEDA USD/CURRENCY USD. `$` aislado
  sigue ambiguo; declaración de moneda contradictoria deja total null.
  Separadores de miles/dos años/cifrasconfusas no se adivinan.
- No inferir comercio por primera línea ni categoría, no confundir
  subtotal/IVA/saldo/vencimiento con total/fecha. Valores distintos o inválidos
  permanecen null y requieren humano; transferencia sigue NOT_A_RECEIPT.
- `backend/operations/local-ocr-child.mjs`: segmentación AUTO en vez de
  SINGLE_BLOCK; si faltan campos, una segunda segmentación SPARSE_TEXT usando
  mismo worker/hijo. Se parsean ambas lecturas juntas: contradicciones→null.
  Máximo dos lecturas, mismo timeoutglobal15s/cancelación/concurrencia/límites,
  sin descargas ni dependencias ni aumento de píxeles/bytes.
- Contrato interno hijo/runner y API sin campos nuevos; texto crudo/confianza
  no salen de API. Sin cambios al APK/frontend. La salida sigue saved:false.
- `verify-receipt-layouts.mjs`: cinco fixtures internas (con comparación exacta),
  sin SQL/API/cuentas/rutas del usuario. Inclinación2grados/desenfoque0.5/
  JPEG65 son simulación, **no foto ni ruido de cámara real**.
- `diagnose-receipt-fixture.mjs`: flag y preloadoffline obligatorios, una
  fixture fija sintética; solo conteos/confianza/candidatos, no texto crudo.

## Comandos y resultados
- `npm run build`; `node --test tests/receipt-ocr.test.mjs`:11/11PASS después
  del cambio. `npm run lint`PASS.
- `node operations/verify-receipt-layouts.mjs --confirm-synthetic-receipt-layouts`:
  **5/5PASS**, informe dcc795b5: sin dos puntos, valores separados,
  inclinación/desenfoque, moneda ambigua y totales en conflicto.
  El informe también conserva fixture vieja con todos los campos null:
  **esa limitación NO está resuelta**.
- Diagnóstico fijo:
  `node --require <ruta-local-absoluta>/operations/local-ocr-offline.cjs operations/diagnose-receipt-fixture.mjs --confirm-fixed-synthetic-fixture`.
  Informe1e83d38b completed,3modos; luego se amplió el diagnóstico con
  booleans de tokens sintéticos, syntaxcheckPASS, sin repetirlo aún.
- `npm run test:ocr:local`:**4/4PASS**, regresión motor real
  [d99856c6](phase-10-local-ocr-d99856c6-9afa-485f-9a2c-debddcf3e4cd.json).
- `npm test`:**262/262PASS**,31.248s; build/lint/typecheck y syntax de dos
  scripts nuevosPASS. No nueva validación Android/frontend (sin cambios).
- `npm run test:ocr:api`:**4/4PASS**, Fastify+motor reales/authBDdobles,
  [acc12aa9](phase-10-receipt-api-acc12aa9-4333-4cee-a399-0970d3c94e7d.json).
  No repetir ensayo HTTPS/SQL DEC095 consumado para atribuirle estos cambios.

## Límites y siguiente acción
- No prometer reconocimiento universal ni afirmar corrección de la foto del
  humano desconocida. Facturas con comercio sin etiqueta, moneda no explícita
  o texto distorsionado pueden seguir parcialmente/vacías.
- No pedir que siga repitiendo fotos personales. Acordar nueva imagen ficticia
  validada para el teléfono y retest humano; si persiste vacío, se requiere
  diagnóstico consentido y minimizado de una foto ficticia, no PII.
- No nuevo APK/instalación/reinicio/extensión de API ni lectura de cuenta/SQL/
  teléfono en esta tarea. API096 existente puede cargar cambios de hijo/dist al
  procesar un siguiente envío; su liveness/plazo no se revalidó ni amplió aquí.
- Alta resolución, guardado/duplicados/idempotencia y aceptación física siguen
  pendientes. Propuesta de commit: `fix(receipts): parse varied labelled receipt layouts`.
