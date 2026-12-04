# Fase 10 — Cámara delegada y temporales privados

- Fecha: 2026-12-03, hora local. DEC-077. Estado: **EN_REVISION**.
- Autorización: propietario «continua haciendo», después del incremento local
  de selección/vista previa. Se continúa fase10; no se aprueba su cierre.
- Responsable: agente principal en Mobile/QA/Seguridad/DevOps secuenciales,
  sin revisión independiente. RF12 parcial/RF13 preservado, RNF02/06/07/09,
  RB05/07. Fase9 EN_REVISION/fase10 EN_PROGRESO.

## Implementación y contrato

- Botón **Tomar foto de ejemplo** en la sección de imágenes, con consentimiento
  explícito. Solo Android con plugin disponible; galería/selector sigue como
  alternativa, sin activar OCR ni guardar movimientos.
- Plugin propio pequeño sobre SDKAndroid y Capacitor existentes. No nuevas
  dependencias/licencias/proveedor/gasto. `ACTION_IMAGE_CAPTURE` delega a cámara
  instalada: no usa API de cámara directa ni declara/solicita permiso CAMERA.
  Disponibilidad real del Intent, cancelación y errores se verifican al lanzarlo;
  registro del plugin por sí solo no garantiza una cámara instalada.
- URI propio bajo autoridad `${applicationId}.receiptcamera`, provider no
  exportado, raíz exclusiva `cache/receipt-camera/`, grants READ/WRITE **al URI
  exacto**. Sin prefix/persistable grants ni acceso general al almacenamiento.
- ArchivoUUID único, marcador de propiedad, capacidad de un temporal,
  rechazo de raíz/entradas desconocidas o symlinks. Limpieza solo de nombres
  y raíz propios: no borrar directorios arbitrarios o documentos del usuario.
- `EXTRA_OUTPUT` apunta al archivo propio; ignorar thumbnail/URI/extras devueltos
  por cámara. `EXTRA_SIZE_LIMIT`5MiB es **orientativo para la app externa**:
  no limita de forma dura las escrituras de su descriptor. Revalidar tamaño y
  leer como máximo5MiB+1 al retorno antes de aceptar/transmitir bytes.
- FirmaJPEG y cabeceras SOF positivas, máximo6000lado/12MP antes del puente.
  Esto no equivale a decodificar: la vista previa usa decoder del navegador y
  normalización del incremento076, bajo acción y consentimiento separados.
- El puente devuelve únicamente JPEGbase64 acotado y estado de limpieza;
  nunca rutas, URI, nombre de archivo o EXIF interpretado como datos de negocio.
  La imagen original puede contener EXIF en RAM/puente hasta recodificar en
  canvas. No subirla ni declarar que se elimina metadata antes del puente.
- Revocar URI y retirar temporal **antes** de responder `captured`.
  Fallo de limpieza rechaza captura, bloquea otra y ofrece botón separado
  **Retirar temporales de cámara**. No ocultar errores de limpieza.
- Timeout nativo60s, cancelación explícita y destrucción: revocar/retirar solo
  copia propia. Nueva captura bloqueada mientras cámara externa anterior siga
  abierta aunque su llamada haya sido cancelada. Respuestas tardías no restauran
  foto; callback tardío vuelve a inspeccionar/retirar sus temporales propios.
- El timeout comprueba identidad de su PluginCall antes de cancelar: una tarea
  vieja en cola no cancela otra captura. Limpieza de load diferida comprueba que
  no haya captura/actividad pendiente, porque Capacitor puede cargar el plugin
  dentro de su primera llamada. No borrar el archivo de esa primera captura.
- Tras muerte de proceso, limpieza al cargar plugin en siguiente entrada;
  `onDestroy` no garantiza ejecutarse. Nunca prometer borrado seguro de memoria,
  descriptores ya abiertos o copias que la app de cámara guarde por su cuenta.
  El TTL es best-effort: Android puede suspender el proceso en segundo plano;
  no garantiza una retirada exacta a los60s mientras el proceso no se ejecuta.
