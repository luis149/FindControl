# Revisión física aislada de reportes y CSV — DEC-067

- Fecha:2026-12-02. Estado **EN_PROGRESO**; fase9 no aprobada.
- Propietario conecta teléfono en casa y autoriza «hazlo» fuera de Plan.
- Preflight: InfinixX6885/Android15, USBADB autorizado, awake/unlocked y sin instrumentación activa.
- Responsable agente principal, Mobile/QA/Seguridad secuenciales; sin revisor independiente.
- RF10/11, CP035–038 parciales. No repetir ensayoSQL938ca41d consumado.

## Plan y aislamiento

1. Compilar variante **reportsReview**, paquete `ec.fincontrol.app.reportsreview`, independiente
   de la cuenta habitual y del APK de avisos. Instalar sin desinstalar ni borrar.
2. Angular/UI/clientes reales con **transporteAPI sintético** y almacenamiento de sesión
   **dobleRAM explícito**. No INTERNET, PostgreSQL, SessionVault/Keystore habitual ni servicios externos.
3. CsvExportPlugin productivo real y provider propio del paquete QA; SAF/chooser Android reales.
   Nunca automatizar envío a terceros o escoger una cuenta externa.
4. Botón humano inicia checksDOM: saldo histórico130.05 distinto de neto80.05/ingreso100.10/gasto20.05,
   mes vacío, filtros y error/reintento sintético. Capturas PixelCopy de ventana propia.
5. Humano cancela SAF, guarda CSV ficticio en Descargas local con nombre único y abre/cierra
   selector de compartir SIN enviar. Verificar cancelación/archivo elegido byteporbyte/cache/retirada/logout.
6. Extraer solo `result.json` y tres PNG bajo UUID de paquete QA; leer imágenes contra referencia,
   guardar evidencia y solicitar evaluación visual humana. Sin certificación por compilar.

## Archivos y hallazgo previo

- Nuevo sourceSet `frontend/android/app/src/reportsReview/`: Activity, pluginQA, sesiónDOBLE
  y dos scriptsfixtures/controles; manifest elimina MainActivity/proveedorlegacy/permiso de red.
  Conserva declaración heredada POST_NOTIFICATIONS para el análisis del código compartido,
  pero no registra BudgetAlerts ni solicita/concede permiso.
- `app/build.gradle` nueva variante, `operations/android-gradle.mjs reports-review` build+lint.
- `operations/collect-reports-review.mjs` flag/UUID/paquete/nombres fijos/PNGmagic/archivos exclusivos.
- `tests/reports-review.test.mjs`: cliente real contra doble y guardias de aislamiento/lifecycle.
- Corrección limitada en `ReportingComponent`: al regresar de selector, el `clear/load`
  borraba el mensaje genérico del resultado. Se conserva solo ese aviso sin cifras/rutas/CSV;
  datos/reportes/filtros siguen redactándose y sesión/destrucción invalidan operaciones.

## Estado de ejecución

- **FINAL AISLADO EN_REVISION:** humano confirma «revisión técnica completada» y
  autoriza extraer. Continuación `e309bb99-09cc-44d2-aaee-857b097a0ea2` del UUID
  `68a8b3e5-417a-464b-9b95-ef327483fadd`:11checkstrue, ochohistóricos+cacheactual/
  nueva sesiónficticialoginlogout/logoutcachefinal. [Evidencia completa](phase-09-reports-review-68a8b3e5-417a-464b-9b95-ef327483fadd/README.md).
  OriginalBLOQUEADApreservadohash8bdd77e7…dbef77, cachefinalsolomarcador, sinCSV.
  Sin repetirexportar, sin tocarcuenta/BD o borrararchivosexternos. Nojobsactivos.
  NoequivaleaAPI/TLS/PGrealAndroid/Excel/entregareceptor/TTL/procesomuerto ni aprobación9.
- **Corrección instalada:**113/113frontendPASS1884.3289ms; GradleBUILD SUCCESSFUL3m2s,
  Lint0errores16advertencias. Firma v2 y dosassetsQAfinalesSHA256 PASS. NuevoAPK
  SHA256 `1e8fa947b0380eb869a840d1e9ebdbb2ed73b0f07ca86a544cdaaab8d7b4c186`,
  4871139bytes. `install --no-streaming -r` Success y launcherCOLD/Statusok1323ms.
  Original en teléfono conserva SHA2568bdd77e7…dbef77 tras actualizar, sinborrado.
  Espera humana: **Retomar revisión guardada**, luego **Finalizar revisión**;
  no **Iniciar revisión**, ni CSVrepetidos. Continuación física aún PENDIENTE.
- **Corrección del arnés en curso (retoma autorizada «haz»):** tras reapertura, dumpUI
  acotado al paqueteQA mostró «Pulsa Iniciar revisión» aunque el JSON persistido
  conserva ocho checks. Causa comprobada: estado `id/checks/started` soloRAM y sin
  ruta de recuperación; la guía nueva no incorpora evidencia anterior.
- Nuevo botón **Retomar revisión guardada**, opt-in nativo, exige un único directorio
  propio/no symlink/UUID/schema conocido/ocho checksbooleantrue; no restaura tokens ni CSV.
  Escribe `continuation-UUID.json`, preserva `result.json`, etiqueta checks heredados
  como históricos y comprueba cacheactualvacía. Finalizar exige sesiónficticianueva
  login/logout y cachevacía; no afirma que se verificó el logout de la sesión perdida.
- Pruebas nuevas reproducen reapertura sinRAM, retoma sinexportar, rechazo de evidencia
  incompleta/cacheconarchivos y guardiasnativas; regresión/build/lint en curso.
  No reinstalada corrección aún. No pedir nuevas descargas/guardados/compartidos.
