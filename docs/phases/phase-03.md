# Fase 3 — Diseño, navegación y prototipo

## DEC-126 — Icono F y limpieza visual instalados
- ActualizaciónAPK/launcher/splash autorizada y completada sin desinstalar.
  [Evidencia](../test-results/launcher-cleanup-android-update.md):
  197tests/lint/typecheck/capsyncPASS,Androidverify0errores18avisos,
  install-r/hashpostflight/firma/manifiesto/permisosPASS.
- Revisión humana launcher/splash/Perfil/Reportes PENDIENTE. Sin cuenta examinada.

## Incremento DEC-125 — Limpieza visual autorizada
- Perfil sin bloquealertas/preferencias ni pie técnico;Reportes con lenguaje
  sencillo. [Evidencia](../test-results/profile-report-copy-cleanup.md).
- 196frontend/lint/typecheck/buildPASS. RevisiónhumanaEN_REVISION,sinAPK.
  RF09/RF15 siguen en implementación, UIaplazada por orden humana.

## DEC-124 — Nombre MichiConsulta aprobado e instalado
- Nombre/subtítulo/acceso solicitados implementados sin cambio de diseño.
  [Evidencia](../test-results/michiconsulta-name-update.md):194tests/
  lint/typecheck/buildsync/androidverifyPASS/install-rhashPASS.
- PrivacidadGooglepreservada, sin datosborrados. TextosAndroid revisiónhumana pendiente.

## DEC-123 — API disponible para revisión humana en el teléfono
- Arranque autorizado después de instalarAPKDEC122,proveedoresapagados,
  máximo2hdesde07:58:09UTC,HTTPS/USB3443verificados200/200/401.
- RevisiónhumanaAndroid aún no declarada;sinaprobarotrafunción/fase.

## Incremento DEC-122 — Mascota aprobada y diseño instalado
- «Me parece bien integralo al telefono» aprueba mascotaDEC121 y actualización.
  [APK y evidencia](../test-results/design-mascot-android-update.md):
  AndroidverifyPASS0errores17avisos/install-rSuccess/hashpostflightigual.
- appId/primera instalación/permisos conservados;sin cuenta consultada.
  RevisiónvisualAndroid/TalkBack PENDIENTE. API/Geminiapagados/sinlaunchernuevo.

## Incremento DEC-121 — DiseñoDEC120 aprobado; mascota en revisión
- Humano confirma diseño y autoriza integrar ilustración de Pelusita.
  [Entrega](../test-results/assistant-mascot-review.md):194frontend/
  lint/typecheck/buildPASS/40AngularchecksPASS. Nombre pendiente.
- Mascota EN_REVISION, sin Androidnuevo ni aprobaciónintegral adicional.

## Incremento DEC-120 — Referencia nueva y logo F aplicados
- Propietario pide «Hazmelo así» y aporta logoF; cambia identidad de interfaz
  explícitamente, sin borrar la referencia oficial histórica.
- [Entrega](../test-results/reference-logo-review.md):192frontend/lint/
  typecheck/buildPASS,35checksAngularreal/ReportingrealconDOBLEPASS.
- Inicio/marca/relieve/ondas/gráficos EN_REVISION; sinAPK/install/launcher,
  aprobaciónintegral o mascota. ValidaciónAndroid física PENDIENTE.

## Incremento DEC-119 — Oscuro renovado sin cambiar controles
- «ya» fueraPlan autoriza oscuro/morado contrastado solicitado por propietario.
  [Entrega](../test-results/dark-amethyst-review.md):189frontendPASS/lint/
  typecheck/buildPASS/29checksAngularaisladoPASS. GeometríaDEC118intacta.
- Nueva revisión cromática EN_REVISION; sin APK/install/mascota ni aceptación
  integral. Referencias y evidencia anteriores conservadas.

## Incremento DEC-118 — Diseño previo no aceptado, nueva revisión clara
- Humano rechaza resultadoDEC117 y pide controles/registros/selectores modernos.
  Paletaclara/botonespíldora/panelespropios EN_REVISION, sinaprobaciónnueva.
