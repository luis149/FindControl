# Ensayo PostgreSQL aislado — fase 8

- Fecha local:2026-12-01. Estado: **EN_REVISION**,DEC-053; ensayo dedicado completado10checksPASS. RegistroUTC2026-12-02T04:29:16.331Z. Fase8 EN_PROGRESO, sin aprobación humana de entrega.
- Responsable: agente principal, roles Arquitectura/Backend/Seguridad/QA secuenciales; no revisión independiente.
- Alcance: RF07/08/09, RNF01/02/03/05/08/09, RB02/03/04/06/08/09; CP025–028/030–034. RF15/CP029 y Android/entregaSO quedan pendientes por separado.
- Base de evidencia local: [176 pruebas backend y límites](../test-results/phase-08-planning-api.json). [Fase8](../phases/phase-08.md), DEC-051/052.

## Autorización solicitada antes de operar

Autorizar una ejecución dedicada **solo en `fincontrol_test` inicialmente vacío**: aplicar temporalmente la migracióncore ya aprobada y grants limitados existentes, crear usuarios ficticios A/B por API real, realizar COMMIT de datos sintéticos y retirar únicamente los objetos creados por esa ejecución tras éxito y validación estricta. Conservar base, roles y credenciales preexistentes.

No incluye `fincontrol_dev`, cuenta habitual, `.env` de desarrollo, cambios de contraseña, servicios externos, HTTPS listener persistente, teléfono, ADB, firewall, nuevas instalaciones, push/IA/OCR, fase9 ni commits/push/PR. No necesita teléfono conectado. API mediante Fastify inject y PostgreSQL/auth/Argon2 reales, sin mocks de persistencia.

**Permiso concedido DEC-053:** propietario responde «si» a la solicitud explícita de ejecución solo en test con datos ficticios/retirada tras éxito y sin desarrollo. Cubre una ejecución dedicada, no repetir ensayos/recuperaciones de fase7 ni limpiar automáticamente tras fallo.

## Guardias obligatorias del ejecutor pendiente

1. Flag único específico de fase8, Windows y validación antes de descifrar configuración de test existente; nunca regenerar/imprimir credenciales ni leer configuraciónDEV.
2. Host127.0.0.1, base/roles/marcadores fijos; migrador limitado separado de app sin superusuario/DDL/roles adicionales. Consultar privilegios de tabla de versiones por OID, no ampliar USAGEpublic para superar el error histórico42501.
3. Exigir destino vacío, ausencia de conexiones ajenas y exclusividad/lock de migraciones. Si no coincide, detener sin adoptar ni limpiar objetos previos. No inferir vacío actual de la última evidencia de fase7.
4. Verificar listado/hash de migracióncore aprobada y grants existentes. No modificarcore ni proponerDDL por inercia: tablasbudgets/goals/goal_entries/notifications ya forman parte del modelo.
5. Informe único por UUID, sin secretos; inventario/ACL/versiones/seeds iniciales y seguimiento exacto de IDs/dueños/claves/filas creadas. Limitar tiempos, conexiones y tamaño del ensayo.
6. Antes de retirar objetos: cerrar pools/app propios, comprobar ausencia de otras conexiones, inventario intacto, fixtures/propiedad exactos y snapshot idéntico bajo locks. Retirar solo esquema/versiones propios de esta ejecución y verificar vacío final.
7. Ante fallo: informe BLOQUEADA, conservar SQL, cerrar conexiones y liberar locks propios. Sin limpieza, recuperación ni reintento automáticos. Diagnóstico/recuperación posterior requieren alcance y permiso propios.

## Matriz de prueba prevista (no equivale a todos los casos aprobados)

| Escenario | Comprobación esperada con PostgreSQL real |
|---|---|
| A/B/anónimo |401 anónimo antes de validar;404 recursos ajenos; listados/cursors/FK sin cruce de propiedad, no user_id externo |
| Presupuesto general/categoría/mes | CRUD por API; consumo solo gastos propios en ámbito/mes; presupuesto no altera saldo; categoría visible/gasto/activa; categoría ajena rechazada |
| Unicidad y concurrencia | Un presupuesto general o por categoría/mes; duplicados concurrentes con claves distintas no crean dos filas |
| Umbrales |100.00 con79.99 sin alerta,80.00 con80,100.00 con80/100 únicos; reintentos y recomputaciones sin duplicados |
| Cero |0.00 sin gasto no evento/porcentaje null; primer0.01 o cambio a cero con gasto existente solozero_exceeded; transiciones positivas/cero resuelven estados correctos |
| Correcciones |Editar monto/tipo/categoría/fecha y borrar movimiento recalcula ámbitos anterior/nuevo; resolver/recruzar conserva ID/read_at/created_at |
| Zona civil |Extremos mensuales con microsegundos y fin excluido; PATCHme timezone reevalúa en misma transacción sin acceder a datosB |
| Reasignación |Mover categoría conserva presupuestos/IDs/importes y recalcula eventos; colisión409 deja snapshot inalterado |
| Metas |Objetivo200.00, aportes50.00+200.00→250.00/125%; retiro20.00 exacto y exceso409; saldo financiero antes/después idéntico |
| Retiros concurrentes |Dos retiros con claves distintas cuyo total excede acumulado: solo combinación válida confirma, nunca negativo |
| Archivado |GETmeta/historial permitidos; entradas nuevas409 GOAL_ARCHIVED; reactivar permite entrada; replay anterior no agrega otra |
| Idempotencia |Misma clave concurrente una escritura/resultado original; cuerpo/ruta diferente409; namespace común con movimientos/reasignación; replay tras editar/borrar/archivar sin recrear |
| Persistencia entre instancias |Cerrar/recrear app/pool/repositorios conserva replay/eventos; declarar que NO equivale a reinicio del procesoNode/PG |
| Atomicidad |Fallo controlado en adaptador de ensayo después de cambiosSQL y antes de COMMIT deja movimiento/alertas/historial sin cambios; no deshabilitar restricciones ni controles |
| Paginación y lectura |Budgets/goals/entries/notifications sin duplicados/pérdidas; cursor ligado a usuario/recurso/filtros/zona aplicables; marcar leído conserva primera fecha |
| Borrado |Eliminar presupuesto retira solo sus eventos; eliminar meta retira solo sus entradas virtuales; replayoriginal permanece sin afectar saldo |

