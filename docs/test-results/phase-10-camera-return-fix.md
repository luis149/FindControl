# Fase 10 — Conservar selección al retornar de la cámara

- Fecha: 2026-12-04. DEC-087. Entrega: **EN_REVISION**; fase **EN_PROGRESO**.
- Propietario reporta que al confirmar la foto vuelve a consentimiento inicial,
  sin imagen ni botón Previsualizar, y autoriza «arregla eso».
- Agente principal Mobile/QA/Seguridad secuenciales, sin revisión independiente.
- RF12 parcial, RNF02/06/07/09; fase10 EN_PROGRESO/fase9 EN_REVISION.
- Se conserva trabajo documental DEC086 previo, rama feature/f10-receipt-review.

## Observación y reproducción

- Usuario confirmó visualización de una imagen elegida de archivos. Es evidencia
  humana de selección/preview de ese intento, no de cámara ni OCR.
  No se guarda su captura ni contenido financiero en repo, fixtures o memoria.
  Próximas pruebas solo con comprobantes ficticios.
- Dos regresiones nuevas fallan con código anterior: **154/156PASS,2fallos**,
  ambas terminan idle en lugar de selected. Jobsh_2436f781d001tug5v3CxvszX5Z.
  1. background → selected(camera) mientras revalida sesión → otro background
     del mismo retorno → foreground: el archivo era descartado.
  2. Retorno a59.999s → selected → timeout original a60s: se descartaba una
     foto recién recibida por seguir activo el reloj de apertura.
- Son defectos reproducidos del controlador que explican pérdida de selección,
  no medición de la secuencia exacta del dispositivo del propietario.
  No se inspeccionó foto/EXIF/cuenta/galería ni se asumió que supera12MP.

## Cambio acotado

- `ReceiptPreview.selected` acepta un único resultado y cancela temporizador
  de apertura al recibirlo. Inicia límite de selección separado de60s.
- Si la app está oculta/revalidando, conserva solo el Blob acotado en RAM en
  estado choosing hasta foreground validado. Eventos de fondo repetidos de
  ese retorno no lo convierten prematuramente a selected para luego borrarlo.
  No lee/decodifica/muestra foto ni mantiene consentimiento activo.
- Al validar foreground pasa a selected con consentimientofalse: humano debe
  marcarlo otra vez y pulsar Previsualizar. Foreground solo no decodifica.
- Pendiente expira a60s sin refrescar plazo por eventos repetidos. Clear,
  revocación de consentimiento y destrucción retiran referencia; después de
  foreground, un nuevo fondo real también descarta selected/rendering/ready.
  Sesión inválida/navegación destruyen componente por flujo ya existente.
- El plazo nativo de captura60s **no cambia**; límitesJPEG5MiB/12MP/6000px,
  proveedor privado, grants/cleanup, HTTPS/revalidación y CSP sin cambios.
- No persistencia, logs de imágenes, OCR/API financieros, dependencias o permisos.
  Referencia visual oficial leída; identidad/navegación conservadas.

## Pruebas y entrega

- Añadidas regresiones de orden de eventos, tiempo restante, expiración,
  cancelación/destrucción, fondo nuevo real, doble callback y llegada antes/
  después de foreground.
- Composición de ReceiptCamera+ReceiptPreview reales con puerto cámara y decoder
  **DOBLES** verifica entrega, no cancelación espuria, consentimiento/revisión
  y limpieza. No afirma cámara Android física por esa prueba.
- Primera corrección:158/159PASS; prueba histórica marcaba consentimiento
  estando oculta y esperaba conservarlo al foreground. Se ajusta para exigir
  también reconsentimiento visible, sin eliminarla ni habilitar decode oculto.
  Jobsh_2437093ea0016Z8bzP6vmgxvMP detuvo antes de lint/build por ese fallo.
- Revalidación completa PASS job **sh_243720f4a0014Ij3XG3V2cPV5W** tras ese ajuste:
  frontend npm test/lint/typecheck/cap:sync/android:verify mediante mobile-node.
  **159/159frontend**, lint/typecheck/build/sync correctos. Angular32.880s,
  sync0.697s, Android BUILD SUCCESSFUL3min, Lint0errores/17advertencias.
  JVM tarea UP-TO-DATE:17resultados previos sin fallos/errores, no reejecución.
- APKnuevo `FinControl-fase10-retorno-camara-fix-debug.apk` creado con CreateNew,
  sin reemplazar anteriores,5054180bytes,SHA256
  `8c1a4be4bbc51b86d6adb628ff4b358610e93ee7bb99b2c7a1a8869b51fe97ec`.
  FirmaV2/certificado/paqueteMainActivity verificados,19assets coinciden conwww,
  fix presente en chunk-z6vBzlIM.js. Manifest/CSP y8DEX idénticos al APKdiagnóstico
  anterior7f28…a2571 preservado. No cambios de permisos o código nativo.
  **No instalado**; siguiente actualización requiere autorización humana.
- Retest humano de foto ficticia requerido tras actualización autorizada;
  no declarar resuelto el incidente físico antes de resultado.
- API086 no reiniciada/extendida ni revalidada en esta corrección; su estado
  no se infiere del build. Sin SQL/cuenta/fotos personales/commit/push.
- Propuesta futura: `fix(receipts): retain bounded camera selection until validated foreground`.
