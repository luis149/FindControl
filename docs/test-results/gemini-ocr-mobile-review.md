# Gemini OCR en teléfono — DEC-129

2026-12-08. Estado EN_REVISION. APK instalado y API temporal lista;
lectura humana desde teléfono PENDIENTE. Agente principal Backend/Mobile/
Seguridad/QA/DevOps secuenciales, sin revisión independiente.

## Autorización y alcance

Tras ofrecer actualizarAPK y probar desde teléfono, humano «HAZLO».
Se limita a una lectura ficticia nueva, con consentimiento explícito en pantalla,
30minutos, cuenta sintética previamente declarada. No reusa permisoDEC128.
RF12/RF13/HU08/RNF01/02/03/05/06/07/10/RB05/06/07/08.
Sin nuevos permisosAndroid, desinstalación, borrado o activaciónMichiConsulta.

## Cambios de control

- `runtime.ts`: permite receiptOverride y restricción de identidad, como ya
  hacía el ensayo de asistente, sin crear un segundo motor/cuota.
- `app.ts`/`receipts/routes.ts`: allowedUserId opcional,403 para otras cuentas
  antes de leer imagen/consultar proveedor;401 anónimo. No cambia modo normal.
  OpenAPI actualizado con403,47operaciones/33paths.
- `operations/start-gemini-receipt-mobile.mjs`: flagDEC129 obligatorio,
  `.env` debe mantenerchat/OCRapagados, parámetrosGemini solo enmemoria.
  Modelo3.5FlashLite,600tokens, misma cuotaOCR global3UTC sin reset.
- Solo consulta parametrizadaID de `luis@findcontrol.test` activo con rolapp;
  no enumera cuentas, contraseñas, sesiones ni registros financieros.
- Estado exclusivo `storage/receipt-mobile-dec129/active.json` impide rearmar.
  Un marker `reserved-1.json` antes de gastar cuota, incluso tras fallo.
  Queda sin disponibilidad tras1intento; resultado de extracción no contiene
  metadatos de cuenta en evidencia. Sin reintento/fallback.
- Expiración real comprobada por reloj antes de extracción/reserva, timer30min
  y archivo `stop` para cierre temprano. No se omite deadline tras suspensión.
- No crear nuevos intentos ni borrar/rearmarDEC129/DEC128/DEC112/115.

## Pruebas

- 310backend/310PASS (incluye guardiaDEC129 y rechazoA/B/anónimo sin proveedor),
  lint/typecheck/buildPASS, script `node --check` PASS.
- 199frontend/199PASS,lintPASS. typecheckPASS enDEC127 (sin cambioUI posterior).
- `cap:sync` PASS,build26.339s,pluginCapacitorApp9único.
- `android:verify` **BUILD SUCCESSFUL3m55s**,0errores18avisos existentes,
  JUnit/instrumentationAPKUP-TO-DATE; sin nuevoE2E/instrumentación física.
- Firma válida/mismo certificado745784da…99d92d; manifiesto compilado y permisos
  idénticos al APKprevio.23assetswwwSHAiguales+3extrasantiguosidénticos,
  logoF intacto, consentimientoGoogle/provider_consent presentes,
  sinclavesbackend/.env/entryreview.

## Actualización real

PreflightAPKprevioSHAa096b650…57fe01,appId10312/firstInstallTime2026-11-30
20:28:37. Copias antes/después y verificaciones en
`frontend/.tools/gemini-ocr-update-f6f5f19d-8c7f-408d-b5a0-ba1a1a3d1e1c`.

APK exclusivo `FinControl-GeminiOCR-f6f5f19d-8c7f-408d-b5a0-ba1a1a3d1e1c-debug.apk`,
8708848bytes/SHA256
`7c933fe2f5f32a388a4cbeb927c071cb25c860a86b95b04471196bcd30f25341`.

`adb -s 148027057P015192 install --no-streaming -r` **Success**.
APK instalado extraído/hashidéntico;appId/primera instalación/notificaciones
sin cambios. lastUpdateTime2026-12-08 14:37:30,postflight19:37:52.969UTC.
[Postflight](gemini-ocr-android-update-f6f5f19d-8c7f-408d-b5a0-ba1a1a3d1e1c.json).
No uninstall/clear/grant/downgrade/login por agente; no cuenta inspeccionada.

FixturePNGficticio1000×600/30763B copiado conADB a
`/sdcard/Download/FinControl-prueba-OCR-DEC129.png`, destino previo inexistente.
SHA db6e166910a7beac2a39772fc2a2cfb281825fecdb32908d4ab46b3bf15c66de.
Archivo no se envía automáticamente aGoogle ni se borrará sin permiso.

## API temporal

`node operations/start-gemini-receipt-mobile.mjs --confirm-dec129-one-synthetic-mobile-image`.
Jobsh_25726d271001Y2j9to2seHKCS7/PID9628, loopbackHTTPS3443.
Inicio2026-12-08T19:34:55.055Z,expira20:04:55.055Z (15:04:55Ecuador).
USBreverse3443restablecido--no-rebind;sinfirewallniinterfacesnuevas.
TLSvalidadoCAexistente/SNIlocalhost/rejectUnauthorizedtrue:
live200/ready200/receiptsocr401/assistantstatus401. Antes delhandoff
se comprobó que aún no existíareserved-1; ninguna llamadaGoogle automática
desde el agente. No certificar consumo final hasta revisar resultado tras uso.
PostgreSQLyaactivoenloopback, sinrestart/migraciones/borrado.

## Pasos para propietario

1. Abrir Perfil → Revisar factura de ejemplo, con la cuenta de pruebas.
2. Autorizar vista local → Elegir imagen local → Descargas →
   `FinControl-prueba-OCR-DEC129.png` → Previsualizar.
3. En «Leer campos de la imagen»: Comprobar lectura; debe informarGoogleGemini.
4. Marcar consentimientoGoogle y pulsar «Enviar imagen y extraer campos».
   Un intento disponible; no enviar fotos reales. Confirmar revisión no guarda.

Usar la sección real superior, no «Cargar campos ficticios» de la demostración
inferior. El resultado esperado es TiendaSintética/2026-12-08/20.05USD.
MantenerUSB/computadora; avisar si falla, no intentar rearmar. Evidencia futura
`outcome.json` acredita validación de salida del servidor, no por sí sola que
el teléfono mostró los campos o que coincidieron con fixture: revisión humana.

Sin commit/push/PR, rama feature/f03-violet-design/cambiosprevios conservados.
Sin aprobaciónfase10/manuscrito/seguridadintegral ni guardado financiero nuevo.
