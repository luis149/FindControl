# Backend — FinControl

## Configuración en otro equipo

Seguir [la guía para una copia limpia](../docs/CLONE-SETUP.md), no repetir los ensayos
históricos de este documento en una instalación existente. `.env.example` documenta
las variables sin claves; `.env` se genera con credenciales propias tras verificar BD/grants.
`npm.cmd run config:check` valida configuración/TLS sin conectarse a PostgreSQL.
El modo de preparación `--fresh-installation` no necesita el DPAPI del autor;
solo genera archivos nuevos, no ejecuta SQL. No fue ensayado de extremo a extremo
en otra computadora en esta corrección. No hay modo producción/remoto autorizado.

## Último incremento — DEC-054
- GET/PATCHme/preferences implementados en planning con sesión/propietario, booleanos estrictos, flagsIA/OCRfalse.186/186localesPASS, lint/typecheck/OpenAPIcheckPASS;40operaciones/26paths. Pruebas nuevas de preferencias con dobles, sin SQLreal nuevo ni migraciones. Ensayo53 consumado no se repite ni certifica estas rutas añadidas después.
- [UI/avisos locales y límites](../docs/test-results/phase-08-mobile-planning.md). Sinservidor/permisos/Androidfísico/DEV/cuenta habitual tocados. Fase8 EN_PROGRESO/no9.

## Estado vigente — fase8 EN_PROGRESO, DEC-051
- **DEC-053 FINAL:** `test:db:planning`ejecutado una vez, **10checksAPIinject/authArgon2/PostgreSQLrealesPASS**, test vacío tras retirada propia, sinDEV/cuenta habitual. **183/183 locales PASS**, lint/typecheck/build/sintaxisMJS/OpenAPIcheckPASS. [Resultados/límites](../docs/database/phase-08-planning-validation.md). No repetir este comando sin nueva tarea/autorización; no HTTPSsocket/Android8/UI/entregaSO/preferencias todavía. Las entradas176/sinSQL siguientes conservan el incremento anterior.
- Propietario aprueba cierre7/inicio8. Retoma DEC-052 confirma segundo incremento:14 operaciones planning, repositorioSQL e idempotencia común con movimientos; recálculo de alertas en cambios financieros y zona. **176/176 backend PASS**, lint/typecheck/build/OpenAPI reproduciblePASS,38operaciones/25paths. [Plan y límites](../docs/phases/phase-08.md), [informe](../docs/test-results/phase-08-planning-api.json).
- Tests nuevos con Fastify real e identidad/persistencia/SQL dobles; sin PostgreSQL real de8, pantallas ni entregaSO. Archivadas sin entradas hasta reactivar; preferencias API pendientes. Frontend61previo no reejecutado. Demo no reabierta; datos/configuración conservados. [Ensayo aislado propuesto, no ejecutado](../docs/database/phase-08-planning-validation.md). No ejecutar migraciones/ensayos consumidos por estas notas; sin autorización9/commitpush.

## Historial — fase7 DEC-049
- Backend sin cambios:142/142pruebasprevias y ensayoHTTPSPostgreSQLDEC047 conservados, no reejecutados por revisiónUI. Frontend61/61,Androidreviewaislada1/1PASS5.948s y TalkBackhumano positivo; [resultados y límites](../docs/test-results/phase-07-review-completion.md). Sin SQL/nuevosservicios/cuenta habitual. Cierre7 pendiente de aprobación, no8.

## Historial — fase7 DEC-047
- **142/142 pruebas backend y55/55frontend PASS**,lint/typecheck/OpenAPI y AndroidverifyPASS. Ensayo financiero real **AndroidAngular/fetch→HTTPS→PostgreSQL11checksPASS**,CRUD/filtros/categorías/reasignación/replaymismaUUIDysaldosexactos. [Informes/límites](../docs/database/phase-07-mobile-network-validation.md).
- Recuperación5435 y reensayo autorizadosDEC047 finalizados, testvacío yAPI/reverse/fixturepropiosretirados. No desarrollo/cuenta habitual ni MainActivity/Keystore usados en ensayo (actividaddebugsesiónRAM). Pendiente revisión manual/accesible/visual y aprobación7; no fase8/commit/push. No repetir `test:mobile:ledger` ni recuperadores consumados sin nueva tarea/autorización.

