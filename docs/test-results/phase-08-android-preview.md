# Fase8 — Revisión física aislada de Presupuestos y Metas

- Fecha:2026-12-02. DEC-055, propietario «ya esta conectada» tras solicitar teléfono para instalación/pruebas.
- Estado: **EN_REVISION**, fase8 EN_PROGRESO; no aprobación humana8/fase9.
- Responsable: agente principal, roles QA/Mobile/UX/Seguridad secuenciales; sin revisor independiente.
- Alcance: RF07/08/15, RNF03/05/06/09 y RB02/04; evidencia parcial de CP025/030–033/066/072. API dobleRAM explícita, no integraciónHTTPS/PG.

## Archivos y aislamiento

- `frontend/android/app/src/debug/java/ec/fincontrol/app/PlanningPreviewActivity.java`, actividaddebug no exportada registrada en manifestdebug; extiende sandbox existente sin red, bridgeCapacitor ni almacén de sesión.
- `frontend/android/app/src/debug/assets/public/planning-fixture.js`: dobleAPI en memoria, usuarios/categorías/presupuestos/metas/entradas/preferencias ficticios. Sin fallback de red, SQL, datos reales ni persistencia.
- `PlanningPreviewInstrumentedTest.java`: Angularreal/WebViewAndroid, opt-insynthetic-only/review-controls, diálogos nativos de nuestra ventana, capturasPixelCopy solo rectánguloWebView propio y fin de Activity enfinally.
- `frontend/operations/{verify-planning-preview,collect-planning-preview}.mjs`: flag/UUID/Windows, guardias teléfonoautorizado/despierto/desbloqueado/sinotra instrumentación. Reporte exclusivo porUUID; éxito requiere JUnitOK y no solo adbexit0. Extracción de cuatroPNGcon nombres fijos, validaciónfirmaPNG y retirada exclusiva de esas copias tras guardarlas todas.
- `frontend/tests/planning-preview.test.mjs`: cuatro pruebas nuevas de fixture/guardias/aislamiento. No confundir sus dobles con la prueba física siguiente.

## Operaciones y resultados reales

1. InspecciónGit: rama feature/f08-budgets-goals, todo sin seguimiento previo preservado; sin staging/commit/push/remoto nuevo. ADBdevice autorizado, Awake y showing=false.
2. Compilación `android:verify`PASS55s. Instalación `adb install --no-streaming -r` de APKapp yAPKtests: **Success/Success**, sin desinstalar/borrar datos/abrirMainActivity.
3. `node operations/verify-planning-preview.mjs --confirm-synthetic-ui-review dc5f570e-d784-493e-a2cc-6e4fa9aa0ce0`: **1/1PASS6.424s**. [InformeJSON](phase-08-preview-dc5f570e-d784-493e-a2cc-6e4fa9aa0ce0.json), [JUnitoriginal](phase-08-preview-dc5f570e-d784-493e-a2cc-6e4fa9aa0ce0.txt). [Capturas originales](phase-08-mobile-preview-dc5f570e-d784-493e-a2cc-6e4fa9aa0ce0/goals.png) conservadas.
4. Observación de captura originalMetas: cabecera y tabs no aparecían aunque funcionalidad pasó. Se reforzó SOLO sincronización de captura con dosrequestAnimationFrame y aserciones de geometría de header/nav antes de PixelCopy. No cambios a UIproductiva ni atribución automática de defecto financiero.
5. APKtests recompiladoPASS32s/instalado-rSuccess, nueva ejecución **5bf4ee1c-e25c-4ba8-8bd7-cfd7e6b0a5671/1PASS6.630s**. [InformeJSON](phase-08-preview-5bf4ee1c-e25c-4ba8-8bd7-cfd7e6b0a567.json), [JUnitoriginal](phase-08-preview-5bf4ee1c-e25c-4ba8-8bd7-cfd7e6b0a567.txt). Nueva capturaMetas sí incluye header/nav, coherente con geometríaDOM; evidencia anterior preservada, sin afirmar un fallo productivo probado.
6. `collect-planning-preview.mjs UUID` guardó cuatroPNG por ejecución y retiró solo copias propias de ambosUUIDen teléfono, sin leer otras carpetas ni sesión.
7. Regresiónfinal `node operations/mobile-node.mjs npm test`: **75/75PASS**, suite1727.5454ms. Lint/typecheckPASS. `android:verify`finalPASS47s; APKs/JVM/lint con límites siguientes. Backend186previo conservado sin repetir porque no hubo cambiosbackend/SQL.

