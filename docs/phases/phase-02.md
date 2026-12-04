# Fase 2 — Arquitectura y datos

- Preparación: 2026-11-26; actualización: 2026-11-27. Estado: APROBADA por propietario «Si» (DEC-010), dentro de límites documentados. Notas pendientes siguientes preservan historial anterior al cierre.
- Responsable: agente principal en roles Director/Arquitectura/Seguridad/QA secuenciales; no hay revisión independiente.
- Dependencia: fase 1 y políticas APROBADAS en DEC-006. Inicio explícito: «dale comienza la fase 2» (DEC-007).
- Objetivo: diseño de arquitectura/ER, API/auth, decisiones HTTP/driver/migraciones, SQL y pruebas sintéticas; no app completa ni fase 3.
- Requisitos: RF01–RF11/RF15–RF16, RNF01–RNF05/RNF07–RNF10, RB01–RB10 según núcleo/condicionados. RF12–RF14/RF17–RF25 conservan planificación y límites, no se implementan.

## Plan y entregables
- [x] Conciliar aprobación de políticas/cierre fase 1, preservando historial.
- [x] Inspeccionar entorno sin leer secretos, preservar archivos y abrir rama de tarea autorizada.
- [x] Consultar fuentes oficiales/npm y justificar herramientas, compatibilidad, licencia, mantenimiento y coste.
- [x] Diagramas de componentes/ER y límites de confianza: `docs/architecture/overview.md`, `data-model.md`.
- [x] Contratos REST/auth, identidad, dinero exacto, tiempo, idempotencia, códigos/errores: `api-contract.md`, `security.md`.
- [x] Preparar migración inicial aditiva `backend/migrations/1795651200000_core.sql`, 15 tablas, FKs de propietario/tipo e índices.
- [x] Preparar ensayo de fixtures/restricciones y reversión transaccional sin DROP: `backend/tests/schema-constraints.sql`.
- [x] Pruebas estáticas del inventario/reglas y validación documental.
- [x] Autorizar preparación de base local aislada y roles: DEC-008.
- [x] Verificar destino `fincontrol_test`, roles limitados y autenticación con credenciales protegidas.
- [x] Ejecutar migración y fixtures con ROLLBACK real y comprobar ausencia de esquema/datos persistentes; base/roles/ACL de preparación permanecen.
- [x] Probar runner de migraciones y ACL efectivas dentro de ensayo con dependencias/destino autorizados; no confundir con CRUD/COMMIT persistentes ni autorización API.
- [x] Revisión técnica/seguridad secuencial de arquitectura/contratos, límites y aceptación heredada por fase; sin revisor independiente.
- [x] Aceptación humana del cierre con «Si» tras presentar evidencias y ausencia de revisión independiente (DEC-010). No autoaprobación ni certificación.

## Comandos y resultados
- `git status --short`: archivos nuevos anteriores preservados, sin cambios rastreados que sobrescribir.
- `git branch --show-current`: origen `docs/f01-requirements`; `git switch -c docs/f02-architecture`: correcto, sin commits iniciales ni referencias previas persistentes.
- `node -v`: v22.23.5; `npm.cmd -v`: 10.9.9; `git --version`: 2.54.0.windows.1.
- Servicio `postgresql-x64-18`: Running. Binarios por ruta explícita: psql 18.7, pg_isready 127.0.0.1:5432 acepta conexiones.
- Solo comprobada presencia de configuración: PGPASSFILE no definido, pgpass.conf estándar no encontrado. No se leyeron .env, contraseñas ni se autenticó como superusuario.
- Fuentes Fastify LTS, node-postgres, PostgreSQL 18, node-pg-migrate y repositorio smtp-server consultadas. Registro npm devuelve versiones/licencias/engines de seis paquetes, sin instalación ni código ejecutado. Ruta directa ensayada para documento específico v9 de node-pg-migrate devolvió 404; opciones exactas del runner se verificarán antes de ejecutarlo.
- `node --test backend/tests/design.test.mjs`: primer pase 4/5 por error de conteo esperado (16 vs 15); corregido a comparación de inventario completo explícito. Segundo pase 5/5.
- Verificación final 2026-11-27: 5/5 estáticas de nuevo; Node revisa 25 archivos de texto, 58 enlaces locales, referencias válidas y 45 requisitos/30 historias/72 CP/15 UC/18 BL conservados, sin errores. Whitespace comprobado con no-index para incluir archivos nuevos; `git diff --check`/`git diff --cached --check` sin salida y sin staging.
- Pruebas estáticas no parsean ni ejecutan SQL y no prueban seguridad/API/BD. Lint/typecheck/build de app no disponibles/no aplican; no se crearon scripts ficticios ni dependencias solo para aparentar verificación.

