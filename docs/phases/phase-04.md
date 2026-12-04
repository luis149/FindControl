# Fase 4 — Backend y API base

- Fecha: 2026-11-27. Estado: APROBADA por propietario «Cierra y comienza» (DEC-021), tras entrega técnica/evidencia. Inicio de fase5 autorizado en la misma instrucción; no permisos Git implícitos.
- Autorización explícita: «Comienza la fase 4» (DEC-014). Dependencia: fase 3 APROBADA en DEC-013, con límites de evidencia física de diseño conservados para fases 6/13.
- Responsable: agente principal, roles Backend/DevOps/Seguridad/QA secuenciales; sin revisión independiente.
- Objetivo: API Node/TypeScript, PostgreSQL local, migraciones/grants operativos, transacciones/errores, archivos privados, CI y HTTPS físico. No autenticación completa fase 5 ni app Ionic fase 6.
- Requisitos: RNF01/02/03/05/08/09, RB06 y base transversal RF01–RF16, sin afirmar cumplimiento funcional.

## Plan y tareas
- Retoma DEC-020 autorizada «Termina la fase 4» y «Autorizar ensayo completo»: completar archivos/logging/runtime y ensayo persistente sintético solo test, respaldo/restauración/limpieza limitada. No fase5/instalaciones/cierre automático.
- [x] Inspección Git/entorno/contratos aprobados, trabajo previo preservado y rama `feature/f04-api-base`.
- [x] Dependencias exactas locales, licencias/compatibilidad/coste justificados; scripts de instalación desactivados.
- [x] TypeScript estricto, build/typecheck y ESLint tipado.
- [x] API base, configuración loopback/HTTPS obligatoria, CORS exacto, headers/errores seguros y barrera privada.
- [x] Pool pg, unidad de trabajo y readiness; transacciones persistentes sintéticas verificadas en DEC-020, sin datos reales.
- [x] Pruebas locales/API inyectada y ensayo PostgreSQL real limitado de solo lectura.
- [x] Workflow CI preparado con mínimo permiso y acciones fijadas por SHA; no ejecución remota.
- [x] Preparar SQL desarrollo/DPAPI, certificados locales/ACL y guías/ejecutores con confirmación, sin aplicar cambios persistentes de BD ni confianza.
- [x] HTTPS efímero real en loopback, cadena/hostname y rechazos negativos, sin BD ni teléfono.
- [x] Desarrollo: base/roles y 15 tablas/versionado/grants persistentes autorizados y verificados (A/B, DEC-016/017); test conserva su estado anterior.
- [x] Bases separadas y mínimo privilegio; desarrollo persistente, test migrado/restaurado con autorización y vuelto a vacío por limpieza propia.
- [x] CRUD SQL/transacciones/errores reales, 8 negativos, 17 restricciones e inventario/versionado. No CRUD financiero HTTP ni autenticación A/B aún.
- [x] Respaldo cifrado/restauración sintética reales y módulo interno seguro de archivos privados, sin rutas públicas.
- [x] Logs JSON allowlist, cierre cooperativo/idempotente real del runtime y arranque/bind fallidos sin secretos; señales Windows tienen límites documentados.
- [x] HTTPS en teléfono revisado con capturas/confirmación del propietario sin excepciones; no futura app Capacitor ni auditoría de almacén.
- [x] Aceptación humana «Cierra y comienza» DEC-021. Revisión independiente no disponible; no se simula. Aprobación del propietario, no del agente.

## Archivos y decisiones técnicas
- `backend/src/{app,config,server}.ts`, `shared/{database,errors}.ts`, `.env.example`, `tsconfig.json`, `eslint.config.mjs`, package/lock.
- `backend/tests/{api.test,api-database}.mjs`, `backend/README.md`, `.github/workflows/backend.yml`.
- Fastify 5.12.8 y plugins oficiales cors11.4.3/helmet13.2.0/rate-limit11.3.0: MIT, mantenidos bajo Fastify, tablas oficiales soportan Fastify5; sin coste obligatorio. pg8.23.1/node-pg-migrate9 y override glob14.0.6 conservados.
- Herramientas: TypeScript6.0.3 (Apache-2.0), @types/node22.20.7/@types/pg8.23.1, ESLint10.16.0/typescript-eslint8.74.0 (MIT). Latest TS7.0.2 **no** elegido: peer del analizador exige <6.1. Tipos Node26 tampoco elegidos para runtime22.
- Metadatos consultados en registro npm oficial y README de plugins; compatibilidad de herramientas con Node22 comprobada. Instalación local `npm install --ignore-scripts --no-fund --no-audit`: 153 paquetes añadidos, sin globales. Lockfile exacto actualizado.
- Política inicial técnica de salud 60/min/ruta/IP; no sustituye ni cambia reglas auth de fase 5. No activar IA/OCR/correo ni servicios externos financieros.

