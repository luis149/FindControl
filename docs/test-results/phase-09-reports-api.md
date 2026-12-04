# Fase9 — API de dashboard, resumen y CSV

**Actualización DEC-063/064:** el límite histórico de este informe «sinSQLreal» fue superado por [ensayo dedicado938ca41d](../database/phase-09-reports-validation.md),12checksPASS/retiradaown/testvacío. [Inicio y Reportes](phase-09-mobile-reports.md) integrados en código,95frontendPASS; pruebasfísicas/guardarCSV/aperturaCSVherramientareal siguen pendientes, móvil al finalconUSBhumano. Los resultados220 siguientes documentan el incrementoDEC062 previo, vigente227backend.

- Fecha: 2026-12-02. Decisión: DEC-062.
- Estado: **EN_REVISION** este incremento; fase9 **EN_PROGRESO**, no aprobada.
- Autorización: propietario «comienza», continuación de fase9 ya autorizada en DEC-058/059. No autoriza operaciones SQL ni servicios nuevos.
- Responsable: agente principal, Arquitectura/Backend/QA/Seguridad secuenciales, sin revisión independiente.
- RF10/RF11, HU06/HU07, RNF01/02/03/05/07/09, RB01/04/06/08/09; CP035–038 parciales.

## Contrato implementado en código

Todas las rutas llevan prefijo `/v1`, Bearer verificado antes de validar entradas, sin cuerpo GET ni user_id/timezone/currency del cliente.

| Ruta | Entrada | Salida |
|---|---|---|
| GET /dashboard | month requerido | data.period(month/from/to/timezone), balance(amount/currency/scope=all_time), totals(income/expense/net/currency), expense_distribution(category_id/name/amount/percentage), trend, recent_transactions |
| GET /reports/summary | from/to requeridos, type/category_id opcionales | data.period(from/to/timezone), filters(type/category_id o null), totals, expense_distribution |
| GET /reports/transactions.csv | from/to/type/category_id/q opcionales; sin cursor/limit | CSV UTF8, Content-Disposition attachment con nombre fijo, no-store/nosniff |

- Saldo histórico: todos los movimientos propios, separado del neto del periodo; aportes/retiros virtuales no participan.
- Filtros civiles `[from,to)` convertidos con zona del perfil en SQL, nunca zona del host.
- Tendencia: seis meses incluyendo el seleccionado, ascendente, meses vacíos con cero; al comienzo del calendario0001 puede haber menos de seis. Ingresos/gastos/neto en cadenas exactas.
- Últimos movimientos: **cinco del mes seleccionado**, orden occurred_at/id descendente, fecha UTC con microsegundos; no se mezclan con totales ni se presentan como lista completa.
- Distribución solo gastos de todo el filtro, porcentajes de presentación con redondeo documentado; no agrega metas.
- CSV: cabecera fija y columnas explícitas ID/fecha/tipo/categoría/descripción/monto/USD; neutralización de fórmulas y escape existentes. Filas completas del filtro, máximo **5000 filas/5MiB UTF8**; exceso422 `EXPORT_TOO_LARGE`, sin truncar ni transmitir contenido parcial. Sin archivo persistido/URL pública. CSV10solicitudes/IP/minuto; resúmenes120/IP/minuto.
- Categoría ajena en filtro no revela existencia ni devuelve filas de otro usuario; no admite identidad externa.
- JSON con esquemas allowlist anidados. OpenAPI distingue éxitoCSV `text/csv` y errores `application/json`; los errores no llevan attachment.

## Archivos

- `backend/src/modules/reports/{contracts,repository,schemas,routes}.ts`.
- Registro opcional en `app.ts`, repositorio PostgreSQL en `runtime.ts`.
- `shared/api-schema.ts` y `shared/openapi.ts`: metadatos de reportes/tipo CSV y headers.
- `operations/generate-openapi.mjs`: stub exclusivamente de registro, sin ejecutar handlers.
- `tests/reports-api.test.mjs`: Fastify real/inject con auth/repositorio/pg **dobles explícitos**. Inventario actualizado en `tests/openapi.test.mjs`, inclusión en `package.json`.
- OpenAPI generado desde rutas reales: **43 operaciones/29 paths**. Es implementación en código, no listener activo ni validación SQL real.

