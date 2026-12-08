# Fase 10 — Retomar EXIF y actualización de cámara

DEC-102, 2026-12-07. Entrega EN_REVISION; fase10 EN_PROGRESO/fase9 EN_REVISION.
Responsable: agente principal Mobile/QA/DevOps secuenciales, sin revisión
independiente. Aprobación de fase pendiente. RF12/13 parciales, HU08,
RNF02/06/07/09/10, RB05/06.

## Resultado final vigente — APK actualizado y tres pruebas Android PASS
- Corrección final instalada: `FinControl-fase10-camara-normalizada-debug.apk`,
  8708468bytes/SHA256
  `9a6df8c1016c566ae60bf934d0461d19eee2a4aee19463495ba98ff91e0b281e`.
  FirmaV2/mismocert/paquete/MainActivity/permisos/20assets verificadas;
  helperReceiptCameraJpeg presente enDEX. CopiaCreateNew, APKs previos conservados.
- Regresiónfrontend167/167PASS2.631s. Androidverifyfinal2m15sPASS,
  **24/24JVM ejecutadasPASS**,0fallos/errores/omitidas; Lint0errores17avisos.
  Lint/typecheck/build/sync de primera ejecuciónPASS, sinfrontendproductivo
  adicional después; cambio final es Java+guard estructural.
- `adb install --no-streaming -r`Success, hashinstalado9a6d…281eigual.
  Cuenta/datos no borrados, sin nuevos permisos ni login poragente.
- MismoAPKtests estricto15abafdf…d0d60b ya instalado y firmado; nuevoensayo
  claseReceiptCameraNormalizerTest:
  [b4af9521 original](phase-10-camera-android-b4af9521-3b7f-4e68-b6ba-6193e15f9930.txt),
  [resumen](phase-10-camera-android-b4af9521-3b7f-4e68-b6ba-6193e15f9930.json)
  **OK(3tests)0.177s**, sin fallos.
- Decoder/compressorAndroid reales: JPEG108MP→<=2048lado/5MiB,
  JPEGfuente>5MiB(paddingficticio)→orientación90correcta+GPSretirado,
  JPEGcorruptorechazado. Ausencia deAPP1/APP2/APP13/COM confirmada con
  inspecciónbytesindependiente. Limpieza de subcarpetasUUID propiasPASS.
- No cámara real, galería, cuenta, APIautenticada ni operación financiera
  usadas en estaspruebas. No confundir decoder real con captura/OCRmanual.
- Postflight `pidof ec.fincontrol.app`sinproceso. API099PID5920existente,
  sinreinicio ni extensión2h; reverseUSB3443ausente→restaurado--no-rebind.
  CA/SNIlocalhost/rejectUnauthorizedtrue:live200/ready200/ocr401/
  preflightExtract204/CORSexactohttps://localhostPASS.
- Siguiente humano: mantenerUSB/PC, abrirFinControl→Perfil→Revisarfactura
  deejemplo→TomarfotoFICTICIA→confirmar→consentir/Previsualizar→Leer campos/
  comprobarOCR/consentirenvío/extraer. Informar dimensiones o código si falla.
  No guardar gastos. El rechazo de tamaño y la precisiónOCR son problemas
  distintos; retesthumano y aprobación de fase siguen pendientes.
- `git diff --check`sin errores antes del cierre; sin commit/push/PR.
  Propuesta `fix(camera): normalize high resolution captures with AndroidX EXIF`.
- Secciones siguientes conservan cronología de resultados parciales/fallos;
  NO constituyen estado vigente.

## Autorización vigente
- Propietario pide «haz lo que quedo pendiente para ya poder revisar si se
  corrigio el error»; se propone AndroidXExifInterface1.4.2, validar y actualizar
  conservando datos; tras salir dePlan confirma «ya». Sustituye pausaDEC101.
- Pregunta adicional: **«Sí, probar (Recomendado)»** autoriza tres pruebas
  internas con imágenes ficticias108MP/>5MiB/corrupción, sin cámara, galería,
  cuenta, SQLfinanciero ni red. Actualización conservadora, no clear/uninstall.

## Dependencia y alcance
- `androidx.exifinterface:exifinterface:1.4.2` exacta en build.gradle; imports de
  normalizador y tests cambian deandroid.media aandroidx.exifinterface.media.
  No supresión del aviso de seguridad.
- Oficial estable consultada previamente en
  https://developer.android.com/jetpack/androidx/releases/exifinterface .
  POM GoogleMaven verificadoHTTP200: AOSP, Apache2.0, transitiveannotation1.8.1/
  jspecify1.0.0; biblioteca local, mantenida porAndroid, sin servicio ni costeuso.
  Sin instalación global. Metadata oficialreleaseAAR75550bytes/SHA256
  `6bb2b68682a2023c55f35f941444ffea0157947b061e4fd7606ba935e2e77425`.
- Compilación/AndroidLint comprobarán compatibilidad con minSDK26/compileSDK
  existente. No cambiar versiones deAGP/SDK/JDK ni dependencias ajenas.
- AAR descargado porGradle verificado contra SHA256 oficial; manifiesto exige
  minSDK21 y metadata minCompileSDK34, compatibles con app26/compile37.
  Manifiesto de biblioteca sin permisos/componentes nuevos.
