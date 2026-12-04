# Propuesta conjunta de políticas — cierre de fase 1

- Fecha: 2026-11-26.
- Estado: APROBADA por el propietario como política de requisitos (DEC-006); implementación y pruebas PENDIENTE.
- Autorización de preparación: «Haz todo», tras indicar los pendientes de privacidad/borrado, límites, recuperación y aviso de presupuesto cero.
- Objetivo original: presentar todos los pendientes juntos para una sola revisión humana. Aprobación recibida con «Si» a la pregunta «¿Apruebas estas políticas y el cierre de la fase 1?». Inicio de fase 2 autorizado después por separado: «dale comienza la fase 2».
- Se conservan las reglas aprobadas en DEC-005. [Historias y decisiones](user-stories.md), [pruebas previstas](acceptance-cases.md), [trazabilidad](../requirements-status.md).

## Resumen para el propietario
1. Exportar los datos personales en JSON, separado del CSV de reportes, sin contraseñas ni tokens.
2. Al eliminar cuenta: confirmar identidad, revocar acceso y borrar datos activos; copias cifradas con retención máxima propuesta de 30 días y protección para no reintroducir datos borrados al restaurar.
3. Sesiones cortas con renovación protegida; recuperación con enlace de un solo uso y correo de pruebas local primero, sin proveedor externo contratado.
4. Presupuesto cero: mostrar «Sin gasto permitido»; al primer gasto positivo del mes, una alerta, sin porcentajes ni duplicados.
5. Acordar límites iniciales medibles y conservadores. IA/OCR y push externo permanecen desactivados; nada de pagos ni envío de datos a terceros.

La aceptación explícita se registra en DEC-006; no proviene del anterior «Haz todo». Los títulos que dicen «propuesta» conservan la denominación original del documento; sus valores quedaron aprobados para implementación futura, no ejecutados ni certificados.

## DA03 — Exportación, borrado y respaldos

### Exportación propuesta
- JSON UTF-8 con versión de esquema, fecha de generación, moneda y zona del usuario.
- Incluir perfil, preferencias/consentimientos y todos sus datos financieros existentes: categorías propias, movimientos, presupuestos, metas, aportes y notificaciones. Identificar las categorías globales referenciadas sin incluir datos privados de otros usuarios.
- Incluir cuentas, transferencias, recurrencias, deudas, recordatorios y registros propios de facturas solo cuando existan sus funciones. Adjuntos privados, si existen, requerirán paquete autenticado con manifiesto y pruebas de cobertura antes de activar RF16 con esas funciones.
- Excluir hashes de contraseña, tokens de sesión/recuperación, credenciales, claves y datos ajenos. No confundir exportación personal con el CSV filtrado de reportes.
- Entrega directa autenticada, nunca URL pública ni envío automático por correo. La custodia de una copia descargada por el usuario queda fuera del borrado del servidor.

### Borrado propuesto
- Confirmación explícita y reautenticación reciente (máximo 5 minutos) antes de aceptar.
- Revocar todas las sesiones e impedir nuevo acceso al aceptar la solicitud. Borrar datos activos propios y archivos privados en un máximo de 24 horas desde esa aceptación.
- Si el proceso no termina, mantener acceso bloqueado y estado de borrado pendiente; no afirmar éxito final ni perder el registro de la tarea. Los plazos requieren computadora encendida; si hay indisponibilidad no se garantiza el plazo y debe quedar registrada la incidencia.
- No borrar categorías globales ni datos de otros usuarios. No conservar finanzas en logs.
- Mantener un registro mínimo de supresión, sin datos financieros, para impedir resurrección desde copias; retención propuesta de 31 días desde la finalización del borrado. Diseñar almacenamiento y restauración de ese registro en fases 2/12 antes de prometer cumplimiento.
- Retención máxima propuesta de respaldos: 30 días desde su creación, locales y cifrados, con custodia del propietario. Comprobar expiración antes de restaurar; eliminar copias vencidas al reanudar el sistema y no restaurarlas.
- Cualquier restauración será aislada, sin sesiones reutilizables ni servicio a usuarios hasta aplicar el registro de supresión y verificar ausencia de datos borrados. No prometer borrado selectivo inmediato dentro de copias inmutables.
- Revisión de LOPDP y obligaciones de retención antes de publicación; esta propuesta técnica no es certificación legal ni autoriza borrar datos o copias ahora.

**Motivo:** portabilidad y borrado verificables sin publicar archivos privados, fingir que un CSV incluye todo ni reactivar datos eliminados mediante respaldos.

