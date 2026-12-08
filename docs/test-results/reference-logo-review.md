# Inicio según referencia y logo F del propietario — DEC-120

**Fecha:** 2026-12-08. **Estado:** EN_REVISION.
Responsable: agente principal UX/UI/Mobile/QA secuenciales, sin revisión
independiente. Revisión humana del resultado PENDIENTE.

## Autorización y referencia

Propietario entrega nueva referencia visual oscura/violeta con tarjeta de saldo
ondulada, cartera ilustrada, accesos con volumen, métricas y gráfico circular.
Pide «Hazmelo así pero ya te paso el logo» y después entrega el archivo
`Cuatro logos modernos de FinControl.png`.

El archivo recibido contiene **un logo F violeta/turquesa**, aunque su nombre
mencione cuatro. Se utiliza ese logo, no se inventan variantes ni se adopta
la hoja/barras visible en el nuevo adjunto en lugar del archivo entregado.
La nueva instrucción autoriza esta dirección visual e identidad en la interfaz;
se conserva la referencia original del repositorio como historia, sin borrarla.
No es aprobación del resultado ni autorización de APK/publicación.

## Implementación real

- `shared/brand.component.ts`: logo F local y nombre FinControl/lema en texto
  accesible. Misma marca en cabecera, acceso y pantallas que usan BrandComponent.
- `src/assets/brand/fincontrol-mark.webp`: copia optimizada proporcional
  de256×249px,8820bytes. PNG original intacto, sin envío a servicios externos.
  Generado con Sharp ya instalado, sin dependencia nueva ni instalación.
  SHA256original:
  `c822e3cf0ac31f46b68a37d04245eaeb0edbe8a752fe0c9cf1417230352cb971`.
  SHA256WebP:
  `12dcb9b62bd4e777ef8cdc8f5f269338f031b2fa11e104805ca90b2fc2ae114e`.
- `src/assets/illustrations/wallet.svg`: ilustración vectorial propia de cartera
  y monedas con degradados/sombras; decorativa, local, sin scripts ni recursos
  remotos. No es un modelo3D ni una imagen generada por un proveedor.
- Cabecera Inicio: marca, campana y acceso a Perfil con SVG local.
  Sin fotografía de persona inventada. Ambos botones reutilizan Perfil;
  no nuevas capacidades de cuenta/avisos.
- `reporting.component.*`: saludo y fecha actual según zona del perfil,
  tarjeta de saldo con ondas y cartera, accesos en tiles con relieve,
  métricas con fondos semánticos y gráfico con categoría líder al centro.
  Se mantiene el saldo **oculto por defecto** y su control de mostrar/ocultar.
- El importe sigue siendo saldo general histórico de API, no una cifra del
  adjunto ni saldo bancario. La aclaración sobre histórico/metas se conserva
  debajo de la tarjeta; no se introduce saldo inicial o tarjetas bancarias.
- Consulta de mes en un bloque desplegable accesible «Periodo del resumen»,
  mostrando el mes incluso cerrado. Conserva formulario, label y actualización.
  Neto del periodo después del gráfico; no se elimina información.
- Registrar lleva a Movimientos, donde continúa el registro manual existente;
  no crea un movimiento ni abre una mutación financiera por tocar el tile.
- Categoría líder usa BigInt sobre importes ya validados, sin mutar/ordenar
  datos originales. Porcentajes eliminan ceros decimales solo en presentación,
  sin recalcular valores ni usar floats para dinero.
- `styles.css`: superficies violetas con relieve y navegación coherente.
  Controles modernos de DEC118 y lógica de ChoiceComponent intactos.
- Sin etiqueta ficticia de IA activa/«Nuevo», mascota o nuevas funciones
  tomadas de la maqueta. Gemini sigue apagado.

## Build y aislamiento

`angular.json` copia assets públicos en build habitual y build de revisión,
ignorandoMarkdown. `www/assets` contiene solo logoWebP y carteraSVG; hashes
de ambos coinciden con fuentes. No cambio de launcher Android en este paso.

