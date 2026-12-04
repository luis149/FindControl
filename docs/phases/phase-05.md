# Fase 5 — Autenticación y perfil

- Fecha: 2026-11-30. Estado: APROBADA por propietario «Si aprobada» al preguntar por cierre5 (DEC-027). Entrega técnica DEC-026 conservada con sus límites; inicio6 autorizado aparte «Comienza la fase 6».
- Autorización: «Cierra y comienza» (DEC-021), cierre humano de fase4 e inicio de fase5. Dependencia fase4 APROBADA; sin fase6 ni permisos implícitos de Git/despliegue.
- Dependencias locales: Argon2 DEC-022 y SMTP DEC-024 autorizados aparte. Sin instalaciones globales ni proveedor externo.
- Responsable: agente principal, roles Backend/Seguridad/QA/DevOps secuenciales; no revisión independiente. Aprobación humana de fase5 registrada DEC-027; menciones posteriores pendientes son historial previo.
- Requisitos: RF01/02/03 (perfil básico; exportación/borrado completos fase12), RNF01/02/05/08, RB06; HU01/11/12/HT01; CP001–009/034/069/070 parcialmente, sin afirmar cumplimiento de API/Android.

## Plan y aceptación
1. Base criptográfica, validación Unicode, tokens y ventanas temporales aprobadas.
2. Repositorio PostgreSQL parametrizado: alta atómica de usuario/perfil/preferencias y sesiones revocables.
3. Registro/login/refresh/logout/logout-all/lista y revocación de sesiones; identidad de Bearer verificado, nunca user_id del cuerpo.
4. Rate limits según política aprobada, hash ficticio para desconocidos y respuestas uniformes sin enumeración.
5. GET/PATCH /me, reautenticación y perfil propio; campos desconocidos rechazados.
6. Recuperación solo al instalar/configurar y probar SMTP loopback real autorizado, sin relay/salida externa, `.test` y memoria limitada. Mientras tanto no disponible; no éxito ficticio.
7. Pruebas reales A/B/anónimo con rol app limitado y PostgreSQL aislado: expiración, revocación, concurrencia de refresh/recuperación y errores. Operaciones persistentes/limpieza de test necesitan autorización específica de la tarea; no reutilizar automáticamente el permiso ya consumado de fase4.
8. Evidencia y revisión/aceptación humana antes de fase6. Sin revisor independiente, declarar limitación.

## Entrega técnica vigente — DEC-026
- [x] Corrección del propietario: no repetir paneles/guías imprimibles backend; pruebas visuales solo al desarrollar aplicativo móvil. Paquete DEC-025 archivado/conservado, sin activación.
- [x] OpenAPI3.1 de14operaciones/13rutas desde esquemas Fastify reales; bodies/params/respuestas/Bearer/errores y límites, sin Swagger UI. [Documento generado](../architecture/openapi.json), [regeneración y alcance](../architecture/openapi.md).
- [x] Esquemas de salida allowlist en salud/auth/perfil,204vacío, filtro de secretos/campos extra, errores seguros; no alterar reglas de validación de entrada ni códigos semánticos.
- [x] Cuota por identificador incluye contraseñas inválidas antes del hash, conforme política; regresión de5intentos con cambio deIP.
- [x]94/94locales+build/lint/typecheck0, OpenAPIreproducible/check y referencias locales correctos.8pruebas OpenAPI+1cuota nuevas;85previas conservadas. Sin BD/SMTP/servidor/testvisual/instalaciones nuevos.
- [x] [Revisión técnica de criterios, requisitos y límites](../architecture/phase-05-review.md). Evidencias SQL/SMTP reales previas conservadas; no reejecutadas sin nuevo permiso.
- [x] Aprobación humana «Si aprobada», DEC-027. Inicio6 autorizado aparte por «Comienza la fase 6», sin nueva demo backend ni revisión independiente.
- Entrega técnica de backend lista para revisión; UI/cliente/Keystore/AppLinks/Android de fase6, preferencias/borrado/exportación de fases8/12, auditoría/UAT en12/13. No marcar CP integrales aprobados.
- Archivos: schemas/auth, shared/api-schema/openapi, app/routes/service, generador/tests, documentoJSON y seguimiento. Comandos en [resumen](../test-results/phase-05-technical-delivery.json); fallos iniciales de tipado/lint resueltos sin relajar reglas. Commit propuesto `feat(auth): complete API schemas and phase05 technical delivery`, NOhecho.

