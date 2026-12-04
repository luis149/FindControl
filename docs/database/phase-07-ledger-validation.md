# Ensayo financiero aislado — fase 7

- Estado vigente: EN_REVISION, ensayo corregido completado con **16 comprobaciones PASS**. DEC-044 autoriza recuperación específica y nueva prueba sin tocar desarrollo. Recuperación bdc2af61 y ensayo cabb7608 finalizados, retirada propia verificada y test vacío. El bloqueo DEC-043 se conserva como historial.
- Responsable: agente principal, roles Backend/Seguridad/QA secuenciales; sin revisión independiente.
- Alcance: RF04/05/06, RNF01/02/03/05/08/09, RB01/03/06/08/09. No aprobación de fase7 ni fase8.

## Operación autorizada

Desde `backend/`, `npm.cmd run test:db:ledger` compila y ejecuta exclusivamente `operations/verify-phase07-ledger.mjs --confirm-test-ledger-commit-own-cleanup`. **Ensayo autorizado ya consumado; no repetir automáticamente**. El recuperador específico b51f6746 tampoco debe volver a ejecutarse: sus objetos ya se retiraron.

1. Valida flag/Windows, configuración cifrada de test existente (sin imprimir), host/puerto/base/roles/marcadores, mínimo privilegio, loopback y ausencia de otras conexiones.
2. Exige base sin esquema ni objetos de aplicación; verifica lista/hash de migración. Toma lock de migraciones, aplica migración aprobada y grants limitados solo en test.
3. Ejecuta Fastify real con auth/Argon2 y repositorios PostgreSQL reales, usuarios A/B ficticios y anónimo. No socket HTTPS, SMTP, Android, `.env` de desarrollo ni datos habituales.
4. Verifica saldo interno exacto, globales readonly, aislamiento por operación, montos/fechas, idempotencia concurrente y respuesta original tras editar/borrar y recrear instancias. Recrear app/pool/repositorios **no equivale a reiniciar el proceso Node o PostgreSQL**.
5. Añade dos presupuestos sintéticos directamente mediante SQL parametrizado con rol app para comprobar colisión/reasignación; no simula ni acredita API de presupuestos de fase8. Verifica snapshot intacto tras409 y conservación de IDs/importes/meses tras éxito.
6. Prueba límites civiles según zona, microsegundos, filtros literales, paginación/cursor y agregados superiores al límite por movimiento. No ofrece endpoint nuevo de saldo.
7. Antes de retirar nada verifica IDs/propietarios exactos, claves idempotentes, seeds/auth/tablas ajenas sin alteraciones inesperadas, inventario/ACL/migración y ausencia de conexiones externas. Con tablas bloqueadas, exige snapshot idéntico y propiedad del migrador. Solo entonces retira esquema `fincontrol` y tabla de versiones creados por esta ejecución. Conserva base, roles y credenciales preexistentes; comprueba test vacío al finalizar.

## Seguridad ante fallo

Fallo → BLOQUEADA, informe único sin secretos, cierre de conexiones y liberación de lock. **No limpiar ni reintentar automáticamente**: conservar objetos/datos para diagnóstico y solicitar autorización específica si hiciera falta recuperarlos. Nunca ejecutar este comando sobre desarrollo ni sustituirlo por limpiadores anteriores.

## Resultados

### Historial — intento b51f6746 BLOQUEADA
- Comando ejecutado una vez: `npm.cmd run test:db:ledger`, salida1. [Informe original](../test-results/phase-07-ledger-database-b51f6746-d8be-4c09-b540-dac3cbe9304e.json), preservado sin editar.
- Preflight PASS: test vacío, identidad/marcadores/roles limitados/loopback. Migración y grants comprometidos solo en `fincontrol_test`; fallo42501 al comprobar privilegios de la tabla de versiones por nombre bajo rol app. No se llegó a registrar usuarios ni ejecutar casos financieros.
- El informe conserva campos de capacidad configurada `real_postgres`, `real_auth_argon2` y `real_financial_repository`; no deben interpretarse como pruebas financieras PASS. La lista `checks` y etapa muestran el único control completado.

