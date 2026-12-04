# Fase 10 — Restablecer conexión USB con API

- Fecha: 2026-12-04. DEC-084. Estado: **EN_REVISION**, retest humano pendiente.
- Usuario: «No me hace la conexion con el servidor». Corrección operativa
  acotada al enlace previamente autorizado; sin implementación nueva.
- Responsable: agente principal DevOps/QA secuenciales, sin revisión independiente.
- Inspección: rama feature/f10-receipt-review, trabajo previo conservado,
  Node22.23.5. Teléfono148027057P015192 autorizado/conectado; lista de reverse
  vacía. API127.0.0.1:3443/PID17784 y active.json running coinciden;
  PostgreSQL5432 solo loopback. No se sabe por qué se perdió el enlace.
- `adb -s 148027057P015192 reverse --no-rebind tcp:3443 tcp:3443`:
  correcto; lista posterior confirma UsbFfs tcp:3443 tcp:3443.
  No se reemplazó otro mapeo.
- HTTPS desde host con CA existente/SNIlocalhost/TLSestricto:
  live200, ready200, /me401 anónimo y preflightlogin204 con origen exacto
  https://localhost. Sin login, lectura financiera ni acceso a fotos/tokens.
- No reinicio de API, extensión del temporizador anterior, reinstalación,
  borrado de datos, cambio de permisos/cuenta/credenciales/firewall/configuración.
- Siguiente: humano vuelve a abrir FinControl/reintenta consulta o login.
  Estas comprobaciones no prueban por sí solas el recorrido de la app.
  Mantener USB/PC; una reconexión puede requerir restaurar este mapeo.
- RF01/RNF09: conectividad restablecida a nivel operativo; no aprobación
  funcional nueva. Fase9EN_REVISION/fase10EN_PROGRESO; cámara/OCR sin cambios.
- Sin pruebas de código/build nuevos: no hubo cambios de implementación.
  Sin commit/push. Propuesta documental futura:
  `docs: record restoration of mobile USB API forwarding`.
