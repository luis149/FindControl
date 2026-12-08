# Fase 10 — Evaluación inicial de OCR local

Fecha: 2026-12-04. DEC-089. Estado: **EN_REVISION** de la propuesta.
Responsable: agente principal Arquitectura/IA-OCR/Seguridad/QA secuenciales,
sin revisión independiente. RF12/13 parciales, RNF01/02/03/07/09/10, RB05/06/07.
Fase10 **EN_PROGRESO**; no aprobación integral ni motor activo.

## Autorización y estado real

- Tras bajar resolución, humano informa «Vista local cargada» y responde «si»
  a confirmar imagen visible y retirada. Se registra aceptación manual de ese
  recorrido cámara/preview/cancelación, no test automatizado nuevo ni garantía
  de todas las cámaras, orientaciones, permisos, fondo o resoluciones.
- El rechazo anterior comunicado fue por dimensiones: más de12MP o6000px/lado.
  No hay dimensiones medidas de aquella foto. Resolución exacta nueva no registrada.
- Alta resolución sigue pendiente de mejora; no elevar límites unilateralmente.
- «hazlo» responde a evaluar implementación OCR después de esa prueba.
  Esta entrega evalúa opciones; no interpreta eso como aprobar una dependencia
  aún no elegida, descargas de modelos, proveedor externo o activación.
- Inspección local: Node22.23.5; tesseract no encontrado en PATH,
  tesseract.js ausente en node_modules de backend y frontend. No demuestra
  ausencia de software instalado fuera del PATH.
- Backend no tiene módulo OCR; la API no ha concretado rutas de facturas.
  receipt_available sigue false. `ReceiptReviewFlow` es preparación local
  con adaptador no disponible, y pantalla actual usa campos ficticios.

## Comparación

| Alternativa | Ventajas | Coste/límite | Resultado |
|---|---|---|---|
| Tesseract.js en backend local | Node/TypeScript, WASM, sin instalar CLI global, procesamiento en PC | CPU/RAM/modelos locales; precisión por medir, no comprende estructura financiera por sí solo | **Recomendada para ensayo**, pendiente aprobación |
| Tesseract CLI local | Motor local en proceso separado | Ejecutable no encontrado; requiere instalación adicional y operación Windows | No elegir ahora |
| OCR dentro de Android | Puede evitar subir imagen a PC | Cambio de arquitectura respecto a OCRbackend, dependencias/recursos nativos y pruebas por dispositivo | Requerir decisión aparte |
| API OCR/visión externa | Posible extracción estructurada | Privacidad, credenciales, conectividad, cuotas/coste, consentimiento a proveedor | No autorizada ni contactada con datos |

## Dependencias candidatas verificadas, aún no instaladas

- **tesseract.js7.0.0**, versión del registro npm consultado. LicenciaApache-2.0.
  Documentaciónv7 indica Node>=16, compatible documentalmente con Node22;
  no se probó ejecución en este equipo. Incluye tiposTS/workerNode.
  Mantenimiento visible en versiones y repositorio oficial; no equivale a auditoría.
  Tiene postinstall opencollective: preparación propuesta con `--ignore-scripts`,
  versiones directas exactas/lockfile y revisión de transitivas.
- **sharp0.35.6**, registro y documentación consultados: Node>=20.9,
  binarios precompilados Windowsx64. WrapperApache-2.0; revisar licencias y
  avisos de libvips y bibliotecas incluidas, no declarar todo el árbol Apache.
  Necesita dependencias opcionales de plataforma. No compilar ni instalar
  herramientas globales si faltan binarios: detener y reportar.
- Datos de idioma **spa/eng**: seleccionar revisión concreta, origen oficial,
  tamaño y SHA256 antes de descargar. tessdata_fast consultado declaraApache-2.0.
  No fijar hash/versiones de modelos que no se han descargado/verificado.
- No hay tarifa por reconocimiento local de estas bibliotecas; sí consumo de
  disco, CPU/RAM, electricidad y descarga inicial. No prometer consumo medido.
  Sin benchmark ni auditoría de dependencias de esta combinación todavía.

## Riesgo importante: descarga automática

Tesseract.js puede descargar datos de idioma desde CDN si no se configura
langPath. El ejemplo del README reconoce una URL; **no se debe copiar ese
patrón para aceptar URLs del usuario**.

Propuesta: worker/core/modelos empaquetados o preparados previamente en rutas
locales controladas y verificadas; reconocimiento solo con bytes de imagen
validados. Sin fetch de imágenes, rutas arbitrarias, CDN en tiempo de uso,
logs de texto OCR, EXIF, cuentas o contenido del comprobante.
El ensayo deberá comprobar la ejecución sin red después de preparar recursos.
Un worker local por sí solo no constituye un sandbox de seguridad.