## Historial — paquete de revisión DEC-025, cancelada activación por DEC-026
No es puerta de cierre ni tarea pendiente vigente: el propietario descartó este formato para backend. Conservar archivos, no activar ni repetir.
- [x] Propietario pide visual+imprimible para futuras pruebas que deba realizar. [Guía de revisión](../reviews/README.md) con11casos y [PDF7p](../reviews/phase-05-guia-62f4d222-1f88-4048-952c-b851346d7372.pdf): propósito, acción, esperado, observado, casillas y notas, todos pendientes por defecto.
- [x] HTML/CSS/JS de herramientaQA, conductoraislado y lanzador solo test preparados. Sin instalación ni fase6; referencia visual oficial leída y respetada.
- [x]85/85+build/lint/typecheck0 (5nuevas con dobles explícitos),10comprobaciones Edge real/archivooffline/print, PDF y captura revisados. Sin SQL/SMTP/API nuevos ni pruebaAndroid.
- [ ] Autorizar activación persistente nueva solo en test y definir navegador con CA válida antes de arrancar; no asumir confianzaWindows/reverseADB. Lanzador no ejecutado, ninguna revisiónhumana atribuida.
- [ ] Valoración humana del recorrido, OpenAPI/restantes criterios. Paquete EN_REVISION, fase EN_PROGRESO. Commit propuesto `test(auth): prepare visual and printable owner review`, NOhecho.

## Tercera entrega — recuperación local (DEC-024)
- [x] «hazlo» autoriza instalación/prueba SMTP solo local. smtp-server3.21.7/nodemailer10.6.1 MIT-0/Node>=20/tipos propios, exactas/sin scripts/globales;3paquetes nuevos, npmci195 reproducido, audit0.
- [x] `src/auth/{local-mail,recovery}.ts`, repositorio/service/routes/config/runtime/app/log integrados. Reset opt-in local-test/desactivado por defecto, `.test`, TLS CA/nombre válidos, sinrelay/externos. Cola32+1 no durable,202 uniforme antes de consultar cuenta/esperarSMTP,3identificador/h y10IP/h.
- [x] Solicitud invalida anteriores bajo lockusuario, tokenSHA256/15min; confirmación consume+hashnuevo+revoca todas sesiones atómicamente, bloqueo usuario→token. FalloSMTP intenta invalidar y emite evento fijo, no Error/PII.
- [x] Captura16KiB/20mensajes/4clientes/TTL15min/barrido30s, cierre limpia memoria. Enlaces HTTPSloopback/reset-password con secreto en fragmento; sin pantalla Angular/AppLinks aún.
- [x] `tests/auth-recovery.test.mjs`10nuevas; final80/80+build/lint/typecheck0 trasnpmci. Ajuste final worker→pool al cerrar cubierto por prueba local.
- [x] SMTP/HTTPS real, BD doble:6checks [informe](../test-results/phase-05-local-recovery-c69f6bb2-979f-4796-9587-5b8b780f2060.json). CA/certificado incorrectos, relay/tamaño/capacidad denegados; puertos cerrados.
- [x] «Autorizar ensayo reset» y luego recuperación del fixture fallido «Autorizar limpieza y ensayo». [PostgreSQL+SMTP final](../test-results/phase-05-reset-database-f66eb6cc-0be8-4d3a-a23f-6c8d1e2e6006.json):13checks con rolapp, invalidación/caducidad/confirmación204+422concurrente, revocaciónA noB, login viejo denegado/nuevo válido. Fastifyinject, no HTTPS+BD en una única ejecución. Test vacío y SMTP cerrado.
- [x] Fallos conservados/diagnosticados: handshakeTLSindividual desactivaba captura global; fixture vencido manipulaba duración a~1h. Corregidos sin relajar controles. Limpieza UUID83a5153c solo tras autorización y guardias. [Guía completa, permisos y riesgos](../database/phase-05-local-recovery.md), [resumen](../test-results/phase-05-recovery.json).
- [ ] Pantalla Android/reset/AppLinks, evidencia authAndroid, OpenAPI generado, revisión humana y criterios restantes antes de cierre. Sin revisión independiente disponible; no fase6/commit/push/PR.
- Archivos nuevos: local-mail/recovery, fixture/tests/operaciónSMTP/limpiador específico; modificados repo/service/routes/config/runtime/app/log/package-lock/plantilla pública y seguimiento. Migración/env/CA/desarrollo intactos.
- Comandos: `npm.cmd ci --ignore-scripts --no-fund --no-audit`, `npm.cmd test`, `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd audit --json`, `npm.cmd run test:smtp:local`, `npm.cmd run test:db:reset` (último solo con permiso específico ya consumado).
- Siguiente: revisión humana del incremento y completar pendientes documentales/técnicos de fase5, sin cierre automático. Commit propuesto `feat(auth): add local SMTP password recovery`, NOhecho.

