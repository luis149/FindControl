# Fase 10 — Facturas y OCR

## DEC-085 — Publicación del avance de fuentes
- Commitce9ab9d/push verificados en feature/f10-receipt-review del remoto
  autorizado,659archivos;238backend/154frontend/6guardiaPASS.
  [Evidencia](../test-results/github-initial-upload.md).
- No cambia fase10EN_PROGRESO ni pendientes de cámara/OCR.

## DEC-084 — Conectividad operativa
- ReverseUSB3443 ausente/restaurado sin reinicio de API. HTTPS/BD/CORS correctos,
  retest humano pendiente. [Evidencia](../test-results/phase-10-usb-reconnect.md).
- Fase10 EN_PROGRESO; diagnóstico cámara/OCR sin cambios.

## DEC-083 — APK diagnóstico instalado
- Actualización autorizada, Success/hash7f28f44b… verificado, datos conservados.
  API existente revalidada/TLS/BD/CORS/USB correctos, sin reinicio.
- [Evidencia y siguiente retest humano](../test-results/phase-10-diagnostic-install.md).
  Cámara sigue sin causa determinada; no OCR real ni aprobaciónfase10.

## DEC-082 — Retorno de foto en diagnóstico
- Reporte humano despuésdetomarfoto; causaNOdeterminada. Códigos nativos y
  mensajes TS diferenciados, sin filtros de tamaño/formato relajados.
- [Pruebas y alcance](../test-results/phase-10-camera-diagnostics.md).
  Validación/build PASS:154frontend/17JVM,LintAndroid0errores17advertencias;
  APKdiagnóstico7f28f44b… noinstalado. No fotografía real obtenida ni captura resuelta/
  UAT/instalación nueva. Fase10EN_PROGRESO/noaprobada.


- **DEC081 vigente:** APIreabierta conpermiso, HTTPS/CORS/BD/USBverificados,
  temporizadorconfigurado2h. [Evidencia](../test-results/phase-10-api-reopen.md).
  APKfix080 instalado; retestvisual humano pendiente, no aprobaciónfase10.

- **Operación vigente:** API078 terminó (api_stopped2026-12-04T13:13:34.629Z),
  no reiniciada. APKfixDEC080 instalado; retesthumano todavía pendiente.

## DEC-080 — APK de corrección instalado, validación humana pendiente
- Actualización-r autorizada ySuccess, hash5dc18c20…5a4da9 comprobado.
  Servicio existente ready200/USB yfixtureficticio correctos; sin borrar/reiniciar.
- [Retest requerido](../test-results/phase-10-preview-fix-install.md):
  seleccionar/mostrarimagen/cancelar. No confirmar cámara o UAT por instalación.
  Mantener fase10EN_PROGRESO/aprobaciónPENDIENTE.


## DEC-079 final — APK corregido, revisión humana pendiente
- FixCSPblobsoloimg/renderingloaderror/timeout15s, APK5dc18c20…5a4da9/
  5054180bytes generado y verificado sin alterar8DEX/manifest/permisos.
- 152/152frontend/lint/typecheck/build/sync/AndroidverifyPASS, navegadorreal3/3,
  Lint0err17avisos/JVM15cached sinfallos. [Evidencia](../test-results/phase-10-preview-fix.md).
- No instalación/retestAndroid. Incidencia física sigue BLOQUEADA hasta revisión
  humana; incrementoEN_REVISION/fase10EN_PROGRESO/noaprobada.

## DEC-079 — Defecto de imagen no visible en validación
- Reporte humano de dimensiones sinimagen bloquea revisiónpreview078.
  [Diagnóstico, corrección y pruebas](../test-results/phase-10-preview-fix.md).
- CSPblobsoloimg + rendering/load/error/timeout, sinampliarautorización/
  scripts/conexiones. Regresión/navegadorrealaislado/Androidbuild en curso.
  Requiere retest humano; no cámara/UAT completa ni aprobaciónfase10.


## DEC-078 — Preparación de validación física manual EN_PROGRESO
- Propietario autoriza actualizar y probar. APKprincipal instalado-rSuccess/
  hashverificado, sin borrar datos. API HTTPSlocal y USB listos, máx2h.
