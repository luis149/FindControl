# APK principal de FinControl — pantalla ficticia de facturas

- Fecha: 2026-12-03 (hora local). DEC-074. Estado: **EN_REVISION**.
- Propietario pide incorporar la pantalla al APK que usará como principal, el
  de FinControl, no a otra app QA. Se genera **debug local**, no release de
  producción ni publicación. No se infiere permiso para instalar/usar su cuenta.
- Responsable: agente principal, Mobile/QA/DevOps/Seguridad secuenciales,
  sin revisor independiente. RF13/CP040–042 parciales; fase10EN_PROGRESO,
  fase9EN_REVISION y aprobaciones humanas pendientes.

## Alcance

- Paquete principal `ec.fincontrol.app`, launcher `ec.fincontrol.app.MainActivity`,
  identidad FinControl y firma debug existente. Sin applicationIdSuffix QA.
- Entrada desde Perfil→Revisar factura de ejemplo, edición/confirmación/
  cancelación/borradorNOguardado del incremento73.
- **Sigue siendo demostración:** sin motorOCR/cámara/captura ni integración
  OCR/API. No activa receipt_available/receipt_consent ni guarda movimientos.
  La app principal conserva autenticación y módulos/API ya existentes.
- No archivo nuevo de secretos, nueva dependencia, proveedor, servicios SQL/API,
  comandos ADB, instalación, publicación, gasto, commit/push ni fase11.

## Resultado vigente — APK principal generado, no instalado

- Artefacto: [FinControl-fase10-revision-demo-debug.apk](../../FinControl-fase10-revision-demo-debug.apk),
  **5,054,014bytes**. Creación nueva exclusiva, copia igual a outputdebug.
  SHA256 `3a38d069c18932899470945fcfdf13a072725fa63a1f754797d048c0234263f0`.
- [Informe](phase-10-main-apk-3a38d069.json): paqueteec.fincontrol.app/
  nombreFinControl/launcherMainActivity y firma v2 válidos, certificado debug
  SHA256 `745784dac29c37e1d818329d134763ddce4dc796f2f37de2a8240dab4199d92d`.
- Comparados19assetsZIP con buildwebactual, incluida UI en
  `chunk-oPgYLET1.js`, SHA256
  `63e5b14d21ce584dea58d980a09f9f890a9c243ecbb9d08fc86261e199c375ac`.
  Sin cámara/media/permisos nuevos; INTERNET/POST_NOTIFICATIONS/permisointerno
  son los del APKprincipal existente.
- Frontend **136/136PASS0fallos3.458s**, lint/typecheck/build/cap:syncPASS;
  Androidverify **BUILD SUCCESSFUL2m48s**, Lint **0errores/17advertencias**.
  TareaunitariaJVM **UP-TO-DATE**: XML previo11tests/0fallos/0errores verificado,
  no afirmar ejecución JVM nueva. APKinstrumentación compilado, no ejecutado.
- Hashes de los tres artefactos previos de la tabla inferior **sin cambios**.
  No instalación, ADB, sesión/cuenta, SQL/API nuevos ni prueba visualAndroid.
- Job23ea5d3... terminado; sinjobsactivos. Fase10sigueEN_PROGRESO/noaprobada y
  fase9EN_REVISION/revisiónCSVpendiente. No publicación ni releasecertificado.
- Siguiente: si propietario quiere usarlo, autorizar actualización-rsinborrar
  del paqueteprincipal y decidir prueba visual sin operar su cuenta por inferencia.
  La pantalla seguirá en modo ficticio hasta otra tarea paraOCR/APIreales.

## Plan y comandos

Desde `frontend/`, usando Node móvil portable:

1. `node operations/mobile-node.mjs npm test`
2. `node operations/mobile-node.mjs npm run lint`
3. `node operations/mobile-node.mjs npm run typecheck`
4. `node operations/mobile-node.mjs npm run cap:sync` (buildAngular + assets main)
5. `node operations/mobile-node.mjs npm run android:verify`
   (assembleDebug/unitariasJVM/assembleDebugAndroidTest/Lint, no instrumentación).

Job `sh_23ea5d3f2001e94Qh0P5NjbyVu`, completado satisfactoriamente.
Fuente del APK: `frontend/android/app/build/outputs/apk/debug/app-debug.apk`.

Después de PASS:

- Verificar firma v2/certificado debug conocido, paquete/launcher/nombre/permisos
  y comparación de assetsZIP con buildweb actual, incluida pantalla nueva.
- Copiar exclusivamente con creación nueva, sin sobreescritura, a
  `FinControl-fase10-revision-demo-debug.apk` en la raíz.
- Registrar tamaño/SHA256/certificado/assets/comandos/limitaciones.
- Confirmar APKs anteriores conservados. No instalar ni abrir la app habitual.

## Conservación y límites

Antes del build:

| Artefacto que no se sobrescribe | SHA256 |
|---|---|
| `FinControl-fase09-csv-debug.apk` | `a93a999be160e79972e0b69cc05c6d7fcb98caf0c62babdb7c309e682831e87d` |
| `FinControl-Prueba-Avisos.apk` | `547cd772a916664d3569750cdc4ac6f78186f162fd252cdd6b2fc43df738a5af` |
| APKreceiptReview en su outputpropio | `33b63b50635b7827b084a59ba4180ecdd2daa7992833ff6cc35ae35ac1306be6` |

Destino nuevo todavía no existe. Outputs debug generados se actualizan por
Gradle; no alterar JSONs/evidencias originales ni ficheros de usuario.

- Compilar/empaquetar no prueba render visual/táctil en Android.
- El11/11WebView72 validó lógica, no esta pantalla Angular en APKprincipal.
- No calificar debug como release definitivo/seguridad certificada ni dar fases
  por aprobadas. OCR/API reales y revisiónCSV9 pendientes.
- Propuesta de commit pendiente de permiso:
  `build(android): package receipt review demo in main FinControl APK`.
