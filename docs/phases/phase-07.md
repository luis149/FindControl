# Fase 7 — Categorías y movimientos

- Estado: **APROBADA** por propietario,2026-12-01,DEC-051: «cierra el servidor para no seguir consumiendo tokens, cierra la fase 7 y comienza la 8». Evidencia y límites de las revisiones se conservan; no implica certificaciónWCAG ni revisión independiente.
- Autorización: propietario «si» a cierre6 con excepciónDEC039 e inicio7, DEC-040. Dependencias fases0–6 APROBADAS.
- Responsable: agente principal en roles Arquitectura/Backend/Seguridad/QA/Mobile secuenciales; sin revisión independiente.
- Rama: `feature/f07-transactions`, archivos existentes preservados, sin commits/push/PR.
- Requisitos: RF04/05/06, HU02/03, RNF01/02/03/05/06/08/09, RB01/03/06/08/09.

## Demostración operativa porUSB — DEC-050
- Propietario autoriza«Levanta»para profesor, soloUSB. APIHTTPS/PGdevelopment/listenerloopback y reverse3443activos; live200/ready200/privado401/preflight204 conCAcorrecta.
- CORSexactohttps://localhost overridehijo(no.env/global/firewall), sincrearcategorías/cuentas/movimientosniabrirsesiónhabitual. BuildPASS; no nuevas suites/E2E por este arranque.
- [Identidad de proceso, límite4h y cierre coordinado](../test-results/phase-07-usb-demo.md). Fase7EN_REVISION/aprobaciónPENDIENTE, no8/commitpush.

## Décimo incremento — pendientes de revisión (DEC-049)
- Resultado vigente: ensayo8ed4680f **1/1PASS5.948s**, diálogoAndroidcancelasinwrites/confirmaborra1,65rowspaginados/filtros, foco/labels/200%real/loadingerrorretry y4capturasPixelCopycomparadas.61frontend+lint/typecheck/buildsync/AndroidverifyfinalPASS53s0errores17avisos; backendprevio142conservado.
- Revisión humanaTalkBack:«esta activo»/«Todo lo indicado funciona»/«Sí, revisión cerrada». Lectura/etiquetas/error/navegación declarados positivos, no auditoríaintegral. ResidualinstrumentaciónmanualcerradoporPIDverificado, runnerProcesscrashedporTERMpropionoPASSJUnitficticio.
- Fallos y capturas intermedios preservados; problemas de capturaCanvas/reflow del test resueltos sin relajar comprobación200%. [Resultados y límites](../test-results/phase-07-review-results.json). **Siguiente aprobación explícita7**, sin fase8/commitpush/revisor independiente.
- Retoma: no-streaminginstall-rapp/testSuccess trasfallostreamsinrazón; ensayo83487678Androidpaging65/filtros/focoPASSparcial pero detecciónCancelarFAIL9.578s. Informe conservado; testJava case-insensitive+rootenum preparado/compilación en curso, sin certificarcancelborrado/a11ycompletos. [Estado actualizado](../test-results/phase-07-review-completion.md).
- Propietario autoriza«Termina aquello entonces»; ajustes visuales/accesibles y pruebas Android aisladas preparados, sin SQL ni cuenta habitual.
-61/61frontend/lint/typecheck/buildsyncfinal/AndroidverifyfinalPASS(0err17avisos). Instalación-rAPKs en curso, sin ensayo nuevo acreditado todavía. [Estado, archivos, comandos y límites](../test-results/phase-07-review-completion.md).
- Sesión manual anterior agotó timeout; proceso de instrumentación propio residual cerrado tras cotejarPID/cmdline, no borrar datos. Confirmación humana10,01 permanece.
- Pendientes: resultado instalación, pruebaAndroid/capturas y revisiónhumanaTalkBack/a11y. LookupObject.hasOwn ya corregido/testeado/sincronizado/buildfinalPASS. Sin aprobación7 ni fase8.

