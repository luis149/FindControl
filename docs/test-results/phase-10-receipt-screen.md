# Fase 10 — Pantalla de revisión ficticia

- Fecha: 2026-12-03 (hora local), DEC-073. Estado: **EN_REVISION**.
- Propietario «COMIENZA» fuera de Plan autoriza la pantalla con campos editables,
  confirmación y cancelación, con datos ficticios; OCR/API reales siguen diferidos.
- Responsable: agente principal, UX/Mobile/QA/Seguridad secuenciales, sin revisión
  independiente. RF13/HU08, CP040–042 parciales, RNF03/05/06/07/09/10, RB01/05/08/09.
- Rama `feature/f10-receipt-review`, trabajo previo preservado; no staging/commit/push.
- Fase9 EN_REVISION y fase10 EN_PROGRESO, sin aprobaciones nuevas ni fase11.

## Recorrido implementado en código

- Entrada en Perfil: **Revisar factura de ejemplo** → sección Facturas.
  Mantiene cinco pestañas, Perfil activo y atrás vuelve a Perfil.
- Aviso permanente de demostración: no lee facturas, cámara, imágenes ni OCR;
  no envía datos, guarda movimientos o cambia preferencias reales.
- Comprobante ilustrativo generado con HTML/texto, no fotografía ni maqueta
  incrustada. Escenarios explícitos: completo, campos faltantes y fallo ficticio.
- Consentimiento específico para **la demo**, no consentimientoOCR real.
  Acción explícita para cargar; espera350ms del adaptador ficticio abortable.
- Edición de establecimiento, fecha, hora, importe y categoría ficticios.
  No deducir hora ni seleccionar categoría automáticamente. USD/Guayaquil
  fijos de la demo, sin cargar perfil/catálogo de usuario en el componente.
- Revisado debe ser true antes de preparar borrador; editar cualquier campo
  retira esa confirmación. El validador del núcleo ya probado revisa dinero
  exacto/fecha-hora/zona/categoríaexpenseactiva.
- Resumen final inmutable marcado **NO GUARDADO**; no se registra ni se transfiere
  al formulario real. Cancelar/descartar/fondo/salir/destruir retira campos/borrador/
  consentimiento, cancela espera y descarta resultados tardíos. No recarga al volver.
- Botón separado para salir del ejemplo y abrir Movimientos **vacío**, sin
  transferir candidatos. La navegación normal de Perfil/Movimientos conserva sus
  llamadas API y autenticación existentes; la demo no introduce llamadas nuevas.
- Guard de sesión de `/app` sin cambios. No ruta pública nueva ni bypass de
  autorización. `receipt_available:false` real y adaptadorpredeterminadonodisponible
  del núcleo no se cambian.

## Archivos

- `frontend/src/app/core/receipt-review-screen.ts`: controlador puro RAM y
  adaptador ficticio explícito para esta UI, aislados de AuthService/LedgerService.
- `frontend/src/app/features/receipt-review.component.{ts,html,css}`: standalone,
  FormsModule, estados/mensajes, labels, foco, limpieza y navegación sin datos.
- `frontend/src/app/features/shell.page.ts`: entrada desde Perfil/selección/atrás.
- `frontend/tests/receipt-review-screen.test.mjs` y `frontend/tsconfig.tests.json`:
  lógica real y comprobaciones estructurales de integración/seguridad/accesibilidad.

## Diseño y pruebas

Referencia oficial `docs/design/fincontrol-referencia.png` leída antes de editar.
Conserva cabecera/identidad del Shell, verdes aprobados, tarjetas, objetivos táctiles
de48px, etiquetas/foco/status/alert y rejilla fecha/hora adaptable. No nueva
dependencia, iconografía/imagen externa ni permiso.

Casos locales preparados:

1. No carga ni invoca adaptador sin opt-in literal.
2. Edición, revisión obligatoria y borrador sin doble preparación.
3. Editar invalida revisión; tipos/tamaños/categoría/hora/monto rechazados.
4. Candidatosfaltantes no se inventan; completar manualmente.
5. Fallo ficticio controlado, sin filtrar mensaje privado ni retry automático.
6. Cancelar/revocar/fondo retira datos y respuestas tardías/dobletoque.
7. Destrucción durante carga impide restauración/reinicio del modelo viejo.
8. Adaptador demo completo/vacío/error abortable, sin reconocimiento.
9. Contrato UI, labels/foco/avisos/limpieza y ausencia de red/almacenamiento.
10. Perfil/cinco pestañas/atrás y guard de sesión preservados.

## Estado de validación

- **Resultado final:**136/136frontendPASS,0fallos/omitidas,3.108s; lint,
  typecheck y buildAngularPASS24.356s. Diez pruebas nuevas del controlador/
  estructura. Shelllazy127.25kB, sin nueva dependencia.
- Job final `sh_23e9facc1001qzvobTO5btiYiL` completado, sinjobsactivos.
  Guardia625candidatos/0hallazgoslimitados/diffcheckPASS/stagingvacío.
  IncrementoEN_REVISION, no aprobación de fase10.
- Primera regresión135/136PASS: una comprobación estructural esperaba literalmente
  «no se transferirá» mientras la UI decía «ni se transferirá». Se hizo explícita
  la negativa en pantalla («y no se transferirá»), sin debilitar el test ni cambiar
  la prohibición de transferir candidatos. Lint/typecheck/build no se ejecutaron
  en esa cadena al detenerse ante el fallo.
- Repetición ejecutada de `node operations/mobile-node.mjs npm test`, seguida de
  lint, typecheck y buildfrontend. Job final `sh_23e9facc1001qzvobTO5btiYiL`.
  Job inicial `sh_23e9dae13001rzE24dAABlY3l8` terminado con el fallo descrito.
  No repetir ensayos físicos anteriores: estos comandos solo validaron localmente.
- No cap:sync, Gradle, instalación/APK, ADB, API nueva, SQL o facturas reales.
  El APK físico e14043ce anterior y su informe se conservan sin repetir el ensayo.
- Las pruebas de controlador y estructura **no equivalen a renderizar/interactuar
  con Angular en Android**. Capturas/comparación visual, teclado/atrás real y UAT
  de esta pantalla siguen pendientes; no heredan el11/11 del módulo del ensayo72.
- OCR/cámara/galería/decodificación segura/duplicados/idempotencia/API aún pendientes;
  CP040–043 no completos, no cierre de fase10.
- Propuesta de commit, pendiente de autorización:
  `feat(receipts): add explicitly synthetic receipt review screen`.

Siguiente: acordar una prueba visual acotada de la pantalla Angular nueva
(APK aislado actualizado con este componente y capturas contra referencia),
sin reejecutar los checks físicos consumados de72 ni usar cuenta real.