## Historial — segunda entrega, 2026-11-30 (DEC-023)
- [x] Continuación autorizada «Hazlo»; ensayo persistente autorizado aparte «Autorizar ensayo de auth». Sin nuevas instalaciones.
- [x] `src/auth/{repository,service,limits,routes}.ts`, integración `app.ts`/`runtime.ts`. Alta atómica usuario/perfil/preferencias; correo existente202 uniforme, sin sesión automática.
- [x] Login con Argon2 real/hash ficticio comparable, usuario activo y hash revalidado bajo lock. Registro5/IP/h, login30/IP/15min y5 reservas por identificador/15min; éxito libera reservas, fallos las consumen. HMAC efímero para identificadores, máximo10000 contadores; saturación503 sin expulsar contadores vigentes. Reservas concurrentes conservadoras; limitadores locales de una instancia, no distribuidos/persistentes.
- [x] Bearer canónico/hashSHA256; sesión activa/no revocada y expiraciones en PostgreSQL. Rotación usuario→sesión→token, generaciones anteriores conservadas; reutilización revoca familia con COMMIT incluso al devolver401. Logout, logout-all, lista propia y revocación con propietario.
- [x] GET/PATCH perfil propio (nombre/zona IANA runtime+PostgreSQL); moneda fija, campos extra rechazados; reautenticación marca timestamp del servidor. Recuperación devuelve503 `RECOVERY_UNAVAILABLE`, sin emitir tokens ni fingir envío.
- [x] `tests/auth-api.test.mjs`:15 pruebas nuevas (HTTP/servicio con doble de BD explícito y Argon2 real, limitador y doble SQL programado). Suite final70/70, lint/typecheck/build correctos. No se certifica BD con dobles.
- [x] `operations/verify-phase05-auth.mjs`, `npm.cmd run test:db:auth`, [informe PostgreSQL real](../test-results/phase-05-auth-database-4c289ae8-31a1-475d-8a19-c0634f087b3c.json):10 checks agrupados, alta/duplicado/aislamiento A-B-anónimo/perfil/reauth/rotación/reutilización/concurrencia/expiraciones/logout/cuota/hashes/logs.
- [x] Ensayo real usa rol app limitado, COMMIT visible desde conexión migrador separada; migrador solo prepara/verifica/limpia, no simula usuarios. Guardias de BD/marcadores/roles/vacío/hashSQL/advisory lock y snapshot/inventario/propiedad+locks antes de retirar. Test vacío al finalizar; desarrollo/env/CA/credenciales intactos.
- [x] Ajustes posteriores de defensa: correo con controles/sustitutos rechazado y expiración entre lock/emisión devuelve fallo sin500; pruebas locales finales, sin nuevo ensayo persistente.
- [ ] Recuperación/SMTP local real, caducidad/uso único/concurrencia de reset y revocación total por cambio de contraseña. Requiere permiso de instalación/arranque SMTP y ensayo específico.
- [ ] App Links/reset Android, pruebas auth por socket HTTPS/Android, OpenAPI generado, revisión humana/independiente y aceptación fase5. Preferencias/borrado/exportación completos en fases8/12 según contrato.

### Comandos y límites de entrega2
- Windowsx64, Node22.23.5/npm10.9.9/Git2.54.0; `npm.cmd test`70/70+build, `npm.cmd run lint`, `npm.cmd run typecheck`:salida0.
- Primer lint detectó `require-await` en handler503 sin await; cambiado a handler síncrono, sin desactivar reglas. Primera suite66/66 y ensayo SQL exitosos; final70/70 tras ampliar bordes. Ningún ensayo fallido de BD.
- No socket API/SMTP ni reverse iniciado; Fastify inject real con PostgreSQL real, no prueba TLS nueva. No benchmarks de timing/no-enumeración ni p95; no seguridad certificada.
- Archivos de código listados arriba; documentación estado/handoff/trazabilidad/decisiones/contrato/README actualizada. Rama `feature/f05-auth`, sin staging/commit/push/PR ni fase6.
- Commit propuesto: `feat(auth): implement transactional sessions and profile endpoints`, NO ejecutado. Revisión del propietario pendiente.