- Tests internos usan subcarpetaUUID exclusiva `normalizer-test-*` y retiran
  solo archivos propios, nunca `cache/receipt-camera` habitual.
- Conserva48MiB/200MPcaptura→muestreo→2048lado/5MiBsalida y consent/cleanup/TTL.
  Galería/API no amplían límites. No prometer precisión universal delOCR.

## Validación en curso
- Git feature/f10-receipt-review, cambios previos conservados.
  Node22.23.5/npm10.9.9/Java25.0.5.1/ADB37.0.3; Node24portable parafrontend.
- Fixture108MP existente/hash6d6fc2fd…8edf9d verificado.
- Job `sh_252cd677c001cR4nMtELqaLNWH` frontendtest/lint/typecheck/build/sync/
  Androidverify en curso. Se aisló el directorio de instrumentación después
  de iniciar: asegurar buildfinal incluye ese cambio antes de prueba.
- Preflight: un teléfono autorizado/despierto/sin bloqueo, app presente;
  API099PID5920seguía enloopback3443, reverseUSB ausente. Sin reinicio/extenderplazo.
- Pendiente resultado completo, firma/cert/manifest/assets/AARhash, copiaAPK
  exclusiva, instalación-r y prueba únicamente claseReceiptCameraNormalizerTest.
  Ante fallo detener y conservar evidencia, no reintentar idénticamente.
- Sin credenciales leídas, cámara abierta, cuenta/galería/finanzas operadas ni
  commit/push/PR/aprobaciónfase. No nueva evidencia física aún.
- Siguiente: completar checks y dejar lista prueba manual de captura ficticia.

## Primeros resultados y diagnóstico conservado
- Jobsh_252cd677c001cR4nMtELqaLNWH completado167frontendPASS2.605s,
  lint/typecheck/build25.961s/sync0.501s/Androidverify3m15sPASS,
  JVM21/21PASS, AndroidLint0errores17avisos: avisoEXIF eliminado sin suprimir.
- FirmaV2 deapp/tests válida, mismo certificado745784da…99d92d.
  Paquetesec.fincontrol.app/ec.fincontrol.app.test, MainActivity y permisos
  habituales sin cambios.20assetswww SHAigual; fixture108MP soloenAPKtests.
  [Informe previo49d4f95c](phase-10-camera-apk-49d4f95c-dc09-4423-bd2d-40d1baa35b0f.json)
  representa el instante ANTES de instalar, no resultado de pruebas.
- Copia exclusiva `FinControl-fase10-camara-reducida-debug.apk`8708468bytes/
  SHA795d20f53b1fb503315384cc10e00411c07f7cf3d3ad18521a27c24ec9e26722.
  App y tests actualizados con `adb install --no-streaming -r`Success y hash
  instaladoappverificado; sin clear/uninstall/-g/permisos nuevos.
- Firma inicial con PowerShellErrorActionStop interrumpida por advertenciaJVM25
  deapksigner; comprobaciónposteriorcapturósalida/exit/cert sin flags/bypass.
- Prueba autorizada únicamente claseReceiptCameraNormalizerTest:
  [78bff38c](phase-10-camera-android-78bff38c-b481-4562-8e7d-cb232e6e95e2.txt)
  **3tests/2fallos**,0.195s.108MP/reducción/>5MiB/rotación llegaron a aserciones
  correctas; corrupciónPASS. Fallan comparaciones orientaciónnull frente a0.
- Fuente oficialAndroidX1.4.2 verificadaSHA256
  dc69c04f03e72ad38ed43774554e6612dd9ffe7299eacaab62a38df8ac2c7767:
  código agrega ORIENTATION0 al leer si falta, porcompatibilidad. Un0devuelto
  NOdemuestra presencia deEXIFenbytes. No relajar prueba a aceptar0.
- Sustituidaesaaserción por inspección independiente de segmentosJPEG para
  prohibirAPP1/APP2/APP13/COM. BuildAndroid1m52sPASS/0errores17avisos;
  mainAPKSHAidéntico, actualizadoSOLOtests.
- Segundoensayo [757edeee](phase-10-camera-android-757edeee-2714-4be2-befa-4ba3a765e0b9.txt):
  **3tests/2fallos**,0.180s. Detecta segmentosadicionales enJPEGgenerado por
  codificadorAndroid; sinidentificarcuál ni afirmar fuga deGPSoriginal.
- Corrección productiva `ReceiptCameraJpeg.withoutMetadata`: soloJPEGrecién
  codificado, eliminaAPP1/APP2/APP13/COM, conserva tablas/píxeles/JFIF y limpia
  bufferoriginal incluso anteerror. No implementa parserEXIF ni sustituyeAndroidX.
  TrespruebasJVMnuevas:retirada/preservación/entrada corrupta con limpieza.
- Job `sh_252d7bf7a001xfn6YlBQtWd7Bd` revalidafrontend/Androidverify en curso.
  No PASSfinal aún. APKprimerainstalación conserva reducción pero entrega
  todavía EN_PROGRESO hasta verificar corrección/instalar/reensayar.
