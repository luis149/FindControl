# Fase 8 — Presupuestos, metas y alertas

- **VIGENTE DEC-061:** propietario confirma los siete pasos de notificaciones («Está todo bien, funciona»/«Si todo esta bien») y autoriza registrar con «hazlo». **Revisión manual del APK independiente APROBADA**; pendiente humano de canal bloqueado cerrado en ese alcance. [Declaración y límites](../test-results/phase-08-notification-review-apk.md): sin captura/informe del teléfono ni nueva prueba automatizada; no certifica configuración del paquete habitual. Aprobación8 se mantiene y fase9 sigue EN_PROGRESO. Las entradas de pendiente siguientes son historia.

- **DEC-060 — seguimiento del pendiente aceptado:** humano autoriza APK independiente de revisión del canal bloqueado, sin USB ni cuenta/API/SQL. [Archivos/comandos/uso/hash](../test-results/phase-08-notification-review-apk.md). EntregaAPKraíz4.82MB **EN_REVISION**,86frontend/lint/typecheck/build44sPASS/lintAndroid0errores16avisos/manifiestofirmaassetsverificados; instalación/ejecución física **PENDIENTES**. No reabre aprobación8 ni cierra el pendiente por compilar.

- **Cierre humano DEC-0582026-12-02 — APROBADA:** propietario **«Si comienza»** ante pregunta explícita sobre cerrar8conpruebacanalAndroidbloqueadoPENDIENTE ycomenzar9. Excepción aceptada; esa prueba no se declara ejecutada. Evidencias y otros límites de ensayo se conservan. Ninguna repetición SQL/Android/cuenta; [fase9](phase-09.md) autorizada, no aprobada. Notas siguientes EN_REVISION/no9 son historial anterior a esta aprobación.
- **Vigente DEC-057 FINAL2026-12-02 — EN_REVISION:** [ensayo AndroidHTTPSPG conectado](../test-results/phase-08-mobile-planning-network.md)1/1PASS519.212s/seischecks, revisiónhumana«Todo esta perfecto», propio aporte10→240/200120%. Budget100/100/saldo−100sinmetas, prefs/avisos/replay/aislamiento ylimpieza/testvacío/recursoscerradosPASS; postflightlectura sinresiduos activos.189backendPASS trasfixguarddumpsys,81frontend/Androidverify4m27s previos. Aprobación8PENDIENTE/no9. StorageRAMdoble/canalAndroidoff/reinicioproceso/p95/a11yintegral ydetallevisual pendientes según límites, no certificación/trasladounilateral. Notas EN_PROGRESO/esperas siguientes históricas.
- **DEC-057 EN_PROGRESO:** Wi-FiADB cifrada sin USB verificada; [nuevo ensayo conectado y guía humana](../test-results/phase-08-mobile-planning-network.md) preparado con API/PGtest/Angular/avisos reales y almacenamiento ficticioRAM separado. Regresión/build pendientes; no ensayo financiero nuevo aún, no repetir53. Sigue sin aprobación8/9.
- DEC-057 vigente: regresión188backend/81frontend/buildAndroid4m27sPASS, APKapp/testactualizadosporWiFi yjobdedicadoiniciado. Resultado financiero/humano pendiente; no9/aprobación8.
- **DEC-056 preparación2026-12-02:** [arnés nativo de avisos](../test-results/phase-08-native-alert-review.md) con permiso por botón/dialogohumano, aislamiento sin sesión/API/SQL y limpieza de fixturesUUIDpropios.78/78frontendPASS; compilación/ensayo físico pendientes al registrar. No concesiónADB ni aprobación8.
- DEC-056 vigente: compilaciónAndroidPASS3m33s, intento de instalaciónBLOQUEADA en preflightPHONE_AWAKE_UNLOCKED_REQUIRED, antesdeambosinstall. Esperar desbloqueo/pantallaencendida humanos; sin arnés/ensayonativoreal/permisos activados. Fase8 sigueEN_PROGRESO, no aprobación8/9.
- RetomaDEC-056humano«listo»: ambosAPKinstalados-rSuccess, ensayo nativoUUID9b84f130 enbackgroundesperandointervenciónhumana/resultado. Bloqueophone superado; no marcar prueba aprobada antes del informe final.
- **DEC-056 resultadofinal:** ensayo9b84f1301/1PASS130.031s, puente/plugin/NotificationManagerreales, permiso humanofalse→true, denegaciónprevia/entrega/dedupe/desarmado/desactivación/clear/nuevainstancia y cleanupfixturesPASS. [Evidencia/límites](../test-results/phase-08-native-alert-review.md). Noesperaactiva/no repetir; faltaAngular→plugin/HTTPSPGUI+prefs/canaldesactivado/revisiónhumana antes de solicitarcierre8; no9.
- **Resultado vigenteDEC-0552026-12-02:** [revisiónUIAndroidaislada](../test-results/phase-08-android-preview.md)1/1PASS6.630s,75/75frontend+lint/typecheck/AndroidverifyfinalPASS47s,cuatrocapturascomparadasconreferencia. APKsactualizadossinborrardatos. SinAPIreal/SQL/nativasnotificaciones/cuenta habitual; permisos/entrega e integraciónHTTPSPGdeUI+prefs y revisiónhumana pendientes. Fase8 EN_PROGRESO/no9.
- Estado: **APROBADA**. Fecha de aprobación:2026-12-02. Propietario: «Si comienza» (DEC-058), con prueba de canal bloqueado pendiente explícita.
- Autorización: propietario «cierra el servidor para no seguir consumiendo tokens, cierra la fase 7 y comienza la 8»,DEC-051. Cierre8 PENDIENTE.
- Responsable: agente principal, roles Arquitectura/Backend/Seguridad/QA/Mobile secuenciales; sin revisor independiente.
- Dependencias: fases0–7 APROBADAS. API/reverse demo cerrados; PostgreSQL conservado sin operaciones nuevas.
- Rama: `feature/f08-budgets-goals`; archivos untracked previos preservados, sin commits/push/PR.
- RF07/08/09/15; HU04/05; RNF01/02/03/05/06/08/09; RB02/03/04/06/08/09.
- Casos: CP025–034 y CP066/069/072, con escenarios y niveles separados.

