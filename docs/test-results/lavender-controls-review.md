# Revisión de Inicio, formularios y selectores — DEC-118

**Fecha:** 2026-12-08. **Estado:** EN_REVISION.
Responsable: agente principal UX/UI/Mobile/QA secuenciales. No revisión
independiente; aprobación humana de esta nueva propuesta PENDIENTE.

## Corrección de dirección autorizada

Propietario rechaza explícitamente Inicio, botones, formularios y combinación
oscura del incremento DEC117: quiere una app más viva/llamativa y cercana a la
referencia ilustrada. Después de proponer base lavanda clara, solicita en Build:
«Pero cambia tambien los botones, los registros, cuando sale un select que no
salga esa pantalla anticuada fea si no que una pepa».

Esto autoriza revisar la dirección anterior, sin borrar su evidencia ni
convertir el rechazo en aprobación. La aprobación cromática histórica DEC116
se conserva como historia, **no obliga a mantener la paleta posteriormente
rechazada**. Se presenta otra propuesta para revisión antes de mascota/APK.

## Cambios

- `frontend/src/styles.css`: base lavanda `#F4F0FC`, superficies blancas,
  texto oscuro `#211336`, acento `#6336A5` y primario degradado morado. Mantiene
  ingresos/gastos distinguibles, tokens semánticos, foco visible y contraste.
  Botones tipo píldora sin contorno pesado, campos rellenos suaves y borde
  inferior, sombras más ligeras. Registro/login/recuperación heredan el estilo,
  sin alterar sus reglas, longitud de contraseña ni atributos de seguridad.
- Inicio: no repite un encabezado visible «Inicio» antes del saludo; conserva
  h1 accesible. Saldo protagonista, accesos visuales y consulta de mes después
  de saldo/accesos. Sin ocultar indicaciones sobre saldo histórico o metas.
  No números ni datos ficticios en la app habitual.
- Movimientos: editor con cabecera visual e importe destacado. Sin cambio de
  clave idempotente, confirmaciones, validaciones o comportamiento financiero.
- Iconos conservados, con fondos claros y sombras menos duras. Sin Pelusita.

## Selector propio, no pantalla nativa de select

- Nuevo `core/choice.ts`: etiquetas/opciones derivadas de los mismos datos,
  claves UUID y opción vacía preservadas, sin cambiar datos originales.
- Nuevo `shared/choice.component.ts`: ControlValueAccessor de Angular,
  disparador de56px y panel `<dialog>` modal con fondo difuminado y opciones
  en lista. Cierre explícito/Escape/fondo sin cambiar valor.
- Reemplaza **12 selectores** de Movimientos/Categorías, Planificación, Reportes,
  demoFacturas y revisiónOCR. Los nombres, filtros, identificadores y valores
  enviados a servicios se mantienen; texto se interpola, nunca innerHTML.
- El `controlId` se aplica al botón real para conservar `label for`.
  Se conserva required de Angular y vacío significativo para filtros/general.
- Flechas/Home/End mueven foco, no valor; Enter/Espacio confirman; misma opción
  no dispara ngModelChange duplicado. Opciones deshabilitadas no seleccionables.
- Respeta disabled de Forms y fieldset, cierra al bloquearse, ir al fondo o
  destruirse. Devuelve foco al disparador cuando procede; no devuelve foco
  privado al ir al fondo/destruirse. Sin portal huérfano ni almacenamiento.
- Usa capacidades estándar del WebView, sin dependencia nueva. Si showModal
  falta, informa de WebView incompatible, no vuelve silenciosamente al selector
  nativo. Validación en Android real todavía PENDIENTE.
- Fechas/horas, cámara y destinos para compartir conservan sus selectores
  nativos: no se han sustituido por calendarios o gestores propios.

## Pruebas y evidencia

| Comando en frontend | Resultado |
|---|---|
| `node operations/mobile-node.mjs npm test` | **188/188 PASS** |
| `node operations/mobile-node.mjs npm run lint` | PASS |
| `node operations/mobile-node.mjs npm run typecheck` | PASS, sin aviso de import no usado al final |
| `node operations/mobile-node.mjs npm run build` | PASS,13.153s,initial550.47kB |
| `node operations/mobile-node.mjs npm run build -- --configuration design-review` | PASS |
| `node operations/review-live-design.mjs` | **27checksPASS**, EN_REVISION |
| `git diff --check` | PASS, avisos CRLF previos |

