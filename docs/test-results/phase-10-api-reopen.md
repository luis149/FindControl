# Fase 10 — Reapertura autorizada de API para retest

- Fecha: 2026-12-04. DEC-081. Estado: **EN_PROGRESO**, retest humano pendiente.
- Propietario «si» autoriza volver a levantar API tras el cierre del proceso
  anterior. No cambia alcance de captura/OCR ni aprueba fases9/10.
- Responsable: agente principal, DevOps/QA secuenciales, sin revisor independiente.
- Rama `feature/f10-receipt-review`; trabajo previo conservado.

## Ejecución y resultado

- Preflight: estado anterior stopped/accounts_deleted:false, sin marcadorstop,
  puerto3443 libre, PostgreSQL localhost5432 activo, teléfono USB autorizado,
  sin reverse3443 previo. Node22.23.5.
- Archivado active.json detenido con nombreUUID, sin borrarlo o sobrescribir.
- Ejecutado lanzador existente:
  `node operations/start-mobile-development.mjs --confirm-persistent-development-account`.
  **Job activo `sh_24132d954001qp6Yitq86kEF0D`**.
- HTTPS live200/ready200, privado401, preflightlogin204/origenWebView exacto
  `https://localhost`, con CA existente/SNIlocalhost/TLSestricto.
- Configurado y verificado únicamente reverseUSB `tcp:3443 → tcp:3443`.
- Sin cambiar `.env`, contraseña/cuenta/roles/base, migraciones, firewall,
  certificados/confianza, permisos, APK o archivos del teléfono.
- No login por agente, lectura de fotos/tokens/finanzas o creación de gastos.

## Continuidad

Usuario vuelve a probar el fixture en APKfix5dc18c20… instalado DEC080:
Perfil → Revisar factura de ejemplo → elegir imagen ficticia → volver a
consentir → Previsualizar → Cancelar. Confirmar imagen visible y retirada.
No dar defecto por cerrado ni cámara/UAT aprobadas antes de su respuesta.

El lanzador conserva temporizador configurado2h; no garantizar reloj de pared
exacto si Windows suspende el proceso. Mantener PC y USB conectados.
Para cierre anticipado autorizado: marcador `backend/storage/mobile-development/stop`
y después retirar solo reverse3443 propio. Conservar cuenta/fixture/datos.