- Cámara produce pausa externa: se mantiene el estado choosing acotado, como
  selector076; AppState oculta/revalida sesión sin bypass. Al volver, otra
  confirmación y botón para previsualizar. No cargar candidatos del demo desde
  los píxeles, ni envíoAPI/operación financiera.

## Archivos

- Androidmain: `ReceiptCameraFiles.java`, `ReceiptCameraPlugin.java`,
  `ReceiptCameraProvider.java`, `res/xml/receipt_camera_paths.xml`, registro en
  MainActivity y provider en manifest. Sin permisos nuevos.
- Manifiestos QA receiptReview/reportsReview/notificationReview retiran el nuevo
  provider para conservar aislamiento. Evidencias/APKs históricos no se cambian
  ni se vuelven a ejecutar; el hash del manifest fuente futuro sí cambia.
- `core/receipt-camera.ts`: esquema y base64 acotados, BlobJPEG, coordinación
  del puente/limpieza/consentimiento/generación, rechazo de respuesta tardía.
- `core/native-receipt-camera.ts`: adaptador Capacitor, confirmaciones literales
  y validación del acuse de limpieza. No rutas dinámicas o red.
- `features/receipt-preview.component.ts` y `core/receipt-preview.ts` integran
  fuente cámara sin confundirla con campos OCR.
- `tests/receipt-camera.test.mjs` y tsconfigtests: siete pruebas nuevas
  locales/estructurales con puente DOBLE explícito.
- `android/app/src/test/.../ReceiptCameraFilesTest.java`: cuatro pruebas JVM
  reales de archivos/límites/propiedad, no actividad/grants/decoder Android.

## Comandos y estado

### Resultado vigente final — APK generado, no instalado

- [FinControl-fase10-camara-local-debug.apk](../../FinControl-fase10-camara-local-debug.apk),
  **5,054,180bytes**, copiaCreateNew igual a outputdebug, sin sobrescribir
  artefactos previos. SHA256
  `ba2c02d8d4c646bf0e5e943ba946b3cda466f4cadde4c13f524a0b605f8bd258`.
- [Informe final](phase-10-camera-apk-ba2c02d8.json). Paqueteec.fincontrol.app/
  labelFinControl/launcherMainActivity, firma v2 con certificado debug existente
  `745784dac29c37e1d818329d134763ddce4dc796f2f37de2a8240dab4199d92d`.
- Comprobados19assetsZIP iguales a buildweb, cámara en
  `chunk-BV1m6Mag.js` SHA256
  `117cfa379589af4b7009a50582ae99461b418f4894fa841f5037da22067d6a6a`;
  claseReceiptCameraPlugin presente enDEX. AAPTverifica provider noexportado/
  grantsURI habilitados, autoridadpropia y XML exclusivo cache/receipt-camera.
  SinCAMERA/permisosstorage nuevos, loggingnone/inspecciónWebViewfalse.
- **Revalidación final completa** `sh_23efbc9f5001DCDvPXU8UJNEW4`:
  **150/150frontend PASS**, 0fallos/omitidas,3.212s; AndroidverifyPASS2m47s.
  Lint0errores/17avisos. TareaJVM **ejecutada**, XML15tests/0fallos/0errores,
  cuatro nuevos de política/archivos de cámara. No instrumentación ejecutada.
- Último fuenteJava de plugin SHA256
  `cdb78e5c561defa8b23403d196f784c33d384cd0c79545b8b6bc6190bedf7e4e`,
  incluye guardias de identidad del timeout y limpieza diferida de load.
  El build final recompilóJava y ejecutó unitarias. No usar el primer build
  como evidencia exclusiva de esas últimas correcciones.
- Hashes de los cuatro APKs históricos de la tabla inferior **sin cambios**.
  No ADB/install/cámara física/cuenta/SQL/motorOCR/API de facturas en esta tarea.
  El nuevo APK aún requiere instalación/prueba humana con comprobantes ficticios.