- FixturePNGficticio en Descargas con hashverificado; Node/PNG/CRC/EEXIST
  comprobados. [Guía y evidencia](../test-results/phase-10-camera-manual.md).
- Pendiente respuesta humana sobre selector/preview/cámara/cancel/fondo/
  temporales. No declarar cámara/decoderAndroidrealPASS por esta preparación.
  Fase10 EN_PROGRESO/noaprobada, OCR/API/duplicados pendientes.

## DEC-077 final — APK cámara/selección EN_REVISION
- Nuevo FinControl-fase10-camara-local-debug.apk,5054180bytes/
  SHAba2c02d8…f8bd258; firma/ec.fincontrol.app/providerprivado/19assets verificados.
- **150/150frontend+15/15JVM PASS**, lint/typecheck/build/sync/AndroidverifyPASS;
  Lint0err17avisos. GuardiasdeTTLporcall y loadsinpendiente revalidadas.
  [Resultados y límites](../test-results/phase-10-camera-local.md).
- No instalación/pruebacámarafísica/OCR/API de facturas. RequierevalidaciónAndroid
  sintética y elecciónmotor. Fase10 EN_PROGRESO/noaprobada.
- API manual DEC075 llegó al límite2h y se apagó; no reiniciada por esta tarea.

## DEC-077 — Cámara delegada en implementación
- Continuación autorizada. PluginAndroidpropio con temporales privados, grants
  acotados, TTL/limpieza/validación, sinOCR/API. Integración enpreview076.
- [Pruebas y límites](../test-results/phase-10-camera-local.md).
  Regresión/sync/Androidverify en curso, sinresultadofinal/instalación/pruebafísica.
  Fase10EN_PROGRESO/noaprobada.


## DEC-076 final — Selección y vista previa EN_REVISION
- **143/143 frontend PASS5.206s**, lint/typecheck/build PASS55.696s.
  Guardia633/0hallazgos limitados y diffcheck correctos.
- [Evidencia](../test-results/phase-10-image-preview.md). No cap:sync/APK/install
  ni validación nueva del selector/decoder real en Android. APK anterior intacto.
- Cámara, OCR/API/duplicados y pruebas completas pendientes; no cierre de fase.

## DEC-076 — Continuación autorizada: selector y vista local
- Revisión manual de demo instalada positiva según propietario; login confirmado.
- Nuevo incremento de selección JPEG/PNG/vista local separada, sin cámara/OCR/API.
  [Archivos, límites y pruebas](../test-results/phase-10-image-preview.md).
- Validación local en curso; Android/decoder reales pendientes. Mantener
  fase10 EN_PROGRESO y aprobación de fase10 PENDIENTE.


## DEC-075 — Preparar acceso al APK instalado
- Propietario informa instalación y autoriza recuperar correo/abrir API.
  Consulta READ ONLY, contraseña intacta; HTTPS/BD/CORS correctos y USB3443 activo.
- [Evidencia y cierre](../test-results/local-access-recall.md). API temporal2h,
  login y revisión visual manual pendientes. No habilita OCR/API de facturas
  ni cierra fase10, que sigue EN_PROGRESO.

## DEC-074 vigente final — Demo incluida en APK principal
- ArtefactoFinControl-fase10-revision-demo-debug.apk, ec.fincontrol.app,
  5054014bytes/SHA3a38d069…4263f0; firma/package/launcher/19assets actualesPASS.
- Frontend136/136/sync/AndroidverifyPASS; Lint0err17avisos/JVMXML11cachedsinfallos.
  [Informe y límites](../test-results/phase-10-main-apk.md).
- No instalado/renderAndroid nuevo/OCRreal/API nueva. Fase10EN_PROGRESO,
  incrementoEN_REVISION/aprobaciónpendiente, APKs previos conservados.

## DEC-074 — APK principal solicitado, en compilación
- Incluir pantalla73 en paqueteec.fincontrol.app/debuglocal/firmaexistente.
  [Comandos/guardias/artefacto previsto](../test-results/phase-10-main-apk.md).
- NoQA/sininstalar/publicar/activarOCR. Artefacto ybuildpendientes de resultado.
  Mantener revisiónvisualAndroid/APIreal/OCRreal y aprobaciónfase10 pendientes.

