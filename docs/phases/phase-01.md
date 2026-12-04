# Fase 1 — Requisitos y backlog

- Estado: APROBADA por el propietario (DEC-006); implementación y pruebas funcionales PENDIENTE.
- Fecha: 2026-11-24.
- Responsable: agente principal en roles Director/Analista/QA secuenciales; no existe revisión independiente.
- Objetivo: historias, casos de uso, backlog y criterios Dado/Cuando/Entonces trazados a DERKAS sin ampliar alcance.
- Dependencia: fase 0 APROBADA por propietario. Evidencia de cierre/inicio: «Apruebo el cierre de la fase 0; comienza la fase 1».
- Requisitos: RF01–25, RNF01–10 y RB01–10. No implementados por esta fase.

## Cierre humano vigente
- Evidencia: «Si» a «¿Apruebas estas políticas y el cierre de la fase 1?». Aprobadas las políticas conjuntas y el cierre de requisitos, no una app inexistente ni pruebas funcionales.
- Registro documental diferido durante modo Plan; conciliado al autorizar «dale comienza la fase 2» (DEC-007).
- Las secciones siguientes preservan el historial de elaboración EN_REVISION y sus pendientes anteriores. Prevalece este cierre; no volver a solicitar aprobación de fase 1.
- Revisión independiente no disponible, declarada antes del cierre. Sin commits ni publicación autorizados.

## Plan autorizado y alcance
1. Registrar aprobación de fase 0 y prueba manual pgAdmin reportada por propietario.
2. Inspeccionar estado sin descartar archivos; preparar rama documental sin commits.
3. Mantener HU01–HU10 y desglosar funciones restantes; separar MVP, condicionadas y ampliaciones.
4. Vincular requisitos con historias, casos de uso y pruebas previstas; priorizar según puertas de DERKAS.
5. Revisar enlaces/IDs/cobertura y documentación; presentar decisiones pendientes sin implementar comportamientos ambiguos.

## Entregables
- `docs/requirements/user-stories.md`: 24 HU, 6 historias técnicas y DA01–DA06.
- `docs/requirements/use-cases.md`: 15 casos de uso.
- `docs/requirements/backlog.md`: 18 elementos, dependencias y prioridades.
- `docs/requirements/acceptance-cases.md`: 72 casos previstos Dado/Cuando/Entonces, todos PENDIENTE.
- `docs/requirements-status.md`: 45 requisitos individuales con historias/áreas futuras/pruebas; historial de preparación etiquetado.
- Seguimiento: STATUS, HANDOFF, DECISIONS, phase-00 y README.

## Evidencia de inspección
- `git status --short`: solo archivos nuevos previos, preservados; sin staging ni commits.
- `git log -1 --oneline`: falla porque la rama no tiene commits; limitación real, no historial perdido.
- `git switch -c docs/f01-requirements`: correcto, conserva archivos nuevos; repositorio sin commit inicial, por tanto ramas aún no materializadas como referencias persistentes.
- Node v22.23.5, npm.cmd 10.9.9, Git 2.54.0.windows.1. Sin instalaciones/configuración del sistema en esta fase.

## Criterios de revisión
- [x] RF01–25/RNF01–10/RB01–10 individualmente vinculados a historias y criterios previstos.
- [x] HU01–HU10 conservadas; APK Android instalable explícito, sin sustituir por web.
- [x] MVP/condicionadas/ampliaciones diferenciadas; RF17–25 no omitidos.
- [x] Dinero exacto, zonas, idempotencia, aislamiento A/B/anónimo, consentimiento y backup contemplados.
- [x] Decisiones abiertas visibles sin cambiar reglas ni fijar dependencias técnicas unilateralmente.
- [x] Validación mecánica de enlaces/IDs/cobertura ejecutada y registrada.
- [x] Revisión/aprobación humana del MVP, criterios y políticas (DEC-006).