## Historial — primera entrega

## Primera entrega ejecutada
- [x] Leer DERKAS/estado/contratos/políticas; preservar trabajo previo sin staging/commits.
- [x] Crear `feature/f05-auth` desde rama anterior sin commit inicial. Todos los archivos previos siguen presentes; no main/remote alterados.
- [x] Dependencia exacta `@node-rs/argon2@2.2.2`: MIT, Node>=10 compatible con22.23.5, paquete Windows-x64-msvc2.2.2 MIT, proyecto NAPI-RS/node-rs. Metadatos oficiales de npm consultados; mantenimiento/compatibilidad no equivalen a auditoría independiente. Sin coste obligatorio.
- [x] Instalar local con `npm install --save-exact --ignore-scripts --no-fund --no-audit`; 2 paquetes añadidos (binding y binario Windows). No compilador/globales/scripts de instalación.
- [x] `passwords.ts`: Argon2id64MiB/3iteraciones/p1, salt16bytes aleatorio, digest32bytes. 15–128 puntos Unicode, máximo512bytes, no trim/normalización/truncado; sustitutos Unicode aislados rechazados.
- [x] PHC solo de política conocida, sin ejecutar costes arbitrarios del texto. Esto no implementa todavía rehash oportunista de políticas futuras; definir compatibilidad al versionar una política posterior.
- [x] `hash-work-queue.ts`: máximo2 operaciones activas/8 esperando por instancia, reservas transferidas antes de despertar siguiente; saturación503 genérico, liberación también tras error. Debe existir una única instancia de autenticación al integrar runtime, no una por petición. No sustituye cuotas por IP/identificador.
- [x] `tokens.ts`: CSPRNG32bytes, base64url canónico43caracteres, SHA256 para persistencia; pareja acceso/refresh independiente. Acceso15min, refresh7d, máximo sesión30d; expiraciones mínimas con absoluta. Reset15min/reautenticación5min declarados para integración posterior.
- [x] 8 pruebas nuevas con Argon2 nativo real, límites/Unicode/formatos/costes, cola, tokens y expiraciones. **55/55** con build; lint/typecheck correctos.
- [x] `npm ci --ignore-scripts --no-fund --no-audit` reproducido:192paquetes. Tras reinstalar, repetidos test/build/lint/typecheck correctamente.
- [x] [Auditoría npm](../test-results/phase-05-audit.json):0avisos conocidos. No certificación integral.

## Medición y límites
[Microensayo Argon2 real](../test-results/phase-05-argon2-baseline.json), Windowsx64/Node22, una muestra de calentamiento y8hash/8verify secuenciales: mediana hash218.65ms, verify271.89ms; máximos353.82/353.03ms. No objetivo p95 bajo carga ni comparación concluyente de timing entre cuentas. No debilitar parámetros para bajar tiempos.

API no importa aún estos módulos: mantiene barrera privada401, registro/login/refresh/recuperación **no activos**. No sesiones ni usuarios creados, PostgreSQL no accedido, migraciones/.env/claves/CA/reverse sin cambios. No servidor iniciado ni correo instalado/enviado.

## Incidencias reales
- Primer typecheck: TS2748 por `const enum` ambiental de la dependencia bajo `verbatimModuleSyntax`. Se conservaron compilador estricto y política: importaciones de tipo y valores NAPI2/1 documentados, probados contra exportación nativa/PHC(v19); no desactivar reglas.
- Un diagnóstico `node -p` falló por comillas de PowerShell; instalación local posterior terminó correctamente. Diagnóstico por stdin confirmó win32/x64 y hashing nativo; no cambios de shell/PATH.
- No fallos de pruebas tras corrección de compilación. Sin datos reales ni secretos en informes.

## Archivos, comandos y siguientes pasos
- `backend/src/auth/{passwords,hash-work-queue,tokens}.ts`
- `backend/tests/auth-foundation.test.mjs`, package/lock, [resumen](../test-results/phase-05-foundation.json).
- Comandos desde backend: `npm ci --ignore-scripts --no-fund --no-audit`, `npm test`, `npm run lint`, `npm run typecheck`.
- Pendiente: repositorios y rutas auth/perfil, rate limiting/no-enumeración, SMTP local real, rehash al evolucionar política y matriz A/B/anónimo en BD real. No marcar CP completos por pruebas criptográficas.
- Commit propuesto `feat(auth): add argon2 password and opaque token foundations`, permiso pendiente. Sin push/PR/remoto/CI ejecutado ni cierre de fase5.