## DEC-073 vigente final — Pantalla local EN_REVISION
- **136/136frontendPASS3.108s**, lint/typecheck/buildAngularPASS24.356s, sinjobs.
  UIdeejemplo desdePerfil/cinco pestañas/atrás conservados; formularioeditado/
  confirmación/borradorNOguardado/cancelaciónlimpiezaymensajesficticios.
- [Archivos/resultados/límites](../test-results/phase-10-receipt-screen.md).
  No API/SQL/motor/cámara/instalación nueva; visualAndroid/UAT pendientes.
  No confundir con el11/11delcoreWebView72. Fase10EN_PROGRESO/noaprobada.

## DEC-073 vigente — Pantalla ficticia en implementación
- Primera regresión135/136PASS; avisoUI se reformuló para cumplir explícitamente
  la comprobación de no transferencia, sin quitar prueba. Revalidación en curso.
- Propietario «COMIENZA» autoriza UI local de revisión/corrección/confirmación/
  cancelación, sin OCR/API reales. [Archivos/recorrido/pruebas/límites](../test-results/phase-10-receipt-screen.md).
- Entrada desde Perfil, cinco pestañas preservadas, controlador solo RAM,
  categorías/sesión/adaptador ficticios explícitos. No movimiento automático
  ni transferencia de candidatos al registro manual.
- Regresión/lint/typecheck/build en curso; no nueva prueba física/instalación.
  Fase10 EN_PROGRESO y fase9 EN_REVISION, aprobación pendiente.

## DEC-072 vigente final — Ensayo local físico EN_REVISION
- [e14043ce](../test-results/phase-10-local-android.md): **11/11checks true,
  15.093s** en WebViewreal con móduloTSreal/adaptadorysesiónficticios.
  Incluye timeoutreal15s; NOOCRreal ni API/SQL/UAT/JUnit.
- AppQAseparada instalada y detenida, postflightsinproceso, JSONhostynativo
  originales preservados; nojobs/no repetir. No cuenta habitual ni datos reales.
- Frontend126/126PASS/lint/typecheck/assets/Androidbuild/firma/ZIP/permisosPASS,
  Lint0errores17avisos. Fase10sigueEN_PROGRESO, aprobación pendiente.
  Historial inferior de build/espera se conserva.

## DEC-072 — Ensayo local Android autorizado, en preparación
- Buildincrementalfinal1m31s/Lint0err17warnings/firma/permisos/ZIPassetsPASS.
  Instalación-rSOLOQA y ejecución de ensayo local en curso una vez;
  resultado físico todavía pendiente.
- Resultado local126/126frontend/sintaxis/lint/typecheck/assetsPASS; primer
  Androidbuild5m32s/Lint0errores17advertenciasPASS. Buildincrementalfinal en curso,
  todavía sin instalación ni evidencia física de10.
- Propietario «si» autoriza APK aislado para ejecutar validaciones/revisión/
  cancelación con adaptador ficticio explícito, no OCR real.
- [Plan/archivos/once comprobaciones/guardias](../test-results/phase-10-local-android.md).
  Nuevo paqueteec.fincontrol.app.receiptreview sinred/cuenta/bridge.
- Regresión/build/Lint en curso, no APKinstalado ni evidencia física nueva aún.
  Fase10 sigueEN_PROGRESO/noaprobada; APIreal diferida.

- Estado: **EN_PROGRESO**, primer incremento local.
- Estado del incremento local: **EN_REVISION**, validación completada sin motor/API.
- Fecha: 2026-12-03. Decisión: DEC-071.
- Responsable: agente principal; roles Analista/Arquitectura/Mobile/QA/Seguridad
  secuenciales. Sin revisión independiente.
- Aprobación de fase 10: **PENDIENTE**.
- Dependencias: fases 0–8 APROBADAS; fase 9 **EN_REVISION**, no aprobada.
  El propietario autoriza explícitamente adelantar esta preparación y revisar
  fase 9 después. No se declara cumplida ni omitida la revisión de fase 9.
- Autorización: ante confirmación explícita de iniciar fase 10 dejando fase 9
  pendiente, propietario «si de momento pero ya luego la implementeras en la API
  rwal». Integración real diferida, no autorización de servicios/costes/producción.
- Rama: `feature/f10-receipt-review`; creada desde el estado local existente,
  sin descartar archivos sin seguimiento ni hacer staging/commits/push.