## Noveno incremento — revisión manual y edición confirmada (DEC-048)
- Continuación vigente: propietario responde «si» a confirmación explícita de guardar edición y mostrar10,01 en listado. RF04/uso básico confirmados por humano, sin fallos reportados; no acreditar CP012 completo ni auditoría accesible. Registro autorizado con «Hazlo» fueraPlan.
- Segunda sesión sandbox sin nueva instalación/SQL/API; resultado técnico de cierre no disponible (solo encabezado al consultar salida una vez), no inferir OK ni repetir/sondear.
- Usuario autoriza revisiónUSB («hazla», «Listo, conectado»). Nuevo ejecutor Android opt-in abre sandbox Angularreal/APIdobleRAM sin cuenta habitual/SQL/red y espera hasta salida o diez minutos.
- Apertura/cierre físicoOK1caso157.205s. Usuario confirma que lo revisado estaba bien, pero salió accidentalmente. Sin defectos reportados; no están especificados los pasos completados, no aceptar recorrido completo ni fase7.
-56/56frontend,lint/typecheck y AndroidverifyPASS(0errores17avisos). APKtests-r actualizado conservando datos, sin cambios de app productiva. [Archivos, comandos, límites y siguiente acción](../test-results/phase-07-manual-review.md).
- Siguiente: [matriz de pendientes](../test-results/phase-07-manual-review.md): accesibilidad ampliadaCP024/066, cancelación de borrado realCP013, varias páginas AndroidCP023 y refinamientos cabecera/iconos. Resolver o acordar tratamiento explícito antes de pedir aceptación7; no repetir edición confirmada/SQL/recovery ni reabrir automáticamente. Aprobación7 PENDIENTE, no fase8/commit/push/revisor independiente.

## Plan autorizado
1. Validación monetaria exacta y fechas; cálculo de huella canónica de peticiones.
2. Repositorios PostgreSQL/rutas/esquemas/OpenAPI de categorías globales+propias y movimientos propios. Autorización por sesión y propietario, FKs, locks y errores uniformes.
3. Idempotencia atómica usuario+UUID, replay status/body original aun después de borrado, conflicto409 y concurrencia/respuesta perdida.
4. Filtros parametrizados por fechas civiles en zona del perfil/tipo/categoría/texto y cursor estable; no zona arbitraria ni columnas libres.
5. Borrado de categorías propias sin uso o reasignación atómica compatible con tipo y referencias, incluidas restricciones de presupuestos; globales de solo lectura.
6. Pantalla real Movimientos/formularios/categorías según referencia oficial, estados de red/carga/vacío/error, confirmación de borrado y claves estables de reintento. Sin cuentas/transferencias de fases posteriores.
7. Pruebas aisladas A/B/anónimo por API real, dinero/fechas/concurrencia/idempotencia y Android físico; solicitar aprobación7 antes de8.

## Primer incremento completado
- Inspeccionados DERKAS completo, contrato REST y migracióncore. Sin modificación/ejecución de migraciones, acceso a BD ni datos de cuenta.
- `backend/src/modules/ledger/values.ts`: BigInt centavos, dineroJSONcadena2decimales positivo dentroNUMERIC14,2, saldo negativo/acumulados exactos; tipos/UUID/textosUnicode, fechas civiles reales, instantes con offset y conservación hasta microsegundos.
- `operation-fingerprint.ts`: SHA256 método/ruta/cuerpo JSON canónico con claves ordenadas, orden de arrays preservado, límites/ciclos/tipos inválidos rechazados. **Solo huella**, no replay/persistencia ni garantía idempotente aún.
- `newMovement` rechaza identidad/scope/account_id/created_at del cliente. **No sustituye autorización de sesión o categoría**; rutas/repositorios pendientes.
-10pruebas nuevas en `backend/tests/ledger-values.test.mjs`, incluidas en npmtest. Sin nuevas dependencias.

## Segundo incremento — API y repositorio financiero
- Continuación autorizada «Comienza a hacer eso». Nuevos `contracts.ts`, `pagination.ts`, `repository.ts`, `routes.ts` y `schemas.ts` en `backend/src/modules/ledger/`.
-9operaciones financieras registradas con auth+repositorio: CRUD categorías salvo reasignación y CRUD/listado movimientos. Runtime real instancia `PostgresLedgerRepository`; sin dependencias auth/ledger se conserva barrera401.
- Transacción con orden de locks usuario→sesión→recursos, usuario activo/sesión vigente verificados de nuevo; escrituras serializadas por propietario. Globales403, ajenos/inexistentes404, categoría usada409, tipo compatible y actividad en nuevas asignaciones.
- Historial idempotente usuario+UUID antes de consultar recurso: mismo hash devuelve status/body originales aun si se borró; otro409; cambio e historial en mismoCOMMIT. Esta implementación necesita validación real de concurrencia/PostgreSQL antes de aceptación.
- Filtros fromincluido/toexcluido en zona del perfil; q literal `strpos` parametrizado; cursor liga recurso/usuario/zona/filtros, orden movimientosoccurred_atDESC/idDESC y categoríasidASC. PostgreSQLformatea timestampsUTC6decimales preservando microsegundos para cursor.
- OpenAPI generado23operaciones/17paths, incluye9nuevas, headersIdempotencyKey/query/path/respuestas compartidas. No rutas de reasignación ficticias.
- `tests/ledger-api.test.mjs` añade14pruebas Fastify/SQLcon dobles explícitos: A/B/anónimo, tipos, validación, readonly, replay tras borrado/conflicto/clave por usuario, filtros/cursor, rollback y orden cambio/historial. **No es prueba financiera con BD real ni certificado de seguridad**.
- Resultados finales:118/118tests, build/lint/typecheck/OpenAPIcheckPASS. Primer run11/12falló por expectativa incorrecta422 para header malformado rechazado400según esquema; corregida expectativa, no validador. [Informe](../test-results/phase-07-ledger-api.json).
- Sin servidor/SQL/BD/migración/SMTP/.env/dependencias/cuenta habitual modificados. Sin cambios móviles ni APK nuevo.