## Comandos y resultados reales
- Git status: solo archivos nuevos previos, sin sobrescribirlos; rama origen docs/f03-ux-prototype, `git switch -c feature/f04-api-base` correcto; sin staging/commit/remoto.
- Node22.23.5/npm10.9.9/psql18.7; `adb get-state`: device. No capturas ni configuración de USB/reverse en esta entrega.
- Primer typecheck detectó que opciones HTTP no admitían TLS: corregida fábrica para HTTPS real (sin certificado en inject; arranque exige PEM). Reensayo correcto.
- Primer lint: 3 funciones async sin await; corregidas a handlers/callbacks correspondientes, sin desactivar reglas. Lint final correcto.
- Primer npm test: 20/27 correctas, 7 fallidas por `rateLimit:true` aceptado por tipos pero rechazado por plugin runtime. Cambiado a configuración de ruta `{}`; se mantienen 60/min y prueba 429/Retry-After. Retirada opción de logging obsoleta; logger sigue desactivado. No se quitaron pruebas.
- `npm run typecheck`, `npm run lint`, `npm test` (incluye build): correctos; **27/27 pruebas**. CORS/errores/413/401/503, flags y unidad de trabajo con dobles explícitos, no certifican integración BD/TLS.
- `npm audit --json`: [informe final](../test-results/phase-04-audit.json), 0 vulnerabilidades conocidas, no certificación de seguridad.
- `npm run test:db:base`: correcto, [informe](../test-results/phase-04-api-readonly-6ccbd436-a0f7-4d71-9990-2c3e7f7b7c73.json). Login real fincontrol_test_app, marcador/destino aislado y esquema ausente antes/después, inject salud200/ready503/privado401. No COMMIT, escrituras, migración ni HTTPS físico.
- Reproducibilidad: `npm ci --ignore-scripts --no-fund --no-audit`, 190 paquetes, correcto. Después repetidos lint, typecheck y npm test/build: salida 0, 27/27; auditoría final guardada. Ninguna instalación global ni scripts de dependencias ejecutados.
- Verificación final: 89 archivos públicos/153 enlaces, whitespace y sintaxis JS, catálogos 45 requisitos/30 historias/72 casos, manifiesto/lock y reportes coherentes. Privados y generados excluidos sin leer, plantilla `.env.example` pública no ignorada; git diff/cached check correctos. Workflow revisado documentalmente, no ejecución remota.

## Historial — riesgos de primera entrega antes de A/B/C/D/DEC-020
- Desarrollo/roles aún no aprovisionados; certificados locales generados en DEC-015 pero no instalados como confiables. Esquema test deliberadamente vacío y preservado, DPAPI existente no modificado; no reejecutar bootstrap/preparadores ni consultar administrador automáticamente.
- CLI `start` preparado, pero no listener iniciado ni prueba HTTPS en teléfono. No crear confianza de CA, exponer red o desactivar verificación TLS implícitamente.
- `.env` privado no creado, valores exclusivamente locales; no pedir secretos en chat. Campos financieros y autenticación aún no implementados.
- Próximo: acordar ejecución controlada de aprovisionamiento/migraciones persistentes y confianza TLS para completar aceptación de fase 4, manteniendo las bases separadas y datos sintéticos.
- Commit propuesto: `feat(f04): scaffold secure api base and readonly database checks`, requiere permiso; sin push/PR/despliegue. No fase 5 ni cierre automático.