## Objetivo del incremento

Preparar validación y revisión local de candidatos, sin motor ni captura/API,
para que ningún texto extraído cree gastos antes de revisión humana.

RF12/RF13, HU08, RNF01/02/03/05/06/07/09/10, RB01/05/06/08/09.
Casos CP040–043; distinguir pruebas unitarias de integración y Android reales.

## Plan y archivos

1. [Contrato local y límites](../architecture/receipt-review.md).
2. `frontend/src/app/core/receipt-review.ts`: firmas/tamaño/MIME iniciales,
   candidatos estrictos, sesión/consentimiento/disponibilidad, cancelación/timeout,
   revisión humana y borrador exacto; sin red/almacenamiento/registro.
3. `frontend/tests/receipt-review.test.mjs` y `frontend/tsconfig.tests.json`:
   dobles explícitos, ataques/esquemas/errores/montos/fechas/sesiones/concurrencia.
4. Actualizar estado, decisiones, requisitos y handoff con resultados reales.

## Estado de tareas

- Implementadas en código: validadores y flujo local de revisión; motor
  predeterminado no disponible, no importado por las pantallas productivas.
- Referencia oficial leída; propuesta de recorrido desde Perfil documentada,
  sin pantalla, captura ni cambio de navegación implementados.
- Resultado final: **123/123 PASS**, 0 fallos, 2.838s, incluidos nueve casos nuevos;
  lint/typecheck/buildfrontend PASS. BuildAngular43.791s, sin pantallas nuevas.
  Primera regresión **123/123 PASS**, 0 fallos, 5.422s. Lint detectó dos errores
  (`require-await` y `no-unsafe-argument`) en el módulo nuevo, corregidos sin
  suprimir reglas; la validación final posterior pasó.
- Pendientes: elección de motor, cámara/galería/permisos, previsualización/UI,
  decodificación segura/EXIF/píxeles, duplicados, contratos y API/backend real,
  migraciones/almacenamiento privado si proceden, pruebas A/B/anónimo/SQL/Android.

## Comandos y evidencia

| Comando | Resultado |
|---|---|
| `git status --short`, `git branch --show-current`, `node -v`, `npm.cmd -v` | Estado previo conservado, Node22.23.5/npm10.9.9 |
| `git switch -c feature/f10-receipt-review` | Rama creada sin sobrescritura |
| `node operations/mobile-node.mjs npm test` | Final123/123PASS,0fallos/omitidas,2838.4791ms |
| `node operations/mobile-node.mjs npm run lint` | PASS final tras corrección de2errores iniciales |
| `node operations/mobile-node.mjs npm run typecheck` | PASS |
| `node operations/mobile-node.mjs npm run build` | PASS,43.791s |

Job inicial `sh_23e46c822001n4GOz0SZfKKZqU` terminado con fallo de lint.
Job final `sh_23e494c74001vOvOXgWFMpOJ1f` completado satisfactoriamente; sin jobs activos.
No cap:sync/Gradle/APK/ADB/instalación ni ensayos SQL en este incremento.
- Guardia de repositorio607candidatos/0hallazgos dentro de su alcance;
  `git diff --check` sin errores y stagingvacío.

## Riesgos y aceptación

- Firma inicial no acredita imagen decodificable o segura; prueba de bytes
  sintéticos no equivale a extraer texto de una factura.
- Abort/timeout acota espera, no CPU síncrona del motor.
- Catálogo/candidatos locales no prueban propiedad ni autorización en backend.
- Sin detección de duplicados ni confirmación idempotente en API: CP042/043 no
  completos, aunque el borrador local exija confirmación explícita.
- Sin consentimiento de datos reales ni proveedor externo; conservar OCR apagado.
- No heredar una aprobación de fase por adelantar preparación. Revisión fase 9
  de CSV `+`, `-`, `@` sigue pendiente, evidencia previa no se repite por inercia.

Propuesta de commit, pendiente de autorización:
`feat(receipts): prepare local receipt review validation`.

Siguiente: revisar el incremento local y acordar la siguiente tarea acotada
(interfaz de revisión o evaluación de motor). API real permanece diferida por
instrucción humana. No afirmar cierre de fase10 ni iniciar fase11.
