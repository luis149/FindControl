# Historias de usuario — fase 1

Fecha inicial: 2026-11-24. Estado de fase 1: APROBADA por propietario (DEC-006). Fuente: [DERKAS](../../DERKAS.md).
Implementación y ejecución de pruebas: PENDIENTE para todas las historias.

## Alcance e interpretación
- FinControl será una app Android instalable (APK), Ionic/Angular/Capacitor; el navegador es una herramienta de desarrollo, no el producto final. Confirmado por el propietario: «me refiero a que se instale, lo otro no importa».
- MVP: RF01–11 y RF15–16. RF12–14 son ampliaciones condicionadas; no se activan sin autorización, consentimiento y revisión de costes. RF17–25 siguen en el alcance planificado, después del núcleo estable, no se omiten.
- Moneda USD; español; zona inicial America/Guayaquil; computadora y API/BD activas. MVP en línea, sin prometer offline antes de 16C.
- Un usuario solo administra sus propios datos. Que el propietario use inicialmente la app solo no elimina las pruebas de aislamiento con usuarios sintéticos A/B.
- Fuera de alcance: banca conectada, transferencias bancarias reales, custodia, inversión automática, asesoría profesional, iOS y despliegue/servicios de pago sin permiso.
- Se conservan HU01–HU10 de DERKAS; las nuevas historias desglosan requisitos sin cambiar sus reglas.
- Actualización autorizada (DEC-005, 2026-11-26): MVP sin cuentas efectivo/banco/tarjeta, con saldo general; movimientos con fecha y hora editables; se admiten sobreaportes a metas y presupuestos de USD 0.00 como intención de no gastar. No supone implementación ni cierre de fase.

## Historias funcionales
«Como usuario» aplica a todas las filas. Los criterios Dado/Cuando/Entonces están en el [catálogo de pruebas](acceptance-cases.md); cada caso es una prueba futura, no un resultado.

| ID | Quiero… para… | Requisitos principales | Fase | Criterios / pruebas previstas |
|---|---|---|---|---|
| HU01 | registrarme, iniciar y cerrar sesión para acceder de forma privada | RF01, RNF02, RB06 | 5/6 | CP001, CP002, CP003, CP004, CP005, CP008, CP070 |
| HU02 | crear, consultar, editar y eliminar ingresos/gastos para mantener mi saldo | RF04, RNF03, RB01, RB08, RB09 | 7 | CP010, CP011, CP012, CP013, CP014, CP015, CP016, CP062 |
| HU03 | usar categorías iniciales y administrar las propias para organizar movimientos | RF05, RB03 | 7 | CP017, CP018, CP019, CP020 |
| HU04 | definir presupuestos generales o por categoría para controlar mi gasto mensual | RF07, RB02, RB08, RB09 | 8 | CP025, CP026, CP027 |
| HU05 | crear metas y registrar aportes/retiros virtuales para seguir mi ahorro | RF08, RB04 | 8 | CP030, CP031, CP032, CP033 |
| HU06 | ver saldo, totales y tendencias para comprender mis finanzas | RF10, RB01, RB08, RB09 | 9 | CP035, CP036 |
| HU07 | obtener reportes y exportaciones de mis datos para revisarlos fuera de la app | RF11, RF16, RNF07, RB06 | 9/12 | CP037, CP038, CP039 |
| HU08 | capturar una factura y corregir la extracción antes de confirmar para reducir digitación | RF12, RF13, RNF10, RB05 | 10 | CP040, CP041, CP042, CP043, CP071 |
| HU09 | recibir orientación educativa opcional para interpretar agregados sin ejecutar operaciones | RF14, RNF10, RB07 | 11 | CP044, CP045, CP046, CP047, CP050 |
| HU10 | eliminar mi cuenta para revocar acceso y borrar datos según política | RF03, RNF07, RB10 | 12 | CP048, CP049, CP061 |
| HU11 | recuperar acceso y revocar sesiones para proteger mi cuenta | RF02, RNF02 | 5 | CP005, CP006, CP007, CP008 |
| HU12 | consultar/editar perfil y preferencias para personalizar nombre, zona y moneda permitida | RF03, RNF05, RB08, RB09 | 5/12 | CP009, CP014, CP036 |
| HU13 | controlar notificaciones y consentimientos para decidir cómo se usan mis datos | RF15, RNF07, RNF10 | 8/12 | CP029, CP050 |
| HU14 | buscar y filtrar movimientos para localizar datos propios de un periodo | RF06, RB06, RB09 | 7 | CP021, CP022, CP023, CP024 |
| HU15 | recibir alertas únicas al 80%/100% para identificar límites de presupuesto | RF09, RB02 | 8 | CP028, CP029 |
| HU16 | administrar cuentas manuales y transferencias internas para conciliar saldos sin inflar ingresos | RF17, RNF03, RB06, RB08 | 16A | CP051, CP034, CP062 |
| HU17 | programar, pausar y confirmar recurrencias para no duplicar movimientos por periodo | RF18, RNF09, RB09 | 16A | CP052, CP015 |
| HU18 | registrar deudas/abonos para conocer lo pendiente sin duplicar movimientos | RF19, RNF03, RB06 | 16A | CP053, CP034 |
| HU19 | ver calendario y recordatorios locales para recordar vencimientos en mi zona | RF20, RNF05, RNF06 | 16A | CP054, CP066 |
| HU20 | elegir un tema oscuro persistente para leer con comodidad | RF21, RNF06 | 16B | CP055, CP066 |
| HU21 | activar bloqueo biométrico opcional para proteger el acceso al volver a la app | RF22, RNF02, RNF06 | 16B | CP056, CP063 |
| HU22 | generar y compartir un PDF por acción propia para revisar reportes | RF23, RNF07, RB06 | 16B | CP057, CP034 |
| HU23 | ver una proyección con supuestos para estimar el cierre de mes sin garantías | RF24, RNF03, RB09 | 16B | CP058 |
| HU24 | registrar sin red y sincronizar con conflictos explícitos para continuar cuando la API no esté disponible | RF25, RNF01, RNF09 | 16C | CP059, CP060, CP061, CP072 |

