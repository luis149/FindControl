# Nueva prueba móvil y espera HTTPS — DEC-131

2026-12-08. Estado EN_REVISION; lectura humana pendiente.
Agente principal Backend/QA/Seguridad/DevOps secuenciales, sin revisión independiente.

## Autorización y condición de entrega

Humano «si y tambien actualiza el apk luego de la prueba al saber que fue exitorsa,
porque extrage la imagen local».
Autoriza un intento ficticio nuevo y **actualizar APK solamente tras extracción
exitosa confirmada**. Se mantiene APKDEC129 para la prueba: ya admite proveedor/
consentimientoGoogle; la corrección principal se aplica en servidor.
Elegir/previsualizar la imagen no equivale a hacer OCR.

## Defecto reproducido sin cuota

Se ejecutó un ensayo HTTPS real en puertoefímero/loopback, con auth/BD/motor
dobles y retraso11500ms; no Google ni SQL. Antes de corregir:
`connection_interrupted:true`,elapsed10049ms. La configuraciónglobal de
Fastify corta sockets inactivos tras10000ms, aunque Gemini admite30s.
Es un defecto real compatible con el fallo anterior; **no demuestra por sí
solo cuál fue la causa exacta de DEC129**, cuyo diagnóstico se perdió.

## Corrección verificada

- `receipts/routes.ts`: después de validar el cuerpo/imagen, idle35000ms
  solo durante la esperaOCR. Restaura timeoutprevio al terminar, inclusoerror.
  Timeoutglobal10000ms,deadlineGemini30s,cliente30s,readtimeout/cotasbody/
  autenticación/consentimiento/cuota/concurrencia se conservan.
- Injectusa socketdoble sinsetTimeout: guardia de capacidad evita error500 en
  dobles, no salta configuración en sockets reales.
- Prueba unitaria verifica35000→10000 para éxito y fallo del motor.
- Script `operations/verify-receipt-idle-timeout.mjs` requiereflagoffline,
  usa TLSrealCAvalidada,auth/motor/BDdobles,sin.env/Google/SQL.
- [Regresión final PASS](receipt-idle-regression-5a98bdef-b4c5-4d37-8de7-99dc996ccfcd.json):
  HTTP200/11560ms,timeoutprocesamiento35000/restaurado10000.
- [Primer informe de regresión](receipt-idle-regression-afd02ca2-7190-41cb-819a-9315fdf2e51a.json)
  conservadoFAIL: HTTP200/11551ms ya correcto, pero hookonResponse no permitía
  observar timeoutrestaurado antes de cierre. Se corrigió observación a onSend,
  manteniendoassert10000 (sin debilitarla).
- 312backend/312PASS,lint/buildPASS. Frontend200PASS/lint/typecheck/build de
  DEC130 sin cambios adicionales. No CapSync/Gradle/APK/install enDEC131.

## Sesión temporal nueva

- Lanzador acepta permisoDEC131 separado y carpeta `storage/receipt-mobile-dec131`;
  no se borran/rearmanDEC129/128/112/115. Sigue1imagen/cuenta sintética/30min,
  modelo3.5FlashLite600tokens/cuotaOCRglobal3UTCexistente, diagnóstico seguroDEC130.
- DEC129 agotada cerrada mediante su archivo `stop`, api_stopped20:00:08.581UTC;
  sin matar procesos ajenos, sin borrar marcadores.
- Comando backend:
  `node operations/start-gemini-receipt-mobile.mjs --confirm-dec131-one-synthetic-mobile-image`.
- Jobsh_2573f6e09001UswYmuKMh1j6iX/PID20116, inicio20:01:46.122UTC/
  expira20:31:46.122UTC (15:31:46Ecuador). No reusar esta autorización.
- HTTPS3443loopbackCAstrict:live200/ready200/receiptsocr401. USBreverse3443
  restablecido--no-rebind. MarcadorprevioDEC129presente/nuevo reserved1ausente
  al comprobar arranque. Ninguna nueva llamadaGoogle desde agente.
- App financiera/SQLcuentas no examinados, solo consultaIDcuentasintética para
  guardia del lanzador. .envintacto/chatapagado/ningúngastoguardado.

## Revisión humana requerida

Usar misma cuenta de pruebas: Perfil → Revisar factura de ejemplo →
elegir de Descargas `FinControl-prueba-OCR-DEC129.png` → Previsualizar →
Comprobar lectura → autorizarGoogle → Enviar imagen y extraer campos.
Una lectura; no fotografías reales ni «Cargar campos ficticios» deldemoinferior.

Esperar respuesta/avisar campos mostrados. `outcome.json` prueba validación de
salida del servidor, pero no acredita por sísolo precisión ni pantallaAndroid.
**No instalarAPKcorregido hasta resultado exitoso confirmado.** Permiso de
actualización posterior ya concedido bajo esa condición; conservar firma/datos.
Si falla, leer diagnóstico seguro, no volver a enviar sin permiso nuevo.
Sin commit/push/PR, sin aprobaciónfase10/manuscrito/guardadofinanciero.