## Tercer incremento — reasignación y saldo interno (DEC-042)
- Continuación autorizada «Continua haciendo», 2026-12-01. Cambios en `backend/src/modules/ledger/{contracts,repository,routes,schemas}.ts`, `backend/tests/{ledger-api,openapi}.test.mjs` y OpenAPI generado, sin nuevas dependencias ni migraciones.
- POST `/v1/categories/:id/reassign` según contrato, clave UUID y confirmación explícita, ambos recursos propios/distintos/mismo tipo y destino activo. Globales403 y ajeno/inexistente404. En una transacción mueve movimientos y presupuestos conservando IDs/importes/meses, borra origen y registra204.
- Colisión de presupuestos del mismo mes409 `BUDGET_CONFLICT`, sin fusionar ni sobrescribir. Conserva referencias de notificaciones al ID del presupuesto; no implementa alertas de fase8.
- Helpers de replay/persistencia idempotente compartidos con movimientos. Replay antes de consultar origen eliminado; claves del mismo usuario reutilizadas para otra ruta/cuerpo generan409.
- `LedgerRepository.balance` interno: una consulta histórica propia SUM numeric y resta exacta, respuestas cadenas income/expense/balance+currencyUSD. Sin paginación, metas, saldo persistido ni nueva ruta pública; dashboard sigue en fase9.
- **127/127 pruebas PASS** (9 nuevas con dobles), build/lint/typecheck/OpenAPIcheckPASS. OpenAPI24operaciones/18rutas. Ver [informe](../test-results/phase-07-reassignment-balance.json).
- Pruebas de agregación comprueban SQL/cableado y devuelven resultados sintéticos: NO acreditan aritmética PostgreSQL real. Tampoco locks/concurrencia/reinicio ni UI financiera; sin acceso a BD/servicios/cuenta habitual/frontend/commit/push. Revisión humana pendiente, sin revisor independiente.

## Cuarto incremento — ejecutor PostgreSQL aislado, intento BLOQUEADA (DEC-043)
- Propietario «Hazlo» autoriza ensayo test con migración/COMMIT sintético/retirada propia. Nuevo ejecutor dedicado `backend/operations/verify-phase07-ledger.mjs`, comando `npm.cmd run test:db:ledger`, diagnóstico readonly `inspect-phase07-ledger.mjs` y6pruebas `tests/ledger-trial.test.mjs`. Sin nuevas dependencias.
- Ejecución única b51f6746 bloqueada42501 tras migración/grants solo test, antes de registro de usuarios. Error propio del chequeo ACL por nombre al resolver tabla de versiones en public sin USAGE para app, diagnosticado readonly y corregido por OID sin conceder privilegios. No demostrar fallo financiero por este resultado ni marcar integración real PASS.
-133/133 locales/build/lint/typecheck/OpenAPIcheckPASS y sintaxisMJS correcta. El ensayo financiero no se ha repetido. Test conserva15tablas+versión+10seeds,0usuarios/movimientos/demásdatos. [Informes, comandos y recuperación](../database/phase-07-ledger-validation.md).
- Ante fallo se conserva el estado y se cierran conexiones, sin limpieza/reintento automático. Siguiente pedir permiso específico para validar/retirar solo objetos del intento fallido y nuevo ensayo. Cuenta habitual/desarrollo/frontend intactos, sin servicios/commit/push.

