# Ensayo financiero Android → HTTPS → PostgreSQL — DEC-046

- Fecha:2026-12-01. Estado:EN_REVISION, **ensayo corregido1f2eb6ef completado11checksPASS y Android1/1PASS5.507s**. DEC047 autoriza recuperación5435fa39 y nueva prueba, ambas finalizadas. Test vacío/API y reverse propios cerrados, cuenta habitual/desarrollo intactos. Aprobación fase7 PENDIENTE.
- Propietario confirma «Autorizar ensayo aislado» a creación temporal de esquema/datos solo `fincontrol_test`, APIHTTPS local por USB/ADB y retirada exclusiva al terminar correctamente. Ante fallo se conservan objetosSQL; desarrollo y sesión habitual fuera de alcance.
- Responsable: agente principal Mobile/Backend/Seguridad/QA secuenciales; sin revisor independiente.
- Requisitos: RF04/05/06, RNF01/02/03/05/08/09, RB01/03/06/08/09.

## Plan y límites
1. Preparar ejecutor nuevo con flag específico. Comprobar teléfono conectado/desbloqueado, ausencia de reverse3443 y puertoAPI libre; no sustituir servicios/mapeos existentes.
2. Exigir test vacío, roles/marcadores/loopback/hash migración aprobado, exclusividad y mínimo privilegio. Aplicar esquema/grants temporales y usar rolapp de test para la API; no cargar `.env` de desarrollo.
3. Actividad debug no exportada separada de MainActivity, Angular/assets reales y fetch nativo sin mocks. Solo permitir red hacia `https://127.0.0.1:3443/v1/...`; TLS normal/CA de depuración existente, sin instalar confianza ni bypass. Sesión soloRAM del ensayo, sin bridge/Keystore.
4. Cuentas ficticias A/B; registro/operador por HTTPS y login/formularios de A en teléfono. CRUD ingresos/gastos, saldo exacto auditado en PostgreSQL, filtros y categorías/reasignación. Cortar una respuesta HTTPS después del COMMIT del primer gasto para verificar advertencia y reintento de la misma clave/cuerpo sin duplicados.
5. Comparar estado persistido, aislamiento A/B/anónimo, historial de claves y secuencia de saldos. No API de presupuesto/metas ni cambios de alcance. No prometer accesibilidad/UAT/MainActivity/Keystore por este ensayo.
6. Guardias de IDs/propietarios/conteos/seeds/inventario/snapshot bajo lock antes de retirar solo esquema y versión de esta ejecución. Cerrar API/reverse propios y retirar fixture privado de credenciales de prueba. Fallo conserva SQL y evidencia, sin limpieza/reintento automático.

## Comandos previstos
- Frontend: build/sync, Androidverify y actualización-r conservando datos; solo test de red nuevo, no MainActivity.
- Backend: `npm.cmd run test:mobile:ledger` (ejecutor nuevo; no invocar ensayoSQLDEC044 ni recuperadores consumados).
- Unitarias/seguridad estructural/lint/typecheck; informes únicos sin secretos.

## Resultado
## Historial de preparación
Inspección inicial: rama feature/f07-transactions, archivos untracked conservados; Node22.23.5/npm10.9.9/Git2.54.0, teléfono device/Awake/showing=false, reverse vacío.

- Ejecutores nuevos `backend/operations/{mobile-ledger-scope,verify-mobile-ledger-network}.mjs`,5regresiones backend; flag nuevo y límites anteriores. No se ejecuta ningún limpiador/ensayo heredado.
- Actividad `LedgerNetworkActivity` solo debug/noexportada exige UUID/fixture privado y permite únicamente APIHTTPSloopback3443. Reutiliza assets locales sin inyectar `ledger-fixture.js`; test exige fetch nativo/no mock/no bridge. `LedgerNetworkInstrumentedTest` preparado para loginRAM/forms/retry/categories/filtros/logout real. Sin cambios a código financiero ni sesión productiva.
- Verificación previa: backend140/140PASS,frontend55/55PASS; lint/typecheck ambos y OpenAPIcheckPASS. AndroidverifyPASS4m12s,6JVM/lint0errores17avisos. Nueva comprobación de inventario incluye tipos y ACL de esquemas para rechazar objetos inesperados antes de retirar.
- Actualización `adb install -r` de APKapp y APKtests finalizóSuccess/Success conservando datos. Sin MainActivity/cuenta habitual abierta.

