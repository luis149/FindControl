# Movimientos móvil — incremento DEC-045

- Fecha:2026-12-01. Fase7 EN_PROGRESO, entrega EN_REVISION; aprobación humana PENDIENTE. [Resumen estructurado](phase-07-mobile-ledger.json).
- Autorización: propietario conecta teléfono y, fuera de Plan, indica «dale, hazl» para implementar y probar. Preservar cuenta habitual/datos; no fase8, SQL nuevo, commits/push ni servicios externos.
- Agente principal asume Mobile/UX/Seguridad/QA secuencialmente; sin revisor independiente.
- Requisitos: RF04/05/06, RNF01/02/03/05/06/09, RB01/03/06/08/09.

## Implementación
- Referencia oficial `docs/design/fincontrol-referencia.png` leída; pantalla real Angular, sin incrustar maqueta. Cabecera verde y cinco destinos existentes conservados; búsqueda/filtros Todos-Ingresos-Gastos, grupos por fecha, importes con signo/iconos y botón+, formularios y confirmación de borrado.
- Cliente HTTPS allowlist para categorías/movimientos, parámetros escapados y header Idempotency-Key validado. Sesión añade petición autenticada con refresh compartido y defensa epoch ante logout/respuesta tardía. No SQL ni configuración privada en app.
- `core/ledger.ts`: dinero exacto BigInt/cadenasUSD/coma decimal, zona del perfil (no teléfono), conversión de fecha civil con rechazo de horas DST ambiguas/inexistentes. Al editar sin cambiar fecha visible se conserva instante original y microsegundos.
- Categorías globales readonly, propias crear/editar/activar/desactivar/eliminar si libres y reasignación confirmada a propia compatible. No API de presupuesto/metas ni dashboard nuevo.
- Escrituras financieras con clave UUID y cuerpo clonado inmutable; doble toque bloqueado. Error red/5xx/JSONinválido conserva operación para reintento **solo explícito** misma clave/cuerpo, sin nueva operación mientras incierta. No auto-retry. Categorías sin contrato idempotente no ofrecen retry incierto.
- RAM únicamente: al fondo/salir se borran listado/formularios y cuerpo de reintento, reteniendo advertencia/clave sin datos financieros. No persistencia web ni cola offline. Revisar listado antes de registrar tras respuesta incierta; reconocimiento humano no cancela operaciones. No prometer deduplicación de una nueva operación manual tras reiniciar proceso/cerrar sesión.

## Pruebas locales
- Node móvil24.23.0 portable/npm11.21.3 mediante `node operations/mobile-node.mjs npm ...`; backend/entorno global sin cambiar.
- `npm test` mediante lanzador, resultado final: **54/54PASS**,15pruebas nuevas ledger/extracción. Incluyen dinero, zonas/DST, allowlist, parsing/paginación, cuerpo/clave estable ante respuesta perdida, doble toque, errores definitivos/5xx, borrado de cuerpo al fondo, aislamiento de respuesta tardía, sandbox debug y extracción PNG acotada.
- `npm run lint` y `npm run typecheck`:PASS.
- Primer pase TS7022 por inferencia circular del cursor e implicitany de Object.entries; corregido con Page<Category> explícito y claves tipadas, sin relajar strict/lint. Fallo de compilación inicial preservado en este registro; no pruebas financieras ejecutadas en ese primer pase.
- `npm run cap:sync`:PASS; build535.82kBinitial, shell36.62kBlazy. Sin nueva dependencia.
- Primer `npm run android:verify`:FAIL lint1error/18avisos; APKs llegaron a compilar pero no se instalaron. `InputStream.readAllBytes` del sandbox requiere API33 con minSdk26. Corregido con lectura acotada por buffer compatible26, sin elevar minSdk ni desactivar/suprimir lint. Añadido manejo de render process gone en sandbox; pendiente revalidación.
- Revalidación final Androidverify **PASS**,54s,6/6JVM,lint0errores/17avisos. Aviso de JavaScript en sandbox revisado: necesario para Angular, solo assets propios/red bloqueada/sin bridge/no exportado; no suprimido. Las restantes advertencias se conservan en reportesHTML/XML/texto.
- Backend `npm.cmd test`:135/135PASS (regresión local, no repetir pruebaSQL consumada).

## Ensayo Android aislado
Teléfono detectado por ADB get-state=device; ADB37.0.3 y JDK21.0.13.1+2 comprobados. No captura ni cuenta leída en diagnóstico.