## Consistencia y aislamiento previstos por el código

- `withOwnedTransaction` verifica usuario activo/sesión no revocada/no vencida y zona del perfil. Conserva orden de bloqueo existente; consultas siempre parametrizadas y filtradas por propietario.
- Cada dashboard/resumen usa **un único statement de datos** para histórico/periodo/grupos/tendencia/últimos, de modo que sus agregados comparten snapshot SQL. No se afirma haber probado concurrencia PostgreSQL con dobles.
- `SUM numeric` serializado a texto y conversión a centavos BigInt sin límites artificiales de una fila. No floats.
- Búsqueda `strpos(lower(description),lower($7))`: literal, sin concatenación ni comodines SQL; límite interno solo para detectar exceso de exportación.

## Pruebas y resultados

- Entorno: PowerShell/Node22.23.5/npm10.9.9, rama feature/f09-dashboard-reports, proyecto previo sin seguimiento conservado.
- Primera verificación typecheck/lint: PASS.
- Primera suite dirigida: **18/21 PASS, 3 fallos** (dashboard/resumen/CSV devolvían422 a queries válidas). Salida original conservada por el harness, no borrada ni presentada como éxito.
- Diagnóstico con Fastify/inject sintético: `fast-querystring` devuelve query con prototipo propio, distinto de Object.prototype/null; el helper estricto lo rechaza. Una copia de sus claves propias sí valida.
- Corrección: rutas copian claves propias de query después de validar esquema HTTP. Se conserva rechazo de extras, repetidos, prototipos arbitrarios en helpers, identidad/zona y paginaciónCSV. No se desactiva validación.
- Regresión final `npm.cmd run docs:openapi` + `npm.cmd test`: **220/220 PASS**, cero fallos/omitidas, **21691.904ms** de suite; build incluido. Quince pruebas nuevas de reportes.
- `npm.cmd run lint` y `npm.cmd run typecheck`: **PASS** después de la corrección.
- `npm.cmd run docs:openapi:check`: **PASS**, artefacto reproducible y build incluido; sin BD/SMTP/servidor.
- Después de ampliar la comprobación de identidad B en dashboard, `node --test tests/reports-api.test.mjs`: **15/15 PASS**,2478.5959ms. Sin cambios productivos posteriores a la regresión220.
- Revisión documental final: **9 documentos/359 enlaces locales válidos**, JSON de package/OpenAPI y sintaxisMJS correctos, sin marcadores de conflicto. `git diff --check`/cached sin salida; al seguir sin tracking, el diff vacío no se usa como evidencia de revisión integral del contenido.

## Límites, riesgos y siguiente paso

- No se ejecutó SQL ni se accedió a `.env`, credenciales, datos reales, cuenta habitual, teléfono, APIlistener, SMTP, reverse o permisos. Sin migraciones, dependencias nuevas, APK, commits/push/PR o publicación.
- SQL escrito y probado con dobles **no acredita sintaxis/semántica PostgreSQL real**, zonas/DST, consistencia/concurrencia real ni conciliación después de editar/borrar.
- CSV testeado como texto/bytes y descarga por inject; **sin apertura en Excel/LibreOffice/app móvil real**, sin certificación universal contra fórmulas.
- UI/gráficos/descarga móvil y prueba Android de fase9 siguen pendientes. No se actualiza el APK financiero por este incremento.
- Siguiente: preparar ensayo PostgreSQL dedicado A/B/anónimo/conciliación/zonas/capCSV con fixtures sintéticos y alcance operativo específico, antes de ejecutarlo pedir permiso; no repetir ensayos consumados de7/8.
- Después: UI según referencia, herramientaCSVreal, Android y revisión humana. Fase9 EN_PROGRESO; cierre y fase10 no autorizados por este incremento.
- Propuesta futura de commit (no ejecutado): `feat(reports): add scoped dashboard summaries and bounded CSV export`.