## Revisión de seguridad secuencial
- No campos privados de servidor en frontend; `.env` reales no creados, sin secretos en artefactos.
- Dinero NUMERIC y cadenas; rechazar precisión extra antes de conversión SQL, que puede redondear. FK compuesta de categoría permite global/propia, impide referencias ajenas y tipo incorrecto.
- Presupuesto cero/sobreaporte conforme a políticas aprobadas; índices únicos de NULL general y categoría; eventos diferenciados sin dividir por cero.
- Tokens opacos con hashes por generación y revocación inmediata; ninguna sesión ficticiamente validada.
- Migración sin DROP/TRUNCATE ni down destructivo; ensayo con guardias de base/rol, transacción y ROLLBACK. Lecturas SQL no están aisladas por RLS: autorización de API sigue obligatoria.
- Borrado: registro independiente de supresiones, restauración aislada y plazos condicionados a disponibilidad, aún sin implementar.
- Estado vigente: base/roles, SQL, runner y ACL en ensayo/Rollback verificados. Grants/COMMIT/CRUD operativos fase 4, hash Windows fase 5, HTTPS/ADB fase 4/6, SMTP/App Links fase 5/6, SQL concurrente/API en módulos, supresiones/restauración fase 12 siguen pendientes. No certificación independiente.

## Historial del bloqueo administrativo — resuelto mediante pgAdmin
Permiso acotado concedido en DEC-008 para base de pruebas/roles y ensayo reversible, no para migraciones persistentes en otros destinos. Preparador terminó en preflight con psql salida 2 (fallo de conexión); causa específica no preservada, no afirmar que la contraseña fuera incorrecta.

No se crearon base/roles ni configuración cifrada. PostgreSQL seguía Running y pg_isready 127.0.0.1:5432 aceptaba conexiones después del fallo. Falta verificar acceso administrativo local; no cambiar autenticación, firewall ni restablecer contraseña.

El propietario configura secretos solo localmente; el agente no solicita credenciales por chat. Cuenta administrativa, si se necesita para provisionar, se reserva a preparación autorizada, nunca para simular autorización de la app.

## Commit/PR y próxima acción
- Sin staging/commit/push/PR; propuesta `docs(f02): define architecture api and initial sql design`, requiere permiso.
- Revisión/aprobación humana de cierre: APROBADA por propietario «Si» (DEC-010).
- Siguiente vigente: fase 3 autorizada por separado «Comienz» (DEC-011), ver `phase-03.md`. Conservar informes previos; no reintentar provisionamiento administrativo ni ejecutar operaciones persistentes.

