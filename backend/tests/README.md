# Pruebas preparadas — fase 2

## Vigente — fase8 DEC-053
- `npm.cmd test`:183/183PASS/build incluido; lint/typecheck/OpenAPIcheckPASS. PlanningAPI usa dobles explícitos en suite local;7tests nuevos de ejecutor comprueban flags/guardias/snapshot/propietario/fallo con dobles y revisión estructural, no simulan una integraciónPG aprobada.
- `npm.cmd run test:db:planning`: **ejecución autorizada ya consumada**,10checksPASS con APIinject/authArgon2/PostgreSQL reales, retiroconcurrente/umbrales/replay/rollback. Retirada propia/test vacío verificados sinDEV/cuenta habitual. [Alcance/resultados/límites](../../docs/database/phase-08-planning-validation.md). No repetir ni ejecutar recuperadores por inercia; no forma parte de npm test/CI/arranque.
- Sin HTTPSsocket/Android/pantallas/preferencias/entregaSO8 ni aprobación de fase por pruebas automáticas. Las secciones siguientes conservan historia de fases anteriores.

## Estado
- Fase4 APROBADA DEC-021 e inicio5 autorizado «Cierra y comienza». Primera base5: **55/55** con build/lint/typecheck y binario Argon2 real, sin nueva integración BD/SMTP. [Plan/evidencia](../../docs/phases/phase-05.md). Entrada siguiente conserva entrega previa47pruebas, cuya aprobación pendiente ya fue resuelta.
- Entrega final fase4 (DEC-020) EN_REVISION: **47/47** con build, lint/typecheck correctos. [Ensayo y custodia](../../docs/database/phase-04-validation.md): COMMIT/CRUD SQL/17 restricciones/8 negativos, respaldo cifrado/restauración real y test vacío al terminar; HTTPS/runtime/logs probados por comandos separados. Datos sintéticos, sin auth/CRUD financiero HTTP ni CI remoto. Entrada siguiente conserva evidencia anterior.
- Fase 4 (DEC-014–017): `npm test` compila TypeScript y ejecuta **36 pruebas locales**. Tras aplicar B solo en desarrollo, usar `ops:verify-development-schema` para inventario/ACL/readiness reales desde sesiones read-only. El verificador A exige base vacía y ya no corresponde. `test:db:base` usa exclusivamente test vacío; `test:tls:local` prueba HTTPS loopback con BD doble, no Android. Ver [API](../README.md), [guía](../../docs/database/phase-04-local-operations.md) y [fase 4](../../docs/phases/phase-04.md). Historial de 17 pruebas siguiente corresponde a fase 2/3.
- Cierre de fase 2 APROBADO por propietario «Si» (DEC-010). Evidencia técnica y limitaciones siguientes se conservan; notas de cierre pendiente son historial. Fase 3 de diseño iniciada por autorización separada, sin cambios de BD.
- Vigente DEC-009: runner real 9.0.0/pg 8.23.1 probado, 1 migración/0 pendientes al repetir, tracking, bloqueo, fallo intencional revertido, ACL efectivas y rollback exterior correctos. [Informe](../../docs/test-results/phase-02-runner-99ae5b2b-5078-46ae-90ae-bd3a0bfb0cf3.json); [revisión y límites](../../docs/architecture/phase-02-review.md).
- `npm.cmd test` desde backend: 17/17; npm ci reproducido con --ignore-scripts, auditoría final 0 avisos conocidos tras override glob 14.0.6. Fase 2 EN_REVISION, cierre humano PENDIENTE.
- Solo ensayo reversible: límites transaccionales del runner se transforman a savepoints dentro de ROLLBACK exterior. Consultas/resultados PostgreSQL reales, no mocks, fake ni dryRun. No COMMIT persistente ni CRUD de app sobre esquema no confirmado; pendiente de fase 4.

## Historial del ensayo psql inicial
- Vigente: propietario confirmó tres pasos pgAdmin y autorizó «Continua». `--verify-pgadmin` ejecutado correctamente con migrador/aplicación limitados; [informe final](../../docs/test-results/phase-02-db-pgadmin-verify-fa59f92d-249c-4fb1-8f25-5a653cb8319f.json).
- 17/17 comprobaciones SQL, ROLLBACK y ausencia de esquema verificados por nueva conexión; login real de aplicación y CREATE SCHEMA denegado. Base/roles/ACL quedan preparados, no tablas/datos.
- Primer ensayo SQL falló por fixture que repetía clave de alerta antes de comprobar FK ajena. Informe fallido conservado; SELECT de inspección verificó rollback antes de corregir fixture B a evento distinto y reensayar. No modificadas restricciones.
- Preparador 13/13 comprobaciones y sintaxis correcta. Runner, grants CRUD persistentes y API A/B/anónimo no certificados. Estado de evidencia EN_REVISION, aprobación de fase 2 pendiente.