## Preparación operativa — DEC-015
- Propietario «Prepara eso», alcance preparación de bases/HTTPS; no interpretar como SQL/COMMIT o instalación de CA autorizados.
- Nuevos `backend/operations/{preparation-support,prepare-local,apply-development,configure-development,verify-local-tls}.mjs`, pruebas `operations.test.mjs` y scripts npm ops:prepare/test:tls:local. [Guía y aprobaciones A/B/C/D](../database/phase-04-local-operations.md).
- Preparador ejecutado UNA VEZ: [informe](../test-results/phase-04-preparation-c878566e-29cd-4f10-a510-38343f3801d7.json). 3 SQL desarrollo/roles/verificadores SCRAM y DPAPI, CA cifrada/contraseña DPAPI, servidor RSA3072/SAN localhost/loopback y clave ACL, directorio privado propio protegido sin herencia pública.
- OpenSSL3.5.6 disponible con Git, comprobado por ruta explícita; sin paquetes nuevos, cambios de PATH, instalación global ni importación de confianza. CA365d/servidor30d y huellas en informe público; no imprimir claves.
- `test:tls:local`: [informe](../test-results/phase-04-local-tls-4e21a1b8-1451-4857-b71a-c8c584eed18f.json) correcto, HTTPS real loopback/puerto efímero, CA explícita y rechazo sin CA/nombre inválido. Salud200/privado401/ready503; **BD doble**, no PostgreSQL ni Android. Listener cerrado.
- `npm test` final: **34/34**, build/lint/typecheck correctos. Primer 30/31 por falso positivo del comentario SQL BEGIN; inspección corregida quitando comentarios, guardia intacta; 7 pruebas de operaciones finales incluyen ámbito/ACL/confirmaciones/hash.
- Migrador dev/configurador preparados pero NO ejecutados: no evidencia de COMMIT/grants/configuración. Rechazan destino ajeno, no vacío, roles/marcadores inesperados o `.env` previo. Migración y grants confirman por separado: si falla parte, conservar/informar y revisar sin reintentar.
- No SQL ejecutado, nuevas bases/roles creadas, `.env` escrito, confianza instalada, ADB reverse configurado ni teléfono modificado. Test/DPAPI anteriores intactos; no reejecutar bootstrap ni ops:prepare.
- Siguiente: confirmar aprobación A (tres pasos pgAdmin solo desarrollo). Luego B migración persistente, C configuración y D confianza/HTTPS físico, con permisos separados y respaldo/permisos antes de operar. Fase4 EN_PROGRESO.
- Verificación final de esta preparación: 98 archivos públicos/168 enlaces, whitespace/sintaxis JS/manifiesto-lock e informes coherentes; storage privado/dependencias/dist excluidos de lectura. Presencia/exclusión Git de nuevos y antiguos privados comprobadas, `.env` sigue ausente; git diff/cached check correctos. Sin staging/commits.

## Creación de desarrollo autorizada — DEC-016
- Usuario «Hazlo» autoriza paso A, tres SQL de base/roles, no migración B/configuración C/confianza D.
- Ejecución manual PENDIENTE: agente no accede a sesión pgAdmin ni dispone de autenticación administrativa confirmada. No conexión admin intentada ni credenciales leídas; no se declara creación.
- Verificados Git/rama y presencia de tres SQL, sin leerlos. Guiar primero `01-roles.sql` en usuario/base postgres, confirmar COMMIT y continuar pasos 2/3 separados; no repetir/limpiar ante errores.
- No cambio de implementación ni pruebas funcionales reejecutadas por este registro documental. Fase4 EN_PROGRESO.

## Resultado del paso A — creación verificada
- Operador confirmó COMMIT / CREATE DATABASE / COMMIT en pgAdmin. Ya fuera de Plan solicitó continuar verificación («Ya esta»), no autorización B/C/D.
- Implementado `operations/verify-development.mjs`, script `ops:verify-development` y prueba de guardia read-only; sin dependencias nuevas.
- Ejecución correcta: [informe](../test-results/phase-04-development-verify-e9273efd-74a8-45ee-95c5-b31034f9c080.json), EN_REVISION/completed. Login real con claves DPAPI limitadas; ambas sesiones forzadas read-only; base fincontrol_dev en loopback, dueño/marcadores propios y roles sin superusuario/CREATEDB/CREATEROLE/REPLICATION/BYPASSRLS/INHERIT.
- App sin CREATE/TEMP, DDL público ni membresía de migrador; base vacía comprobada desde ambas conexiones. Verificación solo SELECT, sin acceso administrativo ni SQL privado impreso.
- `npm test` (incluye build): **35/35 correctas**. No se aplicaron migraciones, crearon `.env`, instalaron certificados ni tocaron test.
- Paso A concluido, no repetir SQL ni pedirlo de nuevo. Paso B (esquema/grants con COMMIT persistente) requiere autorización aparte; fase4 EN_PROGRESO.
- Validación final: 100 archivos públicos/173 enlaces, whitespace/sintaxis JS/manifiesto-lock e informe coherentes, storage privado y generados excluidos sin leer, `.env` ausente, git diff/cached check correctos. Sin staging/commits ni cambios de dependencias; lint/typecheck de src conservan evidencia previa, no reejecutados en esta verificación.

