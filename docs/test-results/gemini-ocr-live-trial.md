# Gemini OCR — prueba real limitada DEC-128

2026-12-08. Estado EN_REVISION; ensayo real PASS, sin aprobación integral de fase10.
Responsable: agente principal Backend/Seguridad/QA secuenciales, sin revisión independiente.

## Autorización

Después de DEC127, el propietario solicita implementar y responde «si» a
«¿Autorizas una sola lectura, que consumirá cuota de la clave existente?».
Permiso consumible para **una factura sintética**, no imágenes personales,
servidor permanente, más inferencias, cuentas, SQL o APK.
RF12/RF13/HU08/RNF02/03/07/10/RB05/06/07/08.

## Preparación y límites

- Rama feature/f03-violet-design, cambios previos conservados/sin staging.
- Preflight local: clave existente válida para transporte, chatapagado y
  OCRapagado; ningún modelo configurado. Primera comprobación devolvió
  GEMINI_CONFIGURATION_REQUIRED, **sin solicitud externa ni reserva**.
- Se eligió `gemini-3.5-flash-lite`, mismo modelo de ensayos previos del proyecto,
  tras verificar documentación oficial de soporte imagen/StructuredOutputs.
  Modelo configurado exclusivamente en memoria para este ensayo.
- Lectura privada limitada a camposGemini del.env; DB/TLS no cargados ni
  credenciales impresas. Hashantes/después confirma.envsinmodificaciones.
- `npm.cmd run build` PASS. Se usa createGeminiReceiptOcr REAL del backend
  con prepareGeminiReceiptImage/decoderhijo REAL y fetchHTTPS REAL.
- FixturePNG generado en RAM,1000×600/30763bytes, solo
  COMERCIO TIENDA SINTETICA/FECHA2026-12-08/MONEDAUSD/TOTAL20.05.
  Sin fotos del teléfono, productospersonales ni archivosfinancieros reales.
- CuotaOCRexistente `storage/receipt-gemini-budget` reutilizada. Lockexclusivo,
  reserva previa, máximo1llamada en transport y máximo1reserva de esta autorización.
  Nuevos marcadores `storage/receipt-gemini-dec128/attempt.json` y
  `reserved-1.json` exclusivos, **no borrar/rearmar ni repetir automáticamente**.
  Cuotas/marcadores delchat y DEC112/115 intactos.

## Resultado real

[JSON verificable](gemini-ocr-live-dec128-9f018326-3fc9-4b91-842f-bdba4564b9cc.json)

- Una solicitud, HTTP200, proveedor `completed`, resultado **PASS**.
- Coinciden establecimiento, fecha2026-12-08, total20.05 y monedaUSD.
- Categoría permanece null (humana); salida validada y aviso de revisión manual.
- Tokens informados porGoogle: entrada1335/salida60/pensamiento0/total1395.
  Consumo real de cuota confirmado; no se certifica facturación gratuita.
- Inicio19:18:35.343UTC/envío19:18:36.641UTC/fin19:18:43.219UTC.
- `.env` intacto; el ensayo cerró motor/cuota y liberó lock. Imagen en memoria
  retirada; no retención propia de imagen o salida cruda.
- Evidencia no registra clave, mensaje remoto, razonamiento o datos de cuenta.

No reintentos. No servidor iniciado, cambio de modo persistente, SQL,
cuentas/sesiones consultadas, gasto guardado, MichiConsulta activado,
CapSync/Gradle/APKnuevo/install, commit/push/PR.

## Interpretación y siguiente acción

El adaptador puede extraer campos de **esta factura sintética impresa** mediante
Gemini. No prueba letra manuscrita, facturas reales, precisión general, cámara,
recorrido Android→API→Google o registro financiero.
Chat/OCR de la app siguen desactivados por configuración persistente.

Para revisión desde teléfono se necesita autorización nueva: actualizarAPK
con consentimientoGoogle, acordar número de lecturas/imágenes sintéticas,
arranque temporal seguro y luego desactivación. No reutilizar esta autorización.

Fuente pública consultada2026-12-08:
https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite
