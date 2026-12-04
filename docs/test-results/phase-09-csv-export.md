# Fase9 — Guardado y compartido CSV Android

## Resultado final local — sustituye menciones «en curso» del historial inferior

- **EN_REVISION local**, fase9 **EN_PROGRESO**; aprobación humana y revisión independiente pendientes.
- Regresión final: **105/105 frontend PASS**, 1904.6991ms. Lint y typecheck PASS; build/cap sync PASS.
- `npm run android:verify`: **BUILD SUCCESSFUL en 2m**; APK debug y APK de instrumentación compilados, sin ejecutar instrumentación. Android Lint: **0 errores, 17 advertencias** (toolchain, recursos y WebView de revisión, sin silenciarlas).
- XML JUnit: **11/11 PASS**, cero errores/fallos: CsvExportFilesTest5, SessionCipherTest5 y ExampleUnitTest1. Son pruebas JVM, no pruebas físicas de SAF/compartido.
- Inspección aapt: paquete `ec.fincontrol.app`, minSDK26/target37, proveedor `ec.fincontrol.app.CsvExportProvider`/autoridad `ec.fincontrol.app.csvexports` presentes; sin permisos READ/WRITE_EXTERNAL_STORAGE ni MANAGE_EXTERNAL_STORAGE.
- Firma verificada con apksigner: **v2 válida**. Assets de `frontend/www` contrastados por SHA256 con cada entrada empaquetada, sin assets ausentes/desactualizados.
- Artefacto copiado sin sobrescritura: **`FinControl-fase09-csv-debug.apk`**, raíz del repositorio, **5 054 014 bytes**. SHA256: `a93a999be160e79972e0b69cc05c6d7fcb98caf0c62babdb7c309e682831e87d`. Se conserva `FinControl-Prueba-Avisos.apk`.
- Sin instalaciones/ADB/ensayo nuevo de BD, ni cambios de política Windows. Excel y Android físico pendientes según límites inferiores.
- `git diff --check` sin salida y staging vacío; el árbol de implementación/documentación permanece untracked, por lo que ese diff **no constituye revisión completa de los archivos nuevos**. No commit/push/PR. Propuesta futura, sujeta a autorización: `feat(reports): add authenticated Android CSV export`.

- Fecha:2026-12-02. Decisión DEC-065.
- Estado: **EN_PROGRESO**, implementación y pruebas locales preparadas; compilación Android final en curso. Validación física PENDIENTE; Excel automatizado BLOQUEADA.
- Propietario «pues hazlo» tras explicar implementación/localtests/compilaciónAPK sin teléfono. Mantener DEC-063: pruebas Android reales **al final, con USB en casa**.
- Responsable: agente principal, Mobile/Seguridad/QA/DevOps secuenciales, sin revisión independiente.
- RF11/HU07, RNF01/02/03/05/06/07/09 y RB06/08/09; CP038 parcial, sin aceptación9.

## Diseño y archivos

- `frontend/src/app/core/csv-export.ts`: lector streaming UTF8fatal, máximo5MiB y16384chunks, cancelación al exceder; cabecera/CRLF/columnas fijas, todas las celdas entrecomilladas, escape de comillas, IDs únicos/fechasUTC/montospositivosUSD/5000filas/textoUnicode y rechazo de prefijos de fórmula sin neutralizar. Nunca recorta un CSV para declararlo completo.
- `api-client.ts` añade GETreports/transactions.csv con Bearer existente/Accepttextcsv/queryallowlist sin identidad/zona/limit/cursor, no cuerpo ni clave idempotente; erroresHTTP se resuelven antes de leer texto. `api-failure.ts` conserva la misma clase reexportada sin dependencia circular.
- `reports.ts` añade descarga CSV con exactamente los filtros del último reporte consultado. `CsvExportFlow` solo opera por acciónhumana, una operación a la vez, filtro inmutable y sesión/epoch/vista vigentes antes de entregar contenido al puente. Fondo/destrucción durante descarga impiden exportar; no se cancela por la pausa intencional del selector una elección ya solicitada. No reintentos automáticos.
- `native-csv-export.ts`: puente exclusivo Android CsvExport, sin fallback de descargaweb ni envío externo automático.
- `ReportingComponent`: botones **Guardar CSV…**, **Compartir CSV…** y **Retirar copias temporales**, aviso de datos financieros/destinoexterno, límites, filtroaplicado frente a cambios sinconsultar y nueva consulta al exportar. Respuestas cancelado/escrito/selectorabierto se distinguen; **selectorabierto no equivale a envío confirmado**.
- `CsvExportPlugin.java`: guardar mediante ACTION_CREATE_DOCUMENT con nombre fijo/tipoCSV y URIcontent elegido por el humano; compartir ACTION_SEND/chooser con ClipData/permiso temporal SOLOlectura. No permisos de almacenamiento, rutas/URIs/nombres/mime arbitrarios desdeJS ni SQL/red/tokens nativos.
- `CsvExportFiles.java`: namespace privado cache/csv-exports con marcador propio y nombresUUID; rechaza directorios ajenos/entradas inesperadas/symlinks, máximo3copias de5MiB, codificaciónUTF8estricta, eliminación solo de archivos propios. `CsvExportProvider` noexportado y autoridad separada `${applicationId}.csvexports`, XML limita raíz a `csv-exports/`, no todo cache ni almacenamientoexterno.
- No se modifica el FileProvider histórico de imágenes; el flujo nuevo no lo utiliza ni le concede permisos. No se afirma endurecimiento integral de proveedores heredados.
- El contenido se retira del PluginCall guardado después de crear copia privada; buffersbyte se limpian. Copia de guardado se retira tras éxito/cancelación/fallo; copias para compartir tienen limpieza prevista10min/retirada manual/logout y se revisan al reentrar. Grant de lectura se revoca al retirar cada archivo.
- AuthService intenta retirar copias temporales al logout e informa si no puede confirmar la limpieza, sin impedir la limpieza de sesión. Variante notificationReview elimina también el nuevo proveedor, sin registrar CsvExport.
- `frontend/android/app/src/test/.../CsvExportFilesTest.java`: cinco pruebasJVM reales de política/archivos (no SAF/FileProvider real).

