# Demostración por USB — DEC-050

- Fecha: 2026-12-01. Estado operativo: EN_REVISION, **demostración cerrada por orden del propietario,DEC-051**. API y reverse estuvieron activos durante la demostración; ya no disponibles.
- Autorización: propietario pide demostración al profesor, especifica «hazme solo con USB, para no desconectarlo» y, fuera de Plan, «Levanta».
- Alcance: iniciar API HTTPS existente con PostgreSQL de desarrollo y enlaceUSB; sin migraciones, instalaciones, cuentas creadas por agente, datos financieros leídos/escritos ni apertura de MainActivity/sesión habitual.
- Fase7 permanece EN_REVISION: este arranque no aprueba su cierre ni inicia8.

## Arranque y comprobaciones

- Inspección Git conserva archivos untracked en `feature/f07-transactions`; Node22.23.5/npm10.9.9. Puerto3443 y reverse inicialmente ausentes, ADBdevice.
- `npm.cmd run build`: PASS. Preflight de configuración existente detectó que no incluía origenAndroid `https://localhost`; sin imprimir `.env`/credenciales.
- En el shell hijo exclusivamente: `$env:CORS_ORIGINS = 'https://localhost'; node --env-file=.env dist/server.js`. No se modificó `.env`, entorno global, firewall, TLS ni confianza de certificados. ListaCORS exacta, sin wildcard.
- Ejecutor **`sh_2332e18d2001S1SeRyIn9VDspq`**, shellPID10812, límite14400000ms (**4horas desde arranque**).
- ProcesoAPI propio: **PID16968**, creationUnixMs **1796154989163**, cmdline Node `--env-file=.env dist/server.js`. Listener verificado **solo127.0.0.1:3443**.
- `adb reverse --no-rebind tcp:3443 tcp:3443`: creado; listado confirma3443→3443, sin tocar otros mapeos.
- Cuatro solicitudes HTTPS desdePC con CA existente y verificación normal de hostname/certificado:
  - GET `/v1/health/live`:200.
  - GET `/v1/health/ready`:200, dependenciaPostgreSQL lista.
  - GET `/v1/me` sin sesión:401.
  - OPTIONS `/v1/transactions`:204, origen permitido exactamente `https://localhost`, headersContent-Type/Authorization/Idempotency-Key.
- No es nueva prueba de login/CRUD/E2EAndroid; esos recorridos conservan evidencia anterior. En esta sesión el agente no abrió la app ni comprobó TLS desde el teléfono.

## Uso y límites

- Mantener teléfono porUSB, computadora encendida y sin suspender, y API/PostgreSQL activos. No inalámbrico, modooffline ni alojamiento permanente.
- Abrir FinControl manualmente y usar cuenta ficticia para no enseñar datos personales. El agente no creó credenciales ni pidió contraseñas porchat; cualquier registro/operación que haga el propietario desde la app persistirá en desarrollo.
- Recuperación de contraseña permanece desactivada en este arranque; no se inició SMTP ni servicio externo.
- Demo funcional prevista: acceso/perfil, movimientos, categorías y filtros. Presupuestos/metas/Inicio con dashboard siguen etapas posteriores.
- Al terminar, pedir cierre. No ejecutar recuperadores/limpiadoresSQL ni borrar la cuenta de demostración automáticamente.

## Retirada coordinada

Retirada realizadaDEC051: listener16968/cmdline/creationUnixMs1796154989163verificados antes de detener únicamente ese proceso; quitado solo reverse3443 y ausencias comprobadas. Shellsh_2332e18d2001S1SeRyIn9VDspq terminado1 por cierre intencional. Sin cambios a PostgreSQL/datos/.env/certificados/sesión; puede desconectarUSB.

Verificar que el listener3443 pertenece al PID16968, cmdline Node esperado y creationUnixMs1796154989163; solo entonces cerrar ese proceso propio. Si cambió identidad o el servidor ya terminó, no usar unPID antiguo. Retirar únicamente `adb reverse --remove tcp:3443` creado aquí, nunca `--remove-all`. Verificar ausencias. Conservar PostgreSQL, `.env`, certificados, sesión y demás servicios.

El límite del ejecutor no sustituye verificar el cierre del listener/reverse: si vence o falla, comprobar estado antes de afirmar disponibilidad.
