# Revisión técnica de fase 2

- Fecha: 2026-11-27. Estado: APROBADA por propietario «Si» al aceptar cierre de fase 2 (DEC-010); sin cambiar los límites técnicos de esta revisión.
- Responsable: agente principal en roles Arquitectura/Seguridad/QA secuenciales. **No es revisión independiente ni certificación de seguridad.**
- Alcance: diseño de arquitectura/ER, contratos REST/auth, selección de herramientas, esquema inicial y ensayo de migración/reversión en PostgreSQL aislado. No app implementada ni publicación.
- Autorización vigente: «Hazlo» al proponer terminar runner/revisión, después de confirmar la base y los roles en pgAdmin. Registro DEC-009.

## Resultado y evidencias
| Revisión | Resultado | Evidencia / límite |
|---|---|---|
| Arquitectura y límites | Diseño coherente con app → API → PostgreSQL loopback | [Arquitectura](overview.md); frontend sin SQL/secretos, disponibilidad dependiente de computadora encendida |
| Identidad/propiedad | Identidad de sesión en API y FKs compuestas de propietario/tipo en SQL | [Modelo](data-model.md), 17 restricciones reales; no equivale a API A/B/anónimo |
| Dinero/tiempo | NUMERIC y cadenas, operación TIMESTAMPTZ independiente de creación, meses por zona | Validadores de precisión antes de SQL y E2E temporal aún requieren implementación |
| Reglas de presupuesto/metas | Cero, eventos específicos únicos y sobreaporte sin gasto adicional contemplados | SQL real parcial; umbrales de servicio y retiro concurrente pendientes de fase 8 |
| Sesiones y privacidad | Tokens opacos/rotación/revocación y política de borrado/supresión documentados | Contratos aprobados de requisitos, implementación y pruebas de auth/privacidad en fases 5/12 |
| Runner real | Primera ejecución 1 migración; segunda 0; versión registrada una vez | [Informe runner](../test-results/phase-02-runner-99ae5b2b-5078-46ae-90ae-bd3a0bfb0cf3.json) |
| Bloqueo | Otro cliente mantiene advisory lock; runner rechaza concurrencia sin liberarlo | Dos conexiones PostgreSQL reales, bloqueo liberado y comprobado al final |
| Fallo de migración | Fixture crea una tabla temporal en ensayo y falla por división por cero | Runner revierte su savepoint; tabla de fallo ausente y registro previo de versión conservado |
| Reversión exterior | Esquema, datos, tabla/sequence de versiones desaparecen tras ROLLBACK | Nueva conexión confirma destino vacío; no DROP/TRUNCATE ni down destructivo |
| Roles/permisos | Login real limitado; ACL de CRUD permitidos y TRUNCATE/REFERENCES/TRIGGER denegados | Catálogos dentro de transacción; sin acceso de app a tabla de versiones; no CRUD real de app en esquema no confirmado |
| Dependencias | Instalación local exacta/lockfile, npm ci reproducible y auditoría limpia | [Auditoría](../test-results/phase-02-audit-4dc315f0-cc68-4d63-90fb-64b60c5b6309.json), 0 avisos conocidos, no garantía de ausencia de vulnerabilidades |

## Cómo se conserva la base vacía
`npm run test:db:runner` utiliza la API real de node-pg-migrate 9 y `pg` contra `fincontrol_test`. Usa `dbClient` externo, carga SQL desde los archivos reales, comprueba versiones, bloqueos y datos reales de prueba. No usa `fake` ni `dryRun`.

Una transacción exterior pertenece al ensayo. El adaptador de prueba transforma solo los límites BEGIN/COMMIT/ROLLBACK del runner en SAVEPOINT/RELEASE/ROLLBACK TO; el resto de las consultas y todos sus resultados proceden de PostgreSQL. No se fabrica una respuesta SQL ni se interceptan resultados de autorización.

Esto evita confirmar objetos incluso cuando el runner emite COMMIT. **No prueba un despliegue con COMMIT persistente**, ni es un wrapper de producción. Los comentarios/límites inesperados o combinados se rechazan de forma conservadora; migración inicial y fixture de fallo son los únicos archivos admitidos.

Las ACL ensayadas solo son visibles en la transacción dueña: otra conexión de app confirma que el esquema sin commit no se ve. `application_crud_executed=false` en el informe lo declara explícitamente. No se usa SET ROLE desde superusuario ni se otorga membresía del migrador a aplicación.

