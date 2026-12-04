# Frontend — FinControl

## Estado vigente — DEC-051
- Fases6/7 APROBADAS;8 iniciada con lógica pura backend, **aún sin pantallas nuevas**. App Android instalada conserva Movimientos/categorías/filtros y sesión segura.61/61frontendprevios y evidenciaAndroid/TalkBack conservados, no reejecutados por este incremento. [Fase8](../docs/phases/phase-08.md).
- API/reverse de demo cerrados por orden del propietario, datos intactos. La app no tiene modooffline. Cambio de diseño no descrito pendiente de detalle; no se aplica ni descarta.

## Historial — DEC-049
- Fase7 EN_REVISION: **61/61frontend**,lint/typecheck/buildsync/AndroidverifyPASS(0errores17avisos), APK actualizado sin borrar datos. RevisiónAndroidaislada **1/1PASS5.948s**: cancelaciónnativa/paginación65/filtros/foco/texto200%/erroresreintento;4capturasPixelCopycomparadas y **TalkBackhumano declarado positivo**. [Resultados, fallos y límites](../docs/test-results/phase-07-review-completion.md).
- Aprobación de cierre7 PENDIENTE; no fase8. Cuenta habitual sin usar ni nueva SQL/red. No certificarMainActivity/Keystoreinflow/WCAGintegral por estos ensayos; no repetirlos por inercia.

## Historial — DEC-047
- Ensayo financiero **AndroidAngular/fetch→APIHTTPS→PostgreSQL real11checksPASS**,Android1/1PASS5.507s,55/55frontend/142backendPASS. [Resultados y límites](../docs/database/phase-07-mobile-network-validation.md). Recuperación/reensayo autorizados, testvacío/API/reverse/fixturepropioscerrados, cuenta habitual/desarrollo intactos. Actividaddebug aislada con sesiónRAM, sin MainActivity/Keystore del usuario; no auditoría integral ni aprobación7.
- Pendiente revisión manual de teclado/scroll/accesibilidad y refinamiento visual antes de aceptación7; no fase8. No repetir pruebas/recoveries consumadas por inercia.

## Historial — DEC-045
- Movimientos/categorías/formularios/filtros integrados con clienteAPIautenticado real en código, dinero exacto y fechas del perfil. Reintentos solo explícitos con clave/cuerpo estable; sin cola offline ni persistencia financiera web.
-54/54frontendPASS+lint/typecheck/build/sync; Androidverify6JVM/lint0errores17avisosPASS. APKdebug y tests actualizados conservando datos.
- Ensayo UIAngularreal/WebViewAndroid/APIDOBLE aislado **1/1PASS4.288s**, cuatrocapturas comparadas. Sandbox `LedgerPreviewActivity` solo debug/noexportada y sin bridge/red/Keystore, no abre MainActivity ni sesión habitual. [Resultados y límites](../docs/test-results/phase-07-mobile-ledger.md).
- Pendiente Android→APIHTTPS→PG financiero real, teclado/accesibilidad/refinamientovisual y aceptación7; no afirmar integraciónreal por sandbox. SinBD/servicios/SMTP/reverse/deps/cuenta habitual tocados. AppLinks sigue aplazado.

## Historial — incrementos de fase6 (superados por estado vigente)

Actualización DEC-029: proyectoAndroid y almacenamiento refresh cifrado con AndroidKeyStore implementados; accessRAM. APKdebug y APK de instrumentación compilados,6/6JUnitJVM,29/29cliente+lint/typecheck; Androidlint0errores/18advertencias. Solo renderizadorSARIF desactivado por excepción documentada, HTML/XML/texto conservados. [Evidencia y límites](../docs/test-results/phase-06-android-keystore.json). Notas siguientes de soloRAM/faltaAndroid describen incremento anterior. Keystore en teléfono, APIreal y fase6 completa aún NOvalidados.

Desde frontend: `node operations/mobile-node.mjs npm run cap:sync` regenera buildweb/assetsnativos; `node operations/mobile-node.mjs npm run android:verify` compilaAPKdebug/APKtests, ejecutaunitariasJVM ylintAndroid. No instala ni ejecuta nada en teléfono. APK en `android/app/build/outputs/apk/debug/app-debug.apk`. Firma debug aislada `.tools`, no producción.

DEC-027: fases0–5 APROBADAS, inicio6 autorizado. Workspace real Angular22/Ionic9 standalone con TypeScript estricto; prototipo anterior conservado abajo como historial. [Plan y límites](../docs/phases/phase-06.md).

## Incremento inicial
- Acceso, registro y solicitud de recuperación; cliente API HTTPS, guard y navegación Inicio/Movimientos/Presupuestos/Metas/Perfil.
- Perfil por API y cierre local/remoto. Secciones financieras pendientes, sin cifras ficticias ni offline.
- Sesión **solo en memoria**, refresh compartido, expiración y descarte de respuestas tardías. No almacenamiento sensible en localStorage/Preferences. Persistencia Android Keystore y confirmación de recuperación/AppLinks PENDIENTES.
- Configuración Capacitor9/core preparada; **sin proyectoAndroid/APK ni prueba física**. CLI9 requiere Node24: DEC-028 ya autorizó y preparó portable24.23.0/npm11.21.3, sin cambiar Node22/backend/global.

## Node24 portable para herramientas móviles — listo, DEC-028
Desde `frontend/`:
```powershell
node operations/mobile-node.mjs node --version
node operations/mobile-node.mjs npm --version
node operations/mobile-node.mjs npm test
node operations/mobile-node.mjs npm run lint
node operations/mobile-node.mjs npm run typecheck
node operations/mobile-node.mjs npm run build
```
El `node` inicial sigue siendo22, pero el lanzador inicia24/npm incluido por rutas absolutas, fija cwdfrontend y cambia PATH/cache/prefix solo del hijo. No cambia NVM, registro, perfiles, políticas o variables globales. No ejecutar el backend con este lanzador; allí usar Node22 como antes.