## Continuación autorizada — DEC-008
- Fecha: 2026-11-27. Evidencia: «Ok, se ve todo bien, HAZLO» para preparar base/roles y ensayo reversible. Ejecución BLOQUEADA en conexión administrativa, sin creación ni éxito SQL.
- Preparado `backend/tests/provision-test-db.mjs`: solicita contraseña administrativa solo en consola local sin eco, comprueba ausencia de nombres/objetos, genera contraseñas de roles sin exponerlas y las cifra con DPAPI CurrentUser; no guarda contraseña administrativa.
- Solo provisionamiento administrativo: roles LOGIN sin SUPERUSER/CREATEDB/CREATEROLE/REPLICATION/BYPASSRLS y base aislada; restringe permisos públicos únicamente en ese destino. Ensayo conecta realmente como migrador limitado y después comprueba autenticación/denegación DDL como aplicación.
- No se modifica pg_hba.conf, firewall ni configuración global; sin paquetes nuevos, datos reales, DROP de objetos previos ni commits. Credenciales cifradas excluidas de Git por `.env.*`.
- Inspección: psql 18.7/Node v22.23.5, servicio PostgreSQL Running, rama `docs/f02-architecture` y trabajo previo preservados. Conexión administrativa no interactiva `psql -X -w` rechazó por falta de contraseña, sin SQL ejecutado en ese intento.
- Validación del preparador: `node --check backend/tests/provision-test-db.mjs` correcto; `node --test backend/tests/design.test.mjs` 6/6 estáticas. No sustituyen ensayo PostgreSQL.
- Ventana local terminó con salida 1; [informe sin secretos](../test-results/phase-02-db.json): `stage=preflight`, psql salida 2. No se crearon roles/base, no existe `backend/.env.test.dpapi`, no se ejecutaron restricciones/ROLLBACK. No se repitió el intento ni se sobrescribió el informe.
- Diagnóstico controlado del preparador ampliado para categorizar fallos futuros sin devolver stderr administrativo ni SQL que pudiera contener secretos; no reejecutado.
- Pendientes: acceso administrativo local confirmado, 17 comprobaciones SQL, ROLLBACK verificado en nueva conexión y comprobaciones del rol de aplicación. Revisión humana de fase 2/runner/grants sobre app real continúan pendientes.
- Verificación final de esta continuación: `node --check` correcto y 6/6 pruebas estáticas; Node revisó 27 archivos, 61 enlaces locales, whitespace, catálogos y consistencia del informe de bloqueo sin errores. `git diff --check` y `git diff --cached --check` sin salida; no staging/commits. Propuesta de commit adicional: `test(f02): prepare guarded local database rehearsal`, solo con permiso.

## Reintento explícito tras verificación pgAdmin
- Fecha: 2026-11-27. Propietario mostró captura de consulta SELECT ejecutada en pgAdmin como postgres/base postgres, PostgreSQL 18.7, y confirmó «Listo, empienza». No implica que el preparador ya haya autenticado.
- Inspección sin cambios ajenos: rama `docs/f02-architecture`, archivos nuevos previos preservados, Node v22.23.5/psql 18.7 y pg_isready loopback positivo. Configuración DPAPI ausente antes del reintento.
- Archivos: `backend/tests/provision-test-db.mjs`, nuevo `test-db-support.mjs`, `design.test.mjs`, README de pruebas y seguimiento. Sin dependencias añadidas ni cambios al esquema para ocultar fallos.
- Mejora: lector oculto conserva caracteres imprimibles AltGr/Unicode/espacios, con pruebas de backspace, cancelación y caracteres de control. Podía omitir símbolos con modificadores; no se atribuye a ese defecto el fallo anterior sin evidencia.
- Reintento solo con `--retry-preflight` y evidencia anterior de fallo sin efectos; informe original conservado, informe nuevo con UUID, configuración/roles/base existentes siguen bloqueando. Hash de contraseñas de roles configurado SCRAM-SHA-256 solo en la transacción de creación, sin alterar configuración global.
- Errores se clasifican con mensajes fijos (sin contraseña/SQL administrativo); no se devuelve stderr bruto. Pruebas de clasificación no sustituyen conexión.
- Comandos: `node --check` para preparador/helper; `node --test backend/tests/design.test.mjs`, 9/9 correctas. Ventana local iniciada; proceso EN_PROGRESO, resultado pendiente y sin sondeos/reintentos automáticos.
- Requisitos vinculados: RNF02/RNF08; ensayo CP de restricciones aún pendiente de resultado. No certificar API/A/B/anónimo, runner ni fase 2 completa.
- Resultado recibido: [informe de reintento](../test-results/phase-02-db-retry-f11718bf-eed8-435e-b6de-4dbfe2aa4f10.json) BLOQUEADA/preflight, categoría `authentication_rejected`, psql salida 2/proceso salida 1. No se crearon base/roles, no se ejecutaron 17 comprobaciones ni ROLLBACK, no se generaron credenciales DPAPI. Original conservado.
- Causa específica confirmada solo para este reintento: servidor rechazó autenticación. La captura pgAdmin acredita sesión activa, no que la contraseña introducida al preparador coincida con la de postgres ni que no use credenciales guardadas. No atribuir sin evidencia este fallo al lector AltGr.
- Próximo: aclarar credencial del usuario PostgreSQL sin compartirla, o acordar preparación manual desde sesión pgAdmin existente. Sin tercer intento automático, lectura de secretos guardados, reset de clave ni cambios de autenticación.
- Validación final: preparador/helper con `node --check` correcto; 9/9 comprobaciones (estáticas y unitarias del helper), 29 archivos/64 enlaces/catálogos/whitespace e informes consistentes. Informe original conservado, configuración DPAPI ausente; git diff y cached check sin salida, sin staging/commits. Propuesta: `fix(f02): preserve retry evidence and diagnose database authentication`, pendiente de permiso.

