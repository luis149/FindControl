# Fase9 — Android con API HTTPS/PostgreSQL reales y revisión Excel

- DEC-068/069/070. Última evidencia2026-12-03. Estado **EN_REVISION**, aprobación fase9 pendiente.
- Propietario «haz» fueraPlan autoriza continuar los dos pendientes explicados:
  Excel con CSV ficticio y ensayo Android con API/BD de pruebas aisladas.
- Responsable agente principal, Backend/Mobile/QA/Seguridad secuenciales, sin revisión independiente.
- RF10/11, CP035–038 parciales; RNF01/02/03/05/06/07/08/09, RB01/04/06/08/09.

## Alcance nuevo autorizado

No se repite `test:db:reports`938ca41d ni ensayos8/7 consumados.
Este escenario añade el transporte **AndroidAngular→HTTPS→API→PostgreSQLtest**,
descargaCSV del cliente real→CsvExportPluginreal→cacheprivada→SAFcancel→logout.
La sesión usa adaptador **RAMdebug explícito**, no SessionVault/Keystore habitual.
No guarda documento externo ni envía a destinatarios, no nueva prueba de compartir.

### Archivos / plan de ejecución

- `backend/operations/verify-mobile-reports-network.mjs` y pruebas:
  flag específico `--confirm-test-mobile-reports-https-own-cleanup`, `test:mobile:reports`.
  Preflightdispositivoúnico/awake/unlocked/sininstrumentación/no3443/reverseprevio,
  cacheCSVsinarchivos, fixtureUUIDausente, TLSvigente/cadena/SAN/key.
- Reutiliza **guardias** `ReportsTrialScope`, no el ejecutorSQL anterior:
  exclusivamente `fincontrol_test` vacía/marcada, migrador/app limitados y sin
  accesoDEV, hashescore/grants revisados/bloqueo/exclusividad.
- Migra core+grants solo test, crea A/B porAPI y cuatro movimientos porAPI:
  A50.00históricoNov +100.10Dec −20.05Dec =130.05histórico/80.05netoDec;
  B999.00independiente. CSVexpense/categoría/fechas contiene solo el gastoA y texto
  `=1+1` neutralizado/comillas/CRLF/Unicode. 401anónimo yBsinfilasA.
- API observa solicitudes reales de teléfono, compara bytesCSV contra serializador
  real y hash de archivo nativo; no fixtures de respuesta ni fetchsustituido.
- `ReportsNetworkActivity` debug/noexportada, tarea con affinity propia para no
  reanudar MainActivity al terminar, pluginsSOLOCsvExport/App/sesiónRAMdoble;
  solo redHTTPSlocalhost3443/rutas aprobadas, sin bypassTLS.
- `ReportsNetworkInstrumentedTest`: loginficticio desdefixtureprivadoUUID, UIreal
  Inicio/saldohistórico/mesvacío/reportes/filtrocategory, editarTipoSINconsultar,
  GuardarCSVreal→compararcachebytes→comprobarDocumentsUI→BACKsinseleccionardestino,
  estado cancelado/cachevacía/logoutreal. Nunca MainActivity/SessionVault ni cuenta habitual.
- Actualizar APKdebug y testAPK con-r/sinborrar datos después de build/verificación,
  iniciarSOLO instrumentación indicada, no abrir app habitual durante servidor de prueba.
- Cerrar API/pool, retirar solo reverse creado y fixtureprivadoUUID. Antes de retirar
  SQLown, validar snapshot/inventario/propietario/semillas/IDs/emails/4movimientos/
  4historiales/tokens/sesiones exactos, bloquear/tablas/exclusividad/revalidar.
  Solo éxito completo permite `removeOwn`; fallo preservaSQL, no retry/recoveryautomáticos.

## Excel manual — sin eludir política

- Inspección: políticasporámbitoUndefined; scriptPS1 sigue sin habilitarse, no cambio/bypass.
- ExcelOffice16x86 instalado, ningún procesoExcel previo listado. Lanzamiento `/x`
  con archivoCSV ficticio verificado porhash, PIDpropio5344, nuevefilas del serializador
  real: `.tools/csv-sheet-review-29b89e8b-df58-4f78-b768-157b40acea50/fincontrol-sintetico.csv`.
- No automatizaciónCOM ni HasFormulas ejecutados; no lectura de libros del propietario,
  macros/eventos/configuración global cambiados. No datos reales ni documentos externos.
