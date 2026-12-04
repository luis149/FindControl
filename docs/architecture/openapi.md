# OpenAPI — API implementada de FinControl

**Actualización DEC-063/064:** [ensayo real de reportes](../database/phase-09-reports-validation.md)12checksPASS y testvacío/retiradaown acreditados,227backendPASS; [Inicio/Reportescliente](../test-results/phase-09-mobile-reports.md)95frontendPASS/lint/typecheck/buildPASS. Inventario sin cambios43ops/29paths. GuardarCSVAndroid/aperturaCSVherramientareal yAndroid9 pendientes; móvilal finalconUSBhumano. Las menciones anteriores aSQLpendiente que siguen reflejan la entregaDEC062.

**Vigente DEC-062:** **43 operaciones/29 paths**: suma GET/dashboard, GET/reports/summary y GET/reports/transactions.csv implementados en código. CSV éxito `text/csv`/attachment, errores JSON, filtros y límites documentados desde esquemas/metadatos reales. [Evidencia](../test-results/phase-09-reports-api.md):220backendPASS/lint/typecheck/buildPASS, pruebas nuevas con dobles; sin SQLreal/servidor/UI9. Los inventarios y pendientes anteriores que siguen son historia.

**Vigente DEC-054:**40operaciones/26paths; suma GET/PATCHme/preferences de schemasplanning. FlagsIA/OCRfalse y booleanos estrictos, no activa proveedores ni notificacionesSO por generar contrato. Preferencias probadas con dobles; sin nuevoSQLreal. [Implementación/límites](../test-results/phase-08-mobile-planning.md). Los inventarios38 siguientes son historial.

Estado vigente DEC-051/052: fases0–7 APROBADAS, fase8 EN_PROGRESO. Fuente generada: [openapi.json](openapi.json), OpenAPI3.1.0,38operaciones/25paths. API de planificación implementada en código y probada con dobles, no PostgreSQL real de8 ni servicio levantado. No incluye interfaz Swagger ni otro panel visual.

ActualizaciónDEC-053: [ensayoAPIinject/PostgreSQLreal](../database/phase-08-planning-validation.md)10checksPASS,183/183locales/lint/typecheck/build/OpenAPIreproduciblePASS; sin cambiar inventario de rutas ni iniciar listener. El límite anterior «no PostgreSQL real de8» queda superado por esa evidencia separada; Android/UI/preferencias/entregaSO8 pendientes.

Actualización DEC-040/041: fases0–6 APROBADAS y fase7 EN_PROGRESO. El documento ahora incluye categorías/movimientos implementados en código; su integración financiera PostgreSQL real y cliente móvil aún pendientes. No confundir inventario de rutas con aceptación de fase.

## Fuente única y reproducibilidad
- `backend/src/auth/schemas.ts`: esquemas de entrada/salida reales de autenticación/perfil y metadatos de operación.
- `backend/src/modules/ledger/schemas.ts`: esquemas de categorías/movimientos, filtros y header idempotente.
- `backend/src/modules/planning/schemas.ts`: presupuestos, metas, entradas y notificaciones.
- `backend/src/modules/reports/schemas.ts`: dashboard, resumen por periodo y CSV, allowlists de salida y metadatos del tipo de descarga.
- `backend/src/shared/api-schema.ts`: errores, respuestas y salud.
- `backend/src/shared/openapi.ts`: recoge `onRoute` de Fastify, transforma `:id`→`{id}`, deriva bodies/parámetros/respuestas de los esquemas registrados y deduplica únicamente el esquema común de errores mediante referencia local.
- `backend/operations/generate-openapi.mjs`: crea la app con dependencias auth/ledger/planning/reports de registro que fallan si se invocan handlers, espera ready, obtiene documento y cierra. No abre sockets, no consulta PostgreSQL/SMTP/variables privadas ni genera contraseñas.
- Una ruta concreta `/v1/` sin documentación o con operationId duplicado falla al registrarse. Se omiten wildcard de barrera, OPTIONS/HEAD automáticos y herramientas históricas de revisión.