## Alternativa autorizada — sesión existente de pgAdmin
- Propietario autorizó «Hazlo» tras proponer preparar pasos exactos desde pgAdmin conectado. Mismo alcance DEC-008, sin tercer intento de autenticación administrativa ni cambios de claves.
- Archivos: `backend/tests/{pgadmin-bootstrap,prepare-pgadmin-bootstrap,windows-test-credentials}.mjs`, cambios en preparador/pruebas/README, nueva guía `docs/database/pgadmin-test-setup.md`, evidencia `docs/test-results/phase-02-pgadmin-preparation.json` y seguimiento.
- Preparación ejecutada con Node: contraseñas nuevas de prueba aleatorias y cifradas DPAPI CurrentUser, tres SQL ignorados con verificadores SCRAM, no contraseñas administrativas ni claves de roles en claro. No leyó contraseñas de pgAdmin ni conectó a PostgreSQL.
- Roles se crearán solo si no existen destino/nombres; base en comando separado y con conexiones inicialmente cerradas; permisos únicamente sobre la base nueva antes de habilitar conexiones. No DROP/ALTER ROLE ni reemplazo.
- Verificador posterior `--verify-pgadmin` preparado, no ejecutado: valida claves/campos locales y marcadores de roles/base antes de ensayo compartido con conexiones reales limitadas. SQL/ROLLBACK/API siguen PENDIENTE.
- Validación: sintaxis de cuatro scripts correcta; 12/12 comprobaciones, con ensayo DPAPI de fixture sintético, construcción SCRAM y guardias SQL. No valida ejecución de SQL en PostgreSQL. No se leen scripts SQL privados en validación documental ni se imprimen verificadores.
- Siguiente: operador ejecuta primer archivo en pgAdmin sobre postgres y confirma COMMIT; luego pasos 2/3 y ensayo real. Fase 2 no cerrada, sin fase 3/commits/publicación.
- Validación final: 12/12 comprobaciones, cuatro módulos con sintaxis correcta, 34 archivos públicos/69 enlaces/catálogos/whitespace/informe consistentes. Cuatro archivos privados presentes y excluidos de Git, validados solo por presencia/exclusión, sin leer contenido sensible. Sin SQL ejecutado contra PostgreSQL, staging o commits. Propuesta `test(f02): prepare guarded pgadmin bootstrap and limited-role verification`, pendiente de permiso.

