# Nombre MichiConsulta e instalación — DEC-124

2026-12-08. Estado EN_REVISION; nombre autorizado, APK instalado.
Agente principal Mobile/QA/DevOps secuenciales, sin revisión independiente.

## Permiso y cambios

Propietario elige MichiConsulta, subtítulo «Tu asistente financiero» y acceso
«Pregúntale a Michi», sin «con Gemini» en título. Autoriza «hazlo y de una vez
a la apk, es solamente un cambio de nombre».

- `assistant.component.html`: título/subtítulo y remitente de respuesta
  MichiConsulta. Google Gemini sigue explícito en privacidad y consentimiento.
- `reporting.component.html`/`shell.page.ts`: accesos Inicio/Perfil y título de
  sección visibles nuevos. Clave interna 'Asistente IA' conservada para no
  alterar navegación/atrás; no rename de rutas/API/backend/paquete/appFinControl.
- `tests/mascot.test.mjs`: guardias de nombre aprobado y transparencia proveedor.
- Sin cambios de diseño, imagen, lógica, consentimiento, cuotas o configuración.

## Validación

Frontendportable:194tests/lint/typecheckPASS,cap:syncPASSbuild15.607s/
CapacitorApp9único. AndroidverifyBUILD SUCCESSFUL1m28s,0errores17avisos
conservados; JUnit/AndroidTestAPKUP-TO-DATE, sin ejecución de instrumentación.

Paquete actual verificado antes de instalar: ec.fincontrol.app/appId10312/
firstInstallTime2026-11-30 20:28:37. Copia delAPKprevio62519efd…34f79
enfrontend/.tools/michiconsulta-update-e5e72b93-a2f0-401d-9d0d-c36db5bf0938.
Firma válida y mismo certificado745784da…99d92d; manifiesto completo/
permisosidénticos.23assetswwwSHAigual+3extrasantiguosidénticos.
Nombre/subtítulo/acceso y privacidadGoogle presentes;sinentryreview/secretos.

APK exclusivo:
`FinControl-MichiConsulta-e5e72b93-a2f0-401d-9d0d-c36db5bf0938-debug.apk`,
8708750bytes, SHA256
`4440ed836c59f24beaaf7346d11ab5afdbf57c7c8d395e99fb88410351e395bc`.

`adb install --no-streaming -r` **Success**, sin uninstall/clear/grants/downgrade.
APK instalado extraído y hash idéntico confirmado. Identidad, primera instalación
y permiso de notificaciones preservados. lastUpdateTime2026-12-08 03:08:41.
[Postflight](michiconsulta-android-update-e5e72b93-a2f0-401d-9d0d-c36db5bf0938.json).
No cuenta abierta ni datos privados examinados; no certifica contenido de cuenta.

ServidorDEC123 no reiniciado ni reconfigurado; su plazo sigue vigente.
Gemini no activado, cero consultas nuevas. Sin launcher nuevo, staging,
commit/push/PR. Revisión humana de textos en teléfono PENDIENTE.
Propuesta posterior: `style(assistant): name the mascot MichiConsulta`.
