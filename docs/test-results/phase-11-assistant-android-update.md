# Actualización Android del asistente — DEC-113

**Fecha:** 2026-12-08. **Estado:** EN_REVISION, actualización instalada.
Responsable: agente principal Mobile/QA/DevOps secuenciales, sin revisión
independiente; revisión humana y aprobación de fase PENDIENTES.

## Autorización y alcance

Propietario conecta teléfono para actualizar y responde «ya» tras cambiar
a Build. Autorizada actualización sobre `ec.fincontrol.app`, **sin desinstalar,
borrar datos/cuenta, iniciar sesión por el agente ni activar Gemini**.
No permite más llamadas del ensayo DEC112 (dos intentos consumados), aumentar
cuota, iniciar API/SQL, repetir instrumentaciones OCR ni instalar sus APKs de test.

## Preflight y validación

- Un teléfono físico Infinix X6885 autorizado, Android ADB37.0.3 por ruta
  existente `C:\Users\Hp\AppData\Local\Android\Sdk\platform-tools\adb.exe`.
  `adb` no estaba en PATH; se resolvió desde `android/local.properties`,
  sin modificar PATH/global ni instalar software.
- Node22.23.5/npm10.9.9 del host; móvil Node24.23.0 portable/hashverificado.
  Java25.0.5.1, herramientas SDK existentes, sin downgrade o dependencia nueva.
- Rama `feature/f10-receipt-review`, cambios previos conservados.
- Paquete presente versión1.0/code1/min26/target37. APK instalado anterior:
  8708468bytes/SHA256
  `9a6df8c1016c566ae60bf934d0461d19eee2a4aee19463495ba98ff91e0b281e`.
  Copia de APK **sin datos privados** guardada en
  `frontend/.tools/assistant-update-6277f5d6-9692-43e1-9096-c2364b56cafa/installed-before.apk`.
- Firma anterior verificada con apksigner:
  `745784dac29c37e1d818329d134763ddce4dc796f2f37de2a8240dab4199d92d`.
  Permisos: INTERNET, POST_NOTIFICATIONS y receptor interno; se compararán
  antes de instalar, sin concesiones automáticas.
- appId10312, firstInstallTime2026-11-30 20:28:37; permiso notificaciones
  concedido previamente, sin tocarlo. No se inspeccionan cuenta/Keystore/BD.
- Referencia visual aprobada releída; layout del asistente sin cambios.
  Esta actualización no equivale a revisión visual física ni accesibilidad.

Comandos en frontend, con `node operations/mobile-node.mjs npm ...`:

| Comando | Resultado |
|---|---|
| `test` | 180/180 PASS |
| `run lint` | PASS |
| `run typecheck` | PASS |
| `run cap:sync` | PASS, buildAngular y syncCapacitor9/solo pluginApp9 |
| `run android:verify` | PASS en2m47s,0errores/17avisosAndroidLint; tareas JVM e instrumentationAPK UP-TO-DATE, no ensayo físico nuevo |

## Resultado final

- Instalado `FinControl-fase11-asistente-gemini-debug.apk`,8708468bytes,
  SHA256 `68be2a4848c8a1d044e30af6785552ef9d05e4841f90f41b0519b9a9d44ee087`.
  Copia exclusiva de entrega, APK anterior conservado.
- Firma verificada/mismo certificado; manifiesto completo idéntico al anterior,
  paquete/MainActivity/permisos sin cambios.20assetsweb SHAidénticos awww,
  Gemini/consentimiento/rutas presentes. Otros3assets ya existían y conservan
  hash: cordova.js,cordova_plugins.js,planning-fixture.js(debugpreexistente).
  No nuevas claves/nombresenvbackend/URLsdirectasproveedor/fixturescámara.
- Dos verificaciones previas detenidas sin instalar: comando Node inline
  con comillas PowerShell produjo SyntaxError; corregido usando stdin.
  Conteo inicial20frente23assets rechazado: se investigaron3extras y compararon
  con APKanterior, no se borraron ni ignoraron archivos desconocidos.
- `adb install --no-streaming -r` **Success**; APK instalado extraído y hash
  confirmado idéntico al artefacto. [Postflight real](phase-11-android-update-6277f5d6-9692-43e1-9096-c2364b56cafa.json).
  appId10312/firstInstallTime2026-11-30 20:28:37 y permisos preservados.
  lastUpdateTime2026-12-08 00:09:43; comprobación final05:10:02UTC.
- Sin uninstall/clear/downgrade/permisos concedidos, login, inspección de datos,
  inicio deAPI o llamadasGemini. No se abrió automáticamente la app para evitar
  restaurar/consultar sesión privada; revisión visual humana PENDIENTE.
- Persistencia de cuenta/finanzas no inspeccionada: actualización no destructiva
  y metadatos conservados, no certificación del contenido de cuenta.

## Siguiente acción humana (no ejecutada)

1. Revisión humana de Inicio/Perfil→Asistente IA. API sigue apagada: puede
   mostrar error de conexión, no necesariamente «pendiente» hasta tener API.
   No prometer respuesta Gemini por instalar APK; activación es tarea separada.

Sin commit/push/PR ni aprobación de fase. Fase11 EN_REVISION/preparación,
actualización EN_REVISION; fase9 EN_REVISION/10 EN_PROGRESO.
OCR manuscrito y auditoría integral permanecen aplazados, no resueltos.