## Resultado real — migración y reversión SQL
- Propietario confirmó COMMIT/CREATE DATABASE/COMMIT de pasos manuales y autorizó «Continua». Se verificaron marcas únicas, dueño, roles sin privilegios elevados y destino vacío desde conexión real de migrador, no superusuario.
- Primer comando `node backend/tests/provision-test-db.mjs --verify-pgadmin`: falló en fixture de notificación ajena porque ya existía la misma clave presupuesto/mes/evento; UNIQUE se evalúa antes de la FK prevista. Evidencia conservada: `phase-02-db-pgadmin-verify-c096fce4-1870-4bbb-9d7a-15764d35228c.json`.
- Antes de otro ensayo, inspección SELECT de solo lectura mediante nueva conexión limitada confirmó esquema ausente y cero objetos de usuario: `phase-02-rollback-inspection-628c368f-1306-4eef-9dfe-fcca3dde9860.json`. No se descartó ningún dato.
- Corrección pequeña: fixture B usa threshold_80 en vez de repetir zero_exceeded; conserva prueba de duplicado de A e independiente de FK ajena. Añadida regresión estática; no cambia reglas/esquema ni se debilitan pruebas.
- Reejecución del mismo comando: salida 0; [informe final](../test-results/phase-02-db-pgadmin-verify-fa59f92d-249c-4fb1-8f25-5a653cb8319f.json) EN_REVISION/completed, 17 comprobaciones SQL correctas, ROLLBACK y ausencia de esquema verificados en nueva conexión.
- Conexión real `fincontrol_test_app` correcta; sin SUPERUSER/CREATEDB/CREATEROLE/BYPASSRLS/REPLICATION, sin CREATE/TEMP ni membresía en migrador; intento CREATE SCHEMA denegado.
- Base/roles/ACL quedan preparados. No tablas/fixtures persistentes, no `fincontrol_dev`, sin secretos impresos, cambios de autenticación/firewall o dependencias instaladas.
- `node --check` correcto; `node --test backend/tests/design.test.mjs` 13/13. Pruebas parciales de CP010/CP011/CP014/CP019/CP025/CP027/CP028/CP031/CP034/CP062/CP065, no aprobación funcional completa ni integración API A/B/anónimo.
- Pendientes de fase 2: runner versionado con instalación/destino autorizados, grants CRUD persistentes y revisión humana/seguridad del diseño; no declarar fase APROBADA ni avanzar a fase 3. Propuesta `test(f02): validate isolated schema rollback and limited roles`, sin commit/PR realizados.
- Verificación final documental: 37 archivos públicos, 77 enlaces locales, catálogos 45 requisitos/30 historias/72 CP y whitespace/informes consistentes; archivos privados excluidos sin leer contenido. 13/13 comprobaciones del preparador repetidas correctamente; git diff/cached check sin salida, sin staging/commits.

## Runner y revisión final — DEC-009
- Autorización: «Hazlo» para terminar ejecutor/revisión, no para fase 3. Instalación local mínima, versiones/compatibilidad/licencias/coste justificados antes de descargar: pg 8.23.1 y node-pg-migrate 9.0.0.
- Archivos: package.json/package-lock.json, migration-runner.mjs/support, runner.test.mjs, role-grants.sql, fixture de fallo y `docs/architecture/phase-02-review.md`; seguimiento y diseño conciliados.
- Npm install --ignore-scripts local; auditoría inicial 3 moderados. Override a glob 14.0.6 (BlueOak-1.0.0, Node compatible), minimatch 11.0.9 resuelto. No cambios globales ni audit fix --force; riesgo de major probado mediante integración loader/glob.
- `npm.cmd ci --ignore-scripts --no-fund --no-audit`: 37 paquetes, correcto. `npm.cmd test`: 17/17. Sintaxis JS Node correcta; no lint/typecheck/build de app inexistente.
- `npm.cmd run test:db:runner`: dos ensayos correctos, repetido tras npm ci. [Informe final](../test-results/phase-02-runner-99ae5b2b-5078-46ae-90ae-bd3a0bfb0cf3.json): first 1/second 0, tracking único, bloqueo concurrente, fallo intencional revertido, 17 restricciones, ACL efectivas, rollback exterior y locks liberados.
- Runner real, no fake/dryRun/mocks SQL: adaptación de sus BEGIN/COMMIT a savepoints para no confirmar transacción exterior. No se prueba COMMIT persistente; CRUD de app false declarado. Ese criterio se mantiene en fase 4 conforme a DERKAS, no se elimina ni se marca ejecutado.
- `npm.cmd audit --json`: [0 avisos conocidos](../test-results/phase-02-audit-4dc315f0-cc68-4d63-90fb-64b60c5b6309.json). No equivale a certificación de seguridad de app/dependencias.
- [Revisión técnica](../architecture/phase-02-review.md) completa, secuencial por agente, sin independencia. Implementación auth/API/Android/restauración/performance y ampliaciones quedan con trazabilidad en sus fases; no se omiten RF17–25.
- Fase 2 EN_REVISION; cierre humano PENDIENTE. Sin staging/commit/push/PR; propuesta `test(f02): validate versioned migrations with rollback and least privilege`. Detenerse antes de fase 3.
- Validación documental final: 48 archivos públicos/96 enlaces locales, sintaxis de todos los módulos JS propios, whitespace, catálogos 45 requisitos/30 historias/72 CP, manifiesto/lock e informes coherentes. Privados y node_modules excluidos de lectura; solo presencia/exclusión Git verificadas. Sin lint/typecheck/build de app, sin staging/commits.