- [Evidencia](../test-results/lavender-controls-review.md):188frontendPASS/
  lint/typecheck/buildPASS/27checksAngularrealaisladoPASS. Validación móvil
  completa PENDIENTE. Pelusita aplazada hasta acordar la interfaz.

## Incremento DEC-117 — Colores aprobados y diseño en revisión
- Propietario aprueba paletaDEC116 y autoriza diseño con «Ya esta bien,
  continua con el diseño». Solo el incremento cromático queda APROBADO.
- [Entrega](../test-results/violet-design-review.md): jerarquía tipográfica local,
  iconos propios por categoría/navSVG, tarjetas/controles y fuentes sin red.
  185frontend/lint/typecheck/buildPASS;17checksEdgeaisladoPASS.
- Rama feature/f03-violet-design con cambiosprevios conservados. SinAPKnuevo,
  revisiónAndroid/E2EAngular/aprobaciónintegraldiseño. Pelusita al final.

## Incremento DEC-116 — Nueva paleta autorizada, revisión PENDIENTE
- 2026-12-08: propietario autoriza pasar la implementación a fondo oscuro/violeta
  manteniendo diseño actual. No revoca la aprobación histórica de fase3 ni
  aprueba este incremento antes de verlo.
- [Evidencia](../test-results/palette-violet-review.md): 182frontendPASS,
  lint/typecheck/buildPASS y láminaEdge320/390/720/focoPASS.
- Fuente, iconos y distribución sin cambios. Diseño y mascota se harán después
  de revisión humana de colores. Sin APK/servidor/Gemini ni aprobaciónincremento.

- Fecha: 2026-11-27. Estado: APROBADA por propietario «Si, cierra» (DEC-013), con las limitaciones de evidencia registradas abajo.
- Responsable: agente principal en roles Director/UX/QA secuenciales, sin revisión independiente.
- Dependencia: fase 2 APROBADA por propietario «Si» (DEC-010); inicio fase 3 «Comienz» (DEC-011). Continuación autorizada «Completa la fase 3» y «Comienza» después de salir de Plan (DEC-012); revisión inicial positiva no es cierre.
- Objetivo: wireframes, tokens, navegación, estados y prototipo coherentes con referencia; no implementar API ni inicializar Ionic fase 6.
- Requisitos: diseño RF01–RF16, RNF05/06/09/10 y RB01–RB10; ampliaciones RF17–25 visibles como planificadas, sin activación.

## Plan y tareas
- [x] Leer AGENTS/DERKAS/estado/referencia original; inspección Git/Node/npm no destructiva.
- [x] Registrar aprobación humana de fase 2 y autorización de fase 3.
- [x] Rama `docs/f03-ux-prototype`; archivos previos sin seguimiento conservados, sin staging/commits.
- [x] Crear tokens, SVG de hoja/barras y cinco pantallas principales de prototipo local.
- [x] Navegación, formularios de ejemplo, búsqueda/tipo, ocultar importe, estados de carga/vacío/error/desconexión.
- [x] Documentar wireframes y trazabilidad, separar interacciones simuladas de funcionalidad real.
- [x] Probar navegador real y capturar cinco pantallas; contraste de tokens.
- [x] Completar wireframes secundarios y variantes antes del cierre (ver especificación).
- [ ] Comparar capturas en teléfono físico y verificar accesibilidad detallada: no acreditado al cierre; se conserva pendiente para fases 6/13 (DEC-013).
- [x] Revisión manual declarada por propietario «Ya revise y esta todo bien» y aprobación explícita de cierre «Si, cierra» (DEC-013).