## Recorrido físico comprobado

- Login sintético por formularioAngular, pestañas reales Presupuestos/Metas/Perfil, sin bridge ni permisos nativos.
- Presupuesto general0.00: respuesta perdida simulada DESPUÉS de guardar en dobleRAM, una fila; reintento explícito misma clave y una reproducción. EtiquetaSin gasto permitido/sin división; edición a100.00 y listado.
- Crear meta200.00 con nombre/fecha civil; aportes50.00+200.00→acumulado250.00/125%, sin truncar porcentaje. La pruebaSQL53 previa acredita por separado el saldo inalterado, no esta API doble.
- Retiro250.01 rechazado409 sin entrada; foco real en error. Corregir a20.00→230.00/115%.
- Archivar y reactivar con confirmaciónnativa; aportar/retirar deshabilitado al archivar e historial de tresentradas consultable.
- Cancelar borrado en diálogoAndroid conserva meta. Error de lectura simulado y botónActualizar/reintentar recupera vista.
- PreferenciaAPI doble: desactivar, guardar y consultar de nuevo conservafalse; no concede permisoSO.
- TextoWebView200%: altura real deh2 crece>1.4x, sin desbordehorizontalmain. Evento sintético de fondo limpia el formulario y texto del borrador; no es prueba de todo el lifecycleMainActivity/Keystore.

## Comparación visual con referencia oficial

Cuatro capturas finales leídas y comparadas con `docs/design/fincontrol-referencia.png`:

- [Presupuestos](phase-08-mobile-preview-5bf4ee1c-e25c-4ba8-8bd7-cfd7e6b0a567/budgets.png): cabecera verde, selector de mes, tarjeta de consumo y barra, pestaña seleccionada; cifras exclusivamente sintéticas.
- [Formulario de meta](phase-08-mobile-preview-5bf4ee1c-e25c-4ba8-8bd7-cfd7e6b0a567/goal-form.png): campos claramente etiquetados, botónverde y navegación inferior visible.
- [Metas125%](phase-08-mobile-preview-5bf4ee1c-e25c-4ba8-8bd7-cfd7e6b0a567/goals.png): ahorrovirtual250.00/objetivo200.00, barra visualclamp100 pero texto125.00%, header/nav presentes.
- [Perfil y preferencia](phase-08-mobile-preview-5bf4ee1c-e25c-4ba8-8bd7-cfd7e6b0a567/alerts.png): datos ficticios/checkboxdesactivado y explicación de permisoAndroid. Parte inferior requiere scroll; la captura no certifica todos los controles de notificaciones.

Diferencias respecto a maqueta: mayor espaciado/textos explicativos para accesibilidad, selector nativo de mes con botónConsultar en lugar de flechas, importes conUSD, icono de meta genérico y acciones explícitas, resumenvirtual sin barra global de metas y sin ilustraciones individuales. Navegación usa símbolos de la app existente. No equivalencia pixel-perfect ni aprobaciónvisualhumana; cambio de diseño previamente mencionado por propietario sigue pendiente de detallar.

## Límites y siguiente paso

- Sin APIreal/socketHTTPS/PostgreSQL/preferenciasSQLnuevo, pérdida de conexiónreal, teclado físico/TalkBack/lector/atrásSistema, MainActivity/Keystoreinflow o seguridad/a11yintegral certificados por este ensayo.
- Sin permisosOS solicitados/concedidos ni avisos nativos entregados. El sandbox carece de bridge por diseño: no usarlo para afirmar dedupe/entrega nativa.
- App yAPKtests actualizados preservando datos; Activityaislada termina enfinally. No servidorAPI/SMTP/reverse nuevo ni SQL/credenciales/cuenta habitual accedidos.
- Próximo: coordinar permiso y avisos locales con intervención humana y aislamiento explícito; acordar ensayo móvilHTTPSPG de nuevaspantallas/preferencias con alcance operativo específico. No reutilizar autorizaciónSQL53 consumada. Revisiónhumana/aceptación8 siguen pendientes.

Propuesta de commit no ejecutada: `test(planning): verify isolated Android budgets goals and preferences`.