## Riesgos y bloqueos
- DA01/DA02 aprobadas por DEC-005: MVP sin cuentas, fecha y hora editables; representación SQL/API/zona pendiente de diseño en fase 2.
- DA04 aprobada en reglas base: sobreaporte y presupuesto cero admitidos; política específica de alertas de límite cero pendiente de propuesta/aprobación. DA03 exportación/borrado/retención, DA05 límites/carga/sesiones y DA06 recuperación/correo siguen pendientes.
- Framework/driver/migraciones/tokens/RLS y compatibilidad conjunta Ionic/Angular en fase 2, no decididos aquí.
- No hay app/API ni bases dev/test; no ejecutar ni certificar pruebas funcionales o E2E.

## Pruebas, revisión y siguiente acción
- Validación documental ejecutada con Node mediante script de solo lectura por stdin en PowerShell: 45 requisitos (contrastados con IDs de DERKAS), 30 historias, 72 casos, 15 casos de uso, 18 elementos de backlog, 15 Markdown y 28 enlaces locales; cero errores finales. Comprueba unicidad/existencia de IDs, historias/casos por requisito, casos mapeados y destinos de enlaces.
- Primer pase encontró tres filas antiguas individuales duplicadas (RF14/RF16/RF25) en la matriz histórica agrupada. Se sustituyó esa tabla obsoleta por una nota de historial; segundo pase correcto. No se borraron requisitos ni pruebas para ocultar fallos.
- `git diff --no-index --check -- NUL <ruta>` aplicado a los 11 Markdown creados/modificados en esta tarea: sin errores de whitespace reportados, con advertencias LF→CRLF de Git. No se modificó configuración global ni se normalizaron archivos ajenos. `git diff --check` y `git diff --cached --check` sin salida; no se usó staging.
- La validación de referencias no certifica suficiencia semántica, seguridad ni funcionamiento. Lint/typecheck/build/tests de aplicación no aplican por ausencia de implementación. Todos los CP siguen PENDIENTE.
- Diff Git no cubre archivos nuevos sin seguimiento; revisar contenido y validar sin staging. No simular revisión independiente.
- Commit/PR: ninguno. Propuesta `docs(f01): define stories backlog and acceptance criteria`, solo tras aprobación específica; remoto no configurado.
- Aprobación humana de fase 1: PENDIENTE. Inicio autorizado no equivale a cierre.
- Siguiente: presentar entregables/decisiones para revisión; no comenzar fase 2.

## Ajuste documental autorizado — 2026-11-26
- Responsable: agente principal en roles Director/Analista/QA secuenciales, sin revisión independiente.
- DEC-004 autorizada por propietario: `backend/` y `frontend/` con `.env` locales; sustituir nombre previsto `mobile/` en DERKAS/AGENTS. No se inicia implementación ni se crean carpetas.
- Archivos: `DERKAS.md`, `AGENTS.md`, `docs/DECISIONS.md`, `docs/STATUS.md`, `docs/HANDOFF.md`, `docs/requirements-status.md` y este documento.
- RNF02/RNF08: configuración privada solo en backend, pública en frontend; plantillas sin secretos y exclusiones Git existentes. Carga explícita de variables Angular pendiente de fase 6.
- Comandos: `git status --short`, `git branch --show-current`, `node -v`, `git --version`; Node v22.23.5 y Git 2.54.0.windows.1. Rama documental y archivos nuevos previos preservados.
- Validación: comprobación de estructura y reglas documentadas con Node, `git check-ignore --no-index` con rutas sintéticas y whitespace de los siete documentos mediante `git diff --no-index --check`. Sin lint/build/E2E por ausencia de implementación.
- Riesgo: cualquier configuración compilada en APK es pública; `.env` no protege secretos del frontend. No se añaden dependencias ni se presupone carga automática de `.env` en Angular.
- Commit propuesto: `docs: define backend and frontend environment layout`, pendiente de autorización; sin staging/commit/push/PR.
- Estado de ejecución documental: EN_REVISION; aprobación humana de fase 1 PENDIENTE. Próxima acción sin cambios: resolver DA01–DA06 y revisar fase 1.

