# Fase 10 — Instalación del fix de retorno de cámara

- Fecha: 2026-12-04. DEC-088. Estado: **EN_REVISION**, retest humano pendiente.
- Propietario «si» autoriza actualización sin borrar datos, después de
  comunicar validación159frontend/buildAndroidPASS de DEC087.
- Agente principal Mobile/DevOps/QA secuenciales, sin revisión independiente.
- RF12 parcial/RNF02/06/07/09. Fase10 EN_PROGRESO/fase9 EN_REVISION.

## Evidencia

- Rama feature/f10-receipt-review, modificaciones anteriores conservadas.
  Teléfono USB autorizado, reverse tcp:3443→tcp:3443 presente.
- Hash local de FinControl-fase10-retorno-camara-fix-debug.apk comprobado:
  `8c1a4be4bbc51b86d6adb628ff4b358610e93ee7bb99b2c7a1a8869b51fe97ec`.
  Instalado anterior conocido:7f28f44b…a2571.
- `adb install --no-streaming -r` del fix: **Success**. Consulta posterior de
  SHA256 de base.apk ec.fincontrol.app coincide con8c1a4be4…e97ec.
- Sin uninstall/clear-data/-g/permisos, cambios de cuenta/contraseña, lectura
  de fotos/tokens/finanzas ni operación de cámara por el agente.
- API existente127.0.0.1:3443/PID5404: comprobada después de instalación,
  HTTPSlive200/ready200, privado/me401 y preflightlogin204/origen exacto
  https://localhost, con CA existente/SNIlocalhost/rejectUnauthorized:true.
  Sin reiniciar o ampliar temporizador configurado2h desde DEC086.
- No cambios de implementación adicionales/build/SQL/credenciales/servicios
  externos/commit/push. APKs anteriores y evidencia intactos.

## Siguiente paso humano

1. Mantener PC/USB y abrir FinControl → Perfil → Revisar factura de ejemplo.
2. Consentir y pulsar Tomar foto de ejemplo; fotografiar solo un papel ficticio.
3. Confirmar ✓ de cámara. Debe aparecer Foto recibida y botón Previsualizar
   al terminar la comprobación de sesión.
4. Marcar de nuevo consentimiento visible y pulsar Previsualizar antes de60s.
5. Confirmar imagen visible y Cancelar y retirar imagen; si falla, comunicar
   mensaje/código, sin enviar fotos personales.

No afirmar cámara resuelta, OCR real o UAT aprobada por éxito de instalación.
Si la API termina, revalidar estado antes de cualquier reapertura autorizada.
Para cierre anticipado autorizado: marcador backend/storage/mobile-development/stop
y retirar solo reverse3443 propio; conservar cuenta/datos/fixture.
Propuesta documental futura: `docs: record camera return fix installation`.