`logger_counts.error=1` y advertencias del informe provienen de escenarios intencionales de contención/fallo (división por cero) cuyo rechazo/reversión se comprueban. No se presenta ese fixture como una ejecución sin errores ni se suprime una prueba fallida; cualquier fallo inesperado hace que el ensayo termine BLOQUEADA.

## Dependencias y revisión del override
- Instalados únicamente `pg@8.23.1` (MIT) y `node-pg-migrate@9.0.0` (MIT), locales en `backend/`, con `--ignore-scripts`. Node v22.23.5/npm 10.9.9 compatibles con engines consultados.
- Auditoría inicial: 3 avisos moderados transitivos por glob/minimatch (GHSA-3g3m-2fjr-6pw4 y GHSA-g3hv-75wg-m249); no se ocultaron ni se ejecutó `audit fix --force`.
- Override deliberado de `node-pg-migrate → glob@14.0.6`, por encima del rango original `~13`. Node compatible, licencia BlueOak-1.0.0 permisiva, sin coste de licencia obligatorio. Lockfile resuelve minimatch 11.0.9 corregido.
- Riesgo de compatibilidad por cambio de major: comprobado tanto descubrimiento normal de archivos como glob de dos archivos para fallo intencional, con runner real, después de `npm ci`. Conservar override/documentación hasta que upstream acepte una versión corregida; revisar de nuevo antes de actualizar.
- No se instalaron Fastify, Argon2, SMTP ni frontend; versiones seleccionadas se volverán a verificar en sus fases. Sin instalación global, Docker/WSL, cambios de PATH o políticas.
- Un lockfile/auditoría limpia no certifican toda la cadena de suministro. No publicar ni usar datos reales bajo esta evidencia.

## Pendientes ubicados en sus fases, sin omitirlos
| Pendiente | Fase / puerta |
|---|---|
| COMMIT controlado de migraciones, grants CRUD operativos, usuario de ejecución, API base, HTTPS/ADB y CI | 4, autorización operativa específica; primero desarrollo/pruebas separados y pruebas reales |
| Hash Argon2id Windows, sesiones/rotación/recuperación/correo real de prueba | 5 |
| Keystore, pantallas y navegación Android física | 6; UI de fase 3 aún no iniciada |
| Autorización API A/B/anónimo, idempotencia y cálculos integrados | 4/5/7/8 según recurso; no sustituidos por ACL SQL |
| Alertas por servicio, retiros concurrentes y globales read-only como rol de aplicación | 7/8, junto a restricciones y API |
| Borrado/exportación integral, supresiones/backup-restauración y revisión legal | 12, con pruebas sintéticas y permisos propios |
| Rendimiento y UAT Android | 13 y ampliaciones 17 |
| OCR/IA/push externos y ampliaciones RF17–25 | Fases originales, sin activar proveedores ni costes |

El punto anterior de seguimiento «grants CRUD persistentes» se precisa aquí: el **diseño y la evaluación de ACL dentro del ensayo corresponden a fase 2**; la ejecución CRUD sobre esquema confirmado pertenece a fase 4 según DERKAS. No se afirma ejecutada ni se elimina esa aceptación de fase 4.

## Comandos reproducidos y puerta humana
Desde `backend/`:
```powershell
npm.cmd ci --ignore-scripts --no-fund --no-audit
npm.cmd test
npm.cmd run test:db:runner
npm.cmd audit --json
```

- npm test: 17/17 comprobaciones correctas. Test de DPAPI usa fixture sintético, no contraseña administrativa.
- Runner: 17 restricciones SQL dentro de 15 tablas, además de versión/segunda ejecución/bloqueo/fallo/ACL/rollback verificados; informe EN_REVISION/completed.
- No scripts de lint/typecheck/build de app todavía: no existe código API/Angular/TypeScript que compilar. Sintaxis JS comprobada con Node; no inventar resultados de herramientas no ejecutadas.
- Fase 2 APROBADA por propietario «Si» (DEC-010) tras exponer límites y falta de revisión independiente; no autoaprobación ni certificación.
- Sin commits, push, PR o despliegues. Inicio de fase 3 autorizado por separado «Comienz» (DEC-011). Commit propuesto fase 2: `test(f02): validate versioned migrations with rollback and least privilege`, solo tras permiso.
