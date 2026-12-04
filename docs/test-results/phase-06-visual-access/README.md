# Revisión visual de acceso — fase 6

Estado: EN_REVISION. Responsable: agente principal en roles Mobile/UX/QA secuenciales, sin revisión independiente. Autorización: propietario «hazlo» para registrar TalkBack y continuar revisión visual.

## Evidencia física
- `VisualAccessInstrumentedTest#capturesFourEmptyPublicScreens`: **1/1 PASS, 4.546s** en Infinix X6885.
- APK de pruebas compilado (34s) e instalado con `install -r`; APK de aplicación sin cambios.
- `login.png`, `register.png`, `recovery.png`, `reset.png`: capturas nativas con controles vacíos; el test rechaza pantalla privada o inputs con contenido.
- Extracción binaria por `adb exec-out run-as`; primera transferencia usó nombres erróneos y se corrigió, verificando tamaños. No era fallo del test ni imagen válida.
- Archivos temporales propios del teléfono eliminados tras transferirlos; imágenes locales conservadas.
- Sin API, SMTP, inicio de sesión, cambios de contraseña ni datos de cuenta.

## Comparación con referencia aprobada
Referencia leída: `docs/design/fincontrol-referencia.png`.
- Coinciden identidad de hoja/barras, nombre/lema, verdes bosque/primario, fondo claro, tarjetas redondeadas y jerarquía de títulos/acciones.
- En las cuatro capturas se observan controles completos, etiquetas legibles y ausencia de solapamientos o recortes aparentes, con teclado cerrado.
- La referencia no contiene formularios de autenticación exactos: se evalúa coherencia visual, no equivalencia pixel a pixel.
- Dashboard, navegación privada y módulos financieros de la referencia no se acreditan con estas capturas; pertenecen a otras pruebas/fases.

## Defecto visual pendiente — VIS-006-01
La barra de estado Android muestra iconos blancos sobre fondo claro en las cuatro pantallas. Contraste insuficiente aparente; corregir estilo nativo por pantalla y verificar capturas antes de cerrar el defecto. No se cambió configuración global del teléfono.

### Corrección verificada — VIS-006-01 EN_REVISION
- Autorización posterior: «haz lo que debas de hacer». Configuración `plugins.SystemBars.style=LIGHT` en `frontend/capacitor.config.json`; Capacitor9 dibuja iconos oscuros sobre la interfaz clara actual, sin cambiar tema global. Modo oscuro futuro deberá adaptar esta configuración.
- Primer intento manual de WindowInsetsController falló físicamente: `DARK_STATUS_ICONS_REQUIRED_ON_LIGHT_BACKGROUND` (1test fallido,1.702s). Retirado ese intento: SystemBars de Capacitor reconfigura posteriormente las barras. También se corrigió un error de compilación inicial por visibilidad protegida de onResume frente al public de BridgeActivity.
- Resultado final: cap:sync/build correctos, Gradle verify PASS51s, lint0errores18advertencias. App/test APK actualizados `install-r` preservando datos.
- Test visual reforzado comprueba apariencia nativa de iconos en cada captura: **1/1 PASS4.583s**. Cuatro capturas posteriores conservadas en `fixed/`, originales anteriores intactas; `fixed/login.png` inspeccionada visualmente confirma iconos oscuros legibles.
- Sin API/SMTP/SQL/cambio de cuenta/contraseña ni ajustes globales. Archivos temporales propios del teléfono retirados. No aprobación de fase6 ni auditoría visual completa.

## TalkBack: confirmación manual del propietario
El agente comprobó TalkBack activo y teléfono despierto durante la sesión previa. El propietario confirmó lectura/navegación básica en acceso, registro, solicitud y confirmación de recuperación («funciona»). Después indicó que ya había terminado; servicio no aparece activo en la inspección de esta revisión.

Es evidencia manual comunicada por el usuario: no grabación de audio, auditoría de orden de lectura, recorrido exhaustivo ni certificación WCAG. No se infiere aprobación de fase 6.

## Pendientes
VIS-006-01, revisión con teclado/errores y pantallas privadas, expiración física, enlaces Android verificados (dominio autorizado pendiente) y aceptación humana de fase. Sin commit/push.