## Historial — ejecuciones bloqueadas y diagnóstico
- `npm.cmd run test:mobile:ledger`, intento [16ee52ff](../test-results/phase-07-mobile-network-16ee52ff-fb8e-4e27-b3e2-23e6c935941e.json):BLOQUEADApreflightPHONE_AWAKE_UNLOCKED_REQUIRED, cero checks y sin migración/accesoPG/API/reverse. Teléfono se bloqueó durante instalación prolongada.
- Propietario selecciona «Listo, continuar» tras desbloquear y confirmar misma prueba aislada. Nuevo intento [5435fa39](../test-results/phase-07-mobile-network-5435fa39-8f22-4190-af62-bb807e6dda0c.json):BLOQUEADAandroid-financial-ui,4checksPASS de preflight/PG/HTTPS/A-B-anónimo. Migración y cuentas ficticias comprometidas, UIreal llegó al gasto20.05 cuyo COMMIT precedió corte de respuesta. Instrumentación falló esperando advertencia `LEDGER_NET_EXPECTATION_lost_response` (23.711s).
- No se acreditó el resto del recorrido ni se retiró SQL. APIcerrada/reversepropio retirado/fixture privado borrado, cuenta habitual/desarrollo intactos.
- `node operations/inspect-phase07-ledger.mjs`:solo lectura, [informe b66f5a26](../test-results/phase-07-ledger-inspection-b66f5a26-2926-4c5d-bdd4-b53f73b87dea.json). Estado conservado:users2/profiles2/preferences2/sessions3/access3/refresh3/categories10/transactions3/idempotency3, demás tablas0; versióncore única. No lectura de credenciales de usuario ni nuevas mutaciones.
- **Hipótesis, aún no confirmada:** Chromium puede reintentar transparentemente un POST si la conexión se corta antes de recibir cabeceras, de modo que fetch recibe finalmente201 y la UI no tiene un resultado incierto que avisar. El informe antiguo no guardó contador de replay/estadoDOM final; no afirmar esta causa como demostrada.
- Test preparado para distinguir aviso+reintento explícito de listado confirmado sin aviso, manteniendo comprobación obligatoria en host de replay real de misma clave, una fila por creación y saldos exactos. Añadidos enum de estadoDOM al fallo y auditoría/keycounts/replay al informe incluso si falla. No se modificó lógica financiera ni se relajó deduplicación del servidor.
- Corrección posterior de instrumentación todavía sin compilar/instalar ni ejecutar. Nueva recuperación de5435fa39 y ensayo requieren autorización específica, no comandos sobre test no vacío.

