# Reapertura local para acceso manual — DEC-075

## Cierre automático confirmado

Notificación del proceso: `api_stopped` a `2026-12-04T04:04:20.285Z`, tras
su límite de2h. Usuario confirmó login y revisión satisfactoria mientras estaba
activa. No se reinició en DEC-076/077 ni se modificó contraseña o cuenta.
ReverseUSB previo no inspeccionado/retirado por esos incrementos; comprobar
estado antes de una próxima conexión y pedir autorización para reabrir API.

- Fecha: 2026-12-03, hora local. Estado: **EN_REVISION**.
- El propietario informa que instaló el APK principal y olvidó su cuenta.
  Autoriza «hazlo» a levantar API e identificar correo sin borrar datos ni
  modificar contraseña. No autoriza restablecimiento, login automatizado ni
  consulta de información financiera.
- Responsable: agente principal en funciones DevOps/Backend; sin revisión
  independiente. RF01/RNF02/RNF09. Fases 9/10 sin nuevas aprobaciones.

## Inspección y acciones

- Rama `feature/f10-receipt-review`, trabajo previo conservado; Node22.23.5/
  npm10.9.9. Sin cambios de código, migraciones, instalación o commits.
- Consulta de identidad de cuenta con rol `fincontrol_dev_app`, base
  `fincontrol_dev`, transacción **READ ONLY**, PostgreSQL solo localhost.
  Solo correo/estado: sin hashes, contraseñas, tokens ni datos financieros.
  Cuenta de acceso identificada y comunicada al propietario; no se copia aquí.
- PostgreSQL activo en loopback5432; API3443 inicialmente apagada.
  Teléfono USB autorizado detectado, sin reverse previo. APK configurado para
  `https://127.0.0.1:3443`.
- `storage/mobile-development/active.json` anterior estaba **stopped** y
  `accounts_deleted:false`; marcador stop vacío. Ambos archivados con UUID,
  sin eliminar ni sobreescribir archivos. No cambios de credenciales o `.env`.
- Iniciado lanzador existente:
  `node operations/start-mobile-development.mjs --confirm-persistent-development-account`
  desde backend. Job `sh_23ecb1842001WslZDEREMzr6m1`. Límite interno2h,
  CORSWebView exacto solo runtime, sin SMTP.
- Primer chequeo HTTPS no pudo conectar durante el arranque. Después del inicio,
  verificación real correcta con CA existente y SNI localhost: live200,
  ready200, privado401 y preflight204/origen exacto `https://localhost`.
- Configurado reverse USB únicamente `tcp:3443 → tcp:3443`, sin conflicto
  previo; salida ADB confirmada. No firewall, tráfico inseguro ni BD expuesta.
- API temporal en ejecución, máximo2h desde inicio. No se inició sesión ni se
  probó una contraseña; acceso manual del propietario pendiente.

## Límites y siguiente paso

- Verificar HTTPS live/ready200, privado401 y preflightCORS204 con CA existente,
  validación TLS activa; configurar únicamente reverseUSB3443 libre.
- Usuario inicia sesión manualmente. Si no recuerda contraseña, solicitar
  autorización separada antes de implementar/activar restablecimiento.
- Detener con marcador `backend/storage/mobile-development/stop` y retirar solo
  reverse3443 propio cuando el propietario termine. No borrar cuentas.
