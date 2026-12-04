# Casos de uso — FinControl

Fecha inicial: 2026-11-24. Definición de fase 1 APROBADA (DEC-006). Alcance y decisiones en [historias](user-stories.md). Pruebas previstas en [aceptación](acceptance-cases.md).

Actualización vigente: fase 1 y políticas APROBADAS (DEC-006); las menciones a pendientes DA03/DA05/DA06 y alertas DA04 siguientes son historial previo. Diseño de contratos/tiempo/seguridad EN_REVISION en [fase 2](../architecture/overview.md), ninguna función implementada.

## Actores y condiciones comunes
- Usuario autenticado: gestiona exclusivamente sus datos. Usuario no autenticado: registro/login/recuperación, nunca recursos financieros privados.
- Operador técnico: prepara/restaura infraestructura autorizada, sin consulta rutinaria de finanzas. Propietario: aprueba fases, políticas, costes y publicación; no es un rol de acceso a finanzas ajenas.
- MVP requiere API/PC activa. Todas las operaciones privadas verifican sesión/propiedad en servidor; el cliente no decide identidad usando user_id.
- Éxito de escritura requiere confirmación API; errores no generan escrituras parciales. Reintentos financieros se diseñan idempotentes. Estados carga/error/vacío y privacidad son transversales.

| ID | Historias | Precondición y flujo principal | Alternativas / resultado |
|---|---|---|---|
| UC01 | HU01, HU11 | Sin sesión: registrar o ingresar; API valida; móvil protege sesión; renovar según contrato; cerrar sesión | Credencial inválida/expirada/reutilizada denegada; recuperación por enlace único en entorno aprobado; cierre revoca |
| UC02 | HU12, HU13 | Con sesión: consultar perfil, editar campos permitidos y preferencias, guardar en API | Datos inválidos no persisten; denegar notificaciones no bloquea finanzas; consentimientos revocables |
| UC03 | HU02, HU14 | Abrir Movimientos, buscar/filtrar, crear ingreso/gasto con fecha y hora editables, recibir confirmación y consultar saldo general | MVP sin selector de cuenta; admite operaciones anteriores sin usar creación como fecha/hora; validación cliente/servidor, reintento no duplica; sin red informa error |
| UC04 | HU02, HU03 | Seleccionar recurso propio, editar/eliminar con confirmación; API autoriza y recalcula agregados | Cancelación sin efecto; globales solo lectura; categoría usada exige reasignación; dato ajeno denegado |
| UC05 | HU04, HU15, HU13 | Seleccionar mes, definir presupuesto general/por categoría, incluido USD 0.00 para no gastar, consultar consumo y alertas | Ingresos no consumen; gasto positivo excede límite cero con una alerta específica por presupuesto/mes sin porcentajes; resto únicas por umbral/periodo; preferencias/permisos respetados |
| UC06 | HU05 | Crear meta; consultar progreso; aportar o retirar virtualmente, incluso aportar por encima del objetivo | No cambia saldo; retiro mayor al acumulado denegado; progreso puede superar 100% (DEC-005) |
| UC07 | HU06, HU07 | Consultar Inicio/reporte por periodo; solicitar CSV o exportación personal JSON autenticada | Sin datos muestra vacío; CSV neutraliza fórmulas; JSON propio completo sin secretos conforme DA03 aprobada |
| UC08 | HU08 | OCR aprobado/consentido: capturar/elegir archivo, revisar candidatos, corregir y confirmar manualmente | Sin permiso/consentimiento no enviar; error o duplicado advertido; nada se registra antes de confirmar |
| UC09 | HU09 | IA aprobada/consentida: seleccionar sugerencia o consulta, enviar agregados mínimos, recibir orientación validada | Cuota/timeout manejados; salida no confiable; nunca modificar finanzas, pagar ni garantizar resultados |
| UC10 | HU10 | Usuario confirma eliminar su cuenta tras reautenticación; API revoca sesiones y aplica política; app limpia datos privados | Cuenta ajena denegada; activos <=24 h con sistema disponible, copias <=30 días y supresiones conforme DA03 aprobada; no afirmar eliminación instantánea de todas las copias |
| UC11 | HU16, HU17, HU18, HU19 | En 16A: cuentas manuales/transferencia interna, recurrencias, deudas/abonos y calendario | Transferencia atómica neta cero; ocurrencia única; abono no duplicado; recordatorios locales distintos de tareas servidor |
| UC12 | HU20, HU21, HU22, HU23 | En 16B: tema, bloqueo biométrico con alternativa, PDF y proyección | Permisos/hardware denegados con manejo seguro; compartir por acción propia; proyección muestra supuestos |
| UC13 | HU24, HT06 | Solo en 16C: registrar sin red, persistir cola privada, reconectar y sincronizar | Conflicto explícito sin sobrescritura silenciosa; no mezclar usuarios; logout limpia datos según contrato |
| UC14 | HT03, HT01 | Operador autorizado: migrar base de pruebas, respaldar cifrado y restaurar aislado con fixtures | Detener ante pérdida/riesgo o permisos faltantes; no producción, no superusuario de ejecución |
| UC15 | HT04, HT05, HT02 | Probar app instalable en Android físico, accesibilidad, cálculos y rendimiento con entorno/carga acordados | No sustituir prueba física por navegador ni rendimiento por mocks; reportar limitaciones y fallos |

## Revisión requerida
DA01–DA06 y detalle de alertas tienen políticas APROBADAS en DEC-005/DEC-006. Fase 2 diseña representación temporal, propiedad, contratos y recuperación local; falta verificar implementación/pruebas en sus fases. Proveedores externos, cuotas/costes IA/OCR e instalaciones requieren autorización separada.