## Privacidad y límites operativos

- Una copia guardada en destino o enviada a otra app queda fuera del control de FinControl. Retirar cache/revocar grant **no borra copias externas ni deshace un envío**. Destinos del selector pueden ser proveedores externos elegidos por el humano.
- TTL es limpieza prevista mientras el proceso esté disponible, o al reabrir/reentrar si se cerró. No es garantía de borrado forense ni plazo absoluto bajo muerte de proceso, error de almacenamiento o un proveedor de documentos que bloquee I/O.
- Guardado no atómico en un proveedor externo: si falla, puede quedar archivo incompleto en el destino; la app lo advierte y no borra documentos del usuario ni reintenta sola.
- Muerte/recreación de proceso no restaura automáticamente una exportación pendiente. Cancelar/logout/destruir invalida operación pendiente; no usa preferencias ni almacenamiento web para persistir CSV.
- Compilar y probar políticaJava en JVM **no prueba selector/URI/grants/recepción por otra app o navegación real**. Todo ello se probará con teléfono al final.

## Comandos y resultados

- `node operations/mobile-node.mjs npm test`: primer103/104PASS, fallo de guardia por detectar `http://` del namespaceXML como red. Se separó la comprobación de URL del códigoJava y la de raíces XML, sin permitir red ni rutas amplias. Reejecución104/104PASS1707.8986ms; nuevas guardias de Excel añadidas después, regresiónfinal en curso.
- Primerlint detectó `unbound-method` en disponibilidadCSV. Cambiado a funciónflecha que conserva receptor, sin desactivar lint. Lint/typecheck posteriorPASS.
- `... npm run cap:sync`: buildPASS20.353s,544.41kBinitial/104.96kBshell; copiaassets ysyncPASS. Sin instalaciones ni conexiones al teléfono.
- Primerandroid:verify falló compilaciónJava: Intent.setClipData devuelvevoid y no permite encadenar addFlags. Separadas llamadas, conservando ClipData y permiso SOLOlectura. No se relajan controles. Recompilación actual en curso; no declarar APK final por el intento fallido.
- Backend productivo y sus227tests/12checksSQLprevios conservados; no se repiten ensayosPG consumados ni se accede a desarrollo/cuenta habitual/credenciales.

## Hoja de cálculo real

- Detectado Excel existente en instalaciónOffice16x86; no se instaló software.
- `operations/prepare-csv-sheet-review.mjs` utiliza serializadorbackend real y validadorcliente para nueve filas ficticias con prefijos `=,+,-,@`, espacios/tab/CRLF, comillas, acentos yemoji. CSV/manifest/hash exclusivos en `.tools/csv-sheet-review-29b89e8b-df58-4f78-b768-157b40acea50/`, ignoradosporGit, sin API/BD/datos reales.
- `verify-csv-excel.ps1` preparado con flag/hash/UUID, instanciaExcelnueva/PIDnoexistente/librosvacíos antes de tocar configuración; macros/eventos/cálculo desactivados temporalmente, importaciónGeneralUTF8/coma/decimalpunto y comprobaciónHasFormulafalse/fechas/importes/Unicode; restore/cierreown enfinally. **Arnés no ejecutado**: no atribuir sus comprobaciones al resultado actual.
- Intento real bloqueado al cargarPS1: PSSecurityException/UnauthorizedAccess por ejecución de scripts deshabilitada, **antes de abrir Excel**. [Registro factual del bloqueo](phase-09-csv-excel-29b89e8b-df58-4f78-b768-157b40acea50-blocked.json). Sin cambio/bypass de política, sin archivos del propietario abiertos, sin pruebaExcel aprobada.
- Siguiente paraCP038: revisión manual del CSV ficticio en Excel con importaciónUTF8/coma y comprobación de que las celdas de ataque son texto, o ejecución futura por un mecanismo autorizado compatible con la política existente. No instalar/eludir seguridad por inercia.

## Siguiente acción

1. Terminar compilación/inspecciónfirma/manifiesto y documentar hash del APK, sin instalarlo.
2. Resolver revisiónExcel sin relajar seguridad.
3. Al final, cuando humano conecteUSB: ensayoAISLADO de descargar/guardar/cancelar/compartir/grants/TTL/logout/errorred/filtros y revisión de Inicio/Reportes con capturas contra referencia.
4. Registrar defectos y solicitar aceptaciónhumana9 solo al cubrir criterios. Sin fase10, commit/push/PR/publicación o revisiónindependiente implícitos.