## DA04 — Alertas de presupuesto cero
- Límite USD 0.00 y gasto acumulado cero: mostrar «Sin gasto permitido», sin alerta por crear el presupuesto.
- Primer gasto positivo del ámbito/mes: registrar una sola alerta de «Presupuesto de $0 excedido». No calcular ni mostrar 80%/100% y no generar dos alertas porcentuales.
- Crear o cambiar un presupuesto a cero cuando ya tiene gasto positivo también evalúa esa condición.
- Reintentos, gastos adicionales, concurrencia o recalcular no duplican la alerta en el mismo presupuesto/mes. Volver a cero y gastar de nuevo en ese mes no la repite.
- Ediciones/eliminaciones actualizan el estado de consumo; no presentan como actual una superación ya corregida. El historial de alerta puede conservarse identificado como histórico.
- Un mes nuevo habilita una alerta nueva si vuelve a existir gasto positivo. Se respetan preferencias y permisos; la falta de permiso no impide registrar un gasto.
- Diseñar en fase 2 la clave de unicidad del evento específico, sin reutilizar artificialmente los umbrales porcentuales. El comportamiento de presupuestos positivos no cambia.

**Motivo:** expresar claramente «no gastar», sin división por cero ni alertas duplicadas.

## DA05 — Límites iniciales propuestos

Son valores iniciales aprobados para implementar y probar, no una auditoría de seguridad ni compromisos de rendimiento ya demostrados.

| Área | Propuesta | Verificación prevista |
|---|---|---|
| Sesión | Acceso 15 minutos; refresh rotativo 7 días desde emisión; máximo absoluto de sesión 30 días desde login | Expiración, rotación concurrente, reutilización y reloj controlado; formato de credenciales en fase 2 |
| Recuperación | Enlace de 15 minutos, un solo uso; nueva solicitud invalida el anterior; cambio exitoso revoca todas las sesiones | Intentos concurrentes, expiración y respuestas sin enumeración |
| Login | 5 intentos fallidos por identificador normalizado en 15 minutos y 30 por IP en 15 minutos; limitación temporal, sin bloqueo permanente | Existente/inexistente indistinguibles; probar NAT y resistencia a abuso de identificadores |
| Solicitar recuperación | 3 solicitudes por identificador por hora y 10 por IP por hora, respuesta externa uniforme | No filtrar existencia al limitar; correo y tokens nunca en logs |
| Registro | 5 intentos por IP por hora en entorno inicial | Comprobar errores uniformes y abuso; ajustar tras medición antes de exposición |
| Payload JSON | Máximo 64 KiB; paginación de 50 elementos por defecto y máximo 100 | Rechazar excesos en servidor y probar extremos; exportaciones no se truncan por paginación |
| Timeout CRUD | Petición móvil 15 segundos; presupuesto de procesamiento API 10 segundos; no asumir cancelación de escritura al agotar tiempo | Respuesta perdida, resultado incierto e idempotencia al reintentar |
| OCR, solo si se autoriza | Una imagen JPEG/PNG por solicitud; máximo 5 MiB y 20 megapíxeles decodificados; timeout de proveedor 30 segundos, sin reintento automático facturable | Tipo real, tamaño, dimensiones, errores y salidas inválidas; compatibilidad Android/proveedor en fase 10 |
| IA, solo si se autoriza | Consulta de hasta 2000 caracteres, respuesta hasta 1000 tokens de salida, timeout 30 segundos, sin reintento automático facturable | Esquema de salida, límites server-side y tratamiento como datos no confiables |
| Cuotas y coste IA/OCR | Desactivados; no realizar llamadas hasta aprobar proveedor, coste máximo y cuotas de entrada/salida/uso por usuario y globales | Probar que sin activación no se contacta proveedor; proponer cuotas numéricas antes de fase 10/11 |
| Carga CRUD | Dataset sintético de 2 usuarios con 10000 movimientos cada uno; 10 clientes concurrentes, calentamiento 1 minuto y medición 5 minutos | p95 < 500 ms, errores inesperados cero, recursos y resultados reales registrados; no extrapolar a internet |

Para carga se propone una mezcla de 70% lecturas paginadas, 20% altas y 10% ediciones de movimientos propios; login previo, sin IA/OCR/exportaciones en la medición. Reportar lecturas y escrituras por separado, entorno exacto y throughput; si no alcanza el objetivo, registrar el fallo sin debilitar la prueba. La autorización cruzada se prueba además, no se sustituye por carga.