## Quinto incremento — recuperación y ensayo financiero real completados (DEC-044)
- Propietario autoriza recuperación específica y nueva prueba, preservando desarrollo y cuenta habitual. Ejecutor dedicado `recover-phase07-empty-trial.mjs`,2regresiones nuevas; valida intento b51f6746, hash/marcadores/roles, inventario15tablas42índices,10seeds/cero usuarios y snapshot bajo locks antes de retirar esquema/versión propios. Recuperaciónbdc2af61 **3checksPASS**.
- Ensayo corregidocabb7608 **16checksPASS**, completed/EN_REVISION: APIFastifyinject/authArgon2/PGrepo reales, A/B/anónimo, dinero/saldo exactos incluidos negativos y acumulados mayores a máximo por fila, reintentos concurrentes/no duplicados, edición/borrado/replay original, nuevas instancias, reasignación y colisiones de presupuestos, zona/microsegundos/q literal/tipo/categoría/paginación/cursor, logs/fixtures/cleanup.
-135/135backendPASS, build/lint/typecheck/OpenAPIcheckPASS. [Comandos, informes y límites](../database/phase-07-ledger-validation.md). Retirada propia correcta y test vacío; sin desarrollo/cuenta habitual/env/credenciales/frontend/dependencias/migraciónoriginal modificados. Sin servicios externos, socketHTTPS/Android financiero ni reinicio de proceso probado; presupuestos fueron fixtures SQL, no API8.
- Bloqueo anterior superado conservando informes originales. Sin revisión independiente ni aprobación7; no fase8/commit/push. No repetir recuperador/ensayo consumados por inercia.

## Sexto incremento — Movimientos móvil y sandbox Android (DEC-045)
- Autorización del propietario «dale, hazl», teléfono USBdevice/Awake/desbloqueado antes de instalar; referencia oficial leída. Nuevos frontend/core/ledger(.service).ts, ampliados api-client/session/AppStateforeground, MovementsComponentTS/HTML/CSS integrado al Shell.15pruebasfrontend nuevas y tools/debugsandbox/instrumentación.
- CRUDmovimientos/categorías/reasignación, búsqueda/tipo/fecha/categoría/cursor, montosBigInt/cadenas, horaszonaPerfil y rechazoDSTambiguo/inexistente, estadosloademptyerror, confirmaciones. Reintento explícito con mismoUUID/cuerpo inmutable; una escritura incierta bloquea nueva. Payload/list/formborradosalfondo/salir, advertenciaRAM; no colaoffline ni garantía trasnuevaacciónmanualdespuésrestart/logout.
-54/54frontend+135/135regresiónbackendlocalPASS,lint/typecheck/buildsyncPASS. Androidverifyfinal6JVM/lint0errores17avisosPASS; primerfailNewAPI33readAllBytesmin26sandbox corregido sin elevarmin/suprimircontroles. APKs actualizados-r sin borrar datos.
- Sandbox debug noexportado/sinbridge/red/Keystore, Angularreal/WebViewreal/APIDOBLE. Runfinal5adb665e1/1PASS4.288s cubreCRUDtx/filtro/categoríacreada/uncertain-response-replay yborradoborradoralfondo.4capturasfinalessincronizadasleídas/comparadas; originales primer71d4bb3a contransicionespreservados. [Detalle/evidencias/límites](../test-results/phase-07-mobile-ledger.md).
- Sin SQL/APIbackend/SMTP/reverse/env/credenciales/deps/cuenta habitual modificados. Falta Android→HTTPS→PG financiero real, teclado/accesibilidad/refinamientovisual/aceptaciónhumana; noaprobar7 ni8. Propuesta commit futuro noejecutada: `feat(mobile): add ledger forms and explicit idempotent retries`.

## Séptimo incremento — preparación del ensayo AndroidHTTPSPG real (DEC-046)
- Propietario confirma «Autorizar ensayo aislado» para esquema/datos temporales SOLOtest, APIHTTPS local/USB y retirada propia al éxito, sin desarrollo/sesión habitual. Fallo conserva SQL, sin rerun/limpieza automática.
- Nuevo mobile-ledger-scope/verify-mobile-ledger-network/test:mobile:ledger y5regresiones backend; LedgerNetworkActivitydebug noexportada sinmock/bridge y prueba formularios reales+unarespuesta perdida trasCOMMIT/retry. Sin cambios a lógica financiera ni sesión productiva.
-140/140backend+55/55frontendPASS,lint/typecheck/OpenAPIcheckPASS; Androidverify6JVM/0err17avisosPASS4m12s. ActualizaciónAPK-r en curso; ensayoSQL/API/USB todavía no iniciado. [Plan y estado de ejecución](../database/phase-07-mobile-network-validation.md).
- No aprobación7/fase8/commit/push/revisor independiente. Esperar resultado de instalación antes de ejecutar el ensayo nuevo ya autorizado.

