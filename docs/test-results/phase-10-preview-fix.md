# Fase 10 — Defecto: dimensiones sin imagen en la vista previa

- Fecha: 2026-12-04. DEC-079. Incremento: **EN_REVISION**.
- Defecto físico: pendiente de retest humano; no declarado cerrado.
- Reporte humano: «me sale nomas el pixel de la foto, no sale la imagen»,
  tras el recorrido de selección del fixture. No se considera prueba aprobada.
- Propietario autoriza «revisa el problema» fuera de Plan. Responsable: agente
  principal, Mobile/QA/Seguridad secuenciales; sin revisor independiente.
- RF12 parcial/RNF02/06/07/09. Fase10 EN_PROGRESO/fase9 EN_REVISION;
  cámara física/UAT del selector todavía pendientes.

## Diagnóstico comprobado en código y artefacto

- `receipt-preview-browser.ts` decodifica y recodifica en canvas, crea una
  URL con `URL.createObjectURL(clean)` para el `<img>`.
- CSP de `src/index.template.html` y del **APK ba2c02d8…f8bd258 entregado e
  instalado**: `img-src 'self' data:`, sin `blob:`.
  Lectura acotada de `assets/public/index.html` dentro del APK confirmó la
  restricción; SHA del APK anterior comprobado e intacto.
- El controlador declaraba **ready** al terminar decodificación, antes de que
  el `<img>` confirmara carga. No había manejador de error de renderizado.
  Así se podía mostrar el pie de dimensiones aunque la imagen no se cargara.
- Las pruebas anteriores de DOM con dobles no aplicaban CSP de navegador:
  no acreditaban que la política permitiera mostrar el blob en pantalla.
- No se accedió a fotos, sesión/tokens, logcat, capturas o archivos personales.
  No se atribuye un error Android concreto observado en consola: esa consola
  no se inspeccionó. La reproducción de navegador es una prueba separada.

## Corrección acotada

1. Añadir **solo** `blob:` a `img-src` en la plantilla fuente de CSP.
   `public-config.mjs` regenera index y el build incorpora esa política.
   No editar solo el HTML generado, que se perdería al compilar.
2. Mantener default/script/connect/font/base/form/object sin ampliación.
   Sin wildcard, unsafe-eval, desactivarCSP o bypass de Angular/TLS.
3. Estado **rendering** entre decodificación y ready. Solo evento load del
   `<img>` correspondiente confirma la carga; dimensiones visibles solo enready.
4. Error o espera15s sin cargar: retirar/revocar URL, limpiar imagen y mostrar
   error explícito, sin éxito falso o recarga automática. Ignorar callbacks
   tardíos/de otra URL después de cancelar/fondo/destruir.
5. Preservar consentimiento, límites de bytes/píxeles, origenAPI, guard/session,
   cámara, provider/grants/temporales y separación de campos ficticios.

## Archivos y pruebas

- `frontend/src/index.template.html`: cambio mínimo de directiva de imagen.
- `frontend/src/app/core/receipt-preview.ts`: rendering/load/error/timeout.
- `frontend/src/app/features/receipt-preview.component.ts`: eventos load/error,
  aria-busy y pie de dimensiones condicionado.
- `frontend/tests/receipt-preview.test.mjs`: espera de load, fallos/timeout,
  revocación/callback tardío, contrato CSP acotado y estructura de eventos.
- `frontend/operations/check-receipt-preview-browser.mjs`: navegador desktop real
  Edge/Chrome existente, perfil aislado por caso, fixture sintético ya conocido,
  **CSP extraída de build**. Reproducir política anterior sinblob→errorCSP,
  política corregida→load720×960, URL revocada→error controlado.
  No Angular/API/cuenta/Android. DOM, decoder de imagen y URL reales;
  el harness final aísla la etapa img/CSP con BlobPNG válido, sin duplicar la
  normalización canvas del adaptador. No presentarlo como prueba de ese adaptador.
  no permiso para usar fotos reales ni perfil personal del navegador.
- Solo archivos HTML/JS locales, sin servidorfixture/API nuevo; no flags de
  desactivarCSP/websecurity/sandbox/TLS/confianza. Perfiles/DOM/logs propios en
  temporal aprobado `C:/Users/Hp/AppData/Local/Temp/opencode/fc-preview-<UUID>/`,
  conservados para inspección. El primer ensayo usó `.tools/` del repositorio
  y se conserva como evidencia; no se reutiliza el perfil personal.
  Reporte nuevo con creaciónexclusiva en docs/test-results.

## Validación en curso

### Resultado vigente final — APK corregido disponible, no instalado

- [FinControl-fase10-vista-previa-fix-debug.apk](../../FinControl-fase10-vista-previa-fix-debug.apk),
  **5,054,180bytes**, SHA256
  `5dc18c20c6f0ef16aa3a4733c7d09e3caa537998ff6f18ccaacb37cc0b5a4da9`.
  Creación nueva exclusiva, copia igual a outputdebug.
  [Informe del artefacto](phase-10-preview-fix-apk-5dc18c20.json).
- Firma v2/certdebug existente745784da…99d92d/ec.fincontrol.app/FinControl/
  MainActivity verificados. Comparados19assetsZIP con buildweb, fix de rendering
  en `chunk-D-JZm5NK.js`, SHA256
  `4e348bd37dbae5bea75468a3defe7d842e87a1d89f10a616f357f9b8d5650dcb`.