## Historias técnicas transversales
No sustituyen las historias de usuario ni autorizan infraestructura o instalaciones.

| ID | Actor / necesidad | Requisitos | Fases | Criterios / pruebas previstas |
|---|---|---|---|---|
| HT01 | Usuario: privacidad por recurso y sesión, sin secretos en APK/logs ni SQL directo | RNF01, RNF02, RNF07, RB06 | 2/4/5/12/13 | CP034, CP063, CP069, CP070, CP071 |
| HT02 | Usuario: montos exactos, USD y periodos coherentes | RNF03, RNF05, RB01, RB08, RB09 | 2/7/8/9/16A/16B | CP010, CP014, CP036, CP062 |
| HT03 | Operador técnico: migrar y recuperar bases locales aisladas reproduciblemente | RNF08 | 2/4/12/14 | CP064, CP065 |
| HT04 | Usuario: instalar APK, navegar y comprender carga/vacío/error con accesibilidad | RNF05, RNF06 | 3/6/13/14/17 | CP024, CP055, CP066, CP067 |
| HT05 | Usuario: tiempos medidos de respuesta CRUD bajo carga acordada | RNF04 | 4/13/17 | CP068 |
| HT06 | Usuario: desconexión visible sin duplicados; offline solo en ampliación aprobada | RNF09 | 6/7/13/16C | CP015, CP016, CP024, CP059, CP060, CP072 |

## Decisiones de requisitos — aprobadas y pendientes
DEC-005 recoge la aprobación de las reglas DA01/DA02/DA04; DEC-006 aprueba las [políticas conjuntas](policy-proposals.md) de DA03/DA05/DA06 y alertas de límite cero. Implementación PENDIENTE; diseño técnico EN_REVISION en [fase 2](../architecture/overview.md). No volver a solicitar aprobación de estas políticas; las tareas operativas requieren permisos específicos.

| ID | Ambigüedad / decisión necesaria | Propuesta para revisar | Bloquea |
|---|---|---|---|
| DA01 | Cuenta en MVP frente a RF17/fase 16A | APROBADA (DEC-005): MVP sin selector de cuenta, saldo general; cuentas efectivo/banco/tarjeta y saldo inicial en 16A | Regla resuelta; diseñar contrato/formulario conforme a ella |
| DA02 | Fecha y hora de los movimientos | APROBADA (DEC-005): guardar ambas y permitir editarlas al registrar operaciones anteriores; no usar creación como hora de operación | Regla resuelta; representación SQL/API y zonas pendientes de fase 2 |
| DA03 | Retención, backups al borrar y exportación personal | APROBADA (DEC-006): JSON privado, borrado activo máximo 24 h con sistema disponible, copias cifradas máximo 30 días y supresiones para restauración | Implementación y restauración HU07/RF16, HU10/CP049 pendientes |
| DA04 | Sobreaporte de meta y presupuesto cero | APROBADAS reglas base (DEC-005) y alertas (DEC-006): sobreaporte permitido, presupuesto cero y una alerta específica por presupuesto/mes al gastar, sin porcentajes | Diseño SQL/contratos EN_REVISION; implementación HU04/HU05 pendiente |
| DA05 | Carga, timeout, límites y sesiones | Valores concretos APROBADOS (DEC-006); proveedor/costes y cuotas IA/OCR no autorizados, continúan desactivados | Diseñar/probar contratos, CP041/CP047/CP068; activación externa separada |
| DA06 | Recuperación y correo | Enfoque APROBADO (DEC-006): SMTP de pruebas solo loopback, sin envío externo; selección técnica en fase 2 sin instalación implícita | HU11/CP006 requiere integración local real; proveedor externo separado |

El backlog mantiene estas dependencias visibles. Fase 2 iniciada por autorización separada DEC-007, no por aprobar automáticamente esta entrega; no se adelanta implementación de fases posteriores.
