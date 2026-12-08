# Fase 10 — Reducción nativa automática de fotos

DEC-101, 2026-12-07. Entrega BLOQUEADA por decisión humana de dejar pendiente
el lector EXIF; fase10 EN_PROGRESO/fase9 EN_REVISION.
Responsable: agente principal Mobile/QA/DevOps secuenciales; sin revisión
independiente. Aprobación de fase pendiente. RF12/RF13 parciales, HU08,
RNF02/06/07/09/10, RB05/06.

## Autorización y alcance
Propietario reporta límite5MiB y cámara delegada sin ajuste de calidad.
«hazlo» autoriza adaptar captura de alta resolución, reducción/compression
y pruebas sintéticas, no acceso a galería personal, operaciones financieras,
servicios externos, gastos ni publicación. Foto de Word aportada en chat
muestra fondo oscuro/inclinación/trama; no se asume causa exacta del OCR.
Usuario confirma que archivo guardado sí reconoce campos; foto nueva no.

## Diseño y archivos
- `ReceiptCameraFiles.openSource`: descriptor solo de JPEG temporal propio,
  límite de entrada48MiB. No carga el original completo como byte[].
- `ReceiptCameraSizing`: entrada hasta200MP/24000pxlado; muestreo potencia2
  antes de decodificar, máximo4194304píxeles/4096lado intermedios.
  Salida conserva proporción sin ampliar, máximo2048lado.
- `ReceiptCameraNormalizer`: BitmapFactorybounds→muestreo→escala→orientación
  EXIF(1–8)→JPEG90/80/70 con streamlimitado5MiB. Sin copiar EXIF/GPS,
  bufferwipe/recycle, fallo controlado ante memoria insuficiente.
- Plugin revoca URI antes de abrir/decodificar, retira original antes de
  responder, conserva cleanup/cancelación/TTL60s. IntentSIZE_LIMIT solo consejo.
- Mensajes/UI explican reducción automática, no piden cambiar calidad inaccesible.
  Selector de galería conserva5MiB/12MP; servidor/contratoOCR no cambian.
- JVM: límites/muestreo/propiedad/lecturaacotada.
  Instrumentación preparada: decoderAndroid108MP, fuente>5MiB,
  orientación90/GPSretirado y corrupción. No confundir compilación con ejecución.
- Fixture interna108MP generada por
  `node operations/prepare-camera-normalizer-fixture.mjs --confirm-synthetic-camera-normalizer`
  desde backend; JPEG818310bytes/SHA256
  `6d6fc2fddecb3d46e3c36ccecb4e1570a8f894a247eabb97b049a3f5898edf9d`.
  Ubicación ignoradafrontend/.tools/camera-normalizer-fixtures/camera-108mp.jpg.
  Nuevo sourceSet androidTest.assets, no empaquetar fixture en APK principal.

## Validación y decisión final
- Inspección git/status/versiones realizada, cambios previos conservados.
  Node22.23.5/npm10.9.9/Java25.0.5.1; toolingmóvil usaNode24portable existente.
- Primer comando de wrapper sin `npm` rechazado por uso correcto antes de tests;
  corregido sin cambios globales.
- Job `sh_252a8820c001MEpu87F0Cvgj6i` completado:
  167/167frontendPASS2.739s/lint/typecheck/buildAngular32.422s/capsync0.474sPASS.
  Androidverify BUILD SUCCESSFUL3m40s: JVM21/21PASS0fallos/errores/omitidas,
  tarea JVM ejecutada, APKs principal e instrumentación compilados.
- Segunda ejecución frontend con últimos guards añadidos:167/167PASS2.962s.
- AndroidLint0errores/**18avisos**, uno nuevo `ExifInterface`: Android recomienda
  no usar android.media.ExifInterface por fallos de seguridad en versiones
  antiguas. No suprimirlo ni presentar la entrega como lista para instalar.
- Documentación oficial consultada:
  https://developer.android.com/jetpack/androidx/releases/exifinterface
  identifica1.4.2estable. Se propuso dependencia oficial AndroidXExifInterface
  para orientación, mantenida porAndroid, sin servicios/costeuso ni instalación
  global; licencia/compatibilidad/análisis final aún pendientes antes de añadir.
- Tras permiso previo «Sí, actualizar», pregunta de dependencia respondió
  **«Dejarlo pendiente»**, opción que indica no añadir dependencias NI instalar
  esta versión hasta decidir orientación. Esta decisión posterior prevalece.
- **No dependencia añadida/descargada, no APK instalado, no instrumentación
  ejecutada, no cámara/fotos personales operadas.** APK anterior permanece
  instaladoSHA d1c9eb183219ef421e1a6cfd39df3cd2c232a8c8fb01ac2e201b719f8740590a
  según preflight. No copia final de APK a raíz ni verificaciónfirma nueva:
  bloqueadas para no entregar artefacto aún no aceptable.
- Fixturegenerador node--check/ejecuciónPASS. Sin nuevos deps/backendruntime/
  SQL/API ni APKinstalado/cámaraoperada. No OCR físico validado.
- `git diff --check`PASS, avisos CRLF no errores; cambios previos preservados.
  Código nuevo permanece sin descartar ni aprobar.
- Al retomar decidir lectorEXIF; si se autoriza alternativa, verificar licencia/
  compatibilidad, corregir y repetir tests/build/lint antes de firma/assets/install.
  Autorización adicional recibida mediante pregunta: «Sí, actualizar», para
  instalar sobre FinControl conservando cuenta/datos, sin usar cámara/fotos.
  Solo instalar después de validación y verificación de firma/manifest/assets.
- Riesgo: tamaño límite no resuelve moiré/desenfoque/lectura monetaria parcial;
  tampoco evita que cámara externa conserve su propia copia.
- Siguiente: decisión humana sobre orientaciónEXIF. No reanudar ni instalar
  automáticamente. La app instalada aún NO reduce fotos grandes.
  Sin commit/push/PR; propuesta `fix(camera): normalize high resolution captures`.
