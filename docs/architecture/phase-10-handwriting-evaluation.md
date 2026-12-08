# Fase 10 — Alternativas para texto legible impreso y manuscrito

DEC-106. Fecha: 2026-12-07. Estado: **EN_REVISION**.
Responsable: agente principal, roles Arquitectura/IA-OCR/Seguridad secuenciales.
Sin revisión independiente. Fase 10 EN_PROGRESO; fase 9 EN_REVISION.
RF12/RF13, HU08, RNF02/07/10, RB05/06/07.

## Autorización y criterio

El propietario exige reconocer letra legible, impresa y manuscrita; enfoque,
iluminación y encuadre son responsabilidad del usuario. «Hazlo» autoriza la
evaluación documental propuesta, no instalar, descargar modelos, activar pagos
o enviar imágenes a terceros. No modifica DERKAS ni aprueba la fase.

La foto manuscrita de DEC-105 es un caso obligatorio del próximo ensayo:
TIENDA ALFA / 2026-12-07 / USD 20.05. No basta superar la fixture descargada.
No se promete reconocer toda escritura humana; las dudas no se inventan y
la confirmación financiera continúa siendo manual.

## Entorno observado

Consulta no destructiva con Get-CimInstance y Get-Command:
i5-7200U, 2 núcleos/4 hilos, aproximadamente 8 GB RAM y 1.5 GB libres en
ese instante; Intel HD Graphics 620. No se encontró nvidia-smi.
Python/py resuelven a alias WindowsApps: **no acredita un intérprete instalado**.
No se ejecutaron instalaciones ni se cambiaron servicios o configuración.
La RAM libre es una observación temporal, no una capacidad garantizada.

## Comparación documental, no benchmark

| Alternativa | Evidencia y limitación | Recursos, privacidad y coste | Dictamen |
|---|---|---|---|
| Tesseract actual | DEC-105: foto autorizada devuelve todos los candidatos null; parser con referencia humana funciona | Ya disponible y local; sin coste por llamada | No cumple este caso; no insistir con ajustes a ciegas |
| PaddleOCR, detector ligero y reconocedor latino | Documentación describe OCR manuscrito y ofrece `latin_PP-OCRv5_mobile_rec`; la mejora de manuscrito del modelo inglés no demuestra precisión en español | Código Apache-2.0; verificar licencias de pesos y dependencias concretos antes de descargar. CPU candidata, sin medición en este equipo. Requiere runtime, modelos y entorno aislado; sin tarifa por llamada, sí disco/RAM/CPU | **Primer ensayo local propuesto**, no sustitución aprobada |
| TrOCR base handwritten | MIT en ficha; ajustado con IAM; uso declarado de imágenes de una sola línea | Python/PyTorch/Transformers y pesos adicionales. Necesita detectar/recortar líneas; español y consumo aquí no medidos | No reemplazo directo de página completa; segunda línea de investigación |
| GOT-OCR2.0 | Ficha Apache-2.0; ejemplo usa CUDA/NVIDIA y `trust_remote_code=True` | No coincide con GPU detectada; código remoto exige auditoría y revisión fijada, nunca ejecución ciega | No primera opción para esta computadora; no afirmar imposible en CPU |
| Google Cloud Vision DOCUMENT_TEXT_DETECTION | Soporte explícito de manuscritos y API Node.js/REST | Servicio propietario; internet y envío de imagen a Google, credenciales solo backend. Tarifa consultada: primeras 1000 unidades/mes sin cargo; después USD 1.50/1000 hasta 5 millones, por esta función. Otros cargos/condiciones pueden aplicar | Candidato externo si se autoriza, sin afirmar que lee esta foto |
| Azure Document Intelligence Read | Documenta texto impreso y manuscrito; tabla de manuscrito incluye español `es` | Servicio propietario, credenciales backend y envío externo; coste por página según plan/región, no se fija importe sin cotización vigente | Alternativa externa; no activada ni probada |