## Historial de preparación
- Alternativa vigente confirmada por propietario: SQL local para sesión pgAdmin abierta, preparado sin conectarse a PostgreSQL. Ver [guía del operador](../../docs/database/pgadmin-test-setup.md).
- `prepare-pgadmin-bootstrap.mjs` ejecutado: configuración nueva DPAPI y tres archivos SQL privados ignorados. No regenerar ni leer/imprimir archivos `.env*`. Creación de base/roles y ensayo PENDIENTE.
- Pruebas actuales 12/12, incluido fixture de DPAPI. Verificación posterior `provision-test-db.mjs --verify-pgadmin` lista, no ejecutada hasta que el propietario confirme los tres pasos.
- Reintento vigente: propietario confirmó SELECT exitoso en pgAdmin y «Listo, empienza». Ventana `--retry-preflight` terminó BLOQUEADA por `authentication_rejected` en preflight, psql salida 2; sin base/roles/credenciales DPAPI creados ni ensayo. Informe `docs/test-results/phase-02-db-retry-f11718bf-eed8-435e-b6de-4dbfe2aa4f10.json`, original preservado.
- Helper `test-db-support.mjs` cubre lector oculto AltGr/Unicode y diagnóstico sanitizado; preparador/helper con `node --check` correcto, 9/9 comprobaciones. No certifican PostgreSQL.
- Actualización DEC-008 (2026-11-27): propietario autorizó creación de `fincontrol_test`, roles limitados y ensayo reversible. Preparador interactivo terminó BLOQUEADA: preflight con psql salida 2, fallo de conexión; sin roles/base creados, ensayo no ejecutado.
- Evidencia: `docs/test-results/phase-02-db.json`; PostgreSQL seguía disponible tras fallo, configuración DPAPI no generada. Causa específica no preservada, no atribuir sin evidencia a contraseña equivocada. Requiere acceso administrativo local confirmado y nuevo intento explícito, conservando informe anterior.
- `node --check backend/tests/provision-test-db.mjs` correcto; pruebas estáticas 6/6. Nada de ello certifica PostgreSQL.
- `schema-constraints.sql`: PENDIENTE, no ejecutado contra PostgreSQL.
- Validación estática con `node --test backend/tests/design.test.mjs`: solo coherencia del diseño, no parser SQL ni prueba de base.
- No hay API, dependencias, `.env` real ni acceso autenticado de pruebas configurado.

## Ensayo PostgreSQL aislado
Requiere autorización específica para crear/configurar `fincontrol_test` y roles limitados, o confirmación de un destino existente reservado para esta tarea. No usar `postgres`/superusuario para simular permisos de usuarios.

1. Propietario configura autenticación local segura, sin pegar contraseñas en chat ni comandos registrados. Separar migrador/ejecución de desarrollo y pruebas; no modificar `pg_hba.conf` a trust.
2. Comprobar base, dueño, roles sin SUPERUSER/CREATEDB/CREATEROLE/BYPASSRLS, PostgreSQL loopback, permisos de esquema y ausencia de datos reales. No dar al rol de ejecución permiso DDL.
3. Con psql autenticado como propietario limitado de `fincontrol_test`, ejecutar `schema-constraints.sql` con `-X -v ON_ERROR_STOP=1 -f` y conexión loopback. No pasar contraseña o URL con contraseña por argumentos.
4. Script exige base exacta, rol limitado y esquema ausente. Aplica migración y fixtures dentro de BEGIN; comprueba dinero exacto, FK cruzadas/tipo, cero/NaN, presupuestos NULL/categoría únicos, alertas únicas, sobreaporte y zona; ROLLBACK y verifica ausencia del esquema.
5. Un error detiene script; cierre de conexión revierte transacción no confirmada. No hay DROP, TRUNCATE, DELETE de datos previos, commits ni creación de BD en el script.

La prueba SQL usa propietario limitado únicamente para DDL y restricciones. No certifica grants del rol de ejecución, defensa de globales por rol no dueño, accesos API A/B/anónimo, retiro concurrente, hash/rotación, idempotencia, alertas de servicio, HTTPS, backup/restauración ni Android. Esas pruebas quedan pendientes de implementación y entorno autorizados.

Mapeo: CP010/CP011/CP014/CP019/CP025/CP027/CP028/CP031/CP034/CP062/CP065. Cubrimiento parcial, nunca marcar todos esos casos APROBADA por este ensayo.

## Migraciones
Node-pg-migrate 9.0.0 y pg 8.23.1 instalados localmente con lockfile (DEC-009). Psql valida SQL/reversión independientemente del runner; el ensayo adicional real verifica API del runner, bloqueo, tracking y segunda ejecución sin cambios. COMMIT operativo en fase 4.

Desde `backend/`: `npm.cmd ci --ignore-scripts --no-fund --no-audit`, `npm.cmd test`, `npm.cmd run test:db:runner`. Este último solo acepta Windows/destino/roles conocidos, marcas correctas y base sin objetos. Conserva un informe nuevo cada vez, ejecuta únicamente up; ningún down destructivo.

