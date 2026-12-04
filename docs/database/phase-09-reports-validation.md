# Ensayo PostgreSQL aislado — reportes de fase9

- Fecha: 2026-12-02. Decisión DEC-063.
- Estado: **EN_REVISION**, ensayo dedicado completado, **12 comprobaciones PASS**. Fase9 EN_PROGRESO; móvil diferido.
- Propietario: «hazlo, las pruebas moviles dejemoslo de ultimo, al llegar a la casa ahí conecto el USB y podemos hacer las pruebas», tras propuesta de validar con base de pruebas aislada e integrar pantalla.
- Alcance autorizado: una ejecución dedicada en **fincontrol_test** inicialmente vacío; migracióncore/hash y grants existentes, fixtures sintéticos A/B, COMMIT de datos propios y retirada de esos objetos solo tras éxito, inventario/fixtures/propiedad/exclusividad/snapshot bajo locks. Conservar base, roles y credenciales. No desarrollo ni cuenta habitual.
- **Pruebas móviles al final**, cuando el propietario esté en casa y conecte USB. No usar ADB, instalar APK, pedir teléfono o ejecutar instrumentación ahora. Esto no aprueba cierre9 ni elimina validaciones Android.
- Responsable: agente principal, Backend/DB/QA/Seguridad secuenciales, sin revisor independiente.
- RF10/RF11, HU06/HU07, RNF01/02/03/05/08/09 y RB01/04/06/08/09; CP035–038 parciales.

## Ejecutor y protección del ámbito

- Nuevos `backend/operations/reports-trial-scope.mjs` y `verify-phase09-reports.mjs`, con flag **--confirm-test-reports-commit-own-cleanup** y plataformaWindows comprobados antes de descifrar configuración de test.
- No importa ni vuelve a ejecutar runners/recuperadores consumados de7/8. Reutiliza únicamente utilidades genéricas de validación de credenciales, cifradoWindows y opciones de migración.
- Host127.0.0.1/base y roles fijos, marcadoresbootstrap, migrador separado de app limitada/no superusuario. Hashes core y grants verificados; destino vacío y sin conexiones ajenas antes de migrar. Si difiere, detener sin limpiar ni adoptar objetos previos.
- App real Fastifyinject/AuthService/Argon2/repositoriosPostgreSQL/pg; no mocks de persistencia, listener HTTPS ni Android. Comprobación explícita de que app no conecta DEV ni escribe versionado ni pertenece al migrador.
- IDs/owners/claves/resultadosidempotentes rastreados; baseline de auth/preferencias/tokens exacto, perfiles y categorías propias comprobados, finanzas vacías antes de retirada. Logs sin tokens/contraseñas/emails sintéticos.
- Scope verifica inventario/ACL/constraints/tipos/rutinas/seeds/versiones, snapshots idénticos bajo locks y dueño/exclusividad antes de retirar SOLO esquema/versiones creados por esta ejecución, luego verifica vacío final.
- Error: conservar SQL, cerrar pool/app/scope y liberar locks propios, informe exclusivoUUID BLOQUEADA sin secretos. **No reintento ni recuperación/limpieza automática tras fallo.**

## Matriz ejecutada por el arnés

1. Vacío inicial, roles/hash/grants, authA/B y tres endpoints que niegan anónimo antes de validar.
2. Dashboardvacío y tendencia seisceros; rechazar identidad externa/cursorCSV/fechas inválidas.
3. Datos API propios: ingreso100.10/gasto20.05, meses previos/futuros, microsegundos antes/en el inicio y fin exclusivo del mes; saldo histórico separado, totales/distribución/tendencia y recientes conciliados.
4. Datos B7.00 aislados; filtro de categoríaB sobreA vacío, filtroincome sin distribución de gastos.
5. CSV desdeSQLreal: filtros/owner/búsqueda literal `%_`, headers, columnas y fórmulas/comillas/CRLF. Parserlocal de texto **no equivale a Excel/LibreOffice real**.
6. Editar gasto30.10 y borrarlo actualiza neto; cuatro lecturas concurrentes con un cambio de ingreso deben mantener coherencia interna entre totales/grupos/tendencia en cada respuesta.
7. PerfilGuayaquil→UTC cambia corte mensual; America/New_York con día civil de23horas del2026-03-08 respeta inicio/fin exclusivos; restaurarGuayaquil y perfilB intacto.
8. Meta200/aportevirtual250 no modifica saldo; retirar meta porAPI.
9. Volumen sintético explícitamente por SQL con rolapp (no se afirma que sea carga porAPI): batch5001filas2030→CSV422sinattachment, retirar una fila exacta/validada→CSV5000completo con IDs exactos, retirar resto; batch1500filas2031/descripciones1000emojis→CSVexcede5MiB y422sinparcial.
10. Antes de retirar cada batch, comparar filascompletas/IDs/dueño/categoría bajoFORUPDATE, borrar solo IDs propios conocidos y verificar exactamente los retirados. Si cambia o falla, rollback y conservar. Los batches no pasan por el snapshotfinal limitado100filas: primero deben retirarse tras sus comprobaciones satisfactorias.
11. Cerrar/recrear app/pool/repositorios y comparar dashboardidéntico; no se afirma reinicio de procesoNode/PG.
12. Borrar movimientos propios por API, validar auth/categorías/historial exactos y finanzas vacías, cerrar app; retirada propia con locks y verificación de testvacío.