API y PostgreSQL en la computadora; carga por HTTPS loopback. Latencia móvil se medirá aparte en Android físico. No instalar herramientas ni ejecutar carga/migraciones desde esta propuesta.

**Motivo:** obtener contratos comprobables y límites prudentes; rate limiting es defensa adicional, no sustituto de contraseñas seguras ni autorización por usuario.

## DA06 — Correo y recuperación
- Primero, transporte SMTP de pruebas que capture correo solo en loopback, sin salida a internet ni destinatarios reales, probado a través de la API real.
- Seleccionar herramienta en fase 2 con compatibilidad, licencia y mantenimiento; instalación/arranque requieren autorización correspondiente. Sin Docker, WSL ni contratación.
- Verificar recepción real en ese transporte, enlace autorizado Android y uso único; no afirmar integración de correo usando solo un mock ni imprimir enlaces/tokens en logs.
- Mientras no se configure y pruebe, la recuperación se declara no disponible, no exitosa ficticiamente.
- Entrega a direcciones reales requiere proveedor elegido y autorización separada, credenciales exclusivamente en backend y nueva prueba de integración. No solicitar claves en el chat.

**Motivo:** poder comprobar el flujo sin costes, servicios externos ni datos reales.

## Escenarios adicionales de revisión
No son ejecuciones; complementan los 72 IDs CP existentes. Las expectativas de esta política quedaron aprobadas por el propietario en DEC-006.

| Casos | Dado | Cuando | Entonces propuesto |
|---|---|---|---|
| CP039, CP071 | A/B y datos propios de cada módulo activo | A exporta y B intenta acceder | JSON incluye todos los módulos activos de A, sin secretos; B denegado; adjuntos privados cubiertos cuando existan |
| CP048, CP049, CP061 | Cuenta, sesiones, archivos y respaldo sintéticos | Se confirma borrado y luego se restaura aislado | Acceso revocado, datos activos borrados en plazo con sistema disponible; aplicar supresiones antes de servir, sin reintroducir datos ni sesiones |
| CP025, CP028, CP029 | Presupuesto cero con gasto cero | Primer gasto, reintento, corrección y gasto nuevo en mismo mes; luego mes nuevo | Cero sin gasto no alerta; una alerta específica por presupuesto/mes, no porcentajes; consumo se actualiza y preferencias se respetan |
| CP004, CP005, CP007, CP070 | Sesiones y enlaces con reloj controlado | Se alcanzan límites propuestos, se rota o usa concurrentemente | Expiración coherente, token de un uso y sesión absoluta no extendida indefinidamente por refresh |
| CP008, CP069 | Identificadores existentes/inexistentes e IP de pruebas | Se ejercitan límites y payloads máximos/mayores | Rate limiting uniforme sin enumeración y rechazo de excesos sin escritura parcial |
| CP015, CP016, CP024 | API que tarda más que timeout móvil | Respuesta se pierde y se reintenta | No inventar éxito ni asumir rollback; recuperar resultado sin movimiento duplicado |
| CP006, CP007 | SMTP local capturador configurado y cuenta sintética | Solicitar, recibir, abrir enlace válido y cambiar contraseña | Entrega local comprobada, enlaces anteriores inválidos, sesiones revocadas; no afirmar envío externo |
| CP041, CP047 | IA/OCR desactivados o sin cuotas/coste aprobados | Intentar invocarlos | Sin llamada externa ni gasto; al autorizarlos probar límites, timeout y ausencia de reintentos facturables |
| CP068 | Dataset, mezcla y carga propuestos | Se ejecuta medición autorizada futura | Registrar p95, errores y recursos reales; sin resultados inventados ni aceptación si falla |

## Puerta de cierre y siguientes responsables
- Propietario: propuesta y cierre de fase 1 ya APROBADOS (DEC-006). La aprobación de estas políticas no autoriza instalaciones, borrados, servicios de pago ni ejecución de pruebas sobre datos reales.
- Arquitectura/Seguridad, fase 2 autorizada: concretar esquema temporal, formatos y contratos, mínimos privilegios, supresiones, idempotencia, herramienta de correo y parámetros; justificar dependencias.
- Backend/Mobile, fases correspondientes: implementar políticas aprobadas en `backend/` y `frontend/`, con configuración privada/pública separada.
- QA: ejecutar CP con usuarios sintéticos, bases separadas y Android físico; revisión independiente no disponible por ahora, requiere revisión humana.
- Fase 1 APROBADA. Fase 2 EN_PROGRESO por autorización separada (DEC-007); commits, push, instalaciones, operaciones SQL y despliegue siguen sujetos a permiso correspondiente.
