# Fase 10 — Instalación y ensayo OCR local real

- Fecha: 2026-12-04. DEC-090. Entrega: **EN_REVISION**; fase10 **EN_PROGRESO**.
- Humano «si» autoriza instalar Tesseract.js/Sharp solo en proyecto backend,
  descargar modelosspa/eng y probar con facturas ficticias (DEC089).
- Agente principal Arquitectura/Backend/IA-OCR/Seguridad/QA secuenciales;
  sin revisión independiente. RF12/13parciales,RNF02/03/07/08/10,RB05/06/07.
- Fase10 EN_PROGRESO/fase9 EN_REVISION; no activación de OCRenAPK/API ni
  contrato de facturas/migraciones/guardado financiero autorizado en esta entrega.

## Preparación ejecutada

- Node22.23.5/npm10.9.9, rama feature/f10-receipt-review, cambios previos
  de cámara/documentación preservados. No leer env/cuenta/fotos del teléfono.
- `npm install --save-exact --ignore-scripts --no-fund --no-audit
  tesseract.js@7.0.0 sharp@0.35.6`:20paquetes añadidos, sin scripts/globales.
  CoreTesseract7.0.0/SharpWindowsx64precompilado, sin compilador/instalaciónSO.
- Idiomas descargados HTTPS desde commit oficial inmutable,6.4MBaprox total.
  [Licencias, origen, hashes y auditoría](../architecture/phase-10-ocr-licenses.md).
  Almacenamiento propio ignorado backend/storage/ocr-local, no subir modelos.
- Preparador reproducible verifica recursos existentes sin red/sobrescribir.
  No CDN durante OCR: nombres de idioma fijos y langPathlocal verificado,
  cacheMethodnone; no entrada de URL del usuario.
- Auditoría inicial: crítico cross-spawn7.0.6/bajo minimatch11.0.9 ya presentes
  en lockfile previo como dev. Actualización compatible solo esos paquetes:
  cross-spawn7.1.2/minimatch11.0.10; auditoría posterior0avisos conocidos.
  No usar --force. No ocultar el hallazgo por no ser parte de OCR.
- Una consulta diagnóstica require('sharp/package.json') falló por exports;
  versión se comprobó por lockfile/APIsharp, no se modificaron exports.

## Implementación de ensayo

- src/modules/receipts/ocr-values.ts: cabeceraJPEG/PNG/límites actuales,
  rechazoAPNG; parser conservador de etiquetasCOMERCIO/ESTABLECIMIENTO/FECHA/
  TOTALUSD, dineroexacto/fechaválida. Ausentes/ambiguos→null, categoría humana.
  No es extractor universal de todos los diseños de facturas.
- ocr-image.ts: Sharp real valida formato/dimensiones/pages/corrupción, limita
  píxeles, orienta/normaliza≤2048lado sin ampliar, retira EXIF/ICC.
  Solo en proceso hijo; no importado por runtimeAPI.
- operations/local-ocr-{models,runner,child,offline}:
  bytesstdin/Nodehijo sin shell o envprivado, un trabajo a la vez,≤5MiBentrada,
  ≤32KiBtextoOCR,≤8KiBsalida, plazo15snormal/máximo30s.
  Timeout/abort→kill y esperar close antes de liberar busy, sin reintentos.
  TextoOCRcrudo no se registra/devuelve, únicamente candidatos/avisos/métricas.
- Preload deniega conexiones Node/fetch y se hereda a workers; no firewall
  global ni sandboxSO. No afirmar inaccesibilidad de cualquier canal nativo.
- Normalización/lectura controladas en hijo; RSSmuestreada al terminar OCR,
  no máximoRSS ni límite duro de memoria nativa. Falta acordar presupuesto
  de memoria para futura activaciónAPI/carga.
- verify-local-ocr.mjs: PNGs generados internamente con Sharp a partir de textos
  ficticios; OCR Tesseract real y comparaciones de candidatos esperados.
  No fixtures obtenidos de comprobantes del usuario ni datos personales/SQL.
  InformesUUIDCreateNew, no sobrescribir fallos anteriores.

## Verificación

- Primera validación:build/lint/typecheckPASS y8/8testsOCRPASS:
  cabeceras/límites, Sharp real/orientación/metadatos/corrupción, parser,
  rechazo transferencia, timeout/cancelaciónhijoreal/busy, hookredreal y
  comprobación de no importación por API. No son reconocimiento real.
- Preparador existente verifica modelos sin descargar otra vez.
- Ensayo real corregido completado: **4/4PASS**, job
  **sh_2438efeb4001C1hFeBXw3poaLF**, `npm run test:ocr:local`.
  [Informe d6ae2762](phase-10-local-ocr-d6ae2762-36f1-44c2-8793-fd48704d4764.json).
  Casos: decimalpunto/coma y fechaISO/local, totalambiguo→null,
  transferenciaficticia→sin candidatos de gasto. Tesseract/Sharp reales,
  recursoslocales/hookredactivos, sinAPI/SQL.
