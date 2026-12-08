# Fase 10 — Ensayo aislado de PaddleOCR en CPU

DEC-107, 2026-12-07. Ensayo completado, informe **EN_REVISION**.
**Candidato no aceptado**: no supera el manuscrito ni el criterio exacto de
comercio impreso. Fase 10 EN_PROGRESO; fase 9 EN_REVISION.
Responsable agente principal (IA/OCR, DevOps y QA secuenciales), sin revisión
independiente. RF12/RF13/HU08/RNF02/07/10/RB05/06/07; aprobación humana pendiente.

## Permiso y aislamiento

Propietario responde «si» a instalar dependencias en entorno aislado y descargar
modelos oficiales para probar la foto, sin enviarla a terceros. No autoriza
integrar el candidato, sustituir API/BD, modificar APK, contratar servicios o
aprobar la fase. Se preservaron todos los cambios previos de la rama
`feature/f10-receipt-review`, la cuenta y datos financieros.

- Runtime, venv, paquetes, caches y pesos en
  `backend/storage/paddle-ocr-trial/`, ignorado por Git y con marcador propietario.
- `uv 0.12.0` ya instalado. Se descubrió Python 3.14.6 real mediante
  `uv python list --only-installed`, pese a que PATH mostraba alias WindowsApps.
  No se modificó: se descargó Python 3.11.14 compatible solo dentro del ensayo.
- `uv python install --no-bin --no-registry --install-dir ...`:
  sin PATH, registro, software global, Docker, WSL o servicios nuevos.
- Runtime portable de `astral-sh/python-build-standalone`, build 20260211,
  seleccionado por metadatos de uv 0.12.0; SHA256 publicado de archivo:
  `db4a7b6389961f194ef5c1cb21a46c023dbc13703ac51f7bd7eaa1088740ca72`.
  SHA256 del ejecutable instalado, distinto del archivo comprimido:
  `77ce191aa5d30b17288a3d6adaf83813154998b8de82b82485d393d11ce47c58`.
- Espacio previo observado: C ~18 GB libres, F ~925 GB. Carpeta final
  ~1,549,512,467 bytes lógicos (incluye runtime/venv/cache/pesos); se conserva
  para reproducir, sin borrado ni procesos persistentes de inferencia.

## Versiones, procedencia y licencias

`paddleocr==3.3.0`, `paddlex==3.3.0`, `paddlepaddle==3.2.0`,
`numpy==1.26.4`. Combinación de la documentación release/3.3 para CPU, no
`main` mutable. Lock de 61 paquetes, solo wheels, versiones y hashes fijados:
`backend/operations/paddle-ocr-trial.in` / `.lock`.
SHA256 del lock ejecutado:
`a358de6d7e05c23135bafde369201ab00c27c13a2e4c0ec4e9f8293c6a1276fb`.
Resolución limitada a publicaciones anteriores a 2025-11-15 para acotar el
ensayo de esta versión; no equivale a auditoría de vulnerabilidades actual.
Metadatos PyPI consultados antes de instalar, cota de wheels Windows/universal
210,955,975 bytes. `uv pip install --require-hashes --only-binary :all:
--no-deps --link-mode copy` sobre el lock completo, sin builds de fuentes.
`uv pip check` confirma compatibilidad declarada de los 61 paquetes.

Código principal y fichas de pesos Apache-2.0. Dependencias incluyen MIT/BSD,
PSF, MPL y LGPL (chardet/python-bidi); no presentar el conjunto como únicamente
Apache ni distribuirlo sin revisar obligaciones y avisos de terceros.
**Limitación detectada**: `aistudio-sdk==0.3.8`, dependencia auxiliar transitiva,
no declara licencia en PyPI y su wheel no incluye LICENSE; encabezado inspeccionado
indica copyright Baidu. Se informó durante la preparación; no se certifica
su licencia ni autorización de redistribución. Instalado únicamente para el
ensayo local, no integrado ni redistribuido; revisión legal/licencia pendiente
sería otro bloqueo antes de adoptar esta cadena. Ujson sí incluye licencia BSD
y avisos de terceros en su wheel.

Modelos oficiales de la organización PaddlePaddle en Hugging Face:

| Modelo | Revisión inmutable | Bytes de pesos | SHA256 pesos |
|---|---|---:|---|
| PP-OCRv5_mobile_det | `0d63e78e2b680928f6b1747d76a08db6e645efb7` | 4692937 | `afa1820cb16c1fd0dad589d0f8b389139061c1ef6d68019685fd07be997dda5b` |
| latin_PP-OCRv5_mobile_rec | `ab2cd5cc5fa6309be2e5acdfe66eca2c2c127d57` | 7965915 | `53cdc8b481a7394bb108f96d0fb3432b0a8f392e22c7d18f06dbb2d42b8b25f9` |

Seis archivos, 13,114,061 bytes incluyendo configs. Pesos verificados contra
SHA256 publicado LFS; configs contra hash Git de blob publicado. Manifiesto local
guarda además SHA256 de cada archivo, revisado antes de inferir:
`storage/paddle-ocr-trial/models-manifest.json`. Sin código remoto de modelos,
descargas automáticas de variantes, entrenamiento o vocabulario de respuesta.
Metadatos de paquetes en `package-provenance.json`, solo procedencia/licencias.

## Procedimiento y evidencia

Scripts nuevos, independientes del backend productivo:
- `prepare-paddle-trial.py`: flags explícitos para inspeccionar metadatos o
  descargar seis archivos de rutas fijas, límites y hashes; nunca lee fotos.
- `paddle-ocr-trial.py`: pesos y fotos de hash fijo, EXIF/thumbnail hasta 2048,
  CPU 2 hilos, MKLDNN desactivado, sin módulos opcionales de orientación.
  Misma configuración para casos impresos y manuscritos. No recortes manuales,
  respuestas sugeridas, palabras forzadas ni reajuste del parser.
