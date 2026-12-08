# Fase 10 — Ensayo OCR, autenticación, PostgreSQL y HTTPS reales

DEC-094, 2026-12-04. RF12/13 parciales, HU08, RNF01/02/07/10, RB05/06.
Estado vigente DEC-095: entrega EN_REVISION; fase10 EN_PROGRESO.
Responsable: agente principal (Backend/QA/Seguridad secuenciales), sin revisor
independiente. Aprobación de entrega PENDIENTE, sin commit/PR/push.

## Vigente DEC-095 — Recuperación y nuevo ensayo PASS
- Propietario «si» autoriza recuperación acotada al fallo a6c5b2a2/snapshot y
  un nuevo ensayo corregido, sin desarrollo/cuenta habitual/gastos/APK.
- `node operations/recover-receipt-a6c5b2a2.mjs --confirm-recover-receipt-a6c5b2a2-own-test-cleanup`
  completado: [informe09017ce4](phase-10-receipt-recovery-09017ce4-4fdb-4a7f-8434-c44b568349d5.json),
  objetos propios retirados/test vacía verificada. Ejecutor nuevo fija UUID,
  snapshot/inventario/semillas y verifica filas antes y bajo locks/propiedad;
  no migra, no adopta snapshots alternativos, no borra en catch/finally.
- Guardia previa syntax y13/13receipt-apiPASS; dos tests nuevos de recuperación
  rechazan permiso ambiguo, datos/usuarios/propietarios/sesiones modificados.
- `npm run test:ocr:https` completado **12/12 checks PASS**:
  [informe4b217e38](phase-10-receipt-https-4b217e38-bb57-47b0-9f4e-b72231244ebe.json).
  Usa ejecutor definido enDEC094 (campo decision del JSON), operación
  autorizada nuevamente porDEC095; no se altera el informe original.
- OCR real de TIENDA ALFA/USD20.05 y TIENDA BETA/USD30.10, fecha2026-12-04,
  categoría null y `saved:false`; ambas fixtures prevalidadas antes de SQL.
  HTTPS validado, registro/login Argon2/PG reales, anónimo401,
  consentimientofalse/user_idexterno400, imageninválida422,
  revocaciónA→401sin afectarB, revocaciónB→401.
- Cero filas financieras y exactamente fixtures/tokens propios verificados.
  Sesiones revocadas, API/pool cerrados antes de retirada. Retirada propia y
  `final_test_empty_verified:true`, sin servicios ni conexiones de ensayo abiertos.
- Regresión final `npm test` **259/259 PASS**,24.775s,
  build/lint/typecheck PASS. `git diff --check` PASS con avisos LF/CRLF.
- Informes del fallo/diagnóstico conservados. Recuperación y ensayo consumados:
  no repetir por inferencia. Sin commit/push; propuesta para revisión humana:
  `test(receipts): verify local OCR over authenticated HTTPS`.

## Límites vigentes y siguiente acción
- El éxito cubre dos documentos sintéticos limpios; no acredita precisión
  universal, picos de memoria, cancelación TCP bajo carga ni prueba Android.
- API habitual no reiniciada, `.env` intacto/OCR habitual no habilitado,
  ningún APK generado/instalado. Cuenta/desarrollo preservados.
- Siguiente acordar build/actualización conservando datos y ensayo físico con
  recibos ficticios, sesión/HTTPS y consentimiento específicos. Alta resolución,
  duplicados/confirmación idempotente financiera y aprobaciónfase10 pendientes.

El resto del informe conserva el historial del primer fallo DEC-094.

## Autorización y archivos
- «si» autoriza preparar SOLO `fincontrol_test`, crear usuarios ficticios y
  retirar objetos propios verificados; ante fallo conservar estado.
- `backend/operations/verify-receipt-https.mjs`: flag Windows exclusivo,
  certificado/clave/modelos, memoria libre mínima768MiB orientativa (no techo
  nativo), base vacía/marcadores/roles/hashes/lock; APIloopback puerto efímero.
  Usa `ReportsTrialScope`, no ejecuta runners consumados de fases anteriores.
- `backend/tests/receipt-api.test.mjs`: tres guardias nuevas; validación de
  filas sintéticas sin propietarios/tokens/finanzas ajenos y sesiones revocadas,
  cierre API antes de retirada y ausencia de limpieza en catch/finally.
