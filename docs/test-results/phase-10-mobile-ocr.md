# Fase 10 — Actualización Android y revisión OCR real

DEC-096, 2026-12-04. Entrega EN_REVISION; fase10 EN_PROGRESO/fase9 EN_REVISION.
Propietario «hazlo» autoriza actualización conservadora y siguiente prueba física.
Agente principal Mobile/DevOps/QA secuenciales, sin revisor independiente.
RF12/13 parciales, HU08, RNF01/02/06/07/09/10, RB05/06.

## Plan y límites
- Revalidar frontend/test/lint/typecheck/build/sync/Androidverify.
- Preservar APKanterior8c1a4be4…e97ec y comparar firma/manifest/DEX/assets.
  Crear `FinControl-fase10-ocr-local-debug.apk` con escritura exclusiva.
- Instalar sobre ec.fincontrol.app con `adb install --no-streaming -r`;
  no uninstall/clear-data/-g ni permisos globales. Verificar hash instalado.
- API anterior expirada, estado stopped, ningún listener3443/stop/reverse.
  Archivar estado UUID sin borrar, reabrir launcher2h con
  `RECEIPT_OCR_MODE=local` exclusivamente en proceso hijo, sin `.env` nuevo.
  Modelo local verificado, PC/USB/redHTTPS confiable; PostgreSQL solo loopback.
- Sin login ni SQL financiero por agente: usuario prueba con su sesión.
  No capturas con información personal ni automatizar consentimiento/cámara.
- Confirmar revisión devuelve solo borrador NO GUARDADO. No crear gastos.
  JPEG/PNG5MiB/12MP/6000lado intactos; usar resolución reducida ya probada.

## Preflight
- Un dispositivo autorizado, APKinstaladoSHA256
  `8c1a4be4bbc51b86d6adb628ff4b358610e93ee7bb99b2c7a1a8869b51fe97ec`.
- ADB37.0.3 por SDKlocal (no en PATH), Node22.23.5/npm10.9.9,
  JavaTemurin25.0.5.1, buildtools36.0.0. Sin instalación global.
- API3443sinlistener, stopausente, active.jsonstopped; memoria libre
  muestreada2374MiB antes de build, no pico/garantía de presupuesto OCR.
- Modificaciones anteriores conservadas en feature/f10-receipt-review.
- Job `sh_243e651dd001CKWbecaqLG2TEz` completado:167/167frontendPASS2.175s,
  lint/typecheck/buildPASS20.602s/syncPASS0.332s, Android BUILD SUCCESSFUL2m49s.
  AndroidLint0errores/17avisos; JVMtestDebugUnitTestUP-TO-DATE, no nueva ejecución.

## Conexión local preparada
- Launcher de desarrollo temporal job `sh_243e7861c001FFvRo2pZj0Bxdn`,
  `RECEIPT_OCR_MODE=local` en entorno del proceso; `.env` real intacto.
  Estado stopped anterior archivado con UUID antes de arrancar, no eliminado.
  Límite existente2h; sin SMTP/migración/creación de usuarios por agente.
- ReverseUSB3443→3443 creado después de comprobar ausencia.
- Comprobaciones HTTPS con CAexistente/SNIlocalhost/rejectUnauthorized:true,
  sin credenciales: live200,ready200,/me401,/receipts/ocr401 y
  OPTIONS/receipts/extract204. CORS exactohttps://localhost en todas.
  Esto no acredita extracción autenticada en la app: pendiente del humano.

## APK verificado e instalado
- `FinControl-fase10-ocr-local-debug.apk` creado con CreateNew sin sobrescribir
  versiones anteriores,5054180bytes,SHA256
  `d1c9eb183219ef421e1a6cfd39df3cd2c232a8c8fb01ac2e201b719f8740590a`.
- FirmaV2 válida/mismo certificado SHA256
  `745784dac29c37e1d818329d134763ddce4dc796f2f37de2a8240dab4199d92d`,
  paqueteec.fincontrol.app/MainActivity. Manifest y todoslosDEX idénticos al
  anterior8c1a4be4; sin permisos/cambiosnativos nuevos.
-20archivoswww coincidenSHAconAPK, chunk-Dqp5mMBo.js incluye
  `/receipts/extract` y `receipt-api-consent`. Primera comprobación de TODOS
  assets falló al exigirwww/cordova.js: es archivo vacío generado porCapacitor,
  no artefactoAngular faltante. Segunda comparación comprueba íntegramente
  los20archivoswww, sin confundir assetsgenerados/debug con fuenteAngular.
- `adb install --no-streaming -r`:Success; SHA256base.apkinstalado coincide
  d1c9eb18…590a. Sinuninstall/clear/-g/grants/permisos, lecturadefotos/tokens
  ni login/operacióncuenta poragente. ReverseUSB3443presente.
- Postinstall HTTPSestricto:live200/ready200/receiptsocr401, estado launcher
  running/max_hours2/port3443. APIjob temporal sigue en ejecución (no poll).
- Sin capturaUI/cámara/extracción física confirmadas: pendiente declaración
  humana siguiendo guía. No heredar12checksHTTPSdePC como pruebaAndroid.

## Guía humana al quedar instalado y conectado
1. Mantener PC y USB. Abrir FinControl → Perfil → Revisar factura de ejemplo.
2. Capturar/previsualizar solo papel ficticio, con resolución reducida:
   `COMERCIO: TIENDA ALFA`, `FECHA: 2026-12-04`, `TOTAL: USD 20.05`.
3. Tras ver la imagen, ir a **Leer campos de la imagen** (no a la demo inferior),
   pulsar **Comprobar OCR local**, marcar consentimiento separado de envío
   y pulsar **Enviar imagen y extraer campos**.
4. Revisar candidatos, corregir errores, completar hora y categoría; marcar
   revisión y confirmar. Debe decir **NO GUARDADO**, sin crear movimientos.
5. Probar **Cancelar lectura y borrar campos** y retirar la imagen.
   Informar mensaje si falla; no enviar capturas financieras personales.

## Pendientes
Esperar declaración humana de imagen→OCR→edición→NO GUARDADO→cancelación;
no confundir SuccessADB/HTTP200 con recorridoOCR físico aprobado.
Altaresolución/duplicados/idempotencia financiera/aprobaciónfase pendientes.
