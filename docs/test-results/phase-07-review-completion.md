# Fase 7 — Cierre de pendientes de revisión (DEC-049)

- Fecha: 2026-12-01. Estado: EN_REVISION; **pendientes de esta revisión completados con evidencia técnica y declaración humana TalkBack**, aprobación de fase PENDIENTE. [Resultados estructurados](phase-07-review-results.json).
- Autorización: propietario «Termina aquello entonces» respecto de accesibilidad ampliada, cancelación de borrado, paginación Android y cabecera/iconos.
- Responsable: agente principal (Mobile/UX/QA/Seguridad secuenciales); no hay revisor independiente.
- Requisitos: RF04/05/06, RNF05/06/09; CP013/023/024/066. No se amplían reglas financieras.
- Referencia oficial consultada: `docs/design/fincontrol-referencia.png`.

## Cambios

- Cabecera compacta con título en verde para secciones distintas de Inicio. Conserva logo/lema de Inicio y los cinco destinos de navegación.
- Iconos SVG locales por categoría inicial; categorías propias/desconocidas usan etiqueta. Sin dependencias, HTML dinámico ni imágenes de la maqueta.
- Texto de listado ampliado, navegación12px, etiquetas y ayuda de campos obligatorios, foco al abrir editor/categorías y al mostrar errores; retorno a botónCrear al cerrar.
- Sandbox debug no exportado conserva aislamiento RAM sin bridge/Keystore/red/SQL. Nuevo opt-in `review-controls` preserva `window.confirm` y abre diálogo Android real, con Cancelar por defecto, cancelación al cerrar y sin aceptación automática. Los ensayos anteriores mantienen su doble por defecto.
- Doble de API añade65registros ficticios, paginación30/30/5, filtros y errores/demora controlados para prueba de UI. No equivale a nueva prueba de API/BD real; se conserva evidencia DEC-044/047.
- Nueva instrumentación `LedgerReviewInstrumentedTest` prepara pruebas de páginas30/60/65, filtro33, cancelar sin escritura, confirmar un borrado, etiquetas/foco/targets, textoWebView200%, carga/error/reintento y cuatro capturas soloWebView.

## Diagnóstico de sesión manual anterior

- Notificación real de `sh_2326c9a4b0015inKcxDiPYu3A0`: timeout660s, salida143. No afirmar OK del segundo ejecutor; confirmación humana10,01 permanece válida.
- `dumpsys activity` mostró instrumentación anterior activa, proceso14058 del paquete de prueba objetivo. Antes de nueva instalación se cotejaron instrumentación y cmdline exactos; se envió TERM solo a esePID mediante run-as. Sin force-stop, borrado, logout ni alteración de credenciales. No afirmar causa del bloqueo sin evidencia.

## Comandos y resultados

- Frontend tests: **61/61PASS**, incluido lookup por propiedades propias (`constructor` cae en fallback); lint/typecheckPASS. Revalidación de tests final después del ajuste, sin relajar validadores.
- `cap:sync`: primer buildPASS (537.62kBinitial/39.36kBshelllazy), final resincronizadoPASS tras ajuste mínimo (537.62kBinitial/39.39kBshelllazy); sin nuevas dependencias.
- Primer `android:verify` `sh_2327acefa001PeSXWz8RWD3JBg`:PASS2m36s, tareas JVM ejecutadas,0errores17avisos.
- `node operations/android-gradle.mjs verify` después de sincronización final: **PASS54s**,0errores17avisos; JVM UP-TO-DATE en este pase. No suprimir advertencias ni elevar minSdk.
- Instalaciónstreaming-r `sh_2327ed422001vIDKzZQM97JR8G` terminó **FAIL1** con mensajeADBsin causa. APKtests no llegó a instalarse por guardia del comando. No repetir instalación a ciegas ni atribuir causa no registrada.
- Propietario «Hazlo» autoriza diagnóstico/continuación y después «Listo, conectado». ADB inicialmente sin dispositivos; al conectar se verificó device/Awake/unlocked,99GBlibres y sin instrumentación activa. `adb install --no-streaming -r`app ytests terminó **Success/Success**, conservando datos y sin desinstalar, pmclear, cambios de firma/credenciales o seguridad.
- Ensayo nuevo **83487678-e56a-409e-a231-24d2e555a6bb**,1test/1fallo9.578s: paginación65únicos/orden/filtro33/búsqueda1/focoeditorPASS, pero no encontró botónCancelar en Android: `REVIEW_NATIVE_BUTTON_Cancelar`. [Informe conservado](phase-07-review-83487678-e56a-409e-a231-24d2e555a6bb.json). ADBexit0 no equivale a PASSJUnit.
- Instrumentación ajustada para comparación de texto nativo sin sensibilidad a mayúsculas y diagnóstico rootpresente/ausente. **Hipótesis no confirmada**: texto Android en mayúsculas impedía comparación exacta. No omitir diálogo ni sustituir cancelación por aceptación automática.
- Compilación APKtests ajustado `sh_23304e889001Y8P6RdJx6UueNt`:PASS2m56s. Actualización devolvió255 tras transferencia y reconexión, pero SHA256 del APKtests instalado **coincidió exactamente con el local**; no se repitió esa instalación. Hash en informe estructurado.
- Ensayo5fc25a13:PASS1/1/6.279s tras comparación case-insensitive, cancelación real sinwrites y confirmación de único borrado. No se registró texto original del nodo al fallar, por lo que no se declara causa de mayúsculas retrospectivamente probada.
- Las capturas Canvas mostraron cabecera distorsionada: conservadas y reemplazado método de captura por **PixelCopy del rectángulo WebView de nuestra ventana**, nunca screenshot global. Ensayo020b35cf:PASS1/1/6.325s y cabecera correcta, pero el formulario aún mostraba escala anterior por reflow asíncrono.
- Se exigió crecimiento real de altura del título después de textZoom200, y scroll con Guardar accesible por encima de tabs. Ensayo8f7efef7:FAIL1/15.198s al esperar retorno de altura original tras reducirzoom, después de pasar esas nuevas aserciones. Dos capturas parciales preservadas; no retirar expectativas de zoom200 para aprobar.
- Zoom se ejecuta ahora **al final** de la Activity aislada, que se destruye enfinally. No depende de reflow al reducir escala ni cambia configuración global. Capturas limitadas al área propia y acceso nativo a botones restringido al paquete de la app.
- Ensayo final **8ed4680f-ec00-490e-8fb8-2f12c79392f5:PASS1/1/5.948s**. Cancelar mantiene65filas/0writes; confirmar deja64/1write; páginas30→60→65únicos/orden; filtro33/búsqueda1; foco títulos/error, labels/alturas48CSSpx, crecimiento real200%, sin overflowdocumental, Guardar alcanzable con scroll; loading/error/retry sin nueva escritura.
- [Cuatro capturas finales](phase-07-mobile-ledger-8ed4680f-ec00-490e-8fb8-2f12c79392f5/empty.png) extraídas y leídas: vacío, listado, formulario200%, categorías. Copias propias del teléfono retiradas tras guardar; parciales de83487678 y8f7efef7 también preservadas localmente antes de retirar únicamente sus copias/directorios vacíos.
- Revalidación final frontend **61/61PASS**,lint/typecheckPASS. Androidverifyfinal **PASS53s**,0errores17avisos, JVMUP-TO-DATE; seis casos JVM ejecutados en verificación anterior. Última actualización del ayudante manual: APKtestscompilado1m41s/installno-streaming-rSuccess. Backend142/142previos conservados, sin nueva ejecución/SQL.