## Paso B — migración persistente aplicada y verificada (DEC-017)
- Autorización «Si» a crear 15 tablas y permisos solo en desarrollo. Revisión previa del ejecutor/hash y estado Git, `.env` ausente; guardias de base vacía/roles/marcadores/loopback reevaluados bajo advisory lock por ejecutor.
- `node operations/apply-development.mjs --confirm-persistent-development`: salida0/completed. [Informe](../test-results/phase-04-development-apply-6b030a0c-38a2-4c72-b25e-a2379f89fa73.json): migración y grants confirmados sin parcial reportado, no admin/test. Ahora existe esquema persistente únicamente en desarrollo.
- Nuevo verificador `verify-development-schema.mjs`, script npm y opción pool `safety.readOnly` (por defecto falsa). Conexiones nuevas forzadas lectura comprueban [persistencia/ACL](../test-results/phase-04-development-schema-88392ded-9384-450b-b011-9e603637fd55.json): 15 tablas del dueño, una versión, app CRUD por ACL y permisos peligrosos denegados; sin acceso a tracking ni membresía de migrador. Readiness real200 y privado401 por inject.
- No ejecutadas escrituras CRUD financieras ni HTTPS físico por esta comprobación. `.env` ausente; no certificado instalado, arranque persistente, ADB reverse o cambios de test.
- `npm run ops:verify-development-schema`, `npm test` con build **36/36**, lint y typecheck: correctos. No dependencias nuevas. No repetir A/B ni comprobación inicial A que exige base vacía.
- Siguiente: solicitar C para crear `.env` protegido con app y luego D por separado. Resto de aceptación de fase4 pendiente (CRUD real aislado, respaldo/restauración, archivos/logging y HTTPS móvil); no cierre/fase5/commits.
- Validación pública final: 103 archivos/183 enlaces, whitespace/sintaxis JS/manifiesto-lock/informes coherentes, storage privado y generados excluidos sin leer; `.env` ausente y git diff/cached check correctos. Sin staging/commits ni cambios de dependencias.

## Paso C — configuración privada creada (DEC-018)
- Usuario «Hazlo» autoriza crear `.env` sin iniciar API ni instalar certificados. Rol ejecutor DevOps y QA asumidos secuencialmente, sin revisión independiente; requiere revisión humana.
- Build y `node operations/configure-development.mjs --confirm-local-environment` correctos. [Creación](../test-results/phase-04-development-config-cbf41f99-7643-4d3c-929c-18d29efe5846.json): runtime_env_created y private_file_acl_verified true; sin modificación BD/listener/trust.
- ACL comprobada después: herencia deshabilitada, solo usuario Windows actual. Verificación sin imprimir contenido: parseEnv/loadConfig, claves esperadas, certificado vigente/clave coincidente, exclusión Git y login/readiness app en pool forzado read-only. [Informe](../test-results/phase-04-runtime-config-verify-3baae32c-e01b-43fa-a76c-4cbe46319ecd.json).
- `npm test` con build **36/36 correctas**. Sin cambios de código/dependencias; lint/typecheck previos no repetidos. No test modificado ni servidor iniciado.
- No repetir configurador, A/B o preparador. Siguiente: solicitar D (confianza Android/USB/API temporal para HTTPS), no autorizada aún. No cierre de fase4 ni fase5, commit/push/PR.

