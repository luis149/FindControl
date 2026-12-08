# Logo Android y limpieza visual instalada — DEC-126

2026-12-08. Estado EN_REVISION; **APK actualizado en teléfono**. Agente principal Mobile/QA/DevOps secuenciales,
sin revisión independiente. Revisión humana Android pendiente.

## Autorización

Propietario pide «actualiza y tambien cambia el logo del apk que la aplicacion
sigue saliendo como antes con el nuevo logo de findcontrol». Autoriza instalar
limpiezaDEC125 y actualizar launcher al logoF ya entregado, no cambiar nombre
FinControl/paquete/firma ni borrar datos.

## Recursos Android

- Iconos adaptativos normal y redondo apuntan al nuevo PNGtransparente
  `drawable-nodpi/fincontrol_mark_foreground.png`.
- Imagen derivada únicamente delWebPlogoF aprobado/hash12dcb9b6…114e,
  lienzo432px, logo en caja256px centrada. Margen para máscara adaptativa;
  no se simula aprobación física de todos los launchers/máscaras.
- 10iconoslegacy normal/redondo regenerados en mdpi48/hdpi72/xhdpi96/
  xxhdpi144/xxxhdpi192. Copias anteriores en carpeta de evidencia, sin descartarlas.
- Fondo icono/splash oscuro0C0F19; splash usa nuevo foreground para no mostrar
  hoja anterior al abrir. Recursos antiguos no usados conservados, no borrados.
- Sin cambios en AndroidManifest.xml,applicationId/permisos/SDK/clasesnativas.
- Fuente original del propietario y logoWebP de interfaz no modificados.

## Preflight y pruebas

Teléfono únicoInfinixX6885/148027057P015192. Paqueteec.fincontrol.app/
appId10312/firstInstallTime2026-11-30 20:28:37/version1.0code1.
APKprevio4440ed836c59f24beaaf7346d11ab5afdbf57c7c8d395e99fb88410351e395bc.
Evidencia enfrontend/.tools/launcher-update-ee456e2c-398a-413f-ba20-c6b93fb49e44:
installed-before.apk/preflight.json/icon-assets.json/copiasPNGprevias.

- 197frontendtests/lint/typecheckPASS.
- `cap:sync` PASS,build12.344s/soloCapacitorApp9.
- `android:verify` en curso jobsh_254e4d0f5001bQDIeIMocKQo71;no repetir/sondear.
- Testnuevo comprueba referenciasXMLsplash/adaptativos y dimensionesPNG.
- Quitaralertas/técnicos/UIexportación no altera datos,límitesCSV o privacidad.

## Resultado final

- Primera verificación Android PASS2m38s/0errores33avisos: detectó formaslegacy
  cuadradas/redondas duplicadas. Se corrigieron los10PNG con borde transparente
  y máscaras distintas (cuadrado redondeado/círculo), sin supresiones de lint.
- Verificación final `android:verify` **PASS1m11s/0errores18avisos**.
  Permanecen avisos previos y recursohoja ahora no usado, conservado a propósito.
  Pruebas JUnit ejecutadas en primera compilación; segunda UP-TO-DATE.
  APK de instrumentación compilado, no instalado ni ejecutado en teléfono.
- Firma válida y certificado igual al anterior745784da…99d92d.
  Manifiesto compilado completo y permisos idénticos al APK previo.
- 23assetswww/26public incluyendo3extraspreexistentes idénticos;11PNG de iconos
  empacados verificados por SHA256 contra recursos locales. TextosDEC125 y
  privacidadGoogle presentes, textosretirados ausentes del bundle.
- Copia exclusiva `FinControl-logo-F-ee456e2c-398a-413f-ba20-c6b93fb49e44-debug.apk`,
  8708848bytes/SHA256
  `a096b6501995f2df2527ab4b440ddfe64fb3beb915ed07c119ab021d4657fe01`.
- `adb -s 148027057P015192 install --no-streaming -r <APK>` **Success**.
  APK instalado extraído, SHA256 idéntico; appId10312/primera instalación/
  permiso notificaciones sin cambios. lastUpdateTime2026-12-08 04:09:26,
  postflight2026-12-08T09:09:45.7916439Z.
- [Postflight](launcher-android-update-ee456e2c-398a-413f-ba20-c6b93fb49e44.json).
  Carpeta.tools conserva APKantes/después, preflight/icon-assets/native-inspection/
  apk-verifiedJSON. `git diff --check` previo PASS con avisosCRLF.

Sin uninstall/clear/grants/cuenta abierta/capturasprivadas/servidor reiniciado/
consultas nuevas/Gemini activado. No se examinó contenido de cuentas para
afirmar conservación financiera; se usó actualizaciónsinborrado y metadatos.
Revisión visual humana launcher/splash/Perfil/Reportes PENDIENTE; el launcher
puede conservar icono anterior en caché hasta refrescar su vista.
Sin staging/commit/push/PR, rama feature/f03-violet-design/trabajo previo intacto.
Propuesta posterior: `style(android): apply F launcher icon and UI cleanup`.