Contraste calculado de tokens mantenido, no certificaciónWCAG integral.
Tres pruebas nuevas de selector cubren valores/Unicode/vacíos, navegación y
guardias de integración. Las comprobaciones estáticas existentes de labels
reconocen id de inputs o controlId del nuevo control; se añade comprobación del
binding `[id]="controlId()"` y prueba en navegador de label.control real.

### Angular real aislado, no cuenta ni backend

Nueva configuración build `design-review` en angular.json:
`src/review/{main.ts,index.html}`, `tsconfig.review.json`, salida
`frontend/.tools/design-review`, **separada de www/APK**. Demostrador sintético
con FormsModule y **ChoiceComponent real**, no duplicación HTML del selector.
Inicio y registro son demostraciones visuales con datos/copias de ejemplo, no
pantallas autenticadas ni una prueba del servidor de autenticación.

Runner `operations/review-live-design.mjs` usa Edge con perfil temporal propio
y servidor efímero de assets en loopback/puerto aleatorio. Solo GET de
html/js/css dentro del build; sin proxy/lectura.env/escritura/serviciofinanciero.
CSP connect-srcnone y sin cuentas. **Servidor de assets cerrado** al finalizar.

- Inicio/formulario/registro a320/390/768px y zoom200%a768px sin desborde.
- Selector modal real, labels conectados, required/NgModel, teclado sin submit,
  foco restaurado, opción deshabilitada, cancelar fuera/Escape y mismo valor.
- Cambio a fondo/fieldsetdisabled/destrucción retiran diálogo sin mutaciones.
- 17JS del build habitual comprobados sin `__designReview`/`demo-category`;
  el entry de prueba no está incluido en la aplicación.
- Evidencia final [27checks](../design/lavender-review/fc-lavender-dgaZRy.json).
- [Inicio](../design/lavender-review/fc-lavender-dgaZRy-home.png),
  [formulario](../design/lavender-review/fc-lavender-dgaZRy-form.png),
  [registro de ejemplo](../design/lavender-review/fc-lavender-dgaZRy-signup.png),
  [selector abierto](../design/lavender-review/fc-lavender-dgaZRy-selector.png).
- [Lámina formulario/selector](../design/lavender-review/fc-lavender-dgaZRy-controls.png):
  composición de dos capturas sin modificar su contenido.

### Fallos encontrados y conservados

- Primeras unitarias:185/188PASS, tres comprobaciones estáticas esperaban
  imports/ids exactos de controles anteriores. Actualizadas para CVA/labelsin
  retirar comprobaciones de privacidad, validación o lógica.
- AvisoNG8113 por importUiIcon no usado en ChoiceComponent: retirado.
- Navegador `fc-lavender-cEzBCY` y `fzXcYw`: Enter de CDP no confirmaba la opción.
  Se implementó manejo explícito Enter/Espacio con preventDefault en listbox,
  sin depender del click implícito del botón.
- `fc-lavender-UOelVp`: confirmó opción, pero foco terminaba en body. Añadida
  restauración explícita al botón conectado/habilitado, excepto salida/fondo.
- `5Pnl39` pasó, luego se corrigió selección visual múltiple de tabs del
  **demostrador** (varios destinos de ejemplo compartían pantalla) y se agregaron
  pruebas de misma opción/opción deshabilitada/backdrop. No era fallo de la
  navegación real de ShellPage. `o7OPud`25checksPASS; finaldgaZRy27checksPASS.
- No se borró ni sobrescribió evidencia previa; los informes preservan fallos.

## Límites y siguiente paso

Rama `feature/f03-violet-design`, cambios previos conservados; sin staging,
commit, push o PR. Propuesta posterior al permiso y separación:
`feat(ui): modernize forms with accessible choice panels`.

No API/BD/Gemini iniciados, sin consultas de IA, cuentas privadas, migraciones,
nuevas dependencias, syncCapacitor, APK, instalación ni cambios del teléfono.
No certifica Android/TalkBack ni el flujo completo autenticado de todos los
formularios: prueba de control real y presentación local solamente.

**Esperar revisión humana de Inicio/formulario/selector.** No incorporar
Pelusita hasta acordar esta dirección. Auditoría y OCRmanuscrito siguen aplazados.