## Objetivo y plan autorizado

1. **Primer incremento:** validadores y cálculos puros en `backend/src/modules/planning/`, pruebas `backend/tests/planning-values.test.mjs`, inclusión explícita en `npm test`. BigInt/cadenasUSD, mesYYYY-MM, presupuesto0, porcentajes de presentación, umbrales exactos y metas sin doble saldo.
2. Repositorios/servicios transaccionales y rutas según [contrato aprobado](../architecture/api-contract.md): presupuestos generales/categoría, metas/entradas, notificaciones/preferencias, autorizaciónA/B/anónimo e idempotencia. Adaptar operaciones de movimientos/reasignación/cambio de zona para recalcular alertas en transacción.
3. Registrar y resolver estados de alerta por presupuesto/mes/evento sin duplicados, incluso correcciones/recruces y presupuesto0. Preferencias/permisos controlan entrega, no integridad de gasto.
4. Integración real en base de pruebas aislada, con autorización operativa específica antes de migrar/escribir/retirar objetos; no usar permisos consumidos de fase7 ni datos de demo. Evaluar esquema existente antes de proponer migraciones aditivas, sin modificarcore aplicado.
5. Pantallas reales Presupuestos/Metas y preferencias, estados accesibles/errores/reintento, diseño oficial. Notificaciones locales requieren planificación de permisos/compatibilidad; push externo desactivado hasta autorización aparte.
6. Regresión, AndroidHTTPSPG real con usuarios ficticios, accesibilidad/recorrido humano; documentar evidencia y pedir aprobación8 antes de9.

## Primer incremento — límites históricos

- Solo funciones puras/fixtures sintéticos; no servidor, SQL, nuevas rutas, APK, dependencias o configuración global. No afirmar persistencia, concurrencia ni entrega de notificaciones por tests unitarios.
- Reutilizar validadores monetarios/fechas de fase7; presupuesto admite0, meta/aporte/retiro exige>0. Totales agregados pueden exceder máximo por fila.
- Presupuesto no modifica saldo. Meta mantiene acumulado virtual, permite sobreaporte y rechaza retiro superior al acumulado. Porcentaje solo presentación, nunca compara umbrales redondeados.
- El plan de creación/resolución/reapertura de alertas es cálculo interno; deduplicación durable e atomicidad se demostrarán en repositorio/SQL, aún PENDIENTES.
- No se ha activado push/IA/OCR ni contratado servicios. No inferir parámetros desconocidos para metas archivadas/entrega en segundo plano: concretarlos antes de su implementación afectada.

## Pruebas y resultados del primer incremento (historial)