La prueba nueva usa `LedgerPreviewActivity` **solo debug/no exportada**, sin bridgeCapacitor/Keystore/WebStorage. Carga los assets Angular reales en WebViewAndroid y reemplaza fetch por API ficticia local; WebViewClient bloquea todas las salidas de red. No abre MainActivity, no restaura ni reemplaza sesión habitual. No desactivaTLS ni seguridad del teléfono.

`LedgerPreviewInstrumentedTest` preparado para vacío/formulario/CRUDmovimiento/filtro tipo/categoría creada, respuesta ficticia perdida con COMMITsimulado y replay sin duplicados, limpieza de borrador al fondo y altura táctil. Capturas limitadas al WebView sintético, nunca barra de notificaciones/cuenta real.

**No equivale a Android→APIHTTPS→PostgreSQL real.** Este último ensayo financiero sigue pendiente de acordar con cuenta/base sintéticas y alcance operativo específico; no repetir los ensayosSQLDEC044 consumados.

### Resultado físico
- Preflight justo antes de instalar: Awake, showing=false, paquete existente. `adb install -r` de APKdebug/APKtests:Success/Success; conserva datos, sin pmclear/uninstall ni MainActivity lanzada.
- Comando `adb shell am instrument -w -r -e class ec.fincontrol.app.LedgerPreviewInstrumentedTest -e captureId <UUID> ec.fincontrol.app.test/androidx.test.runner.AndroidJUnitRunner`.
- Primer run71d4bb3a:1/1PASS4.075s funcional. Al leer capturas se detectó compositor aún en transición: empty mostraba login y form mezclaba vistas. [Originales preservados](phase-07-mobile-ledger-71d4bb3a-7b73-4cb4-9c85-2527868f1d55/empty.png), no evidencia visual final.
- Ejecutador de captura corregido esperando animaciones terminadas, predicado de pantalla y postVisualStateCallback. APKtests recompilado35s y actualizado-r, APKapp sin cambios en esta corrección.
- Run final5adb665e: **1/1PASS4.288s**. [Vacío](phase-07-mobile-ledger-5adb665e-37c9-4367-b332-4e861727ae95/empty.png), [formulario](phase-07-mobile-ledger-5adb665e-37c9-4367-b332-4e861727ae95/form.png), [listado](phase-07-mobile-ledger-5adb665e-37c9-4367-b332-4e861727ae95/list.png), [categorías](phase-07-mobile-ledger-5adb665e-37c9-4367-b332-4e861727ae95/categories.png) leídos y comparados con referencia oficial.
- Extractor `node operations/collect-ledger-preview.mjs <UUID>` valida PNG/UUID/nombres y escribe exclusivamente evidencia nueva. Se retiraron solo las4copias de cadaUUID y carpetas propias vacías del teléfono; originales locales conservados. Sin leer archivos de sesión/cuenta ni abrirAPI/SQL.

### Comparación visual y límites
- Coinciden identidad verde/blanco, navegación de cinco destinos, Todos/Ingresos/Gastos, agrupación por fecha, categoría/importe con signo/hora, botón+ y tarjetas/formularios legibles. Capturas finales ya no muestran mezcla de pantallas.
- Diferencias documentadas: cabecera conserva logo/lema grande del shell fase6 y título fuera del verde, más alta que referencia; búsqueda y filtros explícitos ocupan más espacio; icono genérico de ingreso/gasto en lugar de iconografía específica por categoría. Son pendientes de refinamiento visual, no aprobación pixel-perfect.
- Formulario supera un viewport: requiere scroll para acciones inferiores; el test accionó DOM y no acredita alcance manual con teclado abierto. Capturas de soloWebView no validan SystemBars/áreas seguras de MainActivity. Prueba con datos dobles no acredita dinero persistido ni autorización API real en teléfono.

## Pendientes y riesgos
- Gradle/instalación conservando datos/ensayo físico aislado/capturas completados, con límites anteriores. No repetir el sandbox funcional por inercia.
- Verificar error/red/rango y reasignación en integración Android financiera real, accesibilidad ampliada y recorrido humano antes de cierre7. Sandbox no prueba MainActivity/SystemBars/Keystore/red/TLS/BD.
- No aprobación7 ni fase8, sin commits/push ni cambios a BD/desarrollo/cuenta habitual. AppLinks sigue aplazado.
