# Paleta oscura amatista con controles modernos — DEC-119

**Fecha:** 2026-12-08. **Estado:** EN_REVISION.
Agente principal UX/UI/QA secuenciales, sin revisión independiente.
Aprobación humana de esta propuesta PENDIENTE.

## Autorización y alcance

Humano pide «Cambiale a modo obscuro como era en un principio y buscale un
morado bonito que contraste en el caso que el actual se vea feo» y confirma
«ya» fueraPlan. Se cambia **solo la paleta**, conservando botones píldora,
campos rellenos, tipografía, geometría y selector propio de DEC118.
No se vuelve a los controles antiguos ni se incorpora la mascota.

La propuesta clara anterior queda como historial, no aprobada por inferencia.
Esto no implementa selector de temas/preferencia persistente RF21: es una
paleta fija oscura autorizada para revisión.

## Cambios

- `frontend/src/styles.css`: tokens oscuros e IonicRGB sincronizados,
  color-schemedark; se sustituye el brillo lavanda claro de ion-content por
  halo amatista tenue. Panel/backdrop/sombras adaptados sin cambiar dimensiones.
- `shared/category-icon.component.ts`: solo colores de iluminación de los
  tiles, ahora por tokens; mismo SVG, tamaño, forma y categoría.
- `tests/palette.test.mjs`: contraste sobre tokens nuevos y guardia explícita
  de geometría: píldoras999px, disparador56px/radio18px, panel32px/blur6px.
- `operations/review-live-design.mjs`: evidencia en directorio nuevo y dos
  comprobaciones adicionales de tema/fondo y superficie/texto del selector.
- **Sin cambios** en ChoiceComponent, opciones, modelos, bindings,
  validaciones, formulariosHTML, navegación, finanzas o backend.

| Uso | Valor |
|---|---|
| Fondo negro azulado | `#0C0F19` |
| Tarjetas | `#171B2B` |
| Campos elevados | `#23283D` |
| Acento lavanda | `#C4B5FD` |
| Amatista de acciones | `#7C3AED` → `#5B21B6` |
| Texto / secundario | `#F3F4FF` / `#B7BDD3` |
| Ingresos / gastos | `#6EE7B7` / `#FDA4AF` |

## Comandos y resultados

Con portableNode24 existente, sin dependencias o instalaciones nuevas:

| Comando en frontend | Resultado |
|---|---|
| `node operations/mobile-node.mjs npm test` | **189/189 PASS** |
| `node operations/mobile-node.mjs npm run lint` | PASS |
| `node operations/mobile-node.mjs npm run typecheck` | PASS |
| `node operations/mobile-node.mjs npm run build` | PASS,8.766s,initial550.67kB |
| `node operations/mobile-node.mjs npm run build -- --configuration design-review` | PASS |
| `node operations/review-live-design.mjs` | **29checksPASS**, EN_REVISION |
| `git diff --check` | PASS, avisos CRLF existentes |

- Textos/acento/semántica en superficies, avisos, categorías y ambos extremos
  del degradado con texto blanco ≥4.5:1; foco/borde de campo ≥3:1 en pares
  comprobados. No certificaciónWCAG integral ni Android/TalkBack.
- Mantiene27checksDEC118: responsive320/390/768, zoom200%, required/ngModel,
  labels, teclado, cancelación, foco, disabled y cierre al destruir/fondo.
- Dos checks nuevos: color-schemedark y fondo calculado correctos;
  selector modal con superficie oscura y texto claro.
- Pruebas en Angularreal con ChoiceComponentreal, datos ficticios.
  No es prueba de cuenta o API. Servidor efímero de assets cerrado al acabar.
- Buildreview separado de www y del APK como en DEC118.

## Evidencia para revisión humana

- [Informe29checks](../design/dark-amethyst-review/fc-amethyst-clV0CG.json).
- [Inicio](../design/dark-amethyst-review/fc-amethyst-clV0CG-home.png).
- [Formulario](../design/dark-amethyst-review/fc-amethyst-clV0CG-form.png).
- [Registro de ejemplo](../design/dark-amethyst-review/fc-amethyst-clV0CG-signup.png).
- [Selector abierto](../design/dark-amethyst-review/fc-amethyst-clV0CG-selector.png).
- [Resumen Inicio/selector](../design/dark-amethyst-review/fc-amethyst-clV0CG-overview.png):
  composición de dos capturas, sin modificar su contenido.

El agente revisó las capturas; no sustituye revisión independiente ni aceptación
humana. Demostradores de Inicio/registro son ejemplos visuales, no la cuenta
habitual. Selector y FormsModule sí se ejecutan en Angular real.

## Límites y siguiente acción

Esperar revisión humana de colores oscuros con controles modernos antes de
mascota o actualización Android. Pelusita pendiente, sin nombre decidido.

Rama feature/f03-violet-design, cambios previos preservados; sin staging,
commit/push/PR. Sin CapSync/Gradle/APK/install, API/SQL/Gemini o cuotas nuevas.
El teléfono conserva el APK previo. OCRmanuscrito/auditoría siguen aplazados.
Propuesta de commit tras permiso y separación:
`style(theme): pair modern controls with dark amethyst palette`.