## Historial — incremento DEC-044
- Fases0–6 APROBADAS; AppLinks automáticos aplazados DEC039. Cuenta habitual de desarrollo conservada.
- API registra categorías/movimientos cuando recibe auth+ledger; runtime PostgreSQL crea repositorio real. Código: `src/modules/ledger/`.10operaciones financieras con propiedad, validación, filtros/cursor, reasignación e idempotencia transaccional.
- **135/135 pruebas locales**, build/lint/typecheck y OpenAPIcheck correctos. OpenAPI24operaciones/18paths. Ensayo aislado corregidoDEC044 **16comprobaciones APIinject/PostgreSQL reales PASS**, recuperación previa3checksPASS; test volvió vacío y desarrollo/cuenta habitual intactos. [Comandos, informes y límites](../docs/database/phase-07-ledger-validation.md). El bloqueoDEC043 del chequeoACL fue diagnosticado y corregido por OID sin ampliar permisos; informes conservados. No repetir ejecutores/recuperación consumados automáticamente.
- Reasignación de categorías implementada según contrato, conflicto de presupuestos409 y replay204; saldo histórico agregado interno con SUM numeric exacto, sin endpoint nuevo. Integración móvil/Android financiero pendiente. Ensayo no acredita socketHTTPS ni reinicio de proceso; presupuestos fixturesSQL noAPI8. No iniciar limpiadores/migraciones heredados por estos cambios.
- [Plan](../docs/phases/phase-07.md), [evidencia](../docs/test-results/phase-07-ledger-api.json). Fase7 no aprobada, sin commits/push/despliegue.

## Historial de fases4/5 y operaciones previas

DEC-027: propietario «Si aprobada» cierra5 y luego «Comienza la fase 6» autoriza móvil. Backend no modificado por iniciar6; evidencia y limitaciones siguientes conservadas. Menciones de aceptación pendiente corresponden a entrega anterior.

DEC-026 completa entrega técnica auth/perfil/reset local y OpenAPI, para aceptación humana. [Revisión/criterios](../docs/architecture/phase-05-review.md), [contrato generado](../docs/architecture/openapi.json), [regeneración](../docs/architecture/openapi.md).94/94+build/lint/typecheck correctos; npmci195/audit0 y ensayos realesSQL/SMTP previos conservados. No nuevas conexionesBD/env/CA/proveedor externo ni UI. Visuales solo al desarrollar aplicativo móvil; paquete DEC-025 archivado, NOactivar.

Base implementada: Fastify/TypeScript, configuración estricta, pool `pg`, transacciones, errores, salud, cabeceras/CORS, archivos internos y logs seguros. Runtime PostgreSQL registra auth/perfil; `createApp` sin dependencia auth conserva barrera401. Rutas pendientes siguen cerradas; no CRUD financiero HTTP, prototipo ni storage servidos. Ensayos fase4 SQL/respaldo/restauración y HTTPS Android manual conservados; [límites](../docs/database/phase-04-validation.md).

## Verificación local
Desde `backend/`:
```powershell
npm.cmd ci --ignore-scripts --no-fund --no-audit
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run docs:openapi:check
npm.cmd test
```
- Los comandos operativos de BD descritos abajo no son parte de esta verificación local; requieren el alcance/autorización correspondientes.
- `npm test`: build y pruebas locales; incluyen dobles unitarios explícitos, no certifican BD/TLS.
- Resultado vigente: **183/183**, lint/typecheck/build y OpenAPI reproducible correctos. BD/SMTP dobles explícitos en pruebas locales, Argon2 real; ensayoSQL8 separado10checksPASS, no forma parte de npm test/CI. Se conservan regresiones del material histórico sin arrancar navegador ni crear más paneles.
- `docs:openapi` genera JSON desde esquemas registrados, `docs:openapi:check` detecta deriva; sin servicios/BD/env/Swagger UI/dependencias nuevas.
- `test:db:base`: ensayo de solo lectura con DPAPI existente y rol `fincontrol_test_app` real; verifica marcador/destino vacío, API inyectada Fastify y salud 200/readiness 503/privado 401. No usa password admin, migraciones, escrituras ni red HTTP/HTTPS.
- `ops:verify-development`: verificador inicial de paso A, exige base vacía; **no corresponde después de B**. Ya ejecutado correctamente antes de migrar, no repetir SQL.
- `ops:verify-development-schema`: comprobación vigente posterior a B, desde migrador/pool app nuevos read-only; versión, dueño/inventario, ACL y API inject con BD real. No escrituras CRUD, `.env` ni TLS físico.
- `.github/workflows/backend.yml`: CI preparado, no ejecutado remotamente ni publicado. Windows por la regresión DPAPI sintética; acciones fijadas por SHA consultado. No usa secretos reales ni ejecuta integración de BD en CI.

## Arranque HTTPS local (A/B/C ya realizados; no repetir)
1. Usar `.env.example` como referencia pública; la [guía operativa](../docs/database/phase-04-local-operations.md) prepara configuración privada solo después de verificar BD/grants, sin sobrescribir `.env`.
2. Desarrollo/roles y esquema/permisos ya existen; test conserva estado vacío tras ensayo autorizado. No ejecutar bootstrap ni migración desarrollo otra vez.
3. Certificados preparados, CA instalada manualmente en teléfono según propietario y HTTPS físico revisado. Sin confianza global Windows ni firewall modificados. Servidor vence2026-12-27; renovar mediante tarea controlada.
4. Desde backend, `npm.cmd run build` y `npm.cmd start`. La API escucha únicamente `127.0.0.1`, puerto 3443 por defecto. Sin claves/certificado no arranca; no degrada a HTTP.