- Diagnóstico de UI: solo tras verificar QAforeground; primer dump a `/dev/tty` no
  devolvióXML. Segundo usó archivoUUID exclusivo temporal, filtró nodosQA y retiró
  solo ese XML enfinally. No se extrajeron contenidos de otras apps.
- Antes de actualizar: SHA256 del `result.json` en teléfono **coincide** con copia
  local original: `8bdd77e7dc4b9ba226e387330d0f8a0ee2f006f75e1ef57b3e94419515dbef77`.
  GuardiaGit589candidatos/0hallazgos y diffchecksin salida. No se altera evidencia anterior.
- **Evidencia recogida:** UUID `68a8b3e5-417a-464b-9b95-ef327483fadd`,
  [JSON/capturas/análisis](phase-09-reports-review-68a8b3e5-417a-464b-9b95-ef327483fadd/README.md).
  Ocho controlestrue, inclguardadobyteporbyte/SAFcancel/chooser; humano confirma recorrido.
  JSONoriginal **BLOQUEADA** por ausencia de `manual_temporary_cleanup` y
  `logout_and_cache_empty`. InspeccióncacheQA sinCSV, sinborrado. NofalsePASS;
  completar SOLOúltimosdoscontroles en guía, sinrepetirexportaciones.
- **INSTALADO/ABIERTO:** tras humano «ya esta», preflight despierto/desbloqueado PASS;
  APK previamente verificado instalado con `adb -s … install --no-streaming -r` **Success**,
  sin desinstalar/borrar, SOLO paquete `ec.fincontrol.app.reportsreview`.
  `am start -W` **Status:ok / COLD / ReportsReviewActivity**, TotalTime2003ms.
  Esperando que humano pulse **Iniciar revisión**. Lanzar Activity no acredita todavía
  checksDOM, guardado/compartido ni aceptación visual. No cuenta/BD habitual tocadas.
- **Vigente:** compilación final PASS1m15s y LintAndroid **0 errores/16 advertencias**
  tras forzar análisis/informe/verificación, sin supresiones. FirmaAPK v2 PASS.
  SHA256 `70887f86356b32edadb7a1b44110f000daaf71983b1b1b0a8947e4aef6a31bfa`.
  Dos assetsQA empaquetados coinciden por SHA256 con fuentes finales.
- Instalación todavía **NO realizada**: intento previo se detuvo en advertencia Java
  interpretada por PowerShell; corregida invocación con acceso nativo solo del proceso
  apksigner. Firma válida, luego preflight actual devolvió `PHONE_AWAKE_UNLOCKED_REQUIRED`.
  Teléfono conectado pero no satisface pantalla despierta/desbloqueada. No desbloquear
  ni cambiar ajustes desdeADB; esperar acción humana y repetir solo preflight/install.
  No repetir compilación ni ensayosSQL, no atribuir PASSfísico.
- Regresión final frontend: **109/109 PASS**, 3154.3145ms. Primera ejecución con
  guardia de extracción nueva:108/109; regex detectaba `process.env.ANDROID_HOME`
  como lectura de `.env`. Corregida para prohibir lecturas de archivos privados,
  conservando selección pública de SDK por entorno y controles de paquete/rutas.
- Primer build: TypeScript/lint/buildAngular/sync PASS, Java y APK compilados; LintAndroid
  detuvo entrega por NotificationPermission en clase compartida BudgetAlerts tras quitar
  su declaración de manifiesto. Se conserva declaración heredada, sin registrar plugin
  ni pedir permisos, sin baseline/supresión. Rebuild en curso; no instalar el intento fallido.
- Segundo build: mismo fallo con `lintReportReportsReview UP-TO-DATE`; inspección del
  manifiesto merged y aapt confirma POST_NOTIFICATIONS presente y INTERNET ausente.
  Se ejecuta análisis+informe+verificación Lint con `--rerun` de esas tareas para
  descartar caché obsoleta, sin desactivar controles. AssetsQA del APK contrastados
  por SHA256 con las dos fuentes finales: coinciden. Aún no se instala.
- Regresiónfrontend/lint/typecheck/capsync/buildvariante/lintAndroid en curso.
- Todavía no instalado ni ejecutado el APK nuevo; no hay resultado físico PASS.
- No nueva operación BD, credenciales, CA, firewall, permisosAndroid o cambios globales.
- Preparado no es validado. La APIreal/TLS/SQLreportes en Android es cobertura aparte
  pendiente; tampoco se acredita receptor externo/grants entreUIDs, TTL10min, proceso muerto,
  proveedor lento/error parcial o Excel mediante este arnés.

## Pasos humanos cuando el APK esté listo

1. Abrir **FinControl · Prueba de reportes**, pulsar **Iniciar revisión**.
2. Esperar mensaje automático correcto. En Reportes pulsar **Guardar CSV…** y **cancelar**
   selector; al volver, **Comprobar cancelación** en panelQA.
3. Guardar otra vez en **Descargas local**, renombrando a `fincontrol-prueba-UUID.csv` para
   no sobrescribir archivos propios; **Comprobar guardado**. Solo lee URI recién elegido.
4. **Compartir CSV…**, revisar selector y volver **sin enviar**; **Comprobar selector**.
5. **Retirar copias temporales**, **Comprobar retirada**, Perfil → **Cerrar sesión**,
   **Finalizar revisión**. Informar UUID y valoración visual.

El CSV guardado queda bajo control del humano y no se borra automáticamente. No
confundir chooser abierto con entrega ni limpieza de cache con retirada de copias externas.
