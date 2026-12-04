# Fase 10 — Instalación diagnóstica y disponibilidad local

- Fecha: 2026-12-04. DEC-083. Estado: **EN_REVISION** de esta entrega;
  fase10 **EN_PROGRESO**, fase9 **EN_REVISION**, sin nuevas aprobaciones.
- Autorización humana: «si, pero luego de eso levanta el servidor y dime que
  es lo que tenemos hecho hasta ahora para presentar los avances».
- Responsable: agente principal, Mobile/DevOps/QA secuenciales, sin revisión
  independiente. RF12 parcial, RNF02/06/07/09.

## Evidencia de ejecución

1. Inspección no destructiva: rama feature/f10-receipt-review, archivos previos
   conservados; Node22.23.5, teléfono USB autorizado. PostgreSQL escucha solo
   en loopback5432; API existente127.0.0.1:3443/PID17784.
2. Verificado hash local del APK diagnóstico:
   `7f28f44bfe78c0cae4b9483fc1604ddbc01257e89820da47f6a62ee9a7aa2571`.
   Hash instalado previo conocido5dc18c20…5a4da9.
3. `adb -s 148027057P015192 install --no-streaming -r
   FinControl-fase10-diagnostico-camara-debug.apk`: **Success**.
   Hash de base.apk instalado igual al diagnóstico7f28f44b…a2571.
   Sin uninstall/clear-data/-g, permisos nuevos, cambio de contraseña o
   acceso a cuenta, fotos, tokens o datos financieros. APKs anteriores intactos.
4. Después de instalar se verificó API **ya activa**, estado running/PID17784,
   correspondiente a DEC081. No duplicar proceso ni reiniciar/extender plazo.
   Solicitudes HTTPS con CA existente, SNIlocalhost y rejectUnauthorized:true:
   live200, ready200, /me401 anónimo, OPTIONSlogin204 con origen exacto
   https://localhost. No se inició sesión ni se escribió información financiera.
5. ReverseUSB existente `tcp:3443 → tcp:3443` comprobado. Sin nuevos puertos,
   cambios de firewall, certificados, configuración privada, BD o servicios.
6. Resumen de avances preparado en [documento de presentación](../avances-presentacion.md).
   Backend238/238 es evidencia histórica DEC070, no una nueva ejecución.
   Frontend154/154 y JVM17/17 provienen del build diagnóstico DEC082.

## Siguiente acción

- Humano abre FinControl → Perfil → Revisar factura de ejemplo, consiente y
  toma **solo una foto ficticia**. Si falla, comunicar el código y mensaje,
  no enviar fotos personales ni credenciales. El agente no opera la cámara.
- No dar cámara/galería/OCR/UAT por aprobados por instalar el APK.
- API conserva temporizador2h configurado desde su arranque anterior DEC081;
  no prometer dos horas nuevas ni exactitud bajo suspensión de Windows.
  Mantener PC/USB conectados. Cierre anticipado autorizado: marcador
  backend/storage/mobile-development/stop y retirar únicamente reverse3443
  de esta operación; no borrar cuenta ni archivos de evidencia.
- Sin commit/push/publicación. Propuesta futura:
  `docs: record diagnostic APK installation and presentation progress`.
