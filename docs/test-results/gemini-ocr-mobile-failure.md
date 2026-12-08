# Fallo de lectura móvil y aviso engañoso — DEC-130

2026-12-08. Estado EN_REVISION del diagnóstico/corrección local;
lectura móvil **FALLIDA**, no aprobaciónfase10.
Agente principal Backend/Mobile/QA/Seguridad secuenciales, sin revisión independiente.

Humano: «No me extrae los campos, me sale que el servidor tiene el ocr desactivador».
Diagnóstico no destructivo y corrección acotada al fallo, sin inferencias nuevas.

## Evidencia

- `storage/receipt-mobile-dec129/outcome.json`:
  `FAILED_NO_RETRY`,savedfalse,2026-12-08T19:44:02.709Z.
- Estado de sesión running/remaining_attempts0 (antes de expiración20:04:55UTC).
- Reserva `receipt-gemini-budget/daily.json`2intentosUTC:1DEC128+1DEC129.
  Una reserva no prueba por sí sola que Google recibió/procesó la imagen.
- LogAPI correspondiente:503 a19:44:02.895UTC. **Es HTTP del backend**, no
  evidencia del HTTP deGoogle. Registro anterior no tiene motivo concreto,
  códigoHTTPremoto o tiempo de inicio del extractor.
- No afirmartimeout/cuotaGoogle/credencial/modeloincorrecto ni otra causa
  sin evidencia. Tampoco afirmarprecision/imágenesreales o éxito móvil.

## Causa del aviso y correcciones

`ReceiptExtraction.check()` traducía cualquier `available:false` como
«El servidor tiene el OCR desactivado», incluso cuando el proveedor informado
eraGoogleGemini y se había agotado el intento de la prueba.
La disponibilidad del ensayoDEC129 se retira por diseño después de reservar1.

- `frontend/src/app/core/receipt-extraction.ts`: cuandoGoogleGemini no está
  disponible avisa que puede haberse consumido el intento o vencido la prueba;
  no lo presenta como un motorlocal desactivado. No habilita más envíos.
- `backend/src/modules/receipts/gemini-engine.ts`: callback diagnóstico opcional
  distingue preparación/reserva/red/HTTP/salida/cancelación/plazo/cuota.
  Solo enums y HTTPnumérico, sin error.message/cause/responsebody/imagen/clave.
  No cambia respuesta pública, límites, consumo, consentimiento o reintentos.
- Lanzadormóvil puede conservar ese diagnóstico en archivoexclusivo cuando
  se ejecute con nueva autorización. El proceso ya iniciado no se recarga:
  **esta corrección no recupera el motivo del intento anterior**.
- Pruebas añadidas:frontendmensaje sin disponibilidad/ningún envío y
  backendcategoríasdiagnóstico sincontenidoprivado.

## Pruebas y límites

311backend/311PASS,200frontend/200PASS;lint/typecheck/buildPASS enambos.
Frontendbuild19.667s. SinCapSync/Gradle/APK/install en esta corrección;
teléfono conservaAPKDEC129, con el aviso anterior hasta nueva actualización.

No reinicio/solicitudGoogle/nuevareserva/.envedit/SQL/cuenta/finanzas/borrado/
rearmado ni cambio de cuotas. DEC129 continúa limitado y expirará por su
temporizador. Marcadores originales intactos.

Para continuar: permiso explícito de otro intento sintético, nueva sesión con
identificador/marcadores distintos (no ejecutar otra vez ni rearmarDEC129),
instalarAPKcorregido y diagnóstico activo antes de repetir.
Propuesta: `fix(receipts): distinguish exhausted review and capture safe failure diagnostics`.