## Octavo incremento — recuperación y ensayo físico real completados (DEC-047)
- Instalación-r previa terminóSuccess/Success. Primer intento16ee52ff detuvo preflight por teléfono bloqueado sinPG. Tras humano«Listo,continuar»,5435fa39 llegó a HTTPSPG/A-Banónimo y guardar desdeUI, pero esperaba aviso tras corte de respuesta y terminóBLOQUEADA. Conservados informes/SQL; diagnóstico readonlyb66f5a26 confirmó solo fixtures esperados.
- Humano autoriza «Autorizar recuperación y prueba»: recover-mobile-ledger-5435/f7b9ceed validó hashesinventory/seeds originales y fixtures exactos antes de retirar SOLOesquema/versión propios. Test vacío confirmado; sin desarrollo/cuenta habitual. NuevoAPKtests compilado/actualizado-r conservando datos.
- Test distingue aviso+reintento explícito de confirmación transparente del navegador; HOST mantiene replaymismaKey obligatorio, fila única, conteos/IDs/saldos exactos. Ensayo1f2eb6ef **11checksPASS**,Android1/1PASS5.507s con Angular/fetch/HTTPS/PG reales: CRUD/filtros/catcreate/rename/reassign/delete/logout, saldos80.05/70.00/68.99/100.10, aislamientoA/B/anónimo.
- Logcatfiltrado del reensayo confirmó recuperación transparenteBrowser; informeoriginalmodo_not_observed se preservó y complementó. Instrumentation.addResults para futurasmarcas compilado/verificado, no repetirpruebarealportelemetría.
-142/142backend+55/55frontendPASS,lint/typecheck/OpenAPIcheckPASS; Androidverifyfinal6JVM/0errores17avisosPASS. Test vacío/API/reverse/fixturepropioscerrados/retirados. [Informes, comandos y límites](../database/phase-07-mobile-network-validation.md).
- SinMainActivity/Keystorehabitual enensayo (sesiónRAMaislada), auditoría/accesibilidadintegral ni aprobación7. No fase8/commit/push/revisión independiente. No repetir ensayos/recoveries consumados por inercia.

## Evidencia y entorno
- PowerShell, Node22.23.5/npm10.9.9/Git2.54.0. `npm -v` bloqueó npm.ps1 por política existente; usar `npm.cmd`, sin cambiar ExecutionPolicy.
- Desde backend: `npm.cmd test`: **104/104PASS**, incluye build; `npm.cmd run lint` PASS; `npm.cmd run typecheck` PASS.
- Casos:100.10−20.05=80.05, negativos/cero/exponentes/decimalesextra rechazados, bisiestos/offset/Unicode, identidad inyectada, huellas equivalentes y distintas. [Informe](../test-results/phase-07-values-foundation.json).
- Pruebas nuevas son unitarias. RegresiónAPI usa sus fixtures explícitos; no acreditar integración financiera real con ellas. No servidor/SMTP/BD/dispositivo ni cambios a cuenta habitual.

## Siguiente y riesgos
**Cierre vigente DEC-051:** aprobación humana registrada e inicio8 autorizado. API/reverse demo cerrados sin borrar datos. Las notas siguientes que pedían cierre7 son historial superado. [Fase8 EN_PROGRESO](phase-08.md), sin autorización9/commitpush.

Siguiente vigente: **solicitar aprobación humana del cierre7** con evidenciaDEC044/047/048/049 y límites. Edición10,01 y TalkBackhumanoconfirmados; cancelnativo/paginación/a11ybaseline/refinamientocompletados, no repetir por inercia. No tocar cuenta habitual ni repetirSQL/recoveries. JSONmonetario cadena/BigIntinterno; nooffline/MainActivityKeystoreenrecorrido ni WCAGintegral certificado por actividadaislada. Sin revisor independiente; no iniciar8.

AppLinks sigue aplazado DEC039/no implementado. Sin auditoría independiente/aprobación7. Propuesta de commit futura del último incremento, no ejecutada: `test(transactions): verify isolated PostgreSQL ledger integration`.