`.env` privado ya existe, ignorado y con ACL solo usuario actual. No mostrarlo ni sustituir rol app por migrador. Arranque crea/verifica storage privado, requiere PEM válido y no degrada a HTTP. No servidor persistente/reverse activos al finalizar esta entrega.

### Salud y límites actuales
- `GET /v1/health/live`: 200, solo estado del proceso; no prueba BD.
- `GET /v1/health/ready`: solo loopback, ignora X-Forwarded-For; 200 únicamente si la consulta comprueba destino/rol mínimo, PostgreSQL localhost, permisos base y presencia de 15 tablas. No certifica todos los índices ni versión semántica de migraciones: inventario/contratos se revisan además antes de operación.
- Readiness 503 real es esperado en test vacío: **no se oculta el esquema faltante**.
- JSON máximo 64 KiB, sin coerción/eliminación silenciosa de campos. Barrera privada antes de parsear cuerpo.
- CORS solo orígenes HTTPS exactos configurados; sin wildcard/credenciales. CORS no autentica clientes nativos.
- Salud:60/min/ruta/IP. Registro5/IP/h, login30/IP/15min y5reservas/identificador/15min; éxito libera reservas. HMAC efímero sin emails en claves,10000contadores/failclosed503. Requestreset3/identificador/h y10/IP/h solo al habilitar local-test. Sin configuración, recuperación503; SMTP no se inicia por defecto. Limitadores de una instancia, no distribuidos.
- Logger automático Fastify desactivado; logs propios JSON allowlist de eventos/run_id/request_id/status sin URL/query/cuerpo/Authorization/PII ni SQL/stack. stdout local, sin collector ni rotación activados.
- Pool máximo10 y timeouts; `withTransaction` mismo cliente, COMMIT/rollback real. Auth/perfil A/B/anónimo y refresh concurrente ensayados en test con rolapp real; no autorización de recursos financieros fase7.

## Ensayos operativos y siguiente puerta
- `test:db:planning`: ensayo dedicado8 autorizadoDEC-053 y ya consumado con10checksPASS; migración/grants/COMMITsintético/retirada propia solo test. No ejecutar automáticamente ni reutilizar limpiadores antiguos. `operations/planning-trial-scope.mjs` valida destino/hashes/inventario/fixtures/snapshotlocks y preservaSQL ante fallo. [Informe y límites](../docs/database/phase-08-planning-validation.md).
Preparación y A/B/C/D completados: [guía](../docs/database/phase-04-local-operations.md). **No repetir preparador, SQL A, migración B ni configurador C.** API/reverse cerrados al finalizar revisión física.

`npm run test:tls:local` comprueba socket HTTPS efímero real con CA explícita, rechazo de cadena no confiable/nombre incorrecto y cierra listener. No usa BD real ni prueba Android.

- `test:runtime:local`: socket HTTPS real efímero con desarrollo read-only, logs/cierre/errores; no instala CA ni toca Android. Requiere preparación local existente.
- `test:db:phase04`: **solo con autorización específica** de migración/COMMIT/respaldo/restauración/limpieza sintética en test. Ya ejecutado correctamente DEC-020; no es parte de npm test/CI ni comando de arranque. Ver [custodia y fallos](../docs/database/phase-04-validation.md).
- `test:db:auth`: **solo con autorización específica**, migra test vacío, aplica grants existentes, registra usuarios ficticios por API y prueba sesiones/rotación/concurrencia/aislamiento; retira únicamente esquema/versionado propios tras éxito y verificación de inventario/snapshot/locks. Ya ejecutado DEC-023; NO repetir automáticamente. Ante fallo conserva estado y reporta sin secretos; no limpia en finally. No socketHTTPS/Android/SMTP ni acceso desarrollo.
- `test:smtp:local`: HTTPS+SMTP TLS sockets reales con CA existente, BDdoble explícita; captura `.test`/sinrelay/externos y cierra puertos. Ya ejecutado DEC-024; certificados leídos sin modificarlos.
- `test:db:reset`: **solo con autorización específica**, amplía ensayo auth con SMTP TLS y recuperación real en test. DEC-024 final13checks/testvacío/SMTPcerrado; fallos y limpieza específica preservados en [guía](../docs/database/phase-05-local-recovery.md). No repetir por inercia ni ejecutar limpiador del UUID83a5153c como tarea rutinaria.
- `test:review:browser` y `review:auth`: materiales históricos conservados, **NOactivar/repetir** (DEC-026). El propietario descartó paneles/guías backend; no son puerta de cierre. Rutas de herramienta siguen fuera de npm start.
- Archivos internos no tienen endpoints, ownerId solo de sesión futura; OCR/IA siguen desactivados.

Fase4 APROBADA; fase5 EN_REVISION, aprobación humana PENDIENTE, sin revisor independiente. Recuperación local opt-in/deshabilitada por defecto, `.env` intacto, cola no durable/202no garantiza entrega; pantalla/resetAppLinks/clienteKeystore/Android en fase6, todavía no iniciada. No más demostraciones backend; entregar resumen técnico y solicitar aprobación. Sin commits/push/PR, CI remoto ni despliegue.
