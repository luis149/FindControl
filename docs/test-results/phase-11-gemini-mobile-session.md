# Sesión móvil Gemini limitada — DEC-115

## Confirmación humana y cierre solicitado

El propietario confirma «Prueba mas que probada y esta bien buena»; se registra
prueba humana satisfactoria del asistente en el teléfono. No se deduce número
exacto de consultas, tokens, contenido ni aprobación integral de fase.
Después acepta cerrar la sesión al cambiar a Build y decir «pilas mi locomotora».
Cierre ordenado solicitado mediante `storage/assistant-mobile-dec115/stop`;
cuentas, reservas y evidencia se conservan. No nuevas consultas del agente.

**Cierre confirmado:** `api_stopped`2026-12-08T05:36:49.678Z,
estado `stopped/ai_enabled:false/accounts_deleted:false`, puerto3443sinlistener.
Una reservaDEC115(`reserved-1.json`), contador global3(2DEC112+1DEC115).
No se registró uso de tokens por esa llamada móvil: no inventar cifra.
El `remaining_attempts:0` del estado cerrado expresa sesión inhabilitada,
**no cinco intentos consumidos**; las reservas son evidencia del uso.
No borrar/rearmar marcadores para recuperar los restantes.
Prueba humana EN_REVISION con valoración favorable; fase no aprobada integralmente.

2026-12-08, **EN_PROGRESO** para prueba humana, fase11 EN_REVISION.
Agente principal Backend/QA/DevOps secuenciales, sin revisión independiente.
Autorización: «actívalo», «ya» fueraPlan; elección explícita de datos ficticios,
cuenta `luis@findcontrol.test`. Hasta **cinco intentos NUEVOS**, no garantía de
cinco respuestas; sin reintentos ni uso de cuenta habitual. Cada pregunta
independiente, como se explicó al propietario.

## Implementación y alcance

- `modules/assistant/limited-session.ts`: marcador y reservas exclusivas
  persistentes, máximo5 incluso si cambia díaUTC o hay fallos.
  No rearmar/borrar `storage/assistant-mobile-dec115/attempt.json`.
- `routes.ts`/`app.ts`/`runtime.ts`: inyección de motor de sesión y allowlist de
  identidad derivada del servidor. Status/POST y disponibilidad de preferencias
  quedan deshabilitados para demás usuarios. Autenticación/consentimiento por
  consulta y propiedad de agregados intactos. Sin ID/correo del cliente que
  pueda autorizar acceso. OpenAPI de payloads no cambia.
- `planning/routes.ts` evalúa disponibilidad IA por identidad, no solo flag global.
- `operations/start-gemini-mobile-session.mjs`: modelo fijo
  gemini-3.5-flash-lite,900tokenssalida,1h,proveedoresOCR/SMTPapagados,
  HTTPSloopback3443/CORSexactohttps://localhost.
- Cuenta existente comprobada por SELECT parametrizado solo de su ID/estado;
  sin contraseña, enumeración, contenido financiero ni login del agente.
  La declaración de que contiene datos ficticios es humana: no se inspeccionaron
  movimientos para certificarlo. Enviar solamente preguntas sintéticas.
- `.env` persistente no se modifica; AI_ENABLEDfalse exigido antes. Configuración
  Gemini activada solo en memoria para ese motor/identidad. Clave solo backend.
- Cuota compartida se configura7 (2 ya consumidosDEC112+5nuevos autorizados),
  **sin reiniciar su contador**. Límite independiente de sesión5 persiste y
  bloquea aunque cambie día. UI anuncia5 para esta sesión. No confundir con
  cinco intentos adicionales ilimitados por reinicios.
- Al gastar5, motor deja de estar disponible; al cumplirse1h API se cierra.
  Datos/cuentas no se borran; no migraciones ni APK nuevo.

## Evidencia de activación

- Backend `npm.cmd test`: **298/298 PASS**, incluye allowlistA/B y cuota
  concurrente5/no rearmado; pruebas con dobles no enviaron inferencias.
- `npm.cmd run lint` y `npm.cmd run typecheck`: PASS; build incluido en test.
- `node --check operations/start-gemini-mobile-session.mjs`: PASS.
- APIDEC114 detenida ordenadamente mediante su markerstop a05:24:05UTC;
  estado y cuentas conservados. Job anterior terminó correctamente.
- Sesión nueva job `sh_2541bfe34001V5J6eccsO36xoq`, PID15768,
  started_at2026-12-08T05:24:14.918Z, cierre máximo aproximado06:24:15UTC
  (temporizadores sujetos a suspensión del equipo).
- Comando:
  `node operations/start-gemini-mobile-session.mjs --confirm-dec115-five-synthetic-mobile-attempts`.
- Estado en `backend/storage/assistant-mobile-dec115/active.json`;
  cierre anticipado por archivo `stop` en esa carpeta. No reejecutar marcador
  existente automáticamente ni ampliar límite sin decisión nueva.
- TLS con CAexistente/SNIlocalhost/rejectUnauthorizedtrue:
  live200/ready200/assistantstatus401anónimo. USB3443 previamente creado se
  conserva. Sin bypass/cambio de firewall/CA.
- Contador compartido al terminar preparación aún2 (los deDEC112):
  **ninguna consulta nueva de Gemini enviada por el agente**.

## Prueba humana pendiente

1. Iniciar sesión con la cuenta ficticia indicada.
2. Perfil→Consultar asistenteIA→Actualizar disponibilidad.
3. Seleccionar mes con datos ficticios, escribir pregunta y consentir cada envío.
4. Máximo3entradas/minuto (cuota previa conservada): si sale límite temporal,
   esperar al menos60s; no pulsar repetidamente ni asumir más intentos concedidos.
5. Informar resultado y pedir apagado al terminar. Errores de proveedor consumen
   intento reservado; revocar/cancelar no retira datos ya enviados aGoogle.

No certifica E2E hasta observar resultados humanos; sin aceptaciónfase,
commit/push/PR. Previa confirmación humana de pantalla pendienteDEC114 registrada
como revisión del estado apagado solamente. OCR manuscrito/auditoría integral
aplazados. Propuesta de commit tras permiso y separación del trabajo previo:
`feat(assistant): bound mobile Gemini trial to synthetic account`.
