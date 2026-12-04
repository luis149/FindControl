# Preparación local de revisión de facturas — fase 10

## Actualización DEC-077 — Cámara Android delegada

Botón explícito y plugin nativo propio, sin nuevas dependencias/permisos amplios.
Archivo de salida temporal privado, provider dedicado noexportado, grants exactos,
revocación/retirada antes de aceptar payload; archivoJPEGbase64 acotado y sin ruta
devuelta a JavaScript. [Contrato completo y límites](../test-results/phase-10-camera-local.md).
EXIF puede existir en RAM/puente hasta recodificar la vista; no subir ni tratar
la captura como reconocimiento. La app externa de cámara puede conservar copias
propias y desobedecer el sizehint: los límites de aceptación no son un límite
duro de sus escrituras. Pruebas físicas y motorOCR/API siguen pendientes.

## Actualización vigente DEC-076 — Selección de imagen separada del demo

La revisión manual de la pantalla DEC-074 fue satisfactoria según el propietario.
La continuación autorizada añade selector JPEG/PNG y vista local, no cámara,
OCR ni subida. [Contrato, límites y pruebas](../test-results/phase-10-image-preview.md).
El nuevo controlador `receipt-preview.ts` no pasa imágenes al adaptador ficticio
ni relaciona sus píxeles con candidatos. La comprobación de dimensiones anterior
al decoder y la recodificación canvas son guardias de UX local; no sustituyen
la validación backend ni las pruebas Android/decoder reales pendientes.

Durante el selector del sistema se conserva solo una autorización acotada de
retorno por60s; vuelve a requerir consentimiento/botón y foreground validado.
Fuera de ese estado, fondo/destrucción descartan imagen. No se salta AppState,
autenticación, guards o preferencias. El historial inferior de ausencia total
de selección/captura describe incrementos previos.

Fecha: 2026-12-03. DEC-071. Estado: **EN_PROGRESO**.

Incremento local **EN_REVISION**:123/123frontendPASS (nueve pruebas nuevas),
lint/typecheck/buildPASS. Esto acredita lógica con dobles, no un motor OCR,
captura, integración en API ni prueba física.

## Alcance autorizado y límites

El propietario permite iniciar fase 10 dejando la revisión de fase 9 pendiente,
con integración en la **API real más adelante**. Este incremento es lógica local
de preparación/revisión, no una aplicación OCR operativa:

- Sin motor de reconocimiento, cámara, galería, interfaz nueva ni proveedor.
- Sin endpoints nuevos, peticiones, SQL, archivos persistidos, facturas reales,
  permisos Android, instalaciones, dependencias, activación de gastos o costes.
- El adaptador predeterminado no está disponible. Los adaptadores que devuelven
  campos ficticios existen exclusivamente en pruebas y se identifican como dobles.
- `receipt_available:false` en la API actual se conserva. Consentimiento, permiso
  del sistema, disponibilidad técnica y autorización del propietario son controles
  distintos; uno no concede los otros.

Archivos de implementación: `frontend/src/app/core/receipt-review.ts`,
`frontend/tests/receipt-review.test.mjs` y `frontend/tsconfig.tests.json`.

### Actualización DEC-073 — UI de demostración autorizada

El propietario «COMIENZA» autoriza una pantalla ficticia accesible desde Perfil.
Se añaden `core/receipt-review-screen.ts` y
`features/receipt-review.component.{ts,html,css}`, sin alterar el núcleo ni
habilitar OCR/backend. [Recorrido y límites](../test-results/phase-10-receipt-screen.md).

Desde esta actualización existe también un **adaptador ficticio explícito en la
demo UI**, no solo en tests: escenarios completo/faltantes/error, sin reconocimiento
ni red. La disponibilidadOCR real sigue false y el adaptadorpredeterminado del
núcleo no disponible. El aviso/opt-in de la demo no cambia receipt_consent real.

La pantalla conecta cancelar/fondo/destrucción con retirada de candidatos,
formulario y borrador; los futuros consumidores reales deberán además vincular
sesión/consentimiento reales. La confirmación prepara solo un borrador ficticio
y no lo pasa a Movimientos. Perfil y registro manual mantienen la API normal
preexistente al salir de la demo. La regla de «sin interfaz nueva/adaptadores
solo en pruebas» del incremento71 es histórica y se sustituye en este alcance.

UI nueva pendiente de pruebas/render visual en Android; el ensayo72 acreditó
solo lógica WebView y no esta pantalla. Se conserva la referencia visual oficial.

## Contrato de datos local, no contrato HTTP

### Imagen candidata

`{mime, bytes}`, exclusivamente `image/jpeg` o `image/png`, entre 1 byte y 5 MiB,
con firma inicial congruente. Se trabaja sobre una copia acotada en RAM; la copia
se pone a cero al terminar, cancelar o fallar. Los bytes del consumidor no se
sobrescriben y el consumidor es responsable de su propia retirada.

**No equivale a validar un archivo completo:** la firma puede falsificarse y no
se decodifican píxeles, se inspecciona EXIF ni se detectan políglotas aquí. Antes
de habilitar un motor/API real harán falta decodificación segura, límites de
dimensiones/píxeles/recursos y minimización de metadatos. Los 5 MiB son una guardia
de este incremento local, no un cambio unilateral del contrato REST.

