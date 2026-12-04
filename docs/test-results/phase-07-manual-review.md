# Fase 7 — Revisión manual aislada por USB

- Fecha: 2026-12-01. Estado: EN_REVISION; cobertura humana parcial, aprobación de fase PENDIENTE.
- Autorización: propietario «hazla» a revisión manual y «Listo, conectado» tras conectar USB. DEC-048.
- Responsable: agente principal (Mobile/QA secuenciales), propietario como participante; sin revisión independiente.
- Referencia oficial consultada: `docs/design/fincontrol-referencia.png`.

## Alcance y aislamiento

Se añadió `LedgerManualReviewInstrumentedTest`: opt-in `manualSyntheticReview=true`, abre exclusivamente `LedgerPreviewActivity` no exportada con `synthetic-only=true`, valida ausencia de bridge y entra a Movimientos con identidad ficticia. Interfaz Angular real y API DOBLE en memoria, sin listeners, reverse, PostgreSQL ni MainActivity/Keystore habitual. No cambios de lógica financiera, dependencias o configuración global.

La sesión espera interacción humana hasta salir o diez minutos; `finally` cierra la Activity. Actualización `adb install -r` exclusivamente del APK de instrumentación: Success. No se actualizó el APK de aplicación ni se borraron sus datos.

## Ejecución y evidencia

- Inspección ADB: `device`, `mWakefulness=Awake`, `showing=false`.
- `node operations/android-gradle.mjs instrumentation-apk`: PASS, 54 s.
- `adb shell am instrument -w -e class ec.fincontrol.app.LedgerManualReviewInstrumentedTest -e manualSyntheticReview true ec.fincontrol.app.test/androidx.test.runner.AndroidJUnitRunner`: sesión `sh_232660057001r7YSAkxBWDVaCT`, **OK (1 test), 157.205 s**, finalizada.
- Durante sesión, `dumpsys activity activities` confirmó foreground `ec.fincontrol.app/.LedgerPreviewActivity`.
- Se propuso al humano: gasto20,05/Alimentación/Almuerzo ficticio, teclado decimal y scroll hasta Guardar, guardar/editar10,01, legibilidad y facilidad de pulsación.
- Respuesta literal del propietario: **«Esta todo bien pero sin querer sali de la app pero lo que revisé estaba bien»**.
- Conclusión: no se reportan defectos en la parte observada; salida accidental, sin lista de pasos completados. El OK de instrumentación acredita apertura/cierre y guardias, **no aprobación automática de UX ni del recorrido completo**.
- `node operations/mobile-node.mjs npm test`: **56/56 PASS**, incluida regresión del opt-in/aislamiento/cierre/no aceptación automática.
- Frontend lint y typecheck: PASS. Android `node operations/android-gradle.mjs verify`: PASS, 1 m 13 s, 0 errores/17 advertencias; tareas JVM reutilizadas UP-TO-DATE, no nueva ejecución de sus seis casos.

## Límites y siguiente acción

### Continuación manual — edición confirmada por el propietario

- Inicialmente el propietario aclaró: «no lo ancance a editar a 10.01»; por ello se retomó el mismo alcance autorizado, sin recompilar/instalar ni ejecutar SQL/API.
- Teléfono `device/Awake/showing=false`; segunda sesión `sh_2326c9a4b0015inKcxDiPYu3A0`, foreground `LedgerPreviewActivity` confirmado. Se indicó recrear gasto ficticio20,05 y editarlo a10,01, pues los datos previos eran temporales.
- El propietario expresó «hace todo lo que me dijiste» y respondió **«si»** a la aclaración explícita **«¿Quieres decir que la app hizo todo correctamente, incluido guardar el cambio y mostrar 10,01 en el listado?»**.
- Resultado humano: **guardar la edición y visualizar10,01 en el listado confirmados**, sin fallos reportados, para RF04 y usabilidad básica RNF06. No acredita todos los escenarios de CP012 (importe25,10/cambio de categoría y periodo/recalcular presupuestos); ese caso conserva su alcance por niveles.
- En modo Plan no se modificaron archivos; posteriormente «Hazlo» autoriza registrar evidencia y revisar criterios restantes. No es aprobación de fase7 ni autorización de fase8.
- Lectura diagnóstica única de la salida gestionada de esta segunda sesión: solo encabezado de instrumentación, sin resultado final disponible al registrar. **Cierre técnico no confirmado**, sin inferir OK ni relanzar/sondear el proceso. Este límite no invalida la confirmación humana del importe.

- No repetir creación/edición ya confirmadas por el humano.
- No captura nueva, comparación visual píxel a píxel, medición de contraste, TalkBack, fuente ampliada ni auditoría integral de accesibilidad en esta sesión.
- El doble omite filtro de fecha y autoacepta `window.confirm`; no certifica esos comportamientos reales. El recorrido de red real se mantiene documentado por separado en DEC-047.
- No se reabre automáticamente, no se repiten ensayos SQL/recuperaciones. Cuenta habitual fuera de este recorrido. Fase 7 EN_PROGRESO, fase 8 no iniciada; sin commit/push/PR.
- Propuesta de commit, solo con aprobación posterior: `test(mobile): add isolated manual ledger review`.

## Revisión de criterios restantes antes de solicitar cierre7

**Actualización DEC-049:** la tabla siguiente conserva el diagnóstico previo. Cancelación nativa, paginación Android, foco/errores/zoom200 y refinamientos visuales ya se comprobaron; el propietario también confirmó lectura/navegación/error con TalkBack. Ver [resultado final y límites](phase-07-review-completion.md). Siguiente vigente: aprobación explícita de fase7, sin repetir pasos confirmados.

| Área | Evidencia existente | Pendiente / límite |
|---|---|---|
| Montos, saldo, fechas, duplicados, edición, borrado y aislamiento | DEC-044:16checks API/PostgreSQL; DEC-047:11checks Android/HTTPS/PostgreSQL; DEC-048: edición manual10,01 | No repetir ensayos aprobados por inercia; no marcar todos los CP de producto como completos |
| Borrado con confirmación, CP013 | Borrado probado con doble y recorrido real; el sandbox autoacepta confirmaciones | Comprobar cancelar sin cambios y confirmar mediante interacción nativa real aislada; no equivale al clic DOM |
| Errores y accesibilidad, CP024/CP066 | Estados y reintento probados parcialmente; altura de controles y revisión humana básica previas | TalkBack/foco, fuente ampliada, contraste medido, áreas seguras y errores/reintento accesibles; no certificación integral |
| Búsqueda/paginación, CP023 | Paginación real API/BD, filtros reales móviles | No consta recorrido Android con varias páginas; mantener límite E2E |
| Fidelidad visual | Cuatro capturas Android DEC-045 comparadas con referencia | Cabecera más alta/título fuera del verde e iconos genéricos por tipo siguen documentados como refinamientos pendientes |
| Revisión y aprobación | Revisión humana básica positiva; limitaciones registradas | Sin revisor independiente. Resolver pendientes o acordar explícitamente su tratamiento; después solicitar aprobación7, no iniciar8 |

Esta actualización es solo documental: no se ejecutaron nuevas suites, builds, ADB, SQL, instalaciones ni servicios. Se revisan enlaces locales, whitespace y Git; se conservan resultados técnicos anteriores, sin presentarlos como reejecutados.
