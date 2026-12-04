# Fase 10 — Diagnóstico de fallo al devolver una foto

- Fecha: 2026-12-04. DEC-082. Estado: **EN_PROGRESO**.
- Usuario reporta «No se pudo obtener la foto…», **después de tomarla**, y
  autoriza «revisa». No se considera cámara/UAT aprobada.
- Agente principal, Mobile/QA/Seguridad secuenciales; sin revisión independiente.
  RF12 parcial, RNF02/06/07/09. Fase10 EN_PROGRESO/fase9 EN_REVISION.

## Hechos y límites del diagnóstico

- Hash del APK instalado comprobado: fix5dc18c20…5a4da9, versión conocida.
- Inspección ADB de **solo** `cache/receipt-camera` de ec.fincontrol.app:
  `ls -ln` devolvió total0/sin capturas visibles. No se extrajo ninguna imagen,
  leyó otra carpeta, sesión/tokens/finanzas o galería personal.
- Se confirma un defecto de diagnóstico en código: NativePlugin convertía
  cualquier excepción de lectura/dimensiones/retirada en INVALID_IMAGE;
  el controladorTS convertía cualquier rechazo en aviso de JPEG/5MiB/12MP.
  Ese mensaje **no demuestra que la foto superara los límites**.
- El código elimina su copia temporal también al fallar. No hay imagen del
  intento pasado disponible para medir su tamaño/dimensiones/formato.
  No inferir causa concreta, modelo de cámara/resolución ni garantías de limpieza
  global por esta inspección acotada.

## Corrección del diagnóstico — no saltarse validaciones

- JavaFiles produce razones tipadas EMPTY/TOO_LARGE/FORMAT/INVALID_IMAGE/
  DIMENSIONS, distinguiendo JPEG malformado de resolución excesiva.
- Plugin conserva esas razones y separa READ_FAILED, CLEANUP_FAILED y
  PROCESSING_FAILED según la etapa; se mantienen BUSY/UNAVAILABLE/confirmación.
- Frontend valida códigos contra allowlist, muestra explicación específica y
  código estable. **Nunca interpola el mensaje nativo, rutas, nombres o EXIF**.
  Error desconocido no se atribuye a tamaño. Payload inválido se distingue de
  fallo de cámara y limpieza no confirmada sigue bloqueando otra captura.
- No nueva telemetría, logs, archivo diagnóstico, retención de fotos o datos
  de recibos. Código solo en RAM/UI y pruebas con datos sintéticos.
- Límites **sin cambios**: JPEGcaptura,5MiB,12MP,6000px/lado, lecturaMAX+1,
  marcadorpropiedad, URI/grants/TTL/cancelación y revocación/retirada antes de
  entregar bytes. No ampliar resolución ni aceptar datos malformados para
  hacer pasar la prueba. Un posible normalizador de fotos grandes requiere
  evaluación separada, no se adopta sin conocer la causa.
- Mensajes diferenciados no prueban que cámara física funcione. Repetir con
  comprobante ficticio en el APK nuevo permitirá identificar la causa real.

## Archivos y validación

- `frontend/android/app/src/main/java/ec/fincontrol/app/ReceiptCameraFiles.java`
  y `ReceiptCameraPlugin.java`.
- `frontend/src/app/core/receipt-camera.ts` y `native-receipt-camera.ts`.
- `frontend/tests/receipt-camera.test.mjs`: matriz de códigos, ausencia de
  filtración de mensajes/getters, desconocido sin consejo falso de tamaño,
  invalidpayload y bloqueo de limpieza.
- `android/app/src/test/.../ReceiptCameraFilesTest.java`: razones diferenciadas
  de vacío/tamaño/formato/cabecera malformada/13MP sintéticos. No decoder/cámara real.
- Referencia visual oficial leída para el cambio de mensajes; identidad/nav sin cambios.

Job **`sh_2414f5fb5001OLXIhuowO0XfYu`** completado, desde frontend:
`node operations/mobile-node.mjs npm test`, lint, typecheck, cap:sync y
android:verify: **PASS**. Frontend154/154, sin fallos/omitidos; lint/typecheck/
build/sync correctos. Android BUILD SUCCESSFUL en3m13s; JVM17/17, incluidos
6 de CameraFiles, sin fallos/errores. Android Lint0errores/17advertencias;
advertencias y deprecaciones Gradle no se ocultaron. No ensayo físico.

APK `FinControl-fase10-diagnostico-camara-debug.apk` creado con CreateNew,
sin reemplazar anteriores: 5054180bytes, SHA256
`7f28f44bfe78c0cae4b9483fc1604ddbc01257e89820da47f6a62ee9a7aa2571`.
FirmaV2/certificado esperado y paquete ec.fincontrol.app/MainActivity verificados.
19assets coinciden con www, 7códigos diagnósticos presentes en DEX;
manifest/CSP idénticos al APKfix5dc18c20… preservado. Sin permisos nuevos,
logging/inspecciónWebView desactivados. Bundle diagnóstico chunk-DXpjDnHi.js,
SHA256 `b0eba1853d0906a2e82f9cdc5f716d52f60c45f450eac4ad15e55fc3a6680d84`.
**No instalado**; no se disparó cámara ni se operó cuenta.

## Pendientes

- Causa de la captura del propietario: **NO DETERMINADA**. Cámara física sigue
  BLOQUEADA por reporte, no es una resolución confirmada del problema de captura.
- Autorizar/instalar el APK diagnóstico y repetir una captura ficticia para
  conocer el código específico. No pedir la foto personal por chat.
- Render de galería/fixCSP, cámara, cancelación/fondo/temporales/orientación,
  OCR/API/duplicados/confirmación financiera siguen con pendientes propios.
- API081 no revalidada/reiniciada en esta tarea. No gasto/proveedor/BD/deps/
  permisos/commit/push/publicación o aprobación de fases.
- Propuesta de commit pendiente:
  `fix(receipts): preserve bounded camera failure reasons without exposing images`.