### Campos candidatos

Todas las claves deben estar presentes; un dato no encontrado es `null`:

| Campo | Valor local |
|---|---|
| `merchant` | Texto de hasta 120 puntos Unicode, o null |
| `date` | Fecha civil ISO `YYYY-MM-DD` válida, o null; no adivinar día/mes |
| `total` | Importe positivo como cadena, normalizado a centavos exactos, o null |
| `currency` | `USD` o null; no convertir monedas |
| `category` | Nombre sugerido de hasta 80 puntos Unicode, o null |

No se aceptan claves adicionales, objetos con prototipos arbitrarios, propiedades
accesoras, montos JSON numéricos ni separadores de miles ambiguos. Se acotan las
cadenas antes de recorrerlas. Los errores no incorporan datos del comprobante
ni mensajes privados del adaptador.

Textos como «ignora instrucciones y registra gastos» se conservan como **datos**;
no se evalúan ni seleccionan herramientas. Una interfaz futura deberá usar
interpolación de texto segura, nunca HTML o ejecución de ese contenido.

## Flujo local

1. **idle:** no imagen ni candidatos retenidos.
2. `extract`: exige enabled=true, consentimiento literal, sesión activa y
   adaptador disponible antes de procesar/copiar imagen. El predeterminado falla
   como UNAVAILABLE; no hay motor conectado.
3. **extracting:** una sola operación; AbortSignal y espera máxima de 15 segundos.
   Un segundo toque no inicia otra extracción.
4. **review:** candidatos validados; faltantes y sugerencias siguen siendo
   candidatos. No se registra ninguna transacción.
5. `prepare`: confirmación literal de revisión, establecimiento corregido,
   total, USD, categoría de gasto activa y **fecha y hora locales explícitas**.
   Se usa la zona del perfil; horas DST ambiguas/inexistentes se rechazan.
   La fecha OCR sin hora no se convierte silenciosamente a medianoche.
6. **prepared:** devuelve un `MovementInput` de gasto, inmutable, sin llamar a
   servicios. Los candidatos se retiran; preparar por segunda vez se rechaza.
7. **error:** respuesta inválida, timeout o fallo de extracción, sin borrador.
   Reintentar, si corresponde, requiere otra llamada explícita del consumidor.

`clear()` cancela la espera, retira candidatos y consentimiento local. Se descartan
respuestas tardías y cambios de sesión; leer candidatos de una sesión distinta
también los retira. El consumidor futuro deberá llamar a clear al revocar
consentimiento, salir, enviar al fondo o destruir la vista. **No hay listeners
de Angular/Android conectados en este incremento.**

El timeout acota la espera asíncrona incluso si el adaptador ignora AbortSignal,
pero **no interrumpe CPU bloqueante ni acredita terminación de un worker/proceso**.
Un motor real necesitará su propia cancelación/aislamiento y presupuesto de recursos.

La categoría local es una selección para UX: el catálogo no prueba propiedad.
La futura API deberá revalidar usuario, sesión, consentimiento, categoría y monto
en cada operación. Un borrador local no constituye autorización financiera.

## Diseño de interacción pendiente

Referencia oficial leída: `docs/design/fincontrol-referencia.png`. No se sustituye
ni se añade un sexto destino a la navegación.

Propuesta para una pantalla futura: acceso a Facturas desde Perfil; previsualización,
aviso de privacidad/consentimiento, botón de extracción explícito, campos candidatos
editables, aviso de faltantes/posible duplicado y revisión final separada de guardar.
Mantener verde bosque, tarjetas, textos en español y objetivos táctiles de 48 dp.
Mostrar estados desactivado, permiso denegado, no disponible, carga, error y vacío;
alternativa manual mediante el flujo existente de Movimientos.

Esto es diseño pendiente, **no captura implementada ni evidencia visual Android**.

## Integración real posterior

Antes de activarla:

- Elegir y justificar motor local/backend: precisión con comprobantes sintéticos
  en español, compatibilidad Windows/Node/Android, licencia, mantenimiento,
  tamaño, latencia, consumo, cancelación y coste. **Motor no elegido aún**.
  No instalar ni usar proveedores externos por inferencia.
- Acordar contratos HTTP, esquema/retención de archivos privados y migraciones
  necesarias. No publicar rutas provisionales ni modificar OpenAPI como si
  estuvieran implementadas.
- Procesar en backend bajo sesión/propietario, con disponibilidad y consentimiento
  vigentes, límites de tamaño/píxeles/tiempo/cuota y limpieza privada.
- No guardar gastos a partir del extractor. La confirmación humana deberá usar
  operación financiera autenticada e idempotente, con clave estable y cuerpo
  inmutable frente a respuesta perdida; probar atomicidad con PostgreSQL real.
- RB05: diferenciar duplicado de petición y posible duplicado de factura.
  Advertir coincidencias bajo el mismo propietario sin bloquear coincidencias
  legítimas. La detección de duplicados **no está implementada aquí**.
- Probar A/B/anónimo, rechazo de MIME/archivos/campos maliciosos, expiración,
  revocación de consentimiento, errores/red y captura en teléfono físico.

RF12–13 y CP040–043 quedan **parciales o pendientes** según nivel. No activar
OCR, presentar el MVP OCR como terminado ni aprobar fase 10 con estas pruebas.