Runtime/ZIP/manifiesto están en `.tools/` ignorado, no se suben a Git. `operations/mobile-toolchain.json` fija versión y SHA256 del ZIP/node.exe oficiales; el lanzador comprueba el hash del binario en cada ejecución. Preparación local reproducible en otro equipo Windowsx64: `node operations/prepare-mobile-node.mjs`, solo con autorización de descarga/instalación local. No sobrescribe estado previo; ante error conserva archivos/marcador para inspección en vez de borrar/reinstalar por inercia. No firma GPG/Authenticode independiente acreditada.

Verificación:17/17+lint/typecheck/build con portable; [evidencia](../docs/test-results/phase-06-mobile-node.json). CLI Capacitor y proyectoAndroid siguen pendientes, no afirmar build nativo.

## Configuración pública y comandos
Desde `frontend/`, Node22.23.5 actual compatible con Angular22:
```powershell
npm.cmd ci --ignore-scripts --no-fund --no-audit
npm.cmd test
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
```
`npm.cmd start` inicia servidor de desarrollo únicamente en127.0.0.1; no ejecutado por preparar este incremento, ni equivale a Android.

El `.env` local está ignorado y contiene solo el origen público. Para otro equipo seguir [la guía de copia limpia](../docs/CLONE-SETUP.md). El generador `operations/public-config.mjs` exige `.env` y `API_BASE_URL` explícitos: **ya no selecciona una URL silenciosamente si faltan**. Solo acepta esa variable una vez y origen HTTPS sin `/v1`, query, fragmento o credenciales. No carga backend ni serializa el entorno. Lo incorporado al APK es público, no secreto.

`npm run config` genera `src/public-config.generated.ts` y `src/index.html` ignorados, desde `index.template.html`; CSP connect-src solo self/origenAPI, sin script externo/eval. No editar los generados. `build` escribe `www/`, `test` usa `dist/tests/`, todo ignorado. No servir `.env`, prototipo, dependencias o archivos internos como assets.

No se inició API, BD o SMTP ni se tocó CORS/certificados/CA/firewall/ADBreverse por crear el cliente. Antes de prueba real revisar origen WebView, TLS debug limitado y permisos específicos. Error de red no es éxito de escritura; no reintentar automáticamente login/registro/refresh/reset. Logout limpia RAM aun con error, pero no promete revocación remota sin respuesta.

## Verificación y pendientes
[Evidencia local](../docs/test-results/phase-06-foundation.json). Unitarias con transporte doble explícito y compilación Angular no prueban sesión con PostgreSQL ni inicioAndroid. Sin revisión independiente. Pendientes componentes/E2E, Keystore, nativo, accesibilidad, botón atrás/ciclo de vida, teclado y comparación visual física.

## Historial — prototipo de fase3 (no se empaqueta)

## Ver el prototipo
Abre `prototype/index.html` con Edge o Chrome, sin servidor ni instalación. Es un artefacto desechable de diseño HTML/CSS/JS; no reemplaza el stack aprobado ni se empaquetará como app.

- Cinco pestañas navegables, búsqueda/tipo en muestra, ocultar importes, diálogos de formularios y confirmación simulada.
- «Herramientas del prototipo» permite mostrar carga, vacío, error y desconexión en cada pestaña. Los diálogos secundarios tienen su propio selector de variantes.
- Solo datos ficticios, sin persistencia, conexión API, contraseñas reales, cámara, envío de correos, exportaciones o IA.
- Fecha/categoría/selector de mes son wireframes interactivos; no filtran el conjunto de muestra. Los botones de confirmar **no guardan nada**. Editar precarga el movimiento seleccionado; cambiar tipo ofrece categorías compatibles, sin implementar CRUD.
- Incluye categorías propias/reasignación, preferencias/consentimientos, reportes/CSV, JSON personal/borrado y variantes de acceso. IA/OCR y RF17–25 tienen wireframes rotulados, no integración ni activación.
- Las validaciones de ejemplo cubren precisión monetaria, presupuesto cero, retiro hasta el acumulado, rango temporal, coincidencia de contraseñas y confirmación de borrado. Cancelar con cambios pide confirmar descarte.
- No introducir datos personales. El diálogo elimina sus campos al cerrarse. Las credenciales no deben probarse aquí.

## Pruebas sin instalar dependencias
Desde la raíz:
```powershell
node --test frontend/prototype/design.test.mjs
node frontend/prototype/browser-check.mjs
```
Para revisión manual en teléfono, hay un [archivo HTML autocontenido](../docs/design/mobile-review/fincontrol-review.html) y una [guía](../docs/design/mobile-review/README.md). Regenerarlo tras cambios con `node frontend/prototype/build-review.mjs`; no requiere servidor, APK ni certificados. Abrir un archivo local no significa que la app tenga modo offline. Compatibilidad con visor Android pendiente de comprobación.
La segunda usa Edge existente en Windows, perfil temporal propio en el directorio OpenCode autorizado y CDP solo en loopback; no modifica el perfil habitual ni inicia API. Actualiza `docs/design/browser-evidence/` con capturas y reporte del prototipo. El perfil temporal se conserva para no ejecutar borrados automáticos; no contiene datos reales.

Ver [especificación UX](../docs/design/phase-03-ux.md) y [fase 3](../docs/phases/phase-03.md). No hay build/lint/typecheck Angular todavía. Navegador móvil simulado **no equivale a Android físico**.