- Por proceso:1.382–1.468s incluyendo inicialización, reconocimiento348–453ms.
  RSSmuestreada128000000–128421888bytes (aprox122–123MiB); no pico ni p95.
  Corpus pequeño, textoArial limpio sintético: no extrapolar a fotos borrosas,
  tickets reales, rendimiento bajo carga o precisión general.
- Lockfile revisado:44nuevas entradas contando opcionalesotrasplataformas,
 20paquetes instalados iniciales; solo2versiones previas cambiaron.
- Primer intento de regresión/reproducciónnpmci
  job **sh_2438f9e4e001Kd1yh8bFSo1lEb** bloqueado como se detalla debajo.
  Sin nuevos ensayos financieros/Android.

### Reinstalación y bloqueo Windows

- El job anterior se detuvo en npmci por EPERM al retirar el binario nativo
  Argon2 del node_modules existente, antes de ejecutar regresión/lint/audit.
  No PASS de esa instalación ni atribuir al OCR ese fallo de Windows.
- No matar procesos, desactivar seguridad o elevar privilegios para desbloquear.
  Reparación local con npm install--ignore-scripts completada
  jobsh_243909a64001MfDoamw3b0obaX:165añadidos/48repuestos. Npm dejó aviso
  cleanupEPERM del binario viejo en subcarpeta temporalpropia de node_modules;
  no se borró manualmente. Listener API existente5404 seguía presente.
- Reproducción limpia separada, solo package.json/lockfile copiados a carpetaUUID
  raíz.local/ignorada, sin env/modelos/datos: npmci--ignore-scripts **PASS**
  jobsh_24390f859001jevvAwZqAHtenW,215paquetes/hashlockfileigual.
  No borrar restos amplios ni archivos ajenos. Lockfile final mantiene44nuevas
  entradas/solo2versionesprevias cambiadas.
- Regresión final tras reparación: job **sh_24392a4f9001pptc8CgBUfoAa6**
  completado **PASS**:246/246backend,0fallos/omitidos,110.232s; build/lint/
  typecheck correctos. Auditfinal0vulnerabilidades conocidas; modelos locales
  verificados sin descarga/sobrescritura. Dependencias operativas recuperadas.
  No repetir npmci sobre instalación usada por un procesoWindows activo.
- Revisión final de archivos: git diff--checkPASS, guardia677candidatos/
  0hallazgos(limitada), stagingvacío. Fuentes/configuración y reportes nuevos
  no comprometidos ni enviados; no binarios/modelos o credenciales candidatos.

### Fallos de integración conservados

- Primer informe f35658bc y segundo5b59f674: fallidos/0casosPASS; no se
  sobrescribieron ni presentan como extracción exitosa.
- Se añadieron códigos de etapa acotados al hijo y diagnóstico de salida del
  ensayo, sin copiar Error nativo/textoOCR/rutas en resultados.
- Diagnóstico con imagen generada internamente: TesseractJS7acepta tipadoLang
  `{code,data}` pero worker-script initialize mapea `l.data` como nombreidioma,
  generando intentos de nombre con datosdelmodelo. Confirmado en fuente instalada.
  Prueba diagnóstica terminó ENOBUFS por stderr, no un fallo de una foto real.
- Corrección sin modificar node_modules: idiomas fijos spa+eng con langPathlocal,
  verificación de hashes previa y cacheMethodnone; preloadred conservado.
  Regresión estructural comprueba nombres/langPath. No pasar modeloscomoobjetos.
- Nuevo ensayo job **sh_2438efeb4001C1hFeBXw3poaLF** completado4/4PASS.

## Límites y siguiente entrega

- No APIRESTnueva, UI/APK, imagen enviada desde app, consentimientoAPI,
  confirmación/duplicados/idempotenciafinanciera, migración o gasto creado.
- receipt_available:false y adaptadorUIlocal siguen sin motor; la demo no
  cambia sus camposficticios por implementar este ensayo.
- No nuevos servicios/reinicio de API, datosreales, permisosAndroid ni costes
  externos. Alta resolución sigue pendiente, límites no ampliados.
- Próximo incremento requiere concretar contratoAPI/consentimiento/revisión/
  límites y validar A/B/anónimo antes de activar.
- Propuesta de commit futura, no ejecutada:
  `feat(receipts): add isolated local OCR trial with verified language models`.

Entrega técnica local lista para revisión. Sin revisión independiente ni
aprobación integral de fase10. Siguiente: acordar contratoAPI y consentimiento
de envío a PC, capacidad/memoria y revisión de candidatos antes de conectar APK.
