# Fase9 — Recuperación exclusiva99c578 y nuevo ensayo corregido

- Fecha2026-12-03, DEC-070, estado **EN_REVISION**; aprobaciónfase9 pendiente.

## Resultado de recuperación y nuevo ensayo

- **FINAL:** nuevoensayo [1bcf9e4a](phase-09-mobile-reports-network-1bcf9e4a-1561-4a0b-a021-ea202592dd58.json)
  **completed/EN_REVISION/Android1/1PASS6.017s**,6checksgenerales+6Androidtrue,
  preflightCSV204/GETCSVexacto/loginlogoutreal observados. Retiradaown/testvacío/
  APIcerrada/reverseyfixtureUUIDretiradosTRUE. Permiso de ensayo **consumado**.
  JSON SHA256 `ab02e666b9f35f1aa24cc851d84edf4f71bc3ba3279ef4ab490e1951593f21ce`.
  Postflightsinlistener3443/instrumentación/reverse/cacheCSV(solo marker).
  Nojobsactivos. No repetirrecuperación/ensayo ni afirmaraprobación9.
- JSONrecuperacióne816c2e9 SHA256
  `470e5df7cd90ecaef5c4970b9a2292517872c8f24aafe741f887a9c39208c887`;
  original99c578 conserva hash24146ecc…630d4f. Historialinferiorpreservado.

- Regresiónlocal **238/238 PASS,0fallos,47.410s**, sintaxis/lint/typecheck/build PASS.
- Ejecutada recuperación **una vez**: [e816c2e9](phase-09-mobile-reports-recovery-e816c2e9-2668-42cf-9500-01fa47193c46.json)
  **EN_REVISION**, own_objects_removed=true/final_test_empty_verified=true.
  Inventario/semillas/fixtures/historial/tokens/metadata/propiedad/locks/snapshot
  pasaron; snapshotvalidado `037aa579a99b0ca044e4ce398109ceee13ba9cf41d8fe902d5a135f6f132df38`.
  No DEV/cuentaowner/base/roles eliminados. Permiso de recuperación **consumado**.
- Hash de JSONoriginal y ambos APKs conservados; teléfonoAWAKE/showing=false,
  reversevacío. Sin reinstalación.
- Lanzado nuevo `npm.cmd run test:mobile:reports` una vez,
  job `sh_23e313fca001ax6vcwcrs534ev`, **resultado aún pendiente**. No duplicar/
  sondear/reintentar. Si falla, conservarSQLnuevo y detener.
- Propietario «SI» ante propuesta de preparar recuperación segura de datos de
  pruebas y nueva ejecución aisladaAndroid. No autoriza desarrollo/cuentaowner,
  ensayosconsumados7/8/SQL9niDEC067, cambiosglobales, commit/push o fase10.
- Responsable agente principal en rolesBackend/DB/QA/Seguridadsecuenciales,
  sin revisor independiente. RF10/11, RNF01/02/03/08/09 y RB01/04/06/08/09.

## Operaciones delimitadas

1. Validar localmente código de recuperación antes de ejecutarlo.
2. Ejecutar **una vez** `node operations/recover-mobile-reports-99c578.mjs
   --confirm-own-99c578-reports-recovery` desdebackend.
   Destino fijo **fincontrol_test**, no borrar la base ni roles.
   Retirar exclusivamente esquema/tablaversiones propios creados por intento
   `99c578d9-e30b-4f39-8720-5c83054733f6` tras todas las guardias siguientes.
3. Confirmar informeoriginal intacto y recuperaciónEN_REVISION/ownremoved/testvacío;
   si falla, detener sin volver a ejecutar ni retirar adicionalmente.
4. Revalidar teléfonoAWAKE/unlocked/sininstrumentación/reverse/libre3443/APKhashes.
   Reutilizar APKsinstalados/verificados sin cambiosAndroid; no nueva instalación requerida.
5. Ejecutar nuevo `npm.cmd run test:mobile:reports` **una vez**; UUIDnuevo,
   usuariosA/Bnuevos, mismos datosficticios y observadorCORSDEC069corregido.
   No reusar tokens/permisos del intentoanterior ni accederSessionVault.
   RegistrarOPTIONS204porseparado (`phone_csv_preflight_succeeded` no afirmaCSV);
   GET200debe seguirvalidandoexpense/bytesexactos y hashcachenativo.