- Primer incremento implementado: `backend/src/modules/planning/values.ts`, `backend/tests/planning-values.test.mjs` y testscript en `backend/package.json`; entrega EN_REVISION, fase8 EN_PROGRESO. [Informe](../test-results/phase-08-planning-foundation.json).
- `npm.cmd test`: **156/156PASS**,14nuevas. `npm.cmd run lint`, `npm.cmd run typecheck` y `npm.cmd run docs:openapi:check`:PASS, build incluido. OpenAPI sin nuevas rutas; no BD/SMTP/servidor. Frontend61previo conservado sin reejecutar, sin fuentesUI cambiadas.
- Validación de bodies con allowlist e identidad rechazada, presupuesto0/positivos NUMERIC14,2 y mesesYYYY-MM; nombre meta120puntosUnicode, objetivo/entradas>0, fechas/offset/microsegundos reutilizan fase7.
- CálculosBigInt: summarypresupuesto/meta y porcentajehalf-up2decimales SOLOpresentación;79.999% se puede mostrar80.00% sin activar umbral80 real. Totales sin techo de campo individual. Sobreaporte125% y retiro<=acumulado; exceso409 sin cambio.
- Plan de alertas diferencia crear/resolver/reabrir el mismo historial. Recruce no crea otra identidad ni autoriza nueva entregaSO. Unicidaddurable/locks/permisos/idempotencia todavía no integrados ni acreditados.
- Revisión documental final:16archivos/348enlaceslocales,JSON/sintaxisMJS/whitespace/marcadores/bidi yGitdiff/cached correctos. Sin archivos staged/commits. Listener3443ausente; última consultaADBsin dispositivo conectado, no se presenta como nueva verificación del reverse (su retirada y ausencia sí se comprobaron al cerrar la demo).
- Riesgos: correcciones de movimientos/meses/categorías/zona, concurrencia de retiros, presupuesto0, eventos persistidos vs notificaciónSO, reinicio/reintentos sin duplicados, permisosAndroid.
- Propuesta de commit futura, no ejecutada: `feat(planning): add exact budget and goal rules`.
- Cambio de diseño mencionado por propietario sin detalle: PENDIENTE de describir, no aplicado ni descartado.

## Siguiente incremento

El repositorio/rutas ya están implementados en el segundo incremento siguiente. Preparar ejecutor dedicado y validar guardias sin conectar; después solicitar permiso operativo específico para el [ensayo PostgreSQL aislado](../database/phase-08-planning-validation.md). Mantener demo apagada y no ejecutar SQL por inercia. La migracióncore ya contiene las tablas; no reescribirla ni proponerDDL innecesaria. Preferencias API, notificaciones locales/permisos y nuevas pantallas siguen pendientes; fase9 no autorizada.

## Segundo incremento — vigente DEC-052

- Contratos, repositorioSQL parametrizado, esquemas y14 operaciones en `backend/src/modules/planning/{contracts,alerts,repository,schemas,routes}.ts`; registro en app/runtime y OpenAPI. Presupuestos CRUD/lista, metas CRUD/lista, entradas lista/creación, notificaciones lista/leído.
- `backend/src/modules/financial-transaction.ts` centraliza locks usuario activo→sesión vigente→perfil y replay/registro de idempotencia. Scope usuario+UUID compartido con movimientos/reasignación; replay se resuelve antes de buscar recurso eliminado/archivado.
- Consumo derivado de gastos por mes civil/zona; reconciliación de eventos dentro de la transacción en presupuestos, movimientos, reasignación de categorías y cambios de zona. Resolver/reabrir conserva identidad/read_at/created_at; no es entrega de notificación alSO.
- Metas: aportes/retiros virtuales sin escribir movimientos; sobreaporte permitido, retiro excesivo409. Elección humana: archivada admite consulta/historial, nuevas entradas409 `GOAL_ARCHIVED` hasta reactivar. No ampliar esta restricción a metadatos/borrado por inferencia.
- Retoma actual: documentación reconciliada y comandos reejecutados con Node22.23.5/npm10.9.9 en Windows/PowerShell. `npm.cmd test` **176/176 PASS**,0fallos/omitidas (suite38.403s, build incluido); `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run docs:openapi:check`: salida0. OpenAPI38operaciones/25paths. [Informe](../test-results/phase-08-planning-api.json).
-20tests nuevos en `backend/tests/planning-api.test.mjs` usan Fastify real y dobles explícitos de identidad/persistencia/SQL. Demuestran contrato, validación, orden de consultas/rollback esperado y cálculos; **NO sintaxisSQL/locks/concurrencia/atomicidad/dedupe durable de PostgreSQL reales ni TLS/Android**. Frontend sin cambios,61pruebas previas no reejecutadas.
- Sin nuevas dependencias, migraciones, servidor, SQL real ni cambios de cuenta/desarrollo/configuración privada. Cambios de código del segundo incremento preexistentes conservados. Ejecutor del ensayo real pendiente; preparación documental no equivale a prueba ejecutable.
- Entrega EN_REVISION; fase8 EN_PROGRESO, aprobación humana PENDIENTE. Sin revisor independiente, commit/push/PR. Propuesta futura no ejecutada: `feat(planning): add protected budgets goals and alert reconciliation`.