## Archivos y pruebas
- `frontend/prototype/{index.html,logo.svg,tokens.css,prototype.css,prototype.js}`; `browser-check.mjs`, `design.test.mjs`; `frontend/README.md`.
- `docs/design/phase-03-ux.md`, `docs/design/browser-evidence/`, seguimiento y aprobación de fase 2.
- `git status --short`, `git branch --show-current`: rama origen docs/f02-architecture sin commits; archivos previos preservados. `git switch -c docs/f03-ux-prototype`: correcto.
- Node v22.23.5/npm 10.9.9. Sin instalaciones ni nuevas dependencias, servicios, base de datos o configuración global.
- `node frontend/prototype/browser-check.mjs`: 70/70 comprobaciones iniciales en Edge real, 5 capturas. Navegación/foco, 4 estados×5 pantallas/reintentos, búsqueda/tipo, formulario monto/confirmación/cierre, presupuesto cero, 125% meta, sin desborde 320/390/440 px. No son pruebas API ni Android.
- `node --test frontend/prototype/design.test.mjs`: 16/16 correctas (13 pares de contraste ≥4.5:1, 3 guardias estáticas de aislamiento/referencia/tacto). No certifica WCAG integral.
- Reensayo de navegador encontró carrera al comprobar foco inmediatamente después de dialog.close: el evento close llega después. [Fallo preservado](../design/browser-evidence/report-close-timing-failure.json); corregido test esperando ese evento real, sin retirar expectativas. Reensayo final 70/70 y capturas regeneradas.
- Regresión `npm.cmd test` desde backend: 17/17 correctas; no reejecutados ensayos DB ni instalaciones.
- Revisión documental: 60 archivos públicos/122 enlaces locales, whitespace y sintaxis JS correctos; informe/cinco capturas coherentes. Archivos privados excluidos sin leer contenido. Git diff/cached check sin salida; todos los archivos siguen sin staging/commits.
- No existe build/lint/typecheck Angular todavía. JS/CSS de prototipo desechable no reemplazan TypeScript/standalone de app.

## Riesgos, límites y puerta
- [Comparación y pendientes](../design/phase-03-ux.md). Cierre humano APROBADO (DEC-013); no confundir revisión manual declarada con capturas físicas recibidas o certificación de accesibilidad.
- Solo datos sintéticos, CSP sin conexiones, sin almacenamiento ni secretos. Sin IA/OCR/push reales ni operaciones financieras.
- Sin commits/push/PR/remoto. Propuesta futura: `feat(f03): add visual tokens and interactive ux prototype`, requiere permiso.
- Siguiente: solicitar autorización separada antes de fase 4. Conservar pendientes físicos detallados para fases 6/13; no fase 4 automática.

## Continuación autorizada — entregables técnicos EN_REVISION
Historial anterior al cierre DEC-013; los estados pendientes de aprobación siguientes describen ese momento.
- Revisados de nuevo DERKAS, AGENTS, referencia y estado; rama docs/f03-ux-prototype/Node v22.23.5/npm 10.9.9, archivos previos conservados. Sin nuevas dependencias ni cambios de BD.
- Archivos: `frontend/prototype/{secondary,validation}.js`, `secondary-browser-check.mjs`, `build-review.mjs`; ampliados prototipo, estilos y pruebas, `frontend/README.md`, especificación UX/seguimiento y `docs/design/mobile-review/`.
- Diseño completado: categorías propias y reasignación, datos/preferencias/consentimientos, reportes/CSV y JSON personal, retención/borrado confirmado, recuperación/nueva contraseña, ejemplos IA/OCR desactivados y wireframes RF17–25. Vistas secundarias con 4 estados y reintento; presupuesto 100% y cero sin gasto, precisión de montos, retiro limitado y rango temporal.
- Cancelar/Escape con cambios requiere descarte explícito; volver a editar conserva campos. No prueba botón atrás nativo ni guarda información.
- `node frontend/prototype/build-review.mjs`: archivo autocontenido generado con CSP por hashes; no red ni APK.
- `node --test frontend/prototype/design.test.mjs`: **20/20**. Resultado vigente de `node frontend/prototype/browser-check.mjs`: **447/447**, **13 capturas**, incluye apertura/interacción del archivo autocontenido en Edge y dos casos de Escape con teclado real. No Android.
- Primer ensayo del test secundario falló al emitir change sin bubbles; manejador delegado exige evento con propagación como el nativo. Informe UUID fallido preservado, test corregido sin debilitar expectativas; reensayos 443/443 y final 445/445.
- `npm.cmd test` desde backend: **17/17**, sin ejecutar ensayos DB ni instalaciones.
- `adb get-state`: salida 1, «no devices/emulators found». Inició daemon ADB existente; no acceso a datos del teléfono, transferencias ni capturas. [Revisión manual](../design/mobile-review/README.md) pendiente, con lista de evidencias a obtener.
- Entregables de diseño EN_REVISION; fase sigue EN_PROGRESO por verificación Android y cierre humano pendientes. No APROBADA por autorrevisión, sin fase 4 ni commits.