## Comandos y evidencia de preparación y arranque (resultado final abajo)

- Preparación verificada: **227/227 pruebas locales PASS**,32057.4544ms, lint/typecheck/sintaxis/OpenAPIcheckPASS. Guardias con dobles no equivalen al ensayo real.
- Registro de arranque: iniciado una vez `npm.cmd run test:db:reports`, job `sh_2377eb78c001iUuw0vZJfkOBJA`, sin resultado SQL acreditado en ese momento. **Job ya terminado**; resultado final abajo. No duplicar.

- `npm.cmd test`: incluye nuevas guardias, **no ejecuta el ensayo SQL**.
- `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run docs:openapi:check`, `node --check operations/{reports-trial-scope,verify-phase09-reports}.mjs`.
- Ensayo autorizado una vez tras validar guardias: `npm.cmd run test:db:reports` desde `backend/`.
- Informe exclusivo: `docs/test-results/phase-09-reports-database-UUID.json`. Registrar estado/checks/fallos/retirada y límites reales; no marcar éxito antes del resultado.
- `psql` no está en PATH detectado en esta sesión; el ensayo usa el driverpg local existente. No instalar software global.

## Límites y siguiente acción

- SinDEV/.envdesarrollo/cuenta habitual/servicios externos/credencialesglobales/instalaciones/ADB/APK/push/IA/OCR/commitpush.
- No prueba todas las combinaciones de zona, reinicio de procesos, transporteHTTPSsocket, carga p95 ni certificación integral.
- AperturaCSV en herramienta real y UI/gráficos aún pendientes; pruebas móviles se dejan **para el final por instrucción humana**, no se omiten.
- Si el ensayo pasa: documentar evidencia y continuar integración de pantalla/cliente sin iniciar pruebas físicas. Si falla: detener tarea afectada, conservar datos propios del test y solicitar permiso acotado para diagnóstico/recuperación antes de más operaciones.

## Resultado final — autorización consumada, no repetir

- Ejecución única `npm.cmd run test:db:reports` salida0. [Informe original938ca41d](../test-results/phase-09-reports-database-938ca41d-36aa-4bcd-9458-29aa5bca2b48.json), `stage=completed/status=EN_REVISION`, **12checksPASS**,29resultadosidempotentes contrastados exactamente con SQL.
- Fastifyinject/AuthService/Argon2/repositorios/pg/PostgreSQL reales, roles limitados, vacío inicial/marcadores/hashcore/grants/exclusividad correctos. App sin permisoDEV/migrador/versionado.
- A/B/anónimo, fechas civiles/microsegundos, histórico76.99 separado del netomensual80.03, totales/distribución/tendencia/recientes conciliados. Cambiar gasto30.10→neto69.98; borrarlo→100.08; cambio ingreso200.10 concurrente con cuatro lecturas mantiene coherencia interna y termina neto200.08.
- ZonaUTC recalcula corte mensual; día civil DST de23horas en NewYork incluye0.12+0.13=0.25 y excluye extremos vecinos, zona restaurada/perfilB intacto.
- Meta200/aporte250 no modifica saldo. CSVrealtextual con aislamiento, búsqueda `%_`, fórmulas neutralizadas y comillas/CRLF conservados; **no apertura en herramienta de hoja de cálculo**.
- Fixtures de volumen (SQLrolapp explícito):5001filasrechazadas422,5000filasexportadascompletas conIDs exactos,1500descripcionesUTF8de1000emojis exceden5MiB y se rechazan422sinattachment/parcial. Los6501registros retirados tras validar filas completas/IDs/dueño/categoría bajo locks, no borrado amplio.
- Nuevasinstancias app/pool/repositorios reproducen dashboard idéntico, sin afirmar reinicio de proceso. BorradoAPI de movimientospropios, balancesA/Bcero, auth/categorías/historialfinanciero y logs verificados.
- Inventario/ACL/seeds/fixtures/snapshot bajo locks/propiedad/exclusividad verificados antes de retirar esquema/versiones propios. Informe: **own_objects_removed=true, final_test_empty_verified=true**, sin errores de cierre. Base/roles/credenciales conservados; desarrollo/cuenta habitual intactos.
- Sin APIlistener/SMTP/reverse ni jobsSQLactivos por esteensayo. No repetir runner o retirada automáticamente: permiso consumado. Continúa integraciónUI/cliente; Android al final cuando el propietario conecteUSB, aprobación9PENDIENTE.