- Jobs de validación terminados. IncrementoEN_REVISION, fase10EN_PROGRESO/
  noaprobada/fase9EN_REVISION. Propuesta de commit sin ejecutar.
- Notificación del proceso DEC075 confirma `api_stopped` al cumplir2h,
  `2026-12-04T04:04:20.285Z`; no reiniciada. No se inspeccionó ni alteró el
  reverseUSB previo en este incremento. Para probar acceso manual habrá que
  acordar reabrir API/comprobar conexión, sin cambiar cuenta o contraseña.

### Historial de la validación inicial y revalidación

- Inspección: rama `feature/f10-receipt-review`, trabajo previo preservado,
  Node22.23.5/npm10.9.9/JDK25.0.5.1. Sin staging/commit/push.
- Job inicial `sh_23ef4109f001pGd8kvxTfNO4GP`, completado desde frontend:
  `node operations/mobile-node.mjs npm test`, lint, typecheck, cap:sync
  (buildAngular+assets), android:verify (debug/unitarias/instrumentaciónAPK/Lint).
  Resultado Android: **BUILD SUCCESSFUL6m17s**, Lint0errores/17advertencias,
  tarea JVM ejecutada (no UP-TO-DATE). No ejecución en teléfono.
- Resultado local inicial: **150/150 frontend PASS**, 0 fallos/omitidas,4.584s;
  lint/typecheck/buildAngular PASS24.067s y cap:sync PASS1.171s.
  Androidverify todavía pendiente. Guardia separada
  `sh_23ef9e454001zNgw4iK34HcT3A` terminada:642 candidatos/0hallazgos limitados,
  diffcheck correcto y staging vacío.
- **Revalidación obligatoria al terminar el primer job**: durante revisión
  nativa se acotó el timeout a su PluginCall y la limpieza diferida de load a
  ausencia de captura/actividad; tests estructurales añadidos para ambas
  guardias. Ejecutar otra vez pruebas frontend y Androidverify sobre las últimas
  fuentes antes de verificar/copiar APK. El primer build no acredita por sí
  solo esas últimas correcciones. No instalar ni repetir ensayos físicos.
- Revalidación final iniciada en
  `sh_23efbc9f5001DCDvPXU8UJNEW4`: pruebas frontend y Androidverify, sin
  cambios TS/UI desde el build/sync inicial. Esperar notificación sin sondear o
  duplicar. **Completada después**, con resultados y copia del apartado vigente.
- Si pasa: verificar firma/paquete/launcher/permisos/assetZIP/provider y resultados
  JVM; copiar con creación nueva a `FinControl-fase10-camara-local-debug.apk`.
  No instalar, lanzar cámara o abrir cuenta por inferencia.

Hashes previos preservados antes de compilar:

| APK | SHA256 |
|---|---|
| Fase10 revisión demo | `3a38d069c18932899470945fcfdf13a072725fa63a1f754797d048c0234263f0` |
| Fase09 CSV | `a93a999be160e79972e0b69cc05c6d7fcb98caf0c62babdb7c309e682831e87d` |
| Avisos | `547cd772a916664d3569750cdc4ac6f78186f162fd252cdd6b2fc43df738a5af` |
| ReceiptReview QA | `33b63b50635b7827b084a59ba4180ecdd2daa7992833ff6cc35ae35ac1306be6` |

## Pendientes y límites

- Captura real, permiso delegado/grants, cámara ausente, cancelar/retornar,
  timeout/muerteproceso/limpieza y orientaciónEXIF en Android físico, con
  comprobantes sintéticos y sin cuenta/finanzas operadas por el agente.
- Pruebas JVM y puente DOBLE no acreditan cámara física ni decoder real.
- MotorOCR/backend/API de facturas/consentimiento real/duplicados/idempotencia
  y confirmación financiera autenticada siguen pendientes; CP040–043 no completos.
- Propuesta de commit, pendiente de autorización:
  `feat(receipts): add delegated Android camera with private temporary files`.