6. ConservarSQLantefallo nuevo y cerrarAPI/reverse/fixtureUUID; retiradaown
   exclusivamente tras éxito/inventario/fixtures/locks, como el planDEC068.

## Guardias de recuperación

- ArchivooriginalSHA256 `24146eccde6e860ce8914e26bc7efd6d022b10d7b5ab829b9433328d69630d4f`,
  UUID/estadoBLOQUEADA/etapaandroid/migraciónsí/noownremoved/códigoerror/
  CSVnativonoarchivo/loginreal/APIcerrada/reverseyfixtureUUIDretirados exactos.
- `ReportsTrialScope.connect()` extraído sin relajar `open()`:
  `open` sigue connect→exclusive→empty antes de migrar. `connect` verificaDPAPItest
  limitado/destinofijo/marcadores/rolesmínimos/hashcoregrants/advisorylock.
  La recuperación añade exclusividad, inventariopropio/semillas del informeoriginal;
  **no migra ni sobrescribe permisos**.
- Conteos exactos15tablas: users/profiles/preferences2, sesiones/access/refresh3,
  globalcategories10, transactions/idempotency4, otras0.
- ÚnicosemailsA/BconUUIDfallido/IDsdistintos/statusactive/propiedadentablas,
  timestampsdecreación dentro de2minutosanterioresalchecked_at original
  y camposupdated_atidénticos acreated_at. No aceptar cuentaantigua ni datosmodificados.
- PerfilesEnsayoreportesHTTPS/Guayaquil/USD y preferenciastrue/false/false.
  SesionesA2/B1/norevoked/noreauth; unaccess/unrefresh por sesión/owner,
  hashesdistintos/expirycoherente/norefreshused.
- Cuatro movimientos exactos deDEC068: dueños/tipo/categoríaglobal/
  fecha6microsegundos/descripciónUnicodeCRLF/importe**texto**, IDsúnicos.
  Historial1:1sinIDduplicado/status201/fingerprintPOSTreal/cuerpodataexacto
  conID/importe/categoría/fechas/descripción/created/updated.
- Snapshotvalidado después de comprobar fixtures; `removeOwn` vuelve a validar
  antes y después de locksACCESS_EXCLUSIVE/snapshot/inventario/semillas/owner;
  solo entonces DROPdel esquema ytabla de versiones propios/COMMIT/testvacío.
  Finalizadores solo rollbackpendiente/unlock/cierre e informeJSONnuevoexclusivo.
  Fallo preserva SQL. No salida de passwords/hashesdeauth/PII, solo hashesdeauditoría.

## Archivos y pruebas

- `backend/operations/recover-mobile-reports-99c578.mjs`: flag/UUID/informe/hash
  constantes, validadorpurofixtures y recuperaciónpropia.
- `backend/operations/reports-trial-scope.mjs`: extraerconnect, manteniendovacíoparaopen.
- `backend/tests/reports-recovery-99c578.test.mjs`: flags/OS/hashoriginal,fixtures
  sintéticos y16mutacionesnegativas/ordenopen/finalizadores sin reintentos.
- `backend/operations/verify-mobile-reports-network.mjs`: observaciónpreflight
  exitosa separada deGETCSVsincontenido financiero.
- `backend/package.json`: incluir3testsrecuperación en regresiónnormal.
- Primeraejecucióndirigida14/15: testestático incluía porerror el entrypointCLI
  despuésdelfinalizador ylo interpretaba comoreintento. Acotado el examenal
  catch/finally real; no quitada prohibición deDROP/reintentos.
- Validacióncompleta finalizada: syntax/lint/typecheck/build/npmtest,
  job `sh_23e2f67b4001zmrIyV4XIeLDe8` PASS238/238. Estadoactualsuperior.
- Riesgosdetención: cualquierhash/estado/count/timestamp/fixturecambiado,
  conexiónajena, APKmodificado, CAnoadmitida o teléfonobloqueado.
- Propuestacommitpendientepermiso: `test(reports): guard recovery of failed Android CSV trial`.
