# Recuperación de prueba — fase 5

Estado: entrega3 EN_REVISION; fase5 EN_PROGRESO. DEC-024 autoriza SMTP local, ensayo reset separado y recuperación controlada del ensayo fallido. No aprobación de cierre ni fase6.

## Alcance y límites
- `smtp-server@3.21.7` y `nodemailer@10.6.1`, MIT-0, Node>=20 (runtime22.23.5), mantenidos por Nodemailer; versiones/metadatos consultados en npm oficial y documentación del proveedor. Distribuyen tipos propios compatibles con TypeScript estricto, sin `@types` adicionales. Instalaron3paquetes; `npm ci --ignore-scripts --no-fund --no-audit` reprodujo195paquetes. Sin instalaciones globales/coste obligatorio; los scripts prepare/build de los proveedores NO se ejecutaron.
- Fuentes: [SMTPServer](https://nodemailer.com/extras/smtp-server), [transporte SMTP](https://nodemailer.com/smtp), [smtp-server npm](https://www.npmjs.com/package/smtp-server/v/3.21.7), [nodemailer npm](https://www.npmjs.com/package/nodemailer/v/10.6.1). Auditoría npm:0avisos conocidos, no certificación integral.
- SMTP TLS implícito en `127.0.0.1`, puerto efímero del proceso. CA explícita y validación de nombre `localhost`, TLS>=1.2. Nunca `rejectUnauthorized:false` ni SMTP plano. Sin DNS inverso, proxy, relay, Ethereal, credenciales de proveedor ni salida SMTP externa.
- Solo remitente fijo `fincontrol@example.test` y un destinatario `.test`; lector/capturador únicamente en memoria del proceso, sin UI/HTTP público, archivos `.eml` ni logs de mensajes. Límites:16KiB/mensaje,20mensajes,4clientes, timeout3s, TTL15min con barrido cada30s y purga al leer/capturar. Cierre vacía buffers retenidos.
- La API rechaza direcciones no ficticias en modo local. No envía Gmail/correo real; no contratar ni activar proveedor sin otra aprobación.
- El enlace es `https://127.0.0.1:3443/reset-password#token=...` (origen HTTPS loopback configurable/validado). No token en query ni respuesta HTTP. Es formato para integración futura: no existe aún pantalla Angular/AppLink funcional de recuperación.

## Semántica
- `request` valida estructura/`.test`;10/IP/h puede devolver429 con Retry-After.3/identificador/h representado por HMAC; exceso devuelve el mismo202 que cuenta existente/desconocida.
-202 significa solicitud aceptada, NO mensaje entregado. Una cola local de32pendientes+1activa procesa después de responder; no se consulta cuenta ni espera SMTP antes de la respuesta. No es outbox durable: cierre/reinicio descarta pendientes; el operador puede solicitar otra vez. No prometer tiempos indistinguibles sin benchmark.
- Trabajador: bloqueo de usuario activo, invalida tokens pendientes anteriores e inserta solo SHA256 de token CSPRNG32bytes, válido15min. Si envío falla intenta invalidar ese token y registra solo evento fijo `recovery_delivery_failed`. Si BD sigue caída, puede quedar válido hasta caducidad; nunca se entrega secreto en error.
- `confirm`: token canónico/contraseña15–128Unicode, Argon2 de política vigente y cola singleton; bloqueo usuario→token, revalidación de caducidad/uso/invalidación, consumo+hashnuevo+revocación total de sesiones en una transacción.401/422 no deshacen una revocación confirmada. Concurrencia real: una confirmación204 y otra422.
- Cierre de API detiene cola/espera operación activa ANTES de cerrar pool; SMTP se cierra después. Recuperación desactivada devuelve503 antes de parsear cuerpo, no éxito ficticio.

## Configuración
Por defecto `RECOVERY_MODE=disabled`. `.env` real NO fue modificado. La plantilla pública `backend/.env.example` describe `local-test`, `RECOVERY_CA_FILE` y `RECOVERY_ORIGIN`. Para un arranque controlado posterior deben configurarse localmente, nunca pegar secretos en chat.

Los ensayos leen solo certificado PEM de servidor, su clave y CA pública existentes de `backend/storage/phase04-prepared/`; no regeneran ni modifican certificados, CAkey, `.env` ni confianza del sistema/teléfono. El ensayo SQL usa en memoria DPAPI de test existente, nunca credencial administrativa.

## Evidencia ejecutada y fallos conservados
1. [SMTP/HTTPS primer intento](../test-results/phase-05-local-recovery-22d5de46-100d-4923-911a-89a0142d47cd.json): falló captura tras negativosTLS. Causa: smtp-server emite evento error también al rechazar un handshake individual; código desactivaba todo el capturador. Se conserva rechazo TLS, sin deshabilitar controles; solo desactiva globalmente si listener ya no escucha.
2. [SMTP/HTTPS final](../test-results/phase-05-local-recovery-c69f6bb2-979f-4796-9587-5b8b780f2060.json):6checks, socketHTTPS y SMTPTLS reales, BD doble explícita. CA/nombre inválidos rechazados, captura tras negativos, confirmación única, destinatario externo/tamaño/capacidad rechazados, logs seguros y puertos cerrados.
3. [PostgreSQL primer intento](../test-results/phase-05-reset-database-83a5153c-93c5-40e2-9ab9-58dbc3e646da.json): se confirmaron reset/invalidación/concurrencia/revocación; falló comparación de duración porque fixture vencido había sido modificado a casi1h. No defecto demostrado en ventana emitida real. Se detuvo y conservó esquema/datos, sin limpieza automática.
4. Inspección read-only con rol test confirmó2usuarios/4resets,3ventanas acotadas y1fixture vencido sobre15min; hashes4/4 válidos. Fixture corregido a creación−16min/vencimiento−1min, conservando15min; regresión local añadida.
5. Propietario «Autorizar limpieza y ensayo». [Retirada específica](../test-results/phase-05-reset-cleanup-81694208-b9dd-49e0-8ce6-5d179f3a2092.json) solo del UUID fallido: marcador/roles, emails exactos,15tablas/42índices, ownership, funciones, versión, seeds y conteos esperados; lock/snapshot de inventario. Base vacía antes de nuevo ensayo; no limpiador genérico.
6. [PostgreSQL+SMTP TLS final](../test-results/phase-05-reset-database-f66eb6cc-0be8-4d3a-a23f-6c8d1e2e6006.json):13checks agrupados, Fastifyinject+BDreal con rolapp, SMTPsocketreal; nuevas solicitudes invalidan anteriores, expiración,204/422concurrentes, hash persistido, login viejo rechazado/nuevo válido, revocación total A sin afectarB. Limpieza propia autorizada completa; test vacío y SMTP cerrado.
7. Validación final tras npmci: `npm.cmd test`80/80+build, lint/typecheck correctos. Ajuste final de orden de cierre worker→pool cubierto por prueba local; sin repetir ensayo SQL consumado. No prueba Android ni una única ejecución conjunta HTTPS+PostgreSQL+SMTP: los transportes/evidencias están separados como indican los reportes.

## Comandos y permisos
Desde `backend/`:
- `npm.cmd test`, `npm.cmd run lint`, `npm.cmd run typecheck`: pruebas locales con dobles explícitos, sin conexión PostgreSQL ni certificados privados.
- `npm.cmd run test:smtp:local`: abre/cierra sockets HTTPS/SMTP propios con certificados existentes, usa BD doble y no toca PostgreSQL. Requiere autorización de la tarea de prueba.
- `npm.cmd run test:db:reset`: SOLO con autorización específica, migra test vacío, crea fixtures confirmados, verifica auth/reset por API y retira únicamente esquema/versionado propios tras éxito, inventario/snapshot/locks. Ya ejecutado: NO repetir por inercia.
- `operations/cleanup-failed-reset.mjs` está fijado al ensayo fallido83a5153c y permiso de recuperación ya consumado; no herramienta de uso rutinario. No agregar a CI/arranque ni usar para otros ensayos.

No commits/push/PR/despliegues ni fase6. Revisión técnica realizada por roles secuenciales del mismo agente, sin revisor independiente. Pendientes: Android/AppLinks/pantalla reset, OpenAPI generado, revisión humana y criterios restantes de fase5 antes de aceptación.