## Recuperación y resultado vigente — DEC-047
- Propietario selecciona **«Autorizar recuperación y prueba»**, con validación de hashes/usuarios/datos exactos y retirada únicamente de los objetos de5435fa39 antes de nuevo ensayo; estado inesperado detiene sin borrar. No permisos sobre desarrollo/cuenta habitual.
- `node operations/recover-mobile-ledger-5435.mjs --confirm-own-5435-mobile-recovery`:salida0, [informe f7b9ceed](../test-results/phase-07-mobile-network-recovery-f7b9ceed-a7f5-440c-a20d-4b6d08f55c9c.json). Comparó inventario/seeds con hashes del fallo, dos correosUUID exactos, conteos/tres movimientos y respuestas idempotentes/perfiles esperados; bajo snapshot/locks retiró solo esquema/versión propios. Test vacío verificado, roles/base/credenciales conservados.
- APKtests corregido compilado35s y actualizado-rSuccess; APKapp productivo sin cambio adicional. No MainActivity ni sesiónKeystore abierta.
- `npm.cmd run test:mobile:ledger`:salida0, [informe1f2eb6ef](../test-results/phase-07-mobile-network-1f2eb6ef-fe27-4594-afa1-c0a36d454c35.json),completed/EN_REVISION, **11checksPASS**,instrumentación **1/1PASS5.507s**. Angular/assets/fetch nativo reales en teléfono, API HTTPS con CA/hostname validados y PostgreSQL real con rolapp limitado. Sin API doble ni datos del propietario.
- Formulario móvil: ingreso100.10, gasto20.05 con respuesta cortada trasCOMMIT y replay mismaUUIDsin duplicado; edición a30.10; filtros tipo/texto/fecha/categoría; creación de categorías propias/origen renombrado/reasignación y eliminación; gasto adicional1.01 y borrados; logout del usuario sintético.
- Auditoría PostgreSQL registra saldos **80.05 →70.00 →68.99 →100.10**, incluidas etapas con saldo estable durante replay/reasignación.4IDs de movimientos creados/2borrados/8claves únicas;2categorías propias creadas/2retiradas; estadoAfinal ingreso100.10 y B conserva gasto7.00 sin acceso cruzado. Perfiles/sesiones/hashes/fixtures/seeds exactos comprobados antes de cleanup.
- Retirada propia final bajo locks/snapshot/inventario/ACL/tipos, `final_test_empty_verified:true`. API cerrada, reverse3443 propio retirado, fixture privado eliminado; no `.env`dev/CA/firewall/credenciales/datos habituales modificados.

### Reintento del navegador y límite de telemetría
- El informe final original conserva `android_replay_mode:not_observed`: el marcador se imprimió con System.out y Android lo envió a logcat, no al stream de am instrument.
- Diagnóstico posterior limitado a `logcat -d -s System.out:I -e LEDGER_NET_RETRY_` observó únicamente `LEDGER_NET_RETRY_BROWSER` a10:45:08.214. [Observación complementaria](../test-results/phase-07-mobile-network-replay-observation.json), sin editar informe original.
- En el **reensayo** se confirmó recuperación transparente del navegador después del corte previo a cabeceras: fetch obtuvo201 de replay y por eso la UI no debía mostrar aviso incierto. Host confirma misma clave y fila única/saldo80.05 antes y después del replay. No atribuir retrospectivamente al primer intento evidencia que no registró.
- Marcadores futuros cambiados a `Instrumentation.addResults`, con regresión; compilado/verificado, pero no se repitió la prueba real ni reinstaló otro APK por esta mejora de telemetría.

## Validación final y siguientes pendientes
- Backend `npm.cmd test`: **142/142PASS**,7pruebas nuevas de runner/recuperación; frontend **55/55PASS**,1regresión nueva de ensayo real.
- Lint/typecheck ambos+OpenAPIcheckPASS; sintaxisMJS correcta. Androidverify posterior al ajuste de telemetría **PASS1m04s**,6JVM/0errores17avisos. No se ocultaron advertencias ni alteró minSdk/TLS/controles.
- Ensayo usa Activitydebug noexportada y sesiónRAM separada: **no certifica MainActivity/Keystore en este recorrido**, reinicio de proceso, teclado/scroll con interacción humana, accesibilidad integral ni revisión independiente. Keystore/authnormal conservan evidencia de fase6.
- Siguiente: revisión visual/accesible/manual, refinamientos pendientes de cabecera/iconos y evaluación de criterios restantes antes de solicitar aprobación7. No fase8/commit/push ni nuevo ensayoSQL/recovery por inercia. Puedes desconectar el teléfono: no queda API/reverse del ensayo activo.
