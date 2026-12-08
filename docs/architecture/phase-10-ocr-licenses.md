# OCR local — dependencias y recursos

DEC-090. Instalación local autorizada por humano «si» tras propuesta DEC089.
No habilita OCR en API/APK ni publicación de binarios o datos.

| Recurso | Versión/revisión | Licencia declarada/origen |
|---|---|---|
| tesseract.js | 7.0.0 exacta | Apache-2.0; npm/repo naptha/tesseract.js |
| tesseract.js-core | Transitiva fijada por package-lock | Apache-2.0; revisar avisos incluidos |
| sharp | 0.35.6 exacta | Apache-2.0 del wrapper |
| @img/sharp-win32-x64 | 0.35.6 | Su package.json declara Apache-2.0 AND LGPL-3.0-or-later; no atribuir Apache a todo el binario |
| Bibliotecas nativas incluidas | Ver node_modules/@img/sharp-win32-x64/lib y versions.json | Conservar textos de licencia/avisos distribuidos con los paquetes; revisión de redistribución pendiente antes de entregar binarios |
| tessdata_fast spa/eng | 87416418657359cb625c412a48b6e1d6d41c29bd | Apache-2.0, LICENSE descargada del mismo commit |

Los modelos están en backend/storage/ocr-local/ (ignorado por Git), con
marcador de propietario, tamaños y SHA256 fijados en
backend/operations/local-ocr-models.mjs. Cada carga verifica archivos regulares,
sin symlink/hardlink, marcador y hashes. No son imágenes de usuarios.

Origen de modelos:
https://github.com/tesseract-ocr/tessdata_fast/tree/87416418657359cb625c412a48b6e1d6d41c29bd

| Archivo | Bytes | SHA256 |
|---|---:|---|
| eng.traineddata | 4113088 | 7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2 |
| spa.traineddata | 2294433 | 6f2e04d02774a18f01bed44b1111f2cd7f3ba7ac9dc4373cd3f898a40ea6b464 |
| LICENSE | 11358 | cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30 |

Primera descarga autorizada desde raw.githubusercontent.com por HTTPS y commit
inmutable; SHA256 observado localmente, no una firma de editor independiente.
Preparador reproducible posterior exige estos hashes, no descarga HEAD/latest.
La consulta inicial de GitHub API devolvió403; se obtuvo revisión mediante
git ls-remote y luego recursos raw fijados, sin desactivar TLS.

Instalación: npm install --save-exact --ignore-scripts --no-fund --no-audit.
No scripts postinstall/globales, Docker, compiladores o servicios de pago.
Coste sin tarifa por página de las bibliotecas; consume RAM/CPU/disco local.

## Auditoría inicial y corrección acotada

npm audit inicial informó cross-spawn7.0.6 crítico y minimatch11.0.9 bajo.
Ambos estaban ya en el lockfile previo, dependencias de desarrollo
(ESLint/TypeScript-ESLint/glob), no introducidos por OCR.

Se actualizaron únicamente esos paquetes dentro de rangos compatibles
con npm update cross-spawn minimatch --ignore-scripts --no-fund --no-audit.
Versiones finalmente resueltas:cross-spawn7.1.2/minimatch11.0.10.
No npm audit fix --force ni salto a cross-spawn8ESM.
Auditoría posterior: **0 vulnerabilidades conocidas**; no certificación integral.
Regresión final246/246/build/lint/typecheckPASS y revisión de lockfile completas:
44entradasnuevas(incluyeopcionalesotrasplataformas), solo2versionesprevias
cambiadas. Npmci limpio aislado215paquetes/hashlockfileigualPASS; en instalación
en uso Windows bloqueó un binarioArgon2; recuperada con npminstallsinscripts,
aviso de limpieza del binario viejo conservado/no borrado manualmente.
