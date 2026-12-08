# Actualización Android de diseño y mascota — DEC-122

2026-12-08. Estado EN_REVISION, **APK instalado**. Agente principal Mobile/QA/DevOps secuenciales,
sin revisión independiente. Revisión de instalación humana pendiente.

## Autorización

«Me parece bien integralo al telefono» aprueba mascotaDEC121 y autoriza
actualizar app habitual conservando datos. No autoriza desinstalar/borrar,
abrir cuenta, activar API/Gemini, inferencias o instalar instrumentaciones.
No se cambia launcherAndroid: este APK actualiza diseño y marca dentro de app.

## Preflight

- Rama feature/f03-violet-design; trabajo previo preservado/sin stagingcommit.
- Un InfinixX6885 autorizado, serial148027057P015192.
- APK previo68be2a4848c8a1d044e30af6785552ef9d05e4841f90f41b0519b9a9d44ee087,
  copia en frontend/.tools/mascot-update-723716ad-723e-423f-aacd-933fdce8f996.
- appId10312/firstInstallTime2026-11-30 20:28:37,version1.0/code1.
- Firma previa verificada:
  745784dac29c37e1d818329d134763ddce4dc796f2f37de2a8240dab4199d92d.
- Permisos INTERNET/POST_NOTIFICATIONS/receptorinterno. Notificaciones ya
  concedidas por humano; no cambiar permisos.
- 194frontend/lint/typecheck/buildPASS y40checksAngularaisladoDEC121.
- `node operations/mobile-node.mjs npm run cap:sync` PASS, build15.557s,
  pluginCapacitorApp9único;sin dependenciaOCRexperimental.
- `node operations/mobile-node.mjs npm run android:verify` en curso,
  jobsh_254a0f901001hjGN6DjofkhLGL. No repetir/sondear.

## Resultado

- Androidverify **BUILD SUCCESSFUL en3m**,0errores/17avisos AndroidLint.
  JUnit e instrumentationAPK UP-TO-DATE, no nuevo ensayo físico ejecutado.
  Avisos de Gradle disponible/deprecaciones, JS en actividad debug y recursos
  conservados; no desactivar controles ni ocultar avisos para pasar.
- ScriptPowerShell de verificación bloqueado por política de ejecución local.
  No se cambió política, no flagsBypass ni instalación global. Firma/manifiesto
  inspeccionados con Node/spawnSync y assets por comandos interactivos.NET;
  el archivoPS1 queda como herramienta no ejecutada en este entorno.
- Firma válida/mismo certificado; manifiesto completo y permisos idénticos.
  23assetswww coinciden SHA256 conAPK, más3extraspreexistentes idénticos al
  instalado: cordova.js,cordova_plugins.js,planning-fixture.js.
- LogoF/cartera/mascota presentes. Sinentryreview/variablesclavesbackend/
  fixturescámara/.env. No se leyó.envbackend.
- Copia exclusiva
  `FinControl-diseno-mascota-723716ad-723e-423f-aacd-933fdce8f996-debug.apk`,
  8708750bytes/SHA256
  `62519efdea8d6518247b353abe160d15cd97c89707557e28416b954c85034f79`.
- `adb -s 148027057P015192 install --no-streaming -r <artefacto>` **Success**.
  APK instalado extraído y hash idéntico confirmado, appId10312/
  firstInstallTime2026-11-30 20:28:37/permisos de notificación conservados.
  lastUpdateTime2026-12-08 02:54:07; postflight07:54:29.731UTC.
- [Postflight real](design-mascot-android-update-723716ad-723e-423f-aacd-933fdce8f996.json).
  Copias de APK antes/después yJSON de inspección en carpeta.tools indicada.
- Sin uninstall/clear/downgrade/grants, cuenta abierta, datos consultados,
  API iniciada o nueva inferencia. Actualización conservadora y metadatos
  no equivalen a inspección de contenido financiero: cuenta no examinada.

## Siguiente revisión humana

Abrir app manualmente. El diseño/logo/Pelusita están en el APK instalado.
API permanece apagada, por lo que Inicio/Perfil/Asistente pueden mostrar
error de conexión y no necesariamente datos/estado pendiente. No prometer
que instalar APK habilita disponibilidad de Gemini o inicia servidor.

No captura privada ni instrumentación del teléfono; revisión Android de
aspecto/selector/TalkBack todavía pendiente. No se actualiza ícono del launcher.
Sin commit/push/PR ni aprobación integral de otras fases.

## Plan inicial (completado salvo revisión humana)

1. Completar Androidverify y preservar avisos/fallos.
2. Script `operations/verify-mascot-update.ps1` inspecciona firma/manifiesto/
   permisos y assets exactos, sin instalar; copiaAPKexclusiva, no sobrescribe.
3. Instalar solo habitual con `adb install --no-streaming -r`, sin borrar.
4. Extraer APKinstalado/verificarhash/metadatos/permisos sin cuenta.
5. Revisión humana UIAndroid; API/Gemini siguen apagados salvo decisión aparte.