- Humano debe revisar7columnas/20.05USD (o20,05segúnformato)/Unicode/saltos y ataques
  como texto,no2. Si una sola columna, importar con separadorcoma/UTF8 y comprobar
  decimalpunto sin cambiar separadorglobal. No habilitar contenido/macros.
- **Revisión manual de Excel satisfactoria:** el 2026-12-02 el propietario respondió
  «si» a la comprobación de siete columnas, acentos/🌿 correctos y `=1+1` como texto,
  no `2`. Esto acredita esas comprobaciones visuales, no inspección automática
  `HasFormula`, tipo numérico de todas las celdas ni prueba de todos los vectores.

## Estado de verificación

### Resultado vigente — ensayo corregido1bcf9e4a PASS

- [Informe1bcf9e4a](phase-09-mobile-reports-network-1bcf9e4a-1561-4a0b-a021-ea202592dd58.json)
  `stage=completed/status=EN_REVISION`, **Android1/1PASS6.017s**, seis
  comprobacionesgenerales y seischeckpointsAndroidtrue. SHA256
  `ab02e666b9f35f1aa24cc851d84edf4f71bc3ba3279ef4ab490e1951593f21ce`.
- LoginAngular/HTTPS/PostgreSQLreal observado, sinAPIdouble; sesiónRAMdebug
  explícita, no SessionVaulthabitual. CORSOPTIONS204 separado y GETCSV200
  filtrogasto/bytesexactos validados en servidor; hashdelCSVcache coincide.
- Inicio: 130.05histórico separado de100.10ingresos/20.05gastos/80.05netomensual,
  saldoocultable y mesoctubrevacío. Reportes:filtrosfechas/tipo/categoría,
  ediciónsinconsultar no cambia filtroCSVaplicado. SAFcancelreal/cachevacía y
  logoutreal observado/revocaciónSQLverificada. B999.00sin cambios/anónimo401.
- Retiradaown únicamente trasfixtures/historial/tokens/snapshot/inventario/
  locks/ownerexactos, `own_objects_removed=true/final_test_empty_verified=true`.
  API/reverse/fixtureUUIDcerrados/retirados. Postflightindependiente sinlistener3443/
  instrumentación/reverse, cachehabitualsolo`.fincontrol-csv-owner`.
- Recuperación previae816c2e9 [delimitadaDEC070](phase-09-mobile-reports-recovery-99c578.md)
  pasó y queda consumada; originalfallido99c578SHA24146ecc…630d4f sin alterar.
  No repetir estos ensayos ni limpiar otra vez. Nojobsactivos.
- Regresión238/238backend y114/114frontend previos; cambiosúltimos soloarnés
  backend, no API/APK/negocio. Androidbuild previo/firma/assetsvigentes.
  No DEV/cuentaowner/documentoexterno/entregaterceros.

### Cobertura y límites de cierre

| Caso | Evidencia acumulada | Límite |
|---|---|---|
| CP035 | SQL938ca41d: edición/borrado/consistencia; QAvisualDEC067; Androidreal1bcf9e4a: saldo/totales | No flujo de edición/borrado E2E en este ensayo de reportes |
| CP036 | SQL938ca41d: Guayaquil/UTC/DST23h; Androidreal: periodos/mesvacío/USD | No todas las zonas en teléfono |
| CP037 | SQLA/B/anónimo + AndroidHTTPSCSVfiltrado/hashcache/filtroaplicado | Sin documento externo nuevo en el ensayo conectado; guardadoQA previo separado |
| CP038 | Serializador/cliente prueban =,+,-,@/comillas/CRLF; Excelhumano7columnas/Unicode/=texto,no2 | No HasFormula automático ni confirmación visual exhaustiva de todos los vectores: no certificarCP038integral |

- Recepciónentreapps/grantscrossUID/TTL10min/procesomuerto/proveedoreslentos/
  accesibilidadintegral/rendimientop95 siguen sin acreditar. InstalaciónPCajena
  tampoco comprobada. Son límites registrados, no éxitos ni omisiones silenciosas.
- **Siguiente:** revisión humana de evidencia/cobertura y pendientes de CP038
  antes de solicitar aprobación de fase. Sin fase10, publicación ni commit/push.
- Los apartados inferiores documentan el historial, no el estado operativo actual.