Desde `backend/`:
```powershell
npm.cmd run docs:openapi
npm.cmd run docs:openapi:check
npm.cmd test
```
El primer comando regenera el JSON; el segundo verifica igualdad byte a byte. La suite también comprueba la reproducibilidad. No requieren `.env` ni autorización de operaciones SQL. No introducir cambios manuales en el JSON generado.

## Cobertura actual
43operaciones/29paths:
- Salud:GET live/ready.
- Auth:POST register/login/refresh/logout/logout-all/reauthenticate/password-reset request/confirm; GET sessions y DELETE sessions/{id}.
- Perfil:GET/PATCH me y GET/PATCH me/preferences.
- Categorías:GET/POST categories, PATCH/DELETE categories/{id}, POST categories/{id}/reassign con clave idempotente y confirm:true.
- Movimientos:GET/POST transactions, GET/PATCH/DELETE transactions/{id}. Header `idempotency-key` obligatorio en escrituras, documentado desde esquema real, con errores403/409 además de validación/autenticación. Querystring y parámetros de ruta derivados de esquemas.
- Presupuestos:GET/POST budgets, GET/PATCH/DELETE budgets/{id}.
- Metas:GET/POST goals, GET/PATCH/DELETE goals/{id}, GET/POST goals/{id}/entries.
- Notificaciones:GET notifications, PATCH notifications/{id} para marcar leído; entregaSO es una capacidad móvil separada, no un endpoint de push.
- Reportes:GET dashboard, reports/summary y reports/transactions.csv; CSV completo acotado, sin truncar, con respuesta no JSON en éxito y errorJSON uniforme.

Los paths incluyen `/v1`; el server de referencia `https://127.0.0.1:3443` no implica que exista listener activo. Bearer solo en privados; refresh/reset se presentan en cuerpo, no query. Readiness restringido a loopback mediante extensión `x-local-only`.

## Contratos y protecciones
- RespuestasJSON200/202 con envoltura data; CSV200 textual,204 sin cuerpo ni content en OpenAPI. Errores con code/message/request_id; Cache-Control:no-store y Retry-After en429.
- Propiedades adicionales en bodies rechazadas, perfiles/sesiones serializados mediante lista permitida. Hashes/passwords/campos internos no forman parte de las salidas. Login/refresh son los únicos que entregan los tokens previstos por contrato.
- Esquemas JSON representan restricciones estructurales reales. Las restricciones semánticas posteriores —normalización de email,15–128puntosUnicode/512bytes, nombre recortado, zona IANA/runtime/BD, token canónico, propiedad y expiración— se explican sin convertir arbitrariamente401/422 en400.
- Descripción explícita de cuotas, rotación/reutilización, fecha absoluta y sesiones revocables. Contraseña semánticamente inválida también consume cuota por identificador, corregido en esta entrega.
- Recuperación503 por defecto, local-test opt-in y `.test`.202 no garantiza entrega; cola local32+1 no durable. SMTP/servicios externos no se activan por generar documentación.

## Comprobaciones y límites
`tests/openapi.test.mjs` cubre inventario, IDs únicos, seguridad, parámetros, esquemas compartidos,204/no-store/Retry-After, referencias locales, artefacto reproducible, filtro de salida y denegación antes de parsear cuerpo. Son verificaciones estructurales/contractuales dirigidas y serialización Fastify; no se afirma certificación por validador OpenAPI externo ni nueva integración PostgreSQL.

Evidencia separadaDEC044: [ensayo financiero APIinject/PostgreSQL real](../database/phase-07-ledger-validation.md),16comprobacionesPASS. No equivale a integración HTTPSsocket/Android ni a auditoría independiente.

Quedan fuera por no implementados: exportación personalJSON/borrado de cuenta, OCR/IA, cuentas y ampliaciones. Dashboard/reportes/CSV están implementados en código con SQL/Android/herramientaCSVreal pendientes. El saldo histórico se expone dentro de dashboard, separado del neto del mes. Mantener límites de evidencia por fase; no generar rutas ficticias para aparentar cobertura.

La aplicación móvil, almacenamiento Keystore, pantallas de recuperación/AppLinks y pruebas visuales del aplicativo corresponden a fase6 y posteriores. Los materiales anteriores de revisión backend se conservaron como historial, sin activarlos ni generar nuevos paneles/PDF (DEC-026).
