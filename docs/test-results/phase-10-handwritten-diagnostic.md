# Fase 10 — Comparación de OCR y parser con foto manuscrita autorizada

DEC-105, 2026-12-07. Diagnóstico EN_REVISION; reconocimiento de esta foto
BLOQUEADO, fase10 EN_PROGRESO/fase9 EN_REVISION. Responsable agente principal
IA/OCR/QA secuenciales, sin revisor independiente ni aprobación de fase.
RF12/RF13 parciales, HU08, RNF02/06/07/10, RB05/06.

## Autorización y entrada
- Propietario aporta foto de ejemplo manuscrito en cuadrícula; se propone
  comparar textoOCR/candidatos con esa misma foto, autoriza «hazlo» y confirma
  «Ya está» al copiarla a carpeta local privada. No otra foto o fixture.
- Encontrada con nombre `WhatsApp Image 2026-12-07 at 19.06.22.jpeg` en
  `backend/storage/receipt-fixtures/`,193486bytes.
  SHA256 `93b525e2064408fa242998229c3b73807566891ab9b5d9af2b3ba6f3dbcbc7c3`.
- Inspecciónvisual confirma ejemploTIENDAALFA/2026-12-07/USD20.05.
  Archivo compartido porWhatsApp, no acreditar identidad con bytes originales
  de cámara o BlobWebView. Se demuestra fallo con ESTE archivo recibido.
- No listar galería, abrircuenta, usar imágenes externas ni guardar finanzas.

## Ejecución local y resultado
- `backend/operations/diagnose-handwritten-receipt.mjs`: ruta/flag/hashfijos,
  verificaciónmodeloslocales, preloadsinred, sinAPI/SQL ni textoOCRcrudo guardado.
  Informe exclusivo; bufferlimpio y SHAoriginalcomprobado al finalizar.
- `node --check operations/diagnose-handwritten-receipt.mjs`:PASS.
- Desdebackend, `node --require <rutaabsoluta>/operations/local-ocr-offline.cjs
  operations/diagnose-handwritten-receipt.mjs --confirm-fixed-fictitious-handwritten-photo`:
  completado. [Informe45046384](phase-10-handwritten-diagnostic-45046384-b2b9-42cd-ab94-279df3b2db39.json).
- **Pipeline real de producción**(runLocalOcr/2intentos/15s):2.922s,
  PNGnormalizado1167733bytes; comercio/fecha/total/moneda/categoría **null**.
  No es fallo de tamaño ni excepción: ejecucióncompleta sin candidatos.
- Diagnóstico de cada lectura por separado:
  - AUTO/imagen normalizada: **0caracteres**, confianza95.
  - SPARSE/imagen mejorada: **94caracteres**, confianza45.
  - SINGLE_BLOCK/normalizada, solo comparativo: **128caracteres**, confianza36.
  Ninguna identifica etiquetas COMERCIO/FECHA/TOTAL, USD, TIENDA ALFA,
  fecha exacta o importe20.05. No registrar ni publicar el texto crudo.
- Referencia transcrita **solo para probar parser, NO salidaOCR**:
  COMERCIO:TIENDA ALFA/FECHA:2026-12-07/TOTAL:USD20.05.
  Parser devuelve comercio/fecha/total/moneda correctos; categoríanull.
  Nunca sustituir candidatos reales por esta referencia.
- Diagnóstico secuencial tiene deadline45s para comparar3modos; no cambia
  timeout15s ni máximo2lecturas de producción.
- Confianza95 con texto vacío NO es reconocimiento exitoso. Evaluar contenido,
  esquema y validación humana, no umbralconfianza aislado.

## Conclusión y límites
- Reproducido: el motor actual no reconoce campos de ESTA foto manuscrita.
  El problema principal aquí ocurre ANTES delparser/formulario.
- Cuadrícula/inclinación/escritura son dificultades visibles, no atribuir a
  cada una causalidad aislada sin ensayos. No generalizar a todas las cámaras
  ni explicar con esta foto el caso diferente de fotografía deWord.
- No cambios productivos ni nuevasdependencias/API/APK/instalación/SQL/
  commits/push/PR; no nueva regresión266pruebas porque código no cambió.
  No reabrir/reiniciar/extenderAPI104 para este diagnóstico local.
- Siguiente decisión humana: mantener alcance de OCR de texto impreso con
  captura/revisiónmanual, o autorizar evaluación de alternativas para manuscritos.
  Proveedor externo/coste/envío de fotos requieren consentimiento separado.
  No ampliar parser para adivinar USD/20.05 o inventar datos desde este ejemplo.
- Propuesta de commit documental: `docs: record handwritten photo OCR diagnosis`.