## Evidencia y límites de entrega

- Ejecutor dedicado `backend/operations/verify-phase08-planning.mjs`, alcance `planning-trial-scope.mjs` y7tests `backend/tests/planning-trial.test.mjs` preparados sin conexiónSQL. Comando autorizado una vez desde backend: `npm.cmd run test:db:planning`. No forma parte de npm test/CI ni inicia listener.
- Registrar comando real, salida, checks, inventario/retirada/vacío final y fallos preservados. No marcar CP completos solo por contar checks.
- Este ensayo no comprueba socketHTTPS/Android, permisosSO, notificaciones locales, UI, preferencias todavía ausentes, rendimientop95, reinicio de procesos ni auditoría independiente.
- Tras validar backend real: preferencias API, pantallas Presupuestos/Metas según referencia oficial, entrega local y recorridoAndroid/aceptación humana. Fase8 permanece EN_PROGRESO hasta revisión y aprobación explícita del propietario.

## Resultado vigente — permiso consumado, no repetir

- `npm.cmd run test:db:planning`: salida0, [informe original55a0665a](../test-results/phase-08-planning-database-55a0665a-94ea-4d73-b163-ba49c98bc0a5.json),completed/EN_REVISION/**10checksPASS**. No fallos de ensayo ni reintentos en esta ejecución.
- API Fastifyinject, auth/Argon2 y repositoriosSQL/PostgreSQL reales con rolapp limitado; se verificaron vacío inicial/identidad/marcadores/roles/exclusividad, migracióncore/grants, aislamiento deDEV y tabla de versiones.
-14operaciones niegan anónimo; A/B no acceden a recursos/entradas ajenos ni vinculan categoría ajena, listados presupuestos/metas separados y campos/montos inválidos rechazados.
- Presupuestos100.00, gasto79.99→80.00→100.00, corrección/recruce, leído idempotente, transición a0.00 con gasto y retorno a100.00: eventos exactos sin duplicar identidad/read_at/created_at. Presupuesto ceroenero pasa de gasto0 a100.00 y se resuelve al devolver movimiento al mes previo. El caso primercentavo0.01 conserva evidencia unitaria, no se afirma ejecutado como escenarioSQLseparado.
- Reasignación con colisión409 mantiene snapshot completo; tras retirar presupuesto destino por API, reasigna categoría/presupuesto y consumo, con replay204 después de nuevasinstancias. Mes civil/microsegundos y cambio de zonaGuayaquil→UTC→Guayaquil activan/resuelven alertas del mes correspondiente; perfilB intacto.
-4presupuestos generales concurrentes/clavesdistintas→201/409/409/409.4aportes misma clave→una entrada/respuesta201;50+200 sobre objetivo200→125%. Retiros concurrentes200 sobre acumulado250→201/409, acumulado50; retiro20→30 y exceso30.01rechazado sin cambios. Saldo financiero idéntico antes/después de entradas virtuales. Archivada bloquea entradas409, consulta/replay disponible, reactivar permite retirar.
- Fallo controlado en adaptador de ensayo ejecuta consultasSQL reales y lanza después de INSERTdehistorial/antesCOMMIT: movimiento/alertas/historial completos revertidos, snapshot idéntico. Es prueba de transacción interna del repositorio, no pérdida de respuesta socketHTTPS ni caída de proceso.
- Paginación porlimit1 sin pérdidas/duplicados en presupuestos/metas/entradas/notificaciones, cursor presupuesto deB/otromes rechazado. Nuevasinstancias de app/pool/auth/repositorios conservan replayoriginal; meta eliminada no se recrea al reintentar.38resultadosidempotentes contrastados exactamente con historialSQL.
- Borrados por API solo recursos sintéticos; antes de retirada final: filasfinancieras/eventos/entradas vacías, auth/categorías esperadas e historial exacto, logs sin secretos. Inventario/ACL/seeds intactos, snapshot bajo lock y propiedad/exclusividad comprobados; retirada solo de esquema/versiones creados en esta ejecución. `own_objects_removed:true`, `final_test_empty_verified:true`; conexiones cerradas sin errores, base/roles/credenciales conservados. Desarrollo/cuenta habitual no accedidos.
- Regresión local: `npm.cmd test`183/183PASS (176anteriores+7guardias, suite22188.1818ms), build/lint/typecheck/sintaxisMJS/OpenAPIreproduciblePASS. Sin dependencias nuevas ni cambios productivos/migracióncore. Frontend61previo no reejecutado.
- Límites: no todos los casos de la matriz prevista ejecutados en todas sus combinaciones, no preferenciasAPI/entregaSO/Android/HTTPSsocket/p95/reinicioNodePG/seguridadcertificada ni revisor independiente. No aprobar fase8/CPintegrales ni empezar9. Siguiente preferencias y móvil; no repetir ensayo/retirada por inercia.