### Corrección local del observador CORS — DEC-069, 2026-12-03

- Propietario «SI» autoriza **diagnosticar/corregir sin borrar SQL ni repetir el ensayo**.
- Reproducción local mediante `createApp`/Fastify/CORS reales y dobles explícitos
  de auth/BD/repositorio: `OPTIONS /v1/reports/transactions.csv?...type=expense`
  con Origin `https://localhost` y preflight Authorization devolvió **500** al
  aplicar el hook original. No listener/SQL/teléfono utilizados.
- Defecto confirmado: el hook `onSend` del runner validaba toda respuesta exitosa
  de esa ruta como contenido CSV. CORS responde OPTIONS204 sin ese contenido;
  comparar/hashar el cuerpo vacío dispara error y el GET del navegador no puede
  continuar. El host no necesita ese preflight: explica que su CSV pasara.
- Corrección **solo del arnés**, no producción/API ni APK:
  `verifyAndroidCsvResponse` valida únicamente métodoGET/rutaCSV/status200;
  OPTIONS no se hashea ni se declara CSV recibido. Conserva comprobación exacta
  de bytes y filtroexpense; errores/otras rutas/métodos no acreditan éxito.
- Regresión nueva: preflight real204 sin llamada de repositorio ni flagCSV,
  seguido de GET200/bytesexactos/flagtrue; origen ajeno no recibe permisoCORS.
  Casos negativos adicionales verifican que filtros/bytes alterados siguen fallando.
- Este defecto reproducido es compatible con el fallo99c578d9, pero el informe
  original no registró métodos/statusCSV: **no reescribirlo como diagnóstico
  de red observado en el teléfono**. La corrección física sigue sin revalidar.
- Sintaxis/lint/typecheck/build/regresión backend **PASS: 235/235 pruebas,
  0 fallos, 44.289s**, incluidas ambas regresiones nuevas
  (job `sh_23e273ac5001g2VKv7Oy46Dlda` finalizado). Guardia del repositorio:
  598candidatos/0hallazgos dentro de su alcance; `git diff --check` sin errores,
  JSONoriginal confirmado porhash y sinlistener3443. No nuevo ensayo físico, servidor real,
  conexión/lectura/retirada SQL, instalación ni modificación del originalJSON.
- Continúa integraciónBLOQUEADA; futura recuperación/continuación requiere
  autorización específica e inventario propio verificado, no runnerbasevacía.
- Propuesta de commit pendiente de permiso: `fix(test): ignore CORS preflight in report CSV observer`.

### Resultado real 2026-12-03 — BLOQUEADA

- Ensayo `99c578d9-e30b-4f39-8720-5c83054733f6`, ejecutado **una vez** con
  `npm.cmd run test:mobile:reports`; buildbackend PASS, runner salida1.
  [JSON original](phase-09-mobile-reports-network-99c578d9-e30b-4f39-8720-5c83054733f6.json)
  conservado SHA256 `24146eccde6e860ce8914e26bc7efd6d022b10d7b5ab829b9433328d69630d4f`.
- Guardias de dispositivo/TLS/base vacía/roles/marcadores/bloqueo PASS.
  Migración y permisos confirmados **solo fincontrol_test**; cuatro movimientos
  sintéticos A/B por API y CSV exacto/anónimo401/aislamiento B PASS.
- Teléfono inició sesión contra HTTPS/API/PostgreSQL reales
  (`phone_real_login_verified=true`). Instrumentación falló a los25.105s con
  `REPORTS_NATIVE_CSV_NOT_CREATED`, `ReportsNetworkInstrumentedTest.java:102`.
  No se observó CSV válido en caché durante la espera; la causa raíz no está
  establecida. No afirmar defecto del plugin frente a red/cliente/arnés sin evidencia.
- Los seis booleanos finales Android son false porque `addResults` solo se llama
  al final del test. No son evidencia de seis fallos independientes ni una
  certificación persistida de las comprobaciones anteriores. JUnit no pasó;
  no se completaron SAFcancel/logout de esta sesión ficticia.
- Finalizador confirmó APIcerrada/reverseretirado/fixtureprivadoUUIDretirado.
  Postflight independiente: sin listener3443, sin ActiveInstrumentation,
  reversevacío; caché paquetehabitual contiene solo `.fincontrol-csv-owner`.
  Sin documento externo creado ni envío a terceros.
