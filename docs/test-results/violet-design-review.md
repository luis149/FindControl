# Diseño violeta con iconografía local — DEC-117

**Fecha:** 2026-12-08. **Estado:** EN_REVISION.
Responsable: agente principal UX/UI/Mobile/QA secuenciales; sin revisión
independiente. Revisión final humana PENDIENTE.

## Autorización y alcance

Propietario «Ya esta bien, continua con el diseño» **aprueba la paleta DEC116**
y autoriza el siguiente incremento de diseño. Pide letras bonitas con estilo
futurista, figuras por categoría (compras/carrito, transporte/taxi).
Se conserva el orden: colores aprobados → diseño en revisión → mascota al final.
**Pelusita aún no se incorpora**, ni se decide nombre para el asistente.

La referencia verde original se conserva sin alteración; el propietario autoriza
esta nueva dirección visual. Se mantiene hoja/barras del logo, cinco destinos de
navegación, USD, español, formularios, mensajes de privacidad y funciones.
No introducir mapas, tarjetas bancarias, transferencias o gamificación por
parecerse a las referencias: son inspiración visual, no autorización funcional.

## Implementación

- `frontend/src/styles.css`: nueva jerarquía tipográfica, títulos geométricos,
  cifras tabulares, superficies con bordes/relieve sutil, campos de52px,
  tarjetas26px, navegación con selección redondeada y reducción de movimiento.
- Fuentes **locales**: display Bahnschrift/AptosDisplay/SegoeUI/Roboto/sans-serif;
  cuerpo SegoeUI/Roboto/system-ui/sans-serif. No fuente descargada, licencia
  externa, CDN, paquete nuevo o dependencia de internet. En Android se usará
  la fuente local disponible: no afirmar que se instaló Bahnschrift en Android.
- `core/ui-icons.ts` y `shared/ui-icon.component.ts`: SVG propios de inicio,
  movimientos, presupuestos, metas, perfil, campana, gráficos y acciones.
  Paths locales controlados; iconos decorativos con aria-hidden/focusablefalse,
  sin SVG/HTML del servidor. Etiquetas accesibles permanecen.
- `core/category-visual.ts`: carrito con ruedas, taxi con rótulo de techo,
  libro abierto y botiquín; otros iconos propios conservados.
  `shared/category-icon.component.ts`: tile48px redondeado y luz/sombra sutil.
  **No son modelos3D reales.** Categorías personalizadas/desconocidas mantienen
  el icono de etiqueta previsto; predeterminadas muestran figura por nombre.
- `shell.page.ts`: sustituye símbolos de texto por SVG en las mismas cinco
  pestañas; accesos de Perfil con iconos. No cambia sesión, atrás o peticiones.
- ReportesTS/HTML/CSS: iconos ingresos/gastos/avisos/ocultar saldo, cifras,
  distribución y accesos más consistentes, sin variar cálculo ni privacidad.
- PlanificaciónTS/HTML/CSS: iconos de metas y presupuesto. Se pasa is_global
  real al componente visual: antes faltaba ese input en presupuestos y las
  categorías predeterminadas mostraban fallback. No cambia autorización API.
- MovimientosCSS: filas como tarjetas con iconos y cantidades diferenciadas;
  FacturasCSS y AsistenteCSS: campos/superficies coherentes.
  Asistente conserva el robot existente hasta el paso de mascota.

## Comandos y resultados

Frontend con Node24portable existente a través de
`node operations/mobile-node.mjs npm ...`; sin instalaciones globales.

| Comando | Resultado |
|---|---|
| `node operations/mobile-node.mjs npm test` | **185/185 PASS** |
| `node operations/mobile-node.mjs npm run lint` | PASS |
| `node operations/mobile-node.mjs npm run typecheck` | PASS |
| `node operations/mobile-node.mjs npm run build` | PASS,9.431s |
| `node operations/review-design.mjs` | **17checksPASS**, EN_REVISION |
| `git diff --check` | PASS, solo avisos CRLF |
| `git diff --cached --stat` | Sin staging al revisar |

Primer ensayo unitario:184/185PASS, falló la comprobación de tokens al encontrar
`font-display`. El test cromático solo conocía tokens hexadecimales y no el nuevo
token tipográfico. Se separó inventario de todas las definiciones CSS de los
valores hex usados para contraste, manteniendo y reforzando el chequeo de
referencias existentes. Contraste y restricciones de seguridad no se relajaron.
Las nuevas pruebas comprueban iconos distintos/fallback, rutas locales seguras,
cinco pestañas, etiquetas, fuente local, tacto y movimiento reducido.

BuildAngular: initial549.63kB, shell180.41kB; salida en frontend/www.
No syncCapacitor, Gradle, APK o instalación.

## Evidencia visual y límites

- [Resumen Inicio/Movimientos](../design/layout-review/fc-design-ZNRPjd-overview.png).
- [Inicio](../design/layout-review/fc-design-ZNRPjd-inicio-390.png).
- [Movimientos](../design/layout-review/fc-design-ZNRPjd-movimientos-390.png).
- [Presupuestos](../design/layout-review/fc-design-ZNRPjd-presupuestos-390.png).
- [Asistente](../design/layout-review/fc-design-ZNRPjd-asistente-390.png).
- [Informe real de navegador](../design/layout-review/fc-design-ZNRPjd.json).
- HTMLlocal con los mismos nombres, extensión `.html` en vez de `-390.png`.
- Operaciones `design-review-fixtures.mjs`/`review-design.mjs` reutilizan CSS
  y paths vigentes, con contenido deliberadamente ficticio. CSPsinred/scripts.
  Edge aislado no utiliza perfil del propietario ni abre cuentas.
- Cuatro láminas ×320/390/768px: sin desborde horizontal, cinco destinosSVG,
  tacto48px; zoom200%a768px/foco por teclado en cada lámina; movimiento reducido.
- Primera lámina `fc-design-FovPHE*` también17PASS, conservada. Se ajustó
  el icono de ejemplo del asistente para usar exactamente el robot actual,
  en lugar de la estrella de acceso rápido, y se repitió la revisión.
- Agente revisó las capturas; **no es revisión independiente ni E2EAngular**.
  Son láminas HTML de estilos reales, no pantallas autenticadas de la app.
  La composición PNG solo coloca dos capturas juntas, no genera una interfaz
  distinta ni prueba nuevas funciones.
- Contraste de tokens continúa probado en unitarias; no se certifica WCAG
  integral, TalkBack ni apariencia tipográfica exacta de Android.

## Git, seguridad y siguiente paso

Rama nueva `feature/f03-violet-design`, creada desde feature/f10-receipt-review
con cambios locales previos conservados; sin reset/checkout de archivos,
staging, commit, push o PR. Separar el trabajo previo antes de un commit
autorizado. Propuesta: `style(ui): refine violet layouts and category icons`.

No API/SQL/Gemini iniciados, no login ni datos privados, sin cuotas tocadas.
La aplicación del teléfono conserva todavía su APK anterior. No prometer
que estas capturas son del teléfono.

**Siguiente acción:** revisión humana del diseño; después, si se autoriza,
incorporar la mascota inspirada en Pelusita. Instalación/validación Android
se acuerda aparte. Este incremento no aprueba otras fases ni resuelve OCR
manuscrito, auditoría integral o preferencia persistente de modo oscuro.