## Ensayo aislado — DEC-053
- Propietario «si» autoriza ejecución dedicada solo fincontrol_test, COMMIT sintético y retirada propia tras éxito, noDEV/cuenta habitual. Ejecutores nuevos `backend/operations/{planning-trial-scope,verify-phase08-planning}.mjs`, script `test:db:planning`,7tests de guardias nuevos PASS; sintaxis/lint/typecheckPASS. ResultadoSQL todavía pendiente al registrar preparación.
- [Alcance y evidencia](../database/phase-08-planning-validation.md). No importar limpiadores/recuperadores anteriores ni repetir permiso; fallo conservaSQL sin recuperación/reintento/limpieza automáticos. Fase8 no aprobada; sin fase9.
- **Resultado final DEC-053:** `npm.cmd test`183/183PASS (suite22188.1818ms/build incluido), lint/typecheck/`node --check` ambos ejecutores/OpenAPIcheckPASS. `npm.cmd run test:db:planning`salida0, [ensayo55a0665a](../test-results/phase-08-planning-database-55a0665a-94ea-4d73-b163-ba49c98bc0a5.json)completed/10checksPASS con APIinject/authArgon2/repositoriosSQL/PG reales.38operacionesidempotentes, retiros y presupuestos concurrentes, sobreaporte125%, archived409/replay, saldo inalterado por metas y rollbackSQL real ante fallo controladoantesCOMMIT.
- Umbrales/cero/correcciones/recruces/marcadoleído conservan identidad, cambios de periodo/zona/reasignación y cursores/paginación verificados. Retirada propia solo tras validar auth/categorías/financieros vacíos/historial exacto e inventario/ACL/seeds/snapshot bajo lock: test vacío acreditado, conexiones cerradas. SinDEV/cuenta habitual/credenciales/servicios/Android modificados.
- No repetir ensayo consumado. No equivale a socketHTTPS/Android, preferenciasAPI/permisos/entregaSO, reinicioNodePG, rendimientop95 ni revisión independiente. No todos los CP/UAT completos. Siguiente integración de preferencias y móvil dentro de8; cierre8 PENDIENTE, no9. Propuesta de commit no ejecutada: `test(planning): verify isolated PostgreSQL budgets goals and alerts`.

## Integración móvil y preferencias — DEC-054
- Autorizada por «hazlo´». [Archivos, funcionamiento, pruebas y límites](../test-results/phase-08-mobile-planning.md).
- GET/PATCHpreferences con aislamiento/booleanos/flagsapagados; UI realPresupuestos/Metas/entradas/historial y Perfilalertas/preferencia; avisosAndroid inmediatos por acciones explícitas, sin dependencias ni servicios externos.
-186backend/71frontendPASS y buildsync inicialPASS. Androidverify/finales pendientes al registrar. ADBsin teléfono: no instalación, permiso, entrega ni validaciónvisual física nuevos. SQL53 previo no se reejecuta ni certifica nuevas preferencias.
- Estado8EN_PROGRESO/cierrePENDIENTE. No iniciar9 ni aprobar propio trabajo; requiere revisión humana y evidencia física/integración pendiente.
- **Validación final DEC-054:**186/186backend+71/71frontendPASS, lint/typecheck/buildsyncfinalPASS; AndroidverifyfinalPASS51s con APKs/JVM/lint0errores17avisos. Primer job3m48s también terminóPASS antes de repetir sync/verificación final; no ejecución en curso. Entrega técnica EN_REVISION, validaciónfísica sin teléfono BLOQUEADA; preferenciasSQLreal/HTTPSPGUI/permisos/entrega/a11yvisual pendientes según alcance.