- `backend/package.json`: `test:ocr:https`.

## Ejecución y fallo conservado
`npm run test:ocr:https`: build PASS, ensayo **failed**, seis checks
completados, no PASS integral.
[Informe original](phase-10-receipt-https-a6c5b2a2-1201-486e-b6d4-a440b01340b0.json).

Verificado antes de fallo:
1. Recursos locales/modelos/certificado/clave e imágenes ficticias.
2. BD test vacía, marcadores, roles mínimos y exclusividad.
3. HTTPS real con CA/SNI validados y rechazo de nombre TLS incorrecto.
4. Acceso anónimo denegado antes de OCR.
5. Registro/login Argon2/PG reales de dos usuarios y perfiles distintos.
6. Consentimiento obligatorio y rechazo de user_id externo.

Falló antes de completar la comparación de extracción A. El informe inicial
solo registra stage=https: **no conserva status HTTP ni código exacto de
assertion**, por lo que no se atribuye concluyentemente el fallo al transporte.
No acreditados: extracción A/B correcta por HTTPS, revocación, retirada final.
No Android, medición de picos ni validación universal de recibos.

## Diagnóstico y corrección del ejecutor
- Un diagnóstico separado SOLO OCR, sin API/SQL, reproduce con la misma imagen
  A: esperado `TIENDA FICTICIA A`, leído `TIENDA FICTICIAA`; fecha y total20.05
  correctos. Discrepancia compatible con la comparación exacta fallida.
  No alterar parser de negocio ni declarar correcto el texto incorrecto.
- Fixture nueva propuesta `TIENDA ALFA/BETA` conserva comparación exacta.
  Ejecutar validación real de ambas imágenes ANTES de `scope.open()/migrate`;
  ante discrepancia no preparar SQL. **Nueva fixture aún no ensayada.**
- Ejecutor ahora registra etapa ocr_a/ocr_b, status HTTP y códigos de fallo
  de allowlist, sin texto OCR crudo/secretos. No se reejecutó el ensayo.
- Diagnóstico PostgreSQL separado en transacción `BEGIN READ ONLY`/ROLLBACK,
  [informe](phase-10-receipt-https-a6c5b2a2-1201-486e-b6d4-a440b01340b0-diagnostic.json):
  inventario y semillas coinciden con hashes originales; exactamente dos
  usuarios/propietarios sintéticos, dos perfiles/preferencias/sesiones,
  dos access tokens y dos refresh tokens, diez categorías globales;
  **cero movimientos y demás tablas financieras vacías**.
- Snapshot observado:
  `76f508a852e6695a92ab2fc7708ac131a79cda49cdb0a10ba1d77dd1e75addc0`.
  Dos sesiones aún no revocadas; claves sintéticas no persistidas en informes.
  API temporal y conexiones cerradas, SQL conservado.

## Regresión y límites
- Antes del ensayo: build/syntax/lint/typecheck PASS,11/11 receipt-api PASS.
- Después del ajuste: `npm test` **257/257 PASS**,26.846s;
  build/lint/typecheck/syntax PASS. Incluye guardia de validación del fixture
  antes de SQL; no equivale a revalidar el recorrido operativo fallido.
- Frontend sin cambios en esta tarea;167/167 anterior no repetido.
- Sin modificar `.env`, cuenta/desarrollo, puerto3443, APK, permisos Android,
  firewall, modelos ni datos financieros reales.
- Notificación independiente: API habitual DEC-086 terminó por temporizador
  de2h, `api_stopped`2026-12-05T01:27:19.872Z; no reiniciada por esta tarea.

## Historial — Siguiente acción al cerrar DEC-094
Solicitar permiso de recuperación específico de a6c5b2a2:
validar snapshot/inventario/semillas/usuarios/propietarios/cero finanzas bajo
locks y exclusividad antes de retirar SOLO esquema y versión creados por el
ensayo; conservar informes. No adoptar estado diferente ni limpiar en finally.
Después, autorizar un NUEVO ensayo corregido (la comprobación de base vacía
debe mantenerse; no saltarla para reutilizar fixtures del fallo).
