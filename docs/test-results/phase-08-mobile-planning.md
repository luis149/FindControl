# Fase8 — Integración móvil de presupuestos, metas y preferencias

- Fecha local:2026-12-01. DEC-054, propietario «hazlo´» autoriza continuar dentro de fase8.
- Estado de entrega técnica: **EN_REVISION**; fase8 EN_PROGRESO. Implementación/pruebas/buildAndroid completados, validación Android física PENDIENTE por teléfono ausente.
- **Actualización DEC-0552026-12-02:** teléfono conectado, APKapp/tests actualizados-rsinborrar; revisiónUIAndroidaislada con APIdobleRAM **1/1PASS6.630s**,75/75frontend yAndroidverifyfinalPASS47s. [Evidencia/capturas/límites](phase-08-android-preview.md). Sustituye bloqueo anterior por teléfonoausente para la UI; permisos/entrega nativa e integraciónHTTPSPGdeUI/preferencias siguen pendientes.
- Rol principal: Backend/Mobile/UX/Seguridad/QA secuenciales, sin revisor independiente. Fase8 no aprobada, no fase9.
- Referencia visual oficial leída: `docs/design/fincontrol-referencia.png`, sin sustituirla. Mantiene cabecera verde, cinco pestañas, tarjetas blancas/barras y jerarquía; no muestra cifras del prototipo como datos reales.

## Archivos y funcionamiento

- `backend/src/modules/planning/{contracts,repository,routes,schemas}.ts`: GET/PATCH `/v1/me/preferences`, identidad de sesión/locks compartidos y SQL parametrizado. PATCH parcial no vacío, booleanos estrictos, campos desconocidos rechazados; consentimiento no activa proveedores. Flags `ai_available/receipt_available:false`, sin llamadas externas ni migraciones.
- `frontend/src/app/core/{planning,planning.service}.ts`, `api-client.ts`: cliente paginado, validación de esquemas/montos/fechas/estados, allowlist de rutas/métodos/query. DineroBigInt y cadenas, porcentaje de barra limitado visualmente a100 sin truncar el porcentaje real ni sobreaportes.
- `frontend/src/app/features/planning.component.{ts,html,css}`: pantallas reales Presupuestos/Metas integradas en `shell.page.ts`. Presupuesto general/categoría/mes, cero, creación/edición/borrado con confirmación; objetivos, archivo/reactivación, entradas virtuales y consulta de historial.
- Reutiliza la misma instancia `LedgerWrites` de movimientos: una operación incierta por sesión, retry explícito misma clave/cuerpo, sin retry automático/colaoffline. Al cambiar pantalla/fondo borra cuerpos y datos financieros; respuestas viejas se descartan por generación/sesión. Borrado/archivo con confirmación.
- Lista con Cargar más; suma de metas activas explícitamente limitada a las mostradas si hay más páginas. No suma presupuestos por categoría como si fueran límite general. Cambiar mes borra el listado anterior hasta consultarlo.
- `alerts.component.ts`: preferencias y alertas dentro de Perfil, lectura/estado resuelta/historial paginado, marcado leído. No activa IA/OCR ni permite consentir mediante un cambio de notificaciones.

## Avisos nativos — capacidad implementada, no activada en el teléfono

