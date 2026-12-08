# Actualización Android de autorización OCR — DEC-133

2026-12-08. Estado EN_REVISION; **APK instalado y verificado**.
Responsable: agente principal Mobile/QA/DevOps secuenciales;
sin revisión independiente, revisión visual humana pendiente.

## Autorización

Tras informar que DEC132 estaba solo en código y aún no instalado, el propietario
ordena «actualiza». Esta instrucción posterior autoriza instalar ahora la
corrección, sustituyendo la condición de espera únicamente para esta entrega.
No declara éxito de extracción ni concede nuevas inferencias o cuotas.
RF12/RF13, RNF05/06/07/10, RB05/07.

## Contenido y pruebas

- Incluye explicación visible de autorización bloqueada, reconsulta de estado
  sin reenviar imagen y conservación de campos/errores de DEC132.
- 208frontend/lint/typecheck/build PASS en DEC132; sin cambios de lógica
  posteriores. No se repitieron esas pruebas para afirmar nueva cobertura.
- `node operations/mobile-node.mjs npm run cap:sync` PASS:build9.846s,
  solo pluginCapacitorApp9 existente; configuración pública, sin.envbackend.
- `node operations/mobile-node.mjs npm run android:verify` **PASS1m41s**,
 0errores/18avisos de lint conservados;JUnit/instrumentationAPKUP-TO-DATE,
  no nueva ejecución física de instrumentación.
- Firma válida y certificado igual745784da…99d92d; manifiesto compilado completo
  y permisos idénticos al APK previo.
- 23assetswww SHA256 coinciden con APK;26public incluyendo3extraspreexistentes
  idénticos. IconosF preservados. Texto de prueba agotada, hint accesible y
  reconsulta presentes; sin clavesbackend/.env/entryreview.

## Instalación y postflight

Preflight del InfinixX6885/148027057P015192:APKprevioSHA7c933fe2…f25341,
appId10312/firstInstallTime2026-11-30 20:28:37. Copias antes/después yJSON
en `frontend/.tools/receipt-consent-update-755eca6a-53c6-4f4c-bdd0-ae91fb794d9b`.

APK exclusivo:
`FinControl-autorizacion-OCR-755eca6a-53c6-4f4c-bdd0-ae91fb794d9b-debug.apk`,
8708848bytes/SHA256
`261bc70daba8cb532c3a357b121878c4d47be14aaa9cc7e84200055cb1c8d88a`.

`adb -s 148027057P015192 install --no-streaming -r <APK>` **Success**.
APK instalado extraído/hashidéntico;appId/primera instalación/notificaciones
conservados. lastUpdateTime2026-12-08 15:29:15,postflight20:29:36.892UTC.
[Evidencia](receipt-consent-android-update-755eca6a-53c6-4f4c-bdd0-ae91fb794d9b.json).

Sin uninstall/clear/grants/downgrade, cuenta abierta por agente o datos privados
examinados. Actualizaciónsinborrado y metadatos no equivalen a inspección del
contenido financiero. Sin API/SQL/.env/cuotas/marcadores/reinicios/inferencias
tocados; la sesiónDEC131 conserva su plazo y contador originales.

## Límites

Instalar no habilita más lecturas ni reactiva una prueba utilizada.
La extracción sin campos sigue pendiente; no se certifica precisión ni éxito
Android→Google, ni se cambia el borrador por guardado automático.
No nueva captura/TalkBack; propietario debe revisar el aviso en pantalla.
Sin commit/push/PR, rama feature/f03-violet-design/trabajo previo conservado.
Propuesta posterior: `fix(receipts): deliver consent availability feedback on Android`.