No se asignan porcentajes de precisión ni tiempos a motores no ejecutados.
Los números de benchmarks del proveedor no son resultados sobre esta foto.
PaddleOCR se mantiene activamente según documentación consultada; no asumir
compatibilidad Windows/Python/wheels hasta verificar versiones concretas.
La documentación mutable `main` ya menciona PP-OCRv6/3.7; esta evaluación no
fija dependencias ni presupone que todas las páginas/documentos coincidan.
Se elegirá una versión publicada, compatible y reproducible antes del ensayo.

## Recomendación y ensayo pendiente de permiso

Primero, probar PaddleOCR en CPU en un entorno privado separado, conservando
Tesseract y la app actual sin cambios. Si no supera el manuscrito, no integrarlo
ni declarar resuelto: presentar resultados y decidir entre otra alternativa
local o un piloto externo expresamente consentido.

Permiso siguiente solicitado: verificar runtime compatible y espacio, instalar
dependencias únicamente en entorno local aislado y descargar pesos identificados
desde fuentes oficiales. Sin instalación global, Docker/WSL, GPU obligatoria,
datos externos, SQL, APK ni cambio del motor de producción.
Antes de descargar: fijar versión, procedencia, licencias, tamaños y hashes;
si exige cambios del sistema o arquitectura, detener y pedir decisión.
El auxiliar no sustituye API Node/PostgreSQL ni abre puertos.

Ensayo propuesto, aún **NO EJECUTADO**:
1. Misma foto autorizada (SHA de DEC-105), fixture impresa validada y negativos
   sintéticos: imagen sin texto, total ambiguo, subtotal diferente del total.
2. OCR ciego: sin pasar respuesta esperada, etiquetas forzadas ni vocabulario
   específico del ejemplo al modelo. Comparar después con referencia separada.
3. Medir arranque frío/caliente, duración, memoria máxima, errores, texto
   reconocido y campos del parser. Texto transitorio, informe mínimo sin
   publicar imagen ni contenido crudo; original con hash sin cambios.
4. Exigir comercio/fecha/total/moneda correctos en los dos casos positivos,
   sin convertir subtotal en total, sin importes inventados en negativos.
   No equivale a garantizar generalización: antes de producción ampliar con
   ejemplos ficticios independientes de distintas escrituras, consentidos.
5. Mantener plazo de producción de 15 segundos: si el candidato no cabe,
   registrar bloqueo y proponer diseño aparte; no elevar timeout silenciosamente.
6. Solo tras elegir candidato: integración detrás del adaptador, pruebas
   unitarias/regresión/API/consentimiento/errores y Android físico. Sin
   confirmación del propietario no se da por corregido el caso de cámara.

## Fuentes oficiales consultadas

Consultadas durante esta evaluación; pueden cambiar:
- [PaddleOCR OCR](https://github.com/PaddlePaddle/PaddleOCR/blob/main/docs/version3.x/pipeline_usage/OCR.en.md)
- [Instalación PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR/blob/main/docs/version3.x/installation.en.md)
- [Licencia PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR/blob/main/LICENSE)
- [TrOCR base handwritten](https://huggingface.co/microsoft/trocr-base-handwritten)
- [GOT-OCR2.0](https://huggingface.co/stepfun-ai/GOT-OCR2_0)
- [Google: manuscritos](https://cloud.google.com/vision/docs/handwriting)
- [Google: precios](https://cloud.google.com/vision/pricing)
- [Azure Read](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/prebuilt/read?view=doc-intel-4.0.0)
- [Azure: idiomas OCR/manuscrito](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/language-support/ocr?view=doc-intel-4.0.0)

## Verificación y entrega

Lectura de documentación pública y diagnóstico de hardware, sin transferir
fotos ni consumir inferencia externa. Solo documentación modificada; no nuevas
pruebas OCR, instalación, benchmarks, APK, SQL o pruebas de regresión afirmadas.
Revisión de diff/espacios aplicable; aprobación humana pendiente.
Propuesta de commit, no ejecutado:
`docs(ocr): evaluate legible handwriting recognition alternatives`.