## Paso D — autorizado, esperando dispositivo (DEC-019)
- Propietario «Hazlo» autoriza confianza manual Android, copia de certificado público y HTTPS por USB con API local.
- Inspección no destructiva Git/branch y `adb devices -l`: rama feature/f04-api-base, trabajo previo conservado; ningún teléfono conectado.
- Operación física BLOQUEADA hasta conexión/desbloqueo/autorización depuración USB en teléfono. No certificado copiado/instalado, reverse ni API iniciados. No pruebas funcionales repetidas por este bloqueo.
- Siguiente: conectar teléfono y continuar guía D sin pedir permiso otra vez; mantener TLS validado y limpiar solo reverse3443/cerrar listener al finalizar. Fase4 EN_PROGRESO, sin cierre/fase5/commits.

## Paso D — teléfono conectado y CA pública copiada
- Tras «Ya esta», ADB detecta teléfono autorizado Android15. Huella X509 de CA coincide con preparación y certificado vigente.
- Copiado solo certificado público a Download/FinControl-CA-C0F3FE52.crt, tras comprobar destino ausente. SHA256 de archivo remoto igual al local; [informe](../test-results/phase-04-android-ca-copy-a28b20a5-0f46-4682-ad06-1ed432f54cfa.json).
- No secretos/SQL/claves transferidos ni confianza Windows/firewall/BD modificados. Falta instalación manual CA en ajustes del teléfono y confirmación operador; no API/reverse iniciados.
- Próximo: guiar instalación manual, luego reverse3443/API y HTTPS físico bajo D ya autorizada; no afirmar confianza o HTTPS hasta evidencia. Solo comprobaciones operativas, suites funcionales no repetidas; fase4 EN_PROGRESO.

## Paso D — runtime HTTPS local real, navegador físico pendiente
- Usuario confirmó «Ya esta instalado»: instalación manual de CA declarada, sin auditoría del almacén Android.
- Sin mapeos USB ni listener3443 previos. `npm start` en background temporal30min, `adb reverse --no-rebind tcp:3443 tcp:3443` correcto; listener verificado127.0.0.1:3443.
- HTTPS real con certificado validado mediante CA explícita, backend/.env y PostgreSQL desarrollo: live200/ready200/privado401. [Informe](../test-results/phase-04-runtime-https-5f47eccb-10c8-4da4-823a-4d361fd7d141.json). Sin SQLwrites ni firewall/Windows trust/bypassTLS.
- Falta respuesta/ausencia de advertencia en navegador Android. API/reverse activos mientras revisión; al terminar cerrar proceso propio y retirar solo reverse3443. Runtime shell sh_21f1f8efe0017AmMURAmTC8i6s, listener PID1268 al verificar.
- No suites repetidas, solo pruebas operativas de red/BD. Fase4 EN_PROGRESO, requisitos restantes y revisión humana pendientes.

## Paso D — revisión manual Android y cierre operativo
- Capturas recibidas en conversación: /v1/health/live devuelve data.status=ok; /v1/me devuelve UNAUTHENTICATED «Se requiere una sesión válida». Confirmación explícita del propietario para ready=ok y ausencia de advertencias/excepciones TLS.
- [Informe](../test-results/phase-04-android-https-review-0323dd94-0bc9-4dd2-8a6f-82df6711fe7f.json) distingue captura/confirmación/ensayo local. No códigos HTTP capturados en Android, versión/nombre navegador no registrados ni auditoría del almacén. No afirmar futura app Capacitor compatible o seguridad certificada. Capturas originales no agregadas al repo; no copiar notificaciones ajenas a la prueba.
- Usuario «Hazlo» fuera de Plan autoriza registro y cierre API/reverse. Proceso Node propio verificado por PID/commandline/fecha/listener antes de detener; primer guard rechazó precisión submilisegundo, se validó Unixms sin quitar comprobaciones de identidad.
- Retirado únicamente reverse3443; comprobados listener y mapeo ausentes. Shell npm finalizó1 por cierre intencional, no fallo de inicio. PostgreSQL/otros servicios/env/claves/CA Android/copia pública conservados.
- D completado operativamente EN_REVISION, fase4 EN_PROGRESO; no aprobación global/fase5/commits. Pendientes transacciones/CRUD/fallos reales aislados, backup/restauración/permisos, archivos privados/logging y revisión humana. Suites funcionales no repetidas en este registro/cierre.