- **SQL conservado intencionadamente:** `migration_committed=true`,
  `own_objects_removed=false`; no borrado/retirada/reintento/recuperación automática.
  No consultas adicionales a SQL ni acceso a DEV/cuenta habitual.
- **Siguiente decisión humana:** autorizar diagnóstico/corrección y diseñar,
  revisar y autorizar por separado recuperación/continuación con alcance UUID,
  inventario/fixtures/propiedad verificados. No ejecutar otra vez el runner que
  requiere base vacía ni limpiar datos para forzar el preflight.
- Fase9 **BLOQUEADA** para esta integración, aprobación pendiente; Excel manual y
  revisión aisladaDEC067 mantienen su evidencia y no deben repetirse.

### Retoma 2026-12-03

- Actualización: hashes/firma v2/ausencia de instrumentación PASS; ambos APKs
  instalados con `--no-streaming -r`, Success, sin borrar datos ni abrir app habitual.
  Lanzado una vez `npm.cmd run test:mobile:reports` (buildbackend+runnernuevo).
  Resultado pendiente de notificación; no afirmar integración PASS todavía.
- Propietario «Comienza» fuera de Plan ratifica la ejecución del ensayo ya delimitado.
- Git conserva rama `feature/f09-dashboard-reports`, archivos sin seguimiento y
  trabajo previo sin descartar; Node22.23.5/npm10.9.9.
- Teléfono148027057P015192 conectado y ahora AWAKE/showing=false; reversevacío.
- En curso comprobación de hashes/firma de ambos APK, ausencia de instrumentación
  y actualización `install --no-streaming -r`, sin iniciar MainActivity ni borrar
  datos/conceder permisos. Esperar resultado antes de ejecutar el runner una vez.
- Responsable agente principal asume roles secuenciales; revisión independiente
  no disponible. RF10/11 y criterios de aislamiento/exactitud/CSV del plan vigente.

- Backend: sintaxis/lint/typecheck/build y **233/233 pruebas PASS**.
  Frontend **114/114 PASS**, lint/typecheck/build/cap:sync PASS; Androidverify
  **BUILD SUCCESSFUL 2m19s**, Lint **0 errores/17 advertencias**.
- APKdebug SHA256 `65347850b7bb75b860f6d9571df568f33a523e03fd403b249b78bc3ed9d108d9`;
  testAPK `20da91c96b35ad6097268b81617f0705ef2ea49461d94d5442451e299c092a33`.
  Ambos firma v2 válida, certificado SHA256
  `745784dac29c37e1d818329d134763ddce4dc796f2f37de2a8240dab4199d92d`.
  Asset reportes empaquetado igual a build actual SHA256
  `3140342a78d5770a5887e5e56f41fbad482ea345ea36c122d3671420f59bd78e`.
  Permisos INTERNET/POST_NOTIFICATIONS declarados; no concesión ni petición nueva.
- **Espera operativa:** ADB148027057P015192 conectado, pero
  `interactiveState=INTERACTIVE_STATE_SLEEP`, `showing=true`.
  Se detuvo antes de instalar o ejecutar runner/SQL/API/reverse/instrumentación.
  Lista reverse vacía; `cache/csv-exports` del paquete habitual no existe
  (no se creó ni modificó). No confundir con cache del paquete QA separado.
  Siguiente: humano despierta/desbloquea y mantiene teléfono disponible,
  repetir solo preflight no consumado, instalar-r APKs verificados y ejecutar ensayo nuevo una vez.
- No confundir instrumentación compilada con ejecutada, ni sesiónRAMdoble con
  almacenamientoKeystorereal. El ensayo no acredita rendimiento/p95/TTL/procesomuerto/
  recepción entreapps ni publicación. Revisión aisladaDEC067 completada, no repetirla.
- Riesgos: TLSexpirado/CAAndroidnoadmitida, proveedorSAFdistinto, dispositivo bloqueado,
  estadoBDno vacío o conexionesajenas. Todos detienen ensayo sin relajar controles.
- Propuesta futura de commit, previa autorización: `test(reports): verify Android HTTPS PostgreSQL report flow`.
- Siguiente: leer resultados locales, inspeccionarfirma/APKs y preflight, ejecutar **una vez**
  escenario nuevo autorizado; inspeccionarJSONfinal y detenerse ante fallo que conserveSQL.