- CSP empaquetada comparada literalmente contra APK anterior: **único cambio
  añadirblob a img-src**. Los ochoDEX y AndroidManifest son idénticos por hash
  al APKcamera anterior: sin cambios nativos/permisos/provider/grants/launcher.
  Loggingnone/inspecciónWebViewfalse preservados; APK anterior hash intacto.
- Frontend **152/152PASS**,0fallos/omitidas1.806s; lint/typecheck/buildPASS23.108s,
  syncPASS0.279s. Dos pruebas nuevas.
- Navegador final real: **3/3 casos PASS** en informe
  `phase-10-preview-browser-751b98e9-ca6e-4e11-9b27-a74e495468f9.json`:
  baselineerror/img-src; fixedload720×960/sinviolación; revokederror/sinviolación.
  Prueba de img/CSP con PNGblob, no Angular/Android/normalizacióncanvas.
  Reportes previos incompletos conservados comoBLOQUEADA, sin sobrescritura.
- Job final `sh_23f975c87001N2fsv6RpKe9E1Z` completado:
  Androidverify **BUILD SUCCESSFUL50s**, Lint **0errores/17advertencias**.
  JVMtask **UP-TO-DATE**, XML15tests0fallos0errores verificado; no ejecuciónJVM
  nueva ni instrumentación/Androidvisual/cámara en esta corrección.
- Sin instalación/ADB/fotos/cuenta/SQL/API nuevos/reinicio del servidor.
  Jobs de corrección terminados. APItemporal078 no revalidada/operada ahora.
- Siguiente: propietario autoriza actualizar APK-r o instala manualmente sin
  desinstalar; volver a probar el fixture y cancelación. No aprobar UAT o fase10
  hasta respuesta humana. OCR/API de facturas siguen desactivados/pendientes.

### Historial de comandos y resultados parciales

Job **`sh_23f9308c1001ggHCS3UNejrKNk`** desde frontend:

1. `node operations/mobile-node.mjs npm test`
2. `node operations/mobile-node.mjs npm run lint`
3. `node operations/mobile-node.mjs npm run typecheck`
4. `node operations/mobile-node.mjs npm run cap:sync`
5. `node operations/mobile-node.mjs node operations/check-receipt-preview-browser.mjs --confirm-isolated-synthetic-preview`
6. `node operations/mobile-node.mjs npm run android:verify`

Los resultados finales y sus límites constan en el apartado vigente anterior.
Si pasa, verificar firma/ec.fincontrol.app/CSP y assets empaquetados, y copiar
exclusivamente a **FinControl-fase10-vista-previa-fix-debug.apk**.
Destino inicialmente ausente; conservar APKcamera anterior como evidencia del
fallo. No instalar ni abrir cuenta/cámara automáticamente con esta revisión.

### Primer resultado y ajuste del entorno de navegador

- Job23f9308... completado: **152/152frontendPASS**,0fallos/omitidas1.806s,
  lint/typecheck/buildAngularPASS23.108s/capSyncPASS0.279s.
- Informe `phase-10-preview-browser-23817845-36f3-4b33-b8ce-5d01baffbc9c.json`:
  baseline **error/img-src**, fixed **load720×960/sinviolación**;
  revoked sin evento final, informe **BLOQUEADA**. No convertirlo en3/3PASS.
  Cadena se detuvo antes de Androidverify, como corresponde.
- Log de Edge del perfil aislado muestra errores de cache y ruta demasiado
  larga (0xCE/MAX_PATH). Se mueve la ubicación de perfiles futuros a un
  directorioUUID corto bajo el temporal aprobado, sin cambiar políticas de
  Windows, sandbox o CSP, y se añade fase de ejecución a diagnóstico.
  Repetición controlada pendiente para los tres casos completos.
- Segundo informe `phase-10-preview-browser-42a07be1-cc18-4e82-ab4d-7a8737d4b2d0.json`:
  baseline y fixed correctos otra vez; revoked se quedó en fase **encode** antes
  de crear `<img>`. El CLI dump-dom/tiempo virtual terminó mientras toBlob aún
  estaba pendiente: no acredita fallo de revocación ni de la app.
- Ajuste del harness: probar img/CSP directamente con BlobPNG válido creado
  síncronamente y dejar que el navegador cargue/decodifique el `<img>`.
  Conservar **las tres aserciones**, incluido error sinCSP para URLrevocada.
  No quitar esa prueba ni convertir ejecución incompleta enPASS. Los reportes
  previos se conservan. Normalizacióncanvas continúa en pruebas del adaptador;
  el nuevo ensayo aislado no se presenta como esa integración.

## Seguimiento

- Guía DEC078: selección/preview **BLOQUEADA por defecto reportado**, cancelar/
  cámara/fondo/temporales sin confirmación humana todavía. No continuar cámara
  como si selector hubiera pasado.
- Volver a probar fixture en el APK corregido antes de dar el defecto por cerrado.
  Navegador desktop no equivale a Android WebView ni UAT del componente Angular.
- No cambios backend/BD/API, reinicio del servicio, permisos o eliminación de
  datos. Estado operativo del API078 no revalidado en esta corrección.
- Propuesta de commit pendiente de autorización:
  `fix(receipts): allow local blob previews and detect image render failures`.