- Red bloqueada por audit hook Python antes de importar inferencia o leer fotos.
  Prueba DNS rechazada primero; cuatro intentos de bibliotecas bloqueados durante
  el ensayo. Flag offline omite comprobación de disponibilidad de repositorios.
  Es defensa de proceso Python, **no sandbox de red de Windows certificado**.
  No se envió la foto ni se llamó a un proveedor de inferencia externo.
- Texto reconocido solo por pipe privado al wrapper Node, parseado y descartado;
  no stdout crudo al usuario ni guardado en informe. Logs de librerías capturados
  transitoriamente, stderr descartado por wrapper. No API/SQL/login.
- Candidatos directos y agrupación geométrica general de cajas se comparan por
  separado; agrupación no consulta referencia. Son diagnóstico, no cambios de API.
- Plazo de diagnóstico 180 segundos para inicializar y correr siete casos,
  no modifica el timeout de producción de 15 segundos.

[Informe real](phase-10-paddle-trial-855c97f7-f99b-461f-952b-4d03f28a8bcc.json)
y [evaluación de evidencia](phase-10-paddle-trial-assessment.json).

| Caso | Duración inferencia | Resultado |
|---|---:|---|
| Foto manuscrita DEC-105 | 8259 ms | 17 caracteres, 2 cajas; todos los campos null, sin comercio/fecha/importe exactos |
| Misma foto, motor caliente | 5224 ms | Mismo fallo; no se tomó otra foto |
| Fixture impresa validada | 9108 ms | Fecha y USD 20.05 correctos, comercio `TIENDAALFA` sin espacio: falla referencia exacta |
| Blanco sintético | 2180 ms | Campos vacíos, sin total inventado |
| Dos totales distintos | 4081 ms | Total/moneda null: ambigüedad conservada |
| Solo subtotal USD 18.00 | 3660 ms | Total/moneda null, no se convierte en total |
| Subtotal 18.00 y total 20.05 | 4008 ms | Total USD 20.05, no 18.00 |

Importación 43,056 ms + inicialización 37,174 ms + primera inferencia 8259 ms:
**88,489 ms hasta primer resultado**, fuera de los 15 segundos actuales.
Proceso diagnóstico completo 117,365 ms. Pico Windows working set
**1,024,659,456 bytes**, aproximadamente 977 MiB; incluye librerías y modelos.
No sumar este pico a memoria virtual ni presentarlo como RAM mínima universal.
Una sola sesión, no benchmark estadístico ni p95.

Los hashes de ambos originales se verificaron antes y después, sin cambios.
No se debilita el criterio impreso eliminando espacios ni se rellenan valores
del manuscrito con la referencia humana.

## Comandos y comprobaciones reales

Desde raíz, usando rutas absolutas cuando uv las requiere:
1. `uv python list --only-installed`, espacio, rama y estado Git: inspección.
2. `uv --no-config python install 3.11.14 --install-dir
   backend/storage/paddle-ocr-trial/python --no-bin --no-registry --cache-dir ...`
   y `uv --no-config venv ... --python <runtime local> --no-python-downloads`:
   completados.
3. `uv --no-config pip compile backend/operations/paddle-ocr-trial.in
   --python <venv local> --only-binary :all: --generate-hashes
   --exclude-newer 2025-11-15 --output-file backend/operations/paddle-ocr-trial.lock`:
   completado. La primera resolución con corte 2026-12-07 se sustituyó antes
   de instalar para evitar dependencias de versiones mayores no ensayadas.
4. `<python local> prepare-paddle-trial.py --inspect-locked-packages`,
   instalación hash-locked y `--download-fixed-models`: completados.
5. Python AST de los dos scripts y `node --check` de wrappers: PASS.
6. `node backend/operations/verify-paddle-ocr-trial.mjs
   --confirm-fixed-local-trial`: ejecución completada, exit 0 del hijo.
   **Completado no significa candidato aceptado.**
7. `node backend/operations/assess-paddle-ocr-trial.mjs --assess-fixed-report`:
   integridad de evidencia PASS, 4 controles financieros PASS, 3 casos positivos
   exactos FAIL (incluye repetición caliente). Evaluación de informe existente,
   no una segunda ejecución de inferencia. `candidateAccepted: false`.
8. `uv --no-config pip check --python <venv>`: 61 paquetes compatibles.
   `git check-ignore` de venv/pesos: PASS. Flag incorrecto de ensayo: rechazado
   con `EXPLICIT_TRIAL_FLAG_REQUIRED`, antes de leer imágenes.

No se repiten ni afirman nuevas suites productivas (266 backend/167 frontend
anteriores); no código productivo, package.json, DB, APK o permisos modificados.
Sin reiniciar/extender el servidor temporal, commit/push/PR o aprobación de fase.
Propuesta de commit, pendiente: `test(ocr): record isolated PaddleOCR CPU trial`.

## Conclusión y siguiente decisión

Descartar **esta configuración ensayada** como sustituto actual, sin afirmar
que todo PaddleOCR, CPU o reconocimiento manuscrito es imposible. Hay fallos
de precisión, arranque frío y revisión de licencia transitiva pendiente.
No más cambios a ciegas ni pedir al usuario nuevas fotos para este ensayo.

Siguiente opción para decisión humana: piloto acotado con un servicio que
documente manuscrito en español, como Azure Read o Google Vision. Requiere
consentimiento específico de envío de la foto, proveedor, credenciales locales,
límites y costes; la autorización del ensayo local **no cubre ese envío**.
También puede decidir otra investigación local, con alcance y recursos acordados.
No iniciar ninguna automáticamente.
