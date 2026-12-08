# Revisión cromática violeta — DEC-116

## Aprobación humana posterior

Propietario «Ya esta bien, continua con el diseño» aprueba los colores y autoriza
el siguiente incremento DEC117. La aprobación es de paleta, no de fase global,
instalaciónAndroid o nuevo diseño. El contenido siguiente conserva evidencia
de entrega previa, cuando todavía estaba EN_REVISION.

**Fecha:** 2026-12-08. **Estado:** EN_REVISION.
Responsable: agente principal UX/UI y QA secuenciales; sin revisión independiente.
Requisitos: RNF05/06, presentación de RF01/04/07/08/10/14/15.

## Autorización y puerta de revisión

Propietario autoriza «primero haz lo de los colores cuando este me avisas para
revisar y luego comienzas con el diseño y de ultimo hacemos a pelusa».
Reenvía referencia negra/violeta. Esto autoriza sustituir la paleta verde
en la implementación actual, no sustituir todavía distribución, navegación,
tipografía, figuras o mascota. La referencia original se conserva íntegra.
Valores elegidos por aproximación visual y ajustados por contraste, no una
extracción pixel-perfect del adjunto.

**Detenerse para revisión humana de colores antes del rediseño.** El siguiente
incremento incluirá tipografía legible con estilo futurista e iconos por
categoría (compras/carrito, transporte/taxi). Al final, mascota inspirada en
Pelusita sin gafas, ojos azules, pelo claro/gris y collar rojo; nombre pendiente.
Nada de eso se implementa en este incremento.

## Archivos y paleta

- `frontend/src/styles.css`: tokens `--fc-*`, Ionic, controles, estados,
  cabecera, navegación y pantalla de privacidad.
- CSS de Movimientos/Planificación/Reportes/Facturas/Asistente: mismos tamaños,
  márgenes, fuentes y geometría; sustitución de colores por tokens.
- `shared/brand.component.ts`: solo relleno violeta, hoja/barras intactas.
- `shared/category-icon.component.ts`: solo colores de fondos/trazos,
  no cambia paths ni categorías. `receipt-preview.component.ts`: solo color de
  leyenda, conservando cambios previos ajenos a este incremento.
- `core/reports.ts`: colores de distribución y vacío; no cambia cálculos.
- `tests/palette.test.mjs`: contraste calculado desde tokens reales y
  comprobaciones de centralización/foco/privacidad/fuente sin cambio.
  `tests/reports.test.mjs`: dos expectativas cromáticas actualizadas;
  validaciones monetarias/seguridad intactas.
- `operations/review-palette.mjs`: lámina local sintética con CSS actual.
  Sin API, sesión, Angular ejecutado, datos del propietario o Android.

| Uso | Valor |
|---|---|
| Fondo | `#0E0D19` |
| Superficie / elevada | `#171525` / `#211C35` |
| Acento de texto | `#C4A7FF` |
| Degradado primario | `#7540C8` → `#5935B0` |
| Texto principal / secundario | `#F5F2FF` / `#BCB4CE` |
| Ingresos / gastos | `#6EE7B7` / `#FDA4AF` |

Conservar ingresos/gastos de colores distintos evita confundir semántica con
acento violeta. No activa la preferencia persistente de tema RF21: esta es una
paleta fija de revisión, no un modo oscuro configurable terminado.

## Verificación real

Rama `feature/f10-receipt-review` conservada con abundante trabajo previo
sin commit: no descartar, mezclar, stagear ni cambiar de base. Separar rama/diff
antes de un futuro commit autorizado. Nodehost22.23.5, ejecución de npm móvil
mediante `node operations/mobile-node.mjs npm ...`, portable existente sin
instalar dependencias ni cambiar configuración global.

| Comando en frontend | Resultado |
|---|---|
| `node operations/mobile-node.mjs npm test` | 182/182 PASS |
| `node operations/mobile-node.mjs npm run lint` | PASS |
| `node operations/mobile-node.mjs npm run typecheck` | PASS |
| `node operations/mobile-node.mjs npm run build` | PASS |
| `node operations/review-palette.mjs` | EN_REVISION, 4 comprobaciones PASS |

- Textos ≥4.5:1 en superficies, iconos, avisos y ambos extremos del degradado;
  foco/bordes de campo ≥3:1 en pares comprobados. No certificación WCAG integral.
- Edge real aislado: sin desborde horizontal a320/390/720px, colores calculados
  y foco por teclado. No usar esas anchuras para afirmar pruebas Android.
- Primer ensayo `fc-palette-og6rdo.json` BLOQUEADA por comprobar
  `:focus-visible` con foco programático sin modalidad teclado. Evidencia
  conservada; corregida prueba usando Tab real por CDP, sin debilitar CSS.
- Segundo ensayo `fc-palette-9u5ZSw.json` PASS, pero lámina omitía fuente base
  aportada por importIonic. Se corrigió solo el encuadre offline para heredar
  `--ion-font-family`, sin cambiar la tipografía de la aplicación.
- Ensayo final:
  [Informe](../design/palette-review/fc-palette-VYQsoh.json),
  [vista local](../design/palette-review/fc-palette-VYQsoh.html),
  [captura390px](../design/palette-review/fc-palette-VYQsoh-390.png).
  Cifras deliberadamente ficticias, botones no conectados a funciones.

## Límites y siguiente acción

Build web generado; **no sincronización Capacitor, APK nuevo ni instalación**.
No servidor, PostgreSQL o Gemini iniciados; no consultas de IA, login, lectura
de cuenta o cambios financieros. API/Gemini permanecen apagados desde DEC115.
No nuevas dependencias, servicios externos, pagos, commits, push o PR.

Revisión humana de colores PENDIENTE. Tipografía/iconos/maquetación/mascota
PENDIENTES de su propia autorización tras revisar. El cierre de fase11 pedido
en conversación no se convierte aquí en certificación global ni aprobación de
fases9/10; el presente incremento solo registra y entrega colores.

Propuesta de commit, solo tras permiso y separación del trabajo previo:
`style(theme): apply reviewed violet palette`.
