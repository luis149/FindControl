# Fase 10 — Reanudar API y retest de cámara

- Fecha: 2026-12-04. DEC-086. Estado: **EN_PROGRESO**.
- Humano «hazlo» autoriza recuperar API/USB y continuar diagnóstico de cámara.
  No es aprobación de fase9/10 ni activación de OCR/IA o proveedor externo.
- Agente principal DevOps/QA secuenciales, sin revisión independiente.
- RF01/RF12 parcial, RNF02/06/07/09.

## Inspección y recuperación

- Rama feature/f10-receipt-review, workingtree limpio al comenzar,
  Node22.23.5. Publicación GitHub DEC085 conservada.
- Notificación previa: jobAPI081 cancelado por reinicio del entorno.
  Puerto3443 sin listener, PID17784 ausente, active.json aún decía running;
  ese archivo por sí solo no demuestra servicio activo.
- PostgreSQL5432 escucha en loopback. Teléfono USB autorizado; reverse vacío.
  Sin marcadorstop. No se leyó configuración privada ni cuenta/datos/fotos.
- Estado interrumpido archivado con nombre active-interrupted-UUID.json por
  movimiento sin sobrescritura; sin borrado. Validado PID ausente/puerto libre
  antes de permitir nuevo arranque. No se reutiliza como prueba un estado obsoleto.
- Lanzador existente desde backend:
  `node operations/start-mobile-development.mjs --confirm-persistent-development-account`.
  **Job sh_24361eba0001yaFi7US9ytpAu0**, background con límite externo7300s;
  temporizador interno configurado2h. Log api_started2026-12-04T23:27:19.944Z.
- `adb reverse --no-rebind tcp:3443 tcp:3443`: correcto y mapeo verificado;
  solo ese puerto, sin ampliar red/firewall ni permisos.
- Hash de base.apk instalado coincide con diagnóstico:
  `7f28f44bfe78c0cae4b9483fc1604ddbc01257e89820da47f6a62ee9a7aa2571`.
  Sin reinstalación, clear-data, permisos o cambio de contraseña.

## Verificaciones y límites

- Primera consulta HTTPS falló sin código específico registrado.
  Lectura acotada del log confirmó arranque; comprobación posterior con código
  de red acotado preparada completó correctamente. No atribuir causa sin evidencia.
- Resultado final con CA existente, SNIlocalhost, rejectUnauthorized:true:
  **live200, ready200, /me401 anónimo, preflightlogin204/origen exacto
  https://localhost**. No login por agente ni lectura/escritura financiera.
- No cambios de implementación, SQL, dependencias, certificados o configuración.
  No nuevos builds/ensayos financieros; no confundir salud API con retest de app.
- Mantener PC/USB conectados. Temporizador2h configurado, no garantía exacta de
  reloj de pared bajo suspensión/reinicio. Cierre anticipado autorizado:
  marcador backend/storage/mobile-development/stop y retirar solo reverse3443
  propio, conservando cuenta/estado/fixture/evidencia.

## Próximo paso humano requerido

1. Abrir FinControl e iniciar sesión manualmente si corresponde.
2. Perfil → Revisar factura de ejemplo → consentir imagen ficticia.
3. Tomar foto de ejemplo de un comprobante ficticio; confirmar en la cámara.
4. Si falla, comunicar texto y código RECEIPT_CAMERA_… sin enviar foto personal.
   Si vuelve con imagen seleccionada, volver a consentir y pulsar Previsualizar.
5. Confirmar si imagen se ve y si Cancelar y retirar imagen la elimina de la vista.

Causa de cámara aún NO DETERMINADA; no elevar límites ni activar OCR para
ocultar el fallo. Fase9 EN_REVISION, fase10 EN_PROGRESO. CSVmanual pendiente
se mantiene; ensayos previos no se repiten. Sin nuevos commit/push.
Propuesta documental: `docs: record API resumption for receipt camera retest`.
