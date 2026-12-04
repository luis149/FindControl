# Fase 10 — Selección y vista previa local de imágenes

- Fecha: 2026-12-03, hora local. DEC-076. Estado: **EN_REVISION**.
- Autorización: propietario «Bueno comienza con el resto», después de confirmar
  «Si, todo esta bien» sobre la revisión manual de la pantalla del APK principal.
- Responsable: agente principal, Mobile/QA/Seguridad secuenciales, sin revisión
  independiente. RF12 parcial, RF13 preservado; RNF02/06/07/09, RB05/07.
- Fase 10 EN_PROGRESO, fase 9 EN_REVISION. No se aprueba ninguna fase por inferencia.

## Revisión humana anterior

El propietario informa instalación, login y revisión satisfactoria de la pantalla
de campos ficticios del APK principal DEC-074. Se registra como **revisión manual
positiva declarada**, no como captura automatizada ni prueba de OCR/API real.
No repetir el ensayo físico del núcleo DEC-072 ni los ensayos de fase 9.

## Alcance del nuevo incremento

- Sección independiente de imagen dentro de Perfil → Facturas. Los campos de
  demostración siguen explícitamente separados: **no proceden de esa imagen**.
- Selector de archivos del sistema mediante `input type=file`, un JPEG/PNG.
  Sin nueva dependencia, plugin, permiso amplio de almacenamiento o cámara.
  Inspeccionado `BridgeWebChromeClient.java` de Capacitor9 instalado: el camino
  sin capture abre selector, no lanza cámara. No se edita código de dependencias.
- Opt-in explícito para abrir selector. Al volver, un segundo consentimiento y
  botón **Previsualizar** antes de leer bytes. No extracción automática.
- Tamaño1–5MiB, firma/cabecera JPEG/PNG, dimensiones positivas hasta6000px/lado
  y12MP antes de invocar decoder; vuelve a comprobar dimensiones decodificadas.
- Decodificación con `createImageBitmap`, vista reducida hasta2048px/lado,
  fondo blanco y recodificaciónJPEG mediante canvas nuevo. No se copian nombre,
  EXIF o localización a la imagen recodificada. El original elegido no se borra.
- URLblob temporal; se revoca al cancelar/reemplazar/fondo/destruir. Buffer de
  lectura puesto a cero, bitmap cerrado y canvas vaciado. No garantiza borrado
  seguro de copias internas del navegador/sistema.
- Límite de espera15s para decodificación asíncrona y60s para selector/selección
  pendiente. Un timeout no interrumpe CPU síncrona del decoder del navegador;
  si termina tarde se cierra/descarta, no restaura la vista.
- El selector externo produce eventos de pausa: solo durante **choosing**, cuando
  todavía no se retiene imagen ni hay bytes leídos, se conserva el permiso para
  recibir una selección hasta60s. Se retira consentimiento. No leer al regresar
  hasta foreground validado por AppState y nueva acción humana. En otros estados,
  fondo retira File/buffer/URL. No se modifica la pantalla de privacidad,
  revalidación de sesión, guards ni listeners globales.
- Sin red/subida/API de facturas, motorOCR, preferencias reales, SQL, archivos
  persistidos por este módulo, permisos concedidos, ADB, buildAPK o instalación.
  El selector puede ofrecer proveedores externos: UI pide imagen local sintética.
  No se puede afirmar que un proveedor del sistema nunca descargue una imagen.
- Cámara diferida: necesita gestión acotada de archivos temporales, cancelación
  y permisos/grants. No se presenta la selección de archivos como cámara terminada.

## Archivos y pruebas

- `frontend/src/app/core/receipt-preview.ts`: dimensiones y controlador RAM con
  opt-in, estados, cancelación, timeout y descarte de respuestas tardías.
- `frontend/src/app/core/receipt-preview-browser.ts`: FileReader abortable,
  decoder del navegador, recodificación canvas y URLs temporales.
- `frontend/src/app/features/receipt-preview.component.ts`: selector/vista/
  accesibilidad/limpieza de input y lifecycle.
- Integración en `receipt-review.component.ts/.html`, preservando cinco pestañas
  e identidad visual oficial, ya leída. Cancelación global también retira imagen.
- `frontend/tests/receipt-preview.test.mjs`: cabeceras/límites, consentimiento,
  espera de foreground, cancelación/fondo/destrucción, timeout, resultado tardío,
  decoder/canvas/URL con **APIs DOM dobles explícitas**, estructura/seguridad.
- `frontend/tests/receipt-review-screen.test.mjs`: comprueba importación del nuevo
  componente y mantiene prohibición de red/almacenamiento/OCR en el demo.
  Se conserva la prueba original; se actualiza la integración autorizada.

Comandos desde frontend:

1. `node operations/mobile-node.mjs npm test`
2. `node operations/mobile-node.mjs npm run lint`
3. `node operations/mobile-node.mjs npm run typecheck`
4. `node operations/mobile-node.mjs npm run build`

Resultado final del job `sh_23ede214f001r1MGt8j4r2Y6lG`:

| Validación | Resultado |
|---|---|
| Pruebas frontend | **143/143 PASS**, 0 fallos/omitidas, 5.206s; siete casos nuevos |
| ESLint | **PASS**, sin suprimir reglas |
| Typecheck Angular | **PASS** |
| Build Angular | **PASS**, 55.696s; Shell lazy138.14kB |
| `git diff --check` | **PASS** |
| Guardia repositorio | 633 candidatos, 0 hallazgos dentro de su alcance limitado |

Job final terminado, no trabajo de validación pendiente en segundo plano.
El job de API temporal DEC-075 es independiente y conserva su límite de2h.
No `cap:sync`, Gradle ni APK nuevo: el APK instalado por el propietario sigue
siendo DEC-074. Pruebas DOM con dobles **no equivalen a decoder real, selector
Android ni prueba visual de la nueva sección**.

## Pendientes y riesgos

- Validar selector/cancelación/pausa/retorno/limpieza en Android físico con
  JPEG/PNG sintéticos y rechazados, luego comparar captura con referencia.
- Validar decodificación real, formatos malformados, EXIF/orientación, consumo de
  memoria/tiempo en teléfono y accesibilidad. Decodificador del sistema no es una
  certificación de seguridad de archivos; el futuro backend valida de nuevo.
- Cámara, motorOCR local/backend justificado, consentimiento real, duplicados,
  endpoints autenticados/idempotentes y SQL financiero permanecen pendientes.
- Propuesta de commit (sin permiso todavía):
  `feat(receipts): add bounded local image preview without OCR`.
