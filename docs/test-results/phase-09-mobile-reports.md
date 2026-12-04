# Fase9 — Inicio y consulta de reportes, pruebas físicas diferidas

- Fecha:2026-12-02. Decisión DEC-064, continuación de autorización DEC-063.
- Estado: **EN_REVISION** este incremento, integrado en código; **95tests/lint/typecheck/buildPASS**. Fase9 EN_PROGRESO, sin instalación ni ensayo Android.
- Responsable: agente principal, Mobile/UX/QA/Seguridad secuenciales, sin revisión independiente.
- RF10/RF11/HU06/HU07, RNF01/02/03/05/06/09 y RB01/04/06/08/09; CP035–038 parciales.
- Propietario ordena dejar pruebas móviles para el final, al llegar a casa y conectarUSB. No se pide conexión ni se ejecuta ADB/instrumentación ahora.

## Implementación

- `frontend/src/app/core/reports.ts`: cliente JSON de dashboard/resumen; allowlist de campos, dinero cadena/centavosBigInt, neto conciliado, distribuciónsumada/porcentajes comprobados, calendario0001–9999, seriescontinuasceros/sinmesrepetido, recienteshasta5/sinIDsrepetidos/UTCmicrosegundos. Identidad y refresh compartidos por MemorySession; respuesta tardía tras sesión cambiada rechazada.
- `api-client.ts`: solo GETdashboard y GETreports/summary con querypermitida, sin cuerpo/clave ni identidad/zona externas. No URLs arbitrarias.
- `reports.service.ts` y `ReportingComponent`: Inicio real con saludo/avisosPerfil, selector mensual, saldo histórico oculto inicialmente/ocultable, tarjetas ingresos/gastos y neto, distribución circular con leyenda textual, tendencia mensual de barras con cifras, últimos5DELmes y accesos a Movimientos/Metas/Reportes.
- Consulta de reportes desde Inicio y Perfil: fechas civiles inicioincluido/finexcluido, tipo/categoría, totales de todo el filtro y distribución. Datos provienen de API, no de la maqueta. Sin saldos simulados ni porcentajes inventados.
- Mantiene cinco tabs; Reportes es subvista de Perfil, botónAtrás vuelve aPerfil. Estados carga/vacío/error/reintento, foco de error, controles48px, leyenda y cifras accesibles aunque no se interprete el gráfico.
- Datos/identidad/filtros soloRAM, limpieza de señal/lista al fondo/destruir y bloqueo de respuestas tardías porgeneración; al volver carga de nuevo. Saldo vuelve a ocultarse. No offline/cacheweb/tokensnuevos.
- Geometría de gráficos usa proporcionesBigInt acotadas a0–100 antes de Number; jamás convierte importes a float ni usa la geometría para reglas financieras. Nombres y descripciones solo interpolaciónAngular, no HTML/CSS arbitrario.

## Archivos y comandos

- `frontend/src/app/core/{api-client,reports,reports.service}.ts`.
- `frontend/src/app/features/reporting.component.{ts,html,css}` y `shell.page.ts`.
- `frontend/tsconfig.tests.json`, `frontend/tests/reports.test.mjs`.
- Desde frontend: `node operations/mobile-node.mjs npm test`, `... npm run lint`, `... npm run typecheck`, `... npm run build`.
- **95/95tests localesPASS**,1605.2767ms; nueve nuevos, transporte/servidor dobles y estructura, no DOM/Android.
- Reejecución final tras aislar un fixture compartido de tests: **95/95PASS**,1554.381ms, sin cambios productivos adicionales.
- Lint/typecheckAngular y build **PASS**, compilación30.385s; bundleinicial540.02kB y shelllazy100.79kB. Sin warnings de presupuesto en esta salida. No equivale a APK ni prueba física.
- No dependencias nuevas, sync/Gradle/APK/install/ADB ni accesos SQL/APIreales en estas pruebasfrontend.
- La validación SQL separada ya pasó12checks: [ensayo real y límites](../database/phase-09-reports-validation.md), sin repetirlo.
- Validación final de seguimiento:10documentos/375enlaceslocales/JSON/informeoriginal12checks y cleanup correctos, sin conflictos ni bidi. Git sin staging/commit; archivospreviossintrackingconservados, diff vacío no equivale a revisión integral.
- DescripciónOpenAPI actualizada a referencia neutral de evidencia separada; regeneración/checkreproducible/build y8/8testsOpenAPIPASS2064.4732ms, sin ejecutar SQL/servidor ni cambiar contratos.

## Límites y pendientes

- La API genera CSV, pero **guardar/compartir el archivo desde Android aún está pendiente de integrar**, indicado explícitamente en pantalla. No se presenta botón de exportación ficticio ni se afirma descarga móvil funcional.
- Pruebas locales de cliente/transporte doble y estructura no prueban DOM real, visual, lector de pantalla, navegación nativa ni integración móvil→HTTPS→PG.
- Referencia visual oficial leída: se conserva verde/paleta/jerarquía y cinco tabs, sin incrustar la maqueta. Saldo se etiqueta histórico, neto y selector explícitos, gráfico con leyenda/tablastextuales; diferencias visuales definitivas se documentarán con capturas físicas.
- Revisión Android/instalación/capturas/teclado/TalkBack/descarga/errorred al final según instrucción humana, sin omisión. Gráfico vacío/cero contemplado en código, no certificado visualmente.
- Pendiente aperturaCSV en herramienta real y guardadoAndroid, integración física y aceptaciónhumana9. Fases0–8APROBADAS/fase9EN_PROGRESO; no avanzar10 ni publicar/commitpush.