## Comparación visual

- Referencia oficial leída: títuloMovimientos ya dentro del verde, cabecera sin el bloque grande de logo/lema en esta sección, iconoAlimentación específico en lugar de flecha genérica. Blanco/verde, signos monetarios, fecha/hora, filtros y cinco destinos preservados.
- Cabecera correcta en PixelCopy; la distorsión anterior de Canvas no se atribuye al renderizado real sin esa comprobación.
- Formulario200% confirma texto ampliado con saltos de línea y desplazamiento; la captura muestra su parte superior, mientras el alcance de Guardar fue comprobado por geometríaDOM. No afirmar screenshot de todos los campos/botones ni escala global Android.
- Se conservan filtros explícitos y márgenes accesibles, no una reproducción píxel-perfect de la maqueta. No datos ficticios en la app productiva: son solo fixturedebug.

## Revisión humana TalkBack completada

- Propietario elige «Sí, guíame ahora», activa manualmente TalkBack y confirma **«esta activo»**. No se ejecuta comando para cambiar ajustes del sistema.
- Ayudante manual ahora abre `review-controls=true` con confirmaciones nativas, sinUiAutomation que sustituya al lector. Sesión `sh_23315a05e001C8KPtzp03El6qn`, foregroundLedgerPreviewActivityconfirmado; sin MainActivity/sesión habitual.
- Pasos propuestos: recorrer búsqueda/filtros/Crear, abrir formulario, escuchar título/etiquetas, monto0+Alimentación+Guardar para escuchar error, llegar aVolver desplazando con dos dedos.
- Respuesta **«Todo lo indicado funciona»**: lectura/nombres/título/etiquetas/error y alcance del retorno confirmados por propietario. No fallos humanos reportados. Es evidencia humana declarada, no certificaciónWCAG.
- Propietario confirma **«Sí, revisión cerrada»** tras indicación deAtrás. Instrumentación seguía residual; se cotejó runner/PID15862/cmdline y ausencia deMainActivityresumida antes de TERM únicamente a eseproceso propio. Runner informóProcesscrashed por cierre intencional; **no se atribuye PASSJUnit a la sesión manual** ni fallo de producto a esa terminación. No borrar datos/credenciales ni forzarlogout.
- No se afirma que el propietario haya desactivado TalkBack: se le indicó cómo hacerlo si no lo usa habitualmente. Agente no cambió ese ajuste.

## Límites y siguiente acción

- No activar TalkBack, cambiar escala global, ajustes de seguridad o acceder a cuenta habitual sin participación/autorización específica. Texto200% se prueba solo en WebView aislado.
- Diálogo nativo probado mediante accesibilidad Android no equivale a humano usando TalkBack; no certificar accesibilidad integral ni áreas seguras de MainActivity por una Activity de revisión.
- Revisión humana de lector/legibilidad de este recorrido ya declarada positiva. **Siguiente: revisión y aprobación explícita del propietario para cierre7**, sin certificar auditoría integral ni revisión independiente inexistente. No volver a exigir edición10,01 o TalkBack ya confirmados ni repetir ensayos consumidos.
- No fase8, SQL, nueva prueba HTTPSPG consumada, dependencias, commit/push/PR ni publicación.
- Propuesta de commit no ejecutada: `fix(mobile): refine ledger accessibility and review coverage`.