`migration-runner-support.mjs` guarda límites mediante SAVEPOINT/RELEASE y rechaza límites combinados/inesperados. `role-grants.sql` se ensaya solo dentro de la transacción; `has_table_privilege`/`has_schema_privilege` acreditan ACL efectivas, no un CRUD de aplicación en otra sesión. `application_crud_executed=false` lo explicita. No usar este adaptador como ejecutor de producción.

Fixture `fixtures/1795651200001_failure.sql` exclusivo de pruebas crea tabla y falla por división por cero; runner debe revertirla sin añadir versión. No mover a `migrations/`. Sus logs de error son esperados y validados, no un defecto escondido.

La inicial no tiene down destructivo. No invocar down automático ni eliminar esquema para repetir contra una base con datos; ensayo solo sobre esquema ausente, ROLLBACK antes de commit.

## Preparación autorizada sin instalar paquetes
`node backend/tests/provision-test-db.mjs` debe abrirse en consola Windows interactiva local, nunca con contraseña por argumento/chat. Usa psql instalado y DPAPI de Windows, sin bajar ni ejecutar scripts remotos.

- Requiere destino/roles/informe/configuración ausentes. No reutiliza ni sobreescribe nada. Preflight administrativo solo sobre catálogos en `postgres`; exige loopback.
- Genera dos contraseñas aleatorias y guarda únicamente credenciales de roles de prueba cifradas con DPAPI CurrentUser en `backend/.env.test.dpapi`, excluido de Git. No es un `.env` de texto plano ni guarda contraseña administrativa; cifrado ligado al usuario Windows.
- Crea `fincontrol_test_migrator` dueño de base nueva y `fincontrol_test_app` sin DDL, sin privilegios elevados ni membresía en migrador; restringe permisos públicos solo en esa base.
- Ensayo de restricciones conecta vía TCP como migrador real, no SET ROLE desde superusuario; ROLLBACK y verificación por nueva conexión. Comprueba también conexión real de aplicación y denegación de CREATE SCHEMA.
- Base/roles/ACL quedan preparados; tablas/datos sintéticos no se conservan. No prueba autorización de API ni grants CRUD sobre esquema persistente.
- Informe `docs/test-results/phase-02-db.json` solo estados/contadores y diagnósticos sintéticos del ensayo, sin SQL de creación de contraseñas. Ante fallo, conservar informe/configuración y detenerse; no borrar ni reintentar automáticamente un estado incierto.
- El ejecutor no lee `.env` reales ni extrae credenciales de pgAdmin. Futuras herramientas pueden descifrar la configuración únicamente bajo el mismo usuario Windows y solo cuando la tarea lo requiera; no imprimirla ni copiarla a documentación.

### Reintento expresamente solicitado
`node backend/tests/provision-test-db.mjs --retry-preflight` solo después de confirmación del propietario y revisión del fallo anterior. Exige informe original BLOQUEADA/stage preflight/concluido/todas las banderas de efectos en false y ausencia de credenciales cifradas. Crea un informe `phase-02-db-retry-<UUID>.json` nuevo sin alterar `phase-02-db.json`; vuelve a comprobar catálogos antes de escribir. No es recuperación automática de un estado parcial.

Lector sin eco preserva símbolos imprimibles con AltGr, Unicode y espacios; no normaliza ni recorta la contraseña. Diagnóstico devuelve categorías fijas sin valores de entrada; un fallo anterior sin diagnóstico preciso no permite afirmar que la clave fuera incorrecta.

## Preparación mediante sesión pgAdmin autenticada
Fuentes: `pgadmin-bootstrap.mjs` construye SQL con guardias y verificadores PostgreSQL SCRAM-SHA-256 para contraseñas aleatorias hexadecimales; `windows-test-credentials.mjs` protege/recupera configuración con DPAPI del usuario Windows actual. No reemplaza Argon2id de las contraseñas de usuarios de la futura app.

`node backend/tests/prepare-pgadmin-bootstrap.mjs` **ya ejecutado**; no repetir. Exige que configuración/scripts/informe no existan y que rutas privadas estén ignoradas. Genera tres archivos `.env.pgadmin-*.sql`, credenciales DPAPI y un informe sin secretos. Ejecutar SQL manualmente según guía; nunca compartir código/capturas ni verificadores.

`node backend/tests/provision-test-db.mjs --verify-pgadmin` se ejecutará tras los tres pasos. No crea roles ni base; acredita su existencia mediante marcas únicas y propiedad antes de reutilizar ensayo de restricciones/ROLLBACK. En informe de verificación `roles_created` y `database_created` significan existencia de preparación manual verificada, junto con `provisioning_mode=pgadmin`, no acciones administrativas realizadas por ese modo.

Si hay un fallo parcial, conservar archivos/credenciales e investigar; no generar nuevas claves, repetir scripts ni eliminar base/roles. No ejecutar modos de provisionamiento administrativo ahora que existe configuración cifrada.
