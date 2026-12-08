# Fase 10 — Integración API y revisión editable

Fecha: 2026-12-04. DEC-091, RF12/RF13 parciales; RNF01/02/03/06/07/09/10,
RB01/03/05/06/08/09. Incremento: EN_REVISION; fase10 EN_PROGRESO,
aprobación humana PENDIENTE.

## Alcance
- Dos rutas autenticadas de capacidad/extracción, campos filtrados y
  reautenticación antes de entregar. Imagen solo en memoria; sin SQL nuevo.
- Envío separado de preview, solo Blob JPEG reducido sin metadatos tras `load`;
  consentimiento por imagen/solicitud. Cancelación/fondo/sesión descartan
  resultados tardíos. Formulario permite corregir y completar categoría/hora.
- Distinguir apagado, error, lectura vacía y transferencia no apta para gasto.
  Confirmar no crea movimiento: borrador RAM NO GUARDADO, edición lo invalida.
- OpenAPI generado desde rutas: 45 operaciones/31 paths.

## Contención de recursos
- Una reserva global antes de leer JSON grande, sin cola de imágenes;
  5 entradas/usuario/min, 10/IP/min, mapa hasta1000usuarios activos.
  Reserva durante motor hasta asentamiento, incluso con aborto.
- JSON acotado a ceil(5MiB/3)*4+512; resto64KiB. Validar base64 linealmente,
  cabecera/dimensiones antes de decoder. Sharp cache desactivada/concurrency1;
  normalización2048lado. Proceso independiente, stdin acotado, sin entorno
  de credenciales, salida8KiB, timeout15s y terminación al cancelar.
- Presupuesto orientativo para operación local: reservar al menos512MiB
  adicionales para OCR y128MiB para transitorios HTTP. Un raster12MP RGBA
  ocupa48MB; base64 de5MiB ocupa~7MB ASCII por copia; JSON/strings/decoder/
  WASM/modelos crean copias adicionales. La reserva evita multiplicar trabajos,
  no impone techo RSS. Medición previa~123MiB es muestreo, no pico.
- No existe límite duro Windows Job Object/native/WASM. Mantener desactivado
  hasta ensayo operativo autorizado con memoria disponible suficiente y
  medición de picos; no habilitar servicio multiusuario/producción por inferencia.

## Pruebas y límites
- Primer backend: buildPASS,15/15 OCR/API PASS con Fastify real, auth/motor
  dobles para rutas. Lint detectó dos problemas de tipado, corregidos.
- Primer frontend:164/166PASS. Fallos: prueba cancelaba tras completar fetch
  (ahora cancela con transporte pendiente) y assertion de imports anterior al
  componente nuevo (actualizada manteniendo comprobación exacta).
- Backend `npm run lint`, `npm run typecheck`, `npm test`:
  PASS, **254/254**,35.875s (job `sh_243ace303001rVdiHJ4ugPXbZU`).
  Incluye aborto de petición simulado: señal al motor,429 mientras sigue activo
  y liberación solo tras asentarse. No sustituye desconexión TCP real.
- Último ajuste: hook `onTimeout` libera reserva si el cuerpo no llegó al
  handler; revalidación `npm run build`, `npm run lint`,
  `node --test tests/receipt-api.test.mjs tests/receipt-ocr.test.mjs tests/openapi.test.mjs`:
  **24/24 PASS**,6.703s (job `sh_243af0011001OUgBLgIHbtWHvP`).
- Frontend vía `node operations/mobile-node.mjs npm ...`: test166/166,
  lint/typecheck/build PASS (job `sh_243ace308001zY36nIslp0gWrw`).
  Build48.460s, inicial545.87kB, shell158.69kB; no Gradle/cap sync/Android.
  Repetición final con caso vacío/apagado/fallo: **167/167 PASS**,5.363s
  (job `sh_243af6cf5001yxijhdzk2Br2JT`).
- `git diff --check` PASS (solo avisos normalización LF/CRLF); staging vacío.
  Propuesta de commit, pendiente autorización: `feat(receipts): integrate local OCR review API`.
- DEC-092: propietario «si» autoriza `npm run test:ocr:api`, ejecutado una vez
  con build PASS y **4/4 checks PASS**, job `sh_243be5fae0011UPRjK9QzDXjFQ`.
  [Informe UUID](phase-10-receipt-api-93ae213c-ff32-4ac1-a48b-f0bbbac62b83.json).
  Fastify y OCR reales, autenticación/BD dobles: anónimo401, consentimiento
  false400 y usuarios sintéticos A/B200 con establecimiento TIENDA FICTICIA,
  fecha2026-12-04, totalUSD20.05 y categoría null. `saved:false`, no-store,
  sin texto crudo/métricas en respuesta. Imagen generada internamente.
  No sockets HTTPS, SQL real, Android ni exactitud general acreditados.
  No mide picos de memoria ni habilita operación habitual.
- No APK instalado/generado para esta entrega, sin reinicio API, sin `.env`
  real modificado, sin datos reales, proveedores externos ni gastos.

## Pendientes
- Ensayo real del endpoint con sesión sintética/HTTPS y prueba Android
  autorizados; comparar captura con referencia antes de aceptación visual.
- Alta resolución, duplicados/confirmación idempotente financiera y aprobación
  de fase siguen pendientes. Sin revisor independiente: solicitar revisión humana.
