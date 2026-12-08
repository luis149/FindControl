# Activación OCR para una nueva prueba — DEC-135

2026-12-08. Estado EN_REVISION; sesión lista, prueba humana pendiente.
Agente principal Backend/QA/Seguridad/DevOps secuenciales, sin revisión independiente.

## Autorización y límite

Humano «Activa el OCR que voy a hacer una prueba para ver si me extrae los datos».
Se habilita **un intento adicional con imagen ficticia**, consentimientoGoogle
en la app, cuenta de pruebas declarada y duración30min. No activa MichiConsulta
ni permite fotos personales bajo esta autorización.
RF12/RF13/HU08/RNF01/02/07/10/RB05/06/07.

El contadorOCR tenía3intentosUTC consumidos. DEC135 eleva el máximo global
de3a4 **solo para esta sesión en memoria**, manteniendo el límite adicional
de una reserva exclusiva. No se borra/reinicia daily.json ni se cambia.env.
El cuarto intento, incluso si falla, consume esta autorización.

## Implementación y pruebas

- Lanzador `operations/start-gemini-receipt-mobile.mjs` admite flagDEC135/
  carpeta `storage/receipt-mobile-dec135`.
- `mobileReceiptBudgetLimit` admite4 solo con decisión135; decisiones129/131
  conservan3, decisiones desconocidas fallan cerradas. Estado informa límite4.
- Mantiene modelo3.5FlashLite/600tokens, controles de identidad, consentimiento,
  normalización, idleOCR35s, deadline30s y diagnóstico seguro existentes.
- `npm.cmd test` **313/313PASS**, incluye guardia de presupuesto nuevo y
  conservación de límites anteriores; `node --check` del lanzador PASS.
  Sin dependencias nuevas ni cambio de UI/contrato. Pruebas con redGoogle bloqueada.

## Operación

- API ordinariaDEC134 cerrada solo mediante su `stop`, sin matar procesos ajenos:
  api_stopped2026-12-08T20:37:45.376Z, puerto3443 verificado libre.
- Nueva ejecución:
  `node operations/start-gemini-receipt-mobile.mjs --confirm-dec135-one-synthetic-mobile-image`.
- Jobsh_25760ca6b001COH00pHpIBrYzF/PID21032.
  Inicio20:38:12.536UTC/expira21:08:12.536UTC (16:08:12Ecuador).
- Control `storage/receipt-mobile-dec135/active.json`:running,1remaining,
  daily_request_limit4,chatfalse. Archivo `stop` permite cierre temprano.
- API HTTPSloopback3443/TLSCAexistente validada:
  live200/ready200/receipts401/assistant401 sin sesión.
- USBtcp3443 ya configurado y conservado;InfinixX6885 conectado.
- Contador persistente sigue3 tras arranque y healthchecks; reserved-1DEC135
  todavía ausente al comprobar disponibilidad. Ninguna inferencia automática.
- Solo consulta parametrizada de ID de cuenta de pruebas para restringir uso;
  no finanzas/sesiones/contraseñas enumeradas, ninguna escritura financiera.

## Revisión humana

Con cuenta de pruebas, volver a **Comprobar lectura** para descartar estado
anterior no disponible. Si hace falta, seleccionar/previsualizar de nuevo
`Descargas/FinControl-prueba-OCR-DEC129.png`. Marcar consentimientoGoogle y
pulsar **Enviar imagen y extraer campos**. Seleccionar/previsualizar no hace OCR.

Usar solo el fixture ficticio; no activar una segunda lectura sin permiso.
El resultado puede seguir vacío: no afirmar corrección de precisión.
No guardar gasto automáticamente; confirmar revisión solo prepara borrador.
Tras la prueba, revisar resultado/diagnóstico y declaración humana sin
inspeccionar fotos personales ni rearmar marcadores.

APK permaneceDEC133/SHA261bc70d…1c8d88a, sin reinstalar. Marcadores y cuotas
históricos intactos; .env/configuración global/BD no modificados.
Sin commit/push/PR, rama feature/f03-violet-design/trabajo previo conservado.