La revisión ahora renderiza **ReportingComponent real** además de
ChoiceComponent real. Solo `src/review/main.ts` proporciona dobles RAM de
AuthService/ReportsService/LedgerService y datos ficticios. No crea cuentas,
no autentica contra API y no prueba PostgreSQL. El entry independiente sigue
fuera del build habitual; comprobados17JS sin `__designReview`,
`review-profile@example.test` ni `demo-category`.

Runner `operations/review-live-design.mjs`: servidor efímero de assets en
loopback con GET limitado al build, ahora admiteWebP/SVG locales; sin proxy.
CSPconnectnone, navegador con perfil aislado, servidor de assets cerrado al final.
Inicio a390×1200px; formulario/registro a390×1000px. No son capturas Android.

Los runners históricos de láminas HTML se adaptan al logo por
`operations/review-brand.mjs` (imagen pública inline, sin red), para no seguir
exigiendo el SVG de hoja anterior. No se presentan esas láminas como evidencia
de Reporting real; el runner actual es review-live-design.

## Pruebas ejecutadas

| Comando en frontend | Resultado |
|---|---|
| `node operations/mobile-node.mjs npm test` | **192/192 PASS** |
| `node operations/mobile-node.mjs npm run lint` | PASS |
| `node operations/mobile-node.mjs npm run typecheck` | PASS |
| `node operations/mobile-node.mjs npm run build` | PASS,13.785s,initial551.39kB |
| `node operations/mobile-node.mjs npm run build -- --configuration design-review` | PASS |
| `node operations/review-live-design.mjs` | **35checksPASS**, EN_REVISION |
| `git diff --check` | PASS, avisos CRLF existentes |

- Hereda29checks de controles/tema:320/390/768px, zoom200%, required/ngModel,
  labels, teclado, foco, cancelación, disabled y retirada de diálogos.
- Seis adicionales: recursos gráficos decodificados, Reporting real con saldo
  oculto, mostrar saldo ficticio, categoría líder, limpieza al fondo y
  restauración con saldo nuevamente oculto. No peticiones financieras reales.
- Nuevas unitarias: fecha según zona cerca de cambio de día, líder exacto con
  importes mayores que Number seguro, presentación de porcentajes, hash/marca
  local y separación de fixtures. Contraste de texto se comprueba también
  sobre extremos de degradados de tarjetas y métricas.
- Primer lint encontró3asyncsinawait en los dobles de revisión; corregidos con
  Promise.resolve, sin deshabilitar regla. Unitarias iniciales190PASS;
  finales192PASS. Primer navegadorT6r3OC33checksPASS, conservado; finalh6DDUw35.
- Logo original vuelto a hashear: intacto. Recursoswww idénticos a fuentes;
  fixtures de revisión excluidos del build habitual.

## Capturas y revisión

- [Inicio real con datos ficticios](../design/reference-logo-review/fc-reference-h6DDUw-home.png).
- [Formulario](../design/reference-logo-review/fc-reference-h6DDUw-form.png).
- [Registro de ejemplo](../design/reference-logo-review/fc-reference-h6DDUw-signup.png).
- [Selector moderno](../design/reference-logo-review/fc-reference-h6DDUw-selector.png).
- [Informe35checks](../design/reference-logo-review/fc-reference-h6DDUw.json).

Agente revisó las capturas; no revisión independiente, comparación Android
física o certificaciónWCAG/TalkBack. Inicio usa el componente real con respuestas
de servidor DOBLES; registro sigue siendo demostrador visual, no flujoauth.
Las cifras y el nombreAlex solo están en fixtures, nunca en la aplicación real.

**Siguiente:** revisión humana de la nueva referencia aplicada y logo.
Pelusita continúa para el último paso. No syncCapacitor/Gradle/APK/install,
launcher nuevo, API/SQL/Gemini, cuotas, commit/push/PR o publicación.
Rama feature/f03-violet-design con trabajo previo conservado.
Propuesta tras permiso y separación:
`feat(ui): apply approved reference and supplied FinControl logo`.