## Entrega técnica final — DEC-020
- Solicitud «Termina la fase 4» y autorización específica «Autorizar ensayo completo» para migrar test, COMMIT sintético, backup cifrado, restaurar y retirar solo esquema/registro propios. Sin fase5/instalaciones/cambios de migración/roles/credenciales/dev.
- Archivos: `src/shared/{private-files,operational-log}.ts`, `src/runtime.ts`, app/server/database; `operations/{archive-support,verify-phase04-database,verify-runtime-lifecycle}.mjs`; tests security/operations, scripts npm y guías/seguimiento.
- [Ensayo final PostgreSQL](../test-results/phase-04-database-validation-b9fdcf4e-2ab2-4fdb-bf01-ad00e380d84d.json): migración/grants con COMMIT, CRUD SQL parametrizado por app, saldo80.05 visible por nueva conexión, rollback real22012 y pool recuperado; 17 restricciones/8 negativos y API privada401.
- Backup custom pg_dump18.7 cifrado AES256GCM/claveDPAPI sin dump plano en disco; pg_restore18.7 con COMMIT real, inventario completo/filas iguales y app lee saldo restaurado. Retirada propia autorizada con locks/guardias, test vacío al terminar. Segunda ejecución final refuerza guardias de rutinas/tipos/esquemas e inventario; ambas correctas, sin reintentos de estado parcial.
- [Test vacío posterior](../test-results/phase-04-api-readonly-c280c96b-3878-4345-8142-16dbf7cf132d.json) y [desarrollo intacto](../test-results/phase-04-development-schema-e540efe6-11f1-47fa-bd28-5444ee176da6.json) verificados.
- [Runtime final](../test-results/phase-04-runtime-lifecycle-0df31d31-aabb-4135-8d55-cb7440ac25b4.json): HTTPS real+BDdev read-only, CA no confiable rechazada, close concurrente una vez, puerto cerrado y conexión rechazada. Bind falla realmente y cierra doble de BD explícito; CLI PEM inexistente emite error JSON fijo sin secretos.
- Servicio interno archivos: root propio absoluto/ACL, UUID por owner, wx/5MiB/firma PNG-JPEG-PDF, traversal/enlaces rechazados. Sin endpoints/subidas/OCR activos; ownerId debe venir de sesión futura, firma básica no es antivirus. Logs stdout allowlist sin URL/IP/PII/headers/cuerpo/SQL/stack.
- Incidencias: primera suite45/46 por Set-Acl sobre root protegido (`SeSecurityPrivilege`), corregido verificando ACL existente al reabrir; no elevación ni relax. Primer verificador runtime SyntaxError por regex antes de ejecutar, corregido. Final47/47, lint/typecheck/build correctos; no pruebas retiradas. Pruebas temporales propias y respaldos sintéticos retenidos/ignorados.
- [Guía de ensayo/custodia/límites](../database/phase-04-validation.md). CI preparado, no remoto/PR; no captura HTTP Android, no prueba Capacitor, p95 CRUD API ni seguridad integral.
- Responsable agente principal en roles secuenciales, sin revisor independiente. Entrega EN_REVISION, aceptación del propietario PENDIENTE. No APROBADA ni fase5/commit/push/PR. Commit propuesto: `feat(f04): complete private storage logging and database recovery checks`.
- [Resumen de entrega](../test-results/phase-04-delivery.json). Validación pública de código/docs/enlaces/SQLhash/manifest-lock correcta; ACL de backup/clave/env comprobadas sin leer contenidos, sin listener3443. Sin actualizaciones de dependencias ni exposición de secretos.
- Validación final: **123 archivos públicos/235 enlaces**, JSON/MJS/whitespace e informes coherentes; privados/dependencias/dist excluidos sin leer. Sin staging/commits; no pruebas remotas ni resultados simulados.

## Cierre humano — DEC-021
- Propietario «Cierra y comienza» aprueba cierre de fase4 y autoriza fase5. Estado APROBADA; no pedir nuevamente este cierre.
- Evidencia anterior conservada, sin repetición de ensayos persistentes para este registro. Sus referencias a aprobación pendiente son historial previo.
- No certificación de seguridad integral, app Capacitor o auth/CRUD financiero HTTP; se mantienen límites. Siguiente [fase5](phase-05.md), sin commits/push/PR.