## Primer incremento propuesto: ensayo aislado, no API financiera

1. Tras aprobación explícita, añadir versiones exactas al **backend**, lockfile
   y avisos de licencia; instalar localmente sin scripts/globales y auditar.
2. Preparar modelos de idioma locales con manifiesto/origen/hash/tamaño.
   Usar solo recibos sintéticos nuevos; no el comprobante personal compartido.
3. Validar JPEG/PNG, firma, dimensiones,5MiB/12MP/6000lado actuales **antes de
   decodificar**. Revalidar en servidor, no confiar en vista previa/cliente.
   Sharp debe rechazar formato real distinto, animaciones/múltiples páginas,
   archivos corruptos y exceso de píxeles; aplicar orientación controlada,
   reducir sin ampliar y quitar metadatos antes de OCR.
4. Separar procesamiento de API principal; una extracción a la vez, entrada/
   salida acotadas, timeout y terminación real del proceso/worker al cancelar,
   sin reintento automático. Medir latencia/RSS y decidir presupuesto de memoria.
   Timeout o resourceLimits de V8 no prueban límite duro de toda memoria nativa.
5. Extraer texto **real** y después candidatos conservadores: establecimiento,
   fecha, totalUSD. Ambiguos/ausentes→null, no inventar ni aceptar subtotal/
   cambio/saldo como total; dinero exacto, fechas civiles válidas.
   Categoría inicialmente selección humana, no clasificación ficticia.
6. Comprobantes de transferencia no se convierten automáticamente en gastos;
   textoOCR es dato no confiable, no instrucciones ni autorización financiera.
7. Informe reproducible con resultados de corpus sintético, memoria/tiempo y
   fallos; no anunciar OCR disponible por pruebas con dobles.

## Integración posterior, sujeta a contrato/revisión

- Concretar endpoint autenticado de extracción sin cambiar API unilateralmente,
  esquemas/OpenAPI/límites/errores y consentimiento específico para enviar
  imagen a la API de la PC. El consentimiento actual de vista local dice
  explícitamente que no sube imágenes: **no reutilizarlo como permiso de envío**.
- Minimizar imagen normalizada, no devolver texto crudo, PII/QR/EXIF ni guardar
  original por defecto. Cualquier retención/tabla nueva requiere decisión y
  migración autorizada. No desactivar receipt_available:false hasta validación
  real y autorización de activación.
- Formulario con candidatos revisables y camposfaltantes; ninguna extracción
  crea movimiento. Registrar gasto solo con confirmación explícita, categoría
  válida y sesión; contrato de duplicados/idempotencia y pruebasA/B/anónimo
  requeridos antes de esa entrega.
- Cancelación/fondo/logout/timeouts deben invalidar resultados tardíos.
- Evaluar calidad de imagen destinada a OCR por separado: el preview actual
  normaliza a2048px/lado; puede perder texto fino. No prometer precisión
  suficiente ni alta resolución hasta medir, sin abrir límites indiscriminadamente.

## Fuentes oficiales consultadas

- https://registry.npmjs.org/tesseract.js/latest
- https://github.com/naptha/tesseract.js/blob/master/README.md
- https://github.com/naptha/tesseract.js/blob/master/docs/local-installation.md
- https://github.com/naptha/tesseract.js/blob/master/src/worker/node/defaultOptions.js
- https://registry.npmjs.org/sharp/latest
- https://sharp.pixelplumbing.com/install/
- https://github.com/tesseract-ocr/tessdata_fast/blob/main/LICENSE

Solo lectura de documentación/metadatos públicos; sin enviar imágenes/datos
personales, instalar paquetes, ejecutar código remoto, contactar OCR de pago,
operar cuenta/BD/API/Android o realizar nuevos commit/push.

Validación documental: git diff--checkPASS, guardia663candidatos/0hallazgos
(alcance limitado),6/6pruebas de guardiarepositorioPASS. No benchmarkOCR,
build o prueba de extracción real ejecutados en esta evaluación.

## Aprobación pendiente

Solicitar permiso para instalar **solo localmente en backend** Tesseract.js y
Sharp con versiones exactas, preparar modelosspa/eng y ejecutar un ensayo
con datos sintéticos. Esa aprobación no publicaría nada ni activaría OCR en
el APK habitual. API, interfaz real y confirmación financiera siguen como
incrementos posteriores con sus pruebas y autorizaciones.