## Reglas DA01/DA02/DA04 autorizadas — 2026-11-26
- Responsable: agente principal en roles Director/Analista/QA secuenciales; no hay revisión independiente.
- Evidencia: «Hazlo» tras propuesta de tres reglas, registrada en DEC-005. Aprobar estas reglas no aprueba cierre de fase ni inicio de fase 2.
- Archivos: DERKAS, historias, casos de uso, backlog, catálogo de aceptación, DECISIONS, STATUS, HANDOFF, requirements-status y este documento.
- Requisitos afectados: RF04/RF06/RF07/RF08/RF17, RNF03/RNF05, RB01/RB02/RB04/RB09. MVP sin cuentas, fecha/hora editables, presupuesto cero y sobreaporte admitidos; CP010/CP014/CP025/CP031 ampliados conservando sus IDs.
- Comandos de inspección: `git status --short`, `git branch --show-current`, `node -v`, `git --version`. Rama `docs/f01-requirements`, archivos nuevos previos conservados; Node v22.23.5, Git 2.54.0.windows.1.
- Validación documental: Node comprueba 72 CP únicos y referencias HU/CP existentes; `git diff --no-index --check` verifica whitespace de los diez documentos. No equivale a pruebas de negocio, API o Android; no hay implementación que ejecutar.
- Riesgos/pendientes: no extrapolar porcentajes al límite cero; política de alertas aún por aprobar, representación temporal en fase 2, DA03/DA05/DA06 pendientes. Historial anterior de DA se conserva, prevalece esta actualización.
- Estado: EN_REVISION, aprobación humana del cierre PENDIENTE. Sin instalaciones/SQL/dependencias/staging/commits/PR; propuesta de commit `docs(f01): record approved financial and date rules`, solo con permiso.
- Siguiente acción: presentar decisiones restantes con recomendación y revisión de cierre, sin comenzar fase 2 automáticamente.

## Entrega conjunta de pendientes — 2026-11-26
- Estado: EN_REVISION. Responsable: agente principal en roles Director/Analista/QA secuenciales; sin revisión independiente.
- Autorización: «Haz todo» dentro del seguimiento de fase 1. Se preparan recomendaciones completas; no se finge aprobación de políticas que el propietario aún no había visto.
- Entregable: `docs/requirements/policy-proposals.md`, con exportación y borrado/retención, restauración sin resurrección, límites/sesiones/carga, correo local y alertas de presupuesto cero. Vincula escenarios a CP existentes sin cambiar sus 72 IDs.
- Archivos de integración: README, historias, catálogo de aceptación, backlog, DECISIONS, STATUS, HANDOFF, requirements-status y este documento. DERKAS conserva reglas aprobadas, sin adoptar políticas EN_REVISION.
- Requisitos: RF02/RF03/RF07/RF09/RF16, RNF01/RNF02/RNF04/RNF07/RNF08/RNF10, RB02/RB06/RB10. Sin cumplimiento funcional declarado.
- Comandos: inspección Git/Node no destructiva, comprobación Node de IDs/referencias/enlaces y whitespace con `git diff --no-index --check`. Catálogo de 24 HU/6 HT/72 CP/15 UC/18 BL conservado; validación documental, no pruebas de API o Android.
- Riesgos: plazos de borrado condicionados a computadora disponible, políticas aún no aprobadas, revisión legal antes de publicar, IA/OCR sin proveedor/cuotas/coste aprobados siguen desactivados. No se instalan herramientas ni se realiza envío externo.
- Aprobación humana de propuesta/cierre: PENDIENTE. Inicio de fase 2 no autorizado. Sin staging/commit/push/PR; propuesta de commit `docs(f01): complete policy proposals for review`, sujeta a permiso.
- Siguiente acción: revisión conjunta del documento de propuestas y cierre de fase 1; detenerse antes de fase 2.