### Historial — diagnóstico de solo lectura 64898a29
- `node operations/inspect-phase07-ledger.mjs`, salida0. [Informe](../test-results/phase-07-ledger-inspection-64898a29-a267-4524-a725-8aa0f606c800.json).
- Ambas conexiones forzaron `default_transaction_read_only=on` y confirmaron rol limitado/base correcta. Rol app no tiene USAGE en `public`; `has_table_privilege('public.fincontrol_migrations',...)` produce42501 al resolver el nombre. La misma consulta por OID desde catálogo devuelvefalse correctamente. No es evidencia de fallo del CRUD financiero.
- Estado conservado:15 tablas de `fincontrol`, todas del migrador limitado;10 categorías iniciales y0 filas en las otras14 tablas, una versión `1795651200000_core`. Sin usuarios, sesiones, movimientos, presupuestos ni historial.
- Corregido el chequeo a `has_table_privilege(c.oid,...)` filtrando esquema/nombre en catálogo, sin conceder USAGE ni permisos adicionales. Añadida regresión estructural. El ejecutor registrará hashes iniciales de inventario/seeds en futuros informes para facilitar recuperación acotada.
- Conexiones cerradas al terminar; sin listener API/SMTP/ADB creado. Desarrollo, cuenta habitual, `.env`, credenciales y migración original intactos.

### Historial — validación local tras el fallo
- `npm.cmd test`: **133/133 PASS**, incluye build;6 pruebas del ejecutor/diagnóstico, no acreditan integración financiera real.
- `npm.cmd run lint`, `npm.cmd run typecheck`, `node --check` de ambos ejecutores y `node operations/generate-openapi.mjs --check`: PASS. OpenAPI24operaciones/18rutas sin cambios.
- La inspección posterior fue solo lectura; no se ha vuelto a ejecutar migración/ensayo ni retirada. Aprobación de fase7 sigue PENDIENTE.

## Recuperación y resultado vigente — DEC-044
- Propietario: «si, siempre y cuando no muevas nada respecto al otro, solo analiza el fallo, corrigelo y comienza a hacer otra prueba». Se preservó desarrollo y su cuenta, sin conexión a esa base ni cambios de sus objetos.
- `node operations/recover-phase07-empty-trial.mjs --confirm-own-b51f6746-empty-recovery`: salida0, **3 comprobaciones PASS**. [Informe bdc2af61](../test-results/phase-07-ledger-recovery-bdc2af61-aabb-4a4d-be4b-fdf677af6c93.json). Validó informe original/hash/marcadores/roles/exclusividad,15tablas/42índices/10seeds/cero datos de usuario y snapshot bajo lock; retiró solo esquema/versión del intento fallido. Conservó base/roles/credenciales.
- `npm.cmd run test:db:ledger`: salida0, **16 comprobaciones PASS**, stage completed. [Informe cabb7608](../test-results/phase-07-ledger-database-cabb7608-83f5-4a9b-8164-79654b6b086f.json).
- Auth/Argon2, API Fastify inject y PostgreSQL/repositorio reales: cero inicial,100.10−20.05=80.05, saldo negativo y aislamientoA/B/anónimo/globales readonly; dinero/fechas inválidas e identidad cliente rechazados.
- Ocho POST concurrentes con misma clave→una fila y misma respuesta201; cuerpos distintos concurrentes→201+409. PATCH/DELETE concurrentes y replay del201 original tras borrado correctos. Nuevas instancias app/auth/pool/repositorios conservan replay sin deshacer edición/borrado.
- Colisión de presupuestos409 deja snapshot completo sin cambios. Reasignación concurrente204 y replay tras recrear instancias conserva IDs/importes/meses de presupuestos, mueve referencias y no cambia saldo; scope de claves compartido entre rutas.
- Rango civil en America/Guayaquil con extremo superior excluido, microsegundos, q literal `%_`, tipo/categoría y paginación sin pérdidas/duplicados verificados; cursor de otro usuario/filtro/zona rechazado. Agregados superiores al máximo por fila exactos sin overflow ni floats.
- Logs sin credenciales/tokens/correos, IDs/propietarios/auth/seeds e inventario exactos, cierre de conexiones app, snapshot bajo lock y retirada propia final correctos. `final_test_empty_verified:true`; no listener API/SMTP/ADB creado, desarrollo/cuenta habitual/credenciales intactos.
- Regresión local posterior: `npm.cmd test` **135/135 PASS** (incluye build); lint/typecheck/OpenAPIcheckPASS, OpenAPI24operaciones/18rutas.8pruebas del ejecutor/diagnóstico/recuperación.

## Límites y siguiente acción
El ensayo es API inject con PG real, **no socket HTTPS ni Android**, no reinicio de procesoNode/PG (solo nuevas instancias), no API de presupuestos fase8 (sus dos registros fueron fixtures SQL con rol app), no auditoría independiente ni aprobación7.

Siguiente: integrar cliente/pantalla Movimientos y formularios/categorías en la app, claves estables para reintentos con respuesta incierta, estados carga/vacío/error y pruebas Android físicas. No repetir ensayos consumados ni comenzar fase8. Revisión final de fase7 requiere evidencia móvil y aprobación humana.