## Retoma final de verificaciones — 2026-11-27
- Autorización: «Termina lo quedo pendiente», mismo alcance de DEC-012; no aprobación de cierre ni inicio de fase siguiente.
- Comprobados de nuevo DERKAS/AGENTS/referencia, estado y rama `docs/f03-ux-prototype`; archivos anteriores preservados. Sin modificaciones de implementación, nuevas dependencias, acceso BD ni secretos.
- Repetidos los tres comandos de pruebas sobre estado final: **20/20 frontend, 447/447 navegador y 17/17 backend**, todos salida 0. Archivo único coincide con sus fuentes y CSP; capturas/reportes regenerados en navegador.
- Corrección previamente hecha, ahora documentada: cancel de dialog puede ser no cancelable y cerraba el editor aun llamando preventDefault, perdiendo borrador. Interceptar keydown Escape en editor modificado y confirmación impide ese cierre; segundo Escape vuelve a editar sin descartar. Dos regresiones reales Input.dispatchKeyEvent conservadas; no se alteró el test para ocultar el defecto.
- Los ensayos fallidos y de diagnóstico de Escape permanecen en `docs/design/browser-evidence/report-failure-*.json`, junto al primer fallo de change sin propagación. No fueron pruebas Android ni se eliminó evidencia.
- `adb get-state` repetido: salida 1/no devices; daemon ADB ya instalado iniciado. Sin dispositivo disponible, no se obtuvieron capturas/medidas/lectura TalkBack ni se transfirió HTML. No se abrieron puertos, instaló APK ni cambió TLS.
- Pendientes humanos únicos: revisión física según guía y aceptación final del propietario. No se pueden dar por hechos desde Edge; fase 3 EN_PROGRESO, entregables EN_REVISION. Sin revisor independiente, commits/push/PR.
- Validación pública final: 73 archivos de texto/138 enlaces, whitespace y sintaxis de módulos JS correctos; catálogos conservan 45 requisitos, 30 historias y 72 casos. Informe de 447 comprobaciones/13 capturas coherente; privados excluidos sin leer y presencia/exclusión Git verificadas. `git diff --check` y `git diff --cached --check` correctos; archivos sin staging/commits. No lint/typecheck/build Angular porque la app aún no existe.

## Cierre humano — DEC-013
- ADB pasó posteriormente de no detectar dispositivo a `device`; acredita conexión autorizada, no ejecución de la interfaz.
- Propietario declaró haber revisado el prototipo en teléfono: «Ya revise y esta todo bien»; aprobó el cierre con «Si, cierra» tras pregunta explícita.
- Se registra fase APROBADA por esa decisión humana. No recibidas capturas físicas ni mediciones/TalkBack/teclado/atrás; aceptación con evidencia manual declarada, sin certificación ni atribuir verificaciones independientes.
- Capturas comparadas y accesibilidad Android detallada continúan pendientes para fases 6/13. No se marcan pasados CP funcionales ni pruebas nativas.
- Este cierre solo concilia documentación; no cambia el prototipo ni repite pruebas funcionales. Resultados anteriores se conservan, no se presentan como reejecutados.
- Sin commits/push/PR ni fase 4 iniciada; esperar autorización específica.