- `frontend/android/app/src/main/java/ec/fincontrol/app/BudgetAlertsPlugin.java`, icono de notificación y permiso POST_NOTIFICATIONS en manifiesto; registro en MainActivity. Adaptador `frontend/src/app/core/local-alerts.ts`.
- Sin dependencias nuevas: API pública de Android (mínimo26 ya fijado) y Capacitor9 existente. No instala plugins externos, bibliotecas, emuladores ni cambia ajustes globales.
- Solo Android, petición de permiso por botón explícito. Concederlo no envía avisos ni habilita trabajos en segundo plano. Mostrar por segundo botón explícito, reconsultando API/preferencia/sesión y las30alertas más recientes; solo activas/no leídas. Historial completo sigue paginado aparte.
- Aviso genérico «Tienes una alerta de presupuesto. Consúltala en la aplicación.», sin categorías/importes/nombres/IDs visibles, visibilidad privada, sin deep link, red/alarma/push/worker nativo.
- Dedupe local duradero de SHA256(eventUUID) en SharedPreferences privado, sin finanzas/tokens/identidad. Reserva con commit antes de notify: si hay caída entre ambos puede perderse un aviso, nunca se promete entrega exactamente una vez. Conserva dedupe al cerrar sesión; sin backup, por instalación. Límite10000eventos, falla cerrado sin purgar historia para volver a notificar.
- Al pausar/salir del componente se desarma nueva entrega. Los avisos ya publicados son genéricos y pueden permanecer hasta descartarse; cierre de sesión o desactivar preferencia retira avisos de este canal sin borrar dedupe. No solicita permiso durante arranque.
- No prometer monitoreo offline/segundo plano. La semántica de reapertura no permite nueva identidad ni aviso repetido; permisos denegados no bloquean movimientos ni historial.

## Pruebas y evidencia actual

- Backend: `npm.cmd test` **186/186PASS**, tres pruebas nuevas de preferencias HTTP/SQLdobles. `npm.cmd run lint`, `npm.cmd run typecheck` y generación/comprobaciónOpenAPI PASS;40operaciones/26paths.
- Frontend final: `node operations/mobile-node.mjs npm test` **71/71PASS**,10nuevas de cliente/cálculos/reintentos/selección de alertas y comprobaciones estructurales (suite1197.5298ms). Typecheck/lint/build/cap:sync repetidos tras los últimos ajustes, todosPASS; initial538.91kB/shelllazy81.30kB.
- Primer fallo local preservado: backend185/186PASS; nuevo test GETpreferences con cuerpo esperaba422 pero Fastify no parsea cuerpoGET. Corregida validación real de rutasplanning para rechazar content-length>0 o transfer-encoding, sin debilitar prueba. Regresión posterior186/186PASS.
- Primer Androidverify `sh_23516e4f8001SEJNNpwDntAmto` terminóPASS3m48s/0errores17avisos; sin duplicarlo, tras su notificación se hizo sync final y **android:verify finalPASS51s**, recompilaciónJava/APKapp yAPKtests/JVM/lint,0errores17avisos. No controles desactivados ni permisos concedidos para compilar.
- Backend final:186/186PASS (suite25753.9622ms) tras última descripciónOpenAPI, JSON regenerado desde esquemas reales;40operaciones/26paths. Lint/typecheck previosPASS; no cambiosTSproductivos después salvo descripción de documentación. No nueva dependencia ni cambio de migracióncore.
- ADB detecta lista vacía, sin teléfono. No APK instalado/actividad habitual abierta/permiso solicitado ni aviso real enviado. ADB inició su daemon local de diagnóstico; no API/SMTP/reverse ni SQL ejecutados.
- Pruebas nuevas con dobles no acreditan preferencias PostgreSQL reales, Angular/WebView en ejecución ni entrega/dedupe nativos en dispositivo. El ensayoSQL DEC-053 previo se conserva sin repetir: no cubre el método de preferencias añadido después.

## Pendiente y siguiente acción

1. Validaciones finales completadas; conservar evidencia y pedir revisión humana, sin afirmar ejecución de Angular/avisos en dispositivo por un build.
2. Con teléfono conectado y desbloqueado: instalación preservando datos, pruebas aisladas con cuentas/fixtures sintéticos y revisión visual comparada, texto200%, foco/errores/atrás/teclado. No abrir sesión/cuenta habitual para ensayos.
3. Acordar prueba nativa aislada de permiso denegado/concedido, canal desactivado, dedupe/reapertura y retirada al desactivar/cerrar sesión. Agente no concede permisos globales automáticamente ni activa costes.
4. EnsayoHTTPS/PG de nuevas pantallas/preferencias requiere alcance operativo específico; no volver a usar autorizaciónSQL53 consumada. Cierre8 solo con evidencia y aprobación humana.

Propuesta de commit futura, no ejecutada: `feat(planning): integrate mobile budgets goals and notification preferences`.
