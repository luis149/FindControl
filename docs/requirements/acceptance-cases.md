# Catálogo de aceptación y pruebas previstas

Fecha inicial: 2026-11-24. Criterios de fase 1 APROBADOS (DEC-006).
Actualización vigente: fases0–4 APROBADAS; fase5 EN_REVISION para aceptación humana DEC-026. Hay pruebas funcionales de backend y ensayos PostgreSQL/SMTP reales; [alcance y evidencias](../architecture/phase-05-review.md), [trazabilidad](../requirements-status.md). La aplicación móvil sigue pendiente; pruebas visuales solo al desarrollar el aplicativo. Menciones previas a fases/diseños pendientes son historial.
**CP001–CP072 no tienen aceptación integral de producto.** Conservar cada nivel pendiente cuando corresponda: evidencia backend parcial no equivale a E2E Android, UAT ni aprobación humana. No afirmar que no hubo pruebas API/BD, ni marcar completos escenarios no ejecutados.

## Convenciones
- Cada fila expresa Dado/Cuando/Entonces; las listas dentro de una fila son escenarios que deberán ejecutarse y registrarse por separado.
- A/B son usuarios sintéticos distintos; anónimo carece de sesión. Ejecutar autorización contra la API real y PostgreSQL de pruebas, no como superusuario.
- Niveles: U = unitaria, I = integración API/BD real aislada, E = E2E en Android físico, S = seguridad, O = operación, R = rendimiento.
- Usar centavos o decimales exactos; USD; zona America/Guayaquil salvo caso explícito. No enviar datos reales a proveedores.
- La [matriz](../requirements-status.md) vincula cada requisito con historias y estos casos. Las fases se heredan de las historias/backlog; no autoriza ejecutar migraciones ni instalar dependencias.
- CP con decisiones abiertas solo puede completarse al resolverlas; no inventar expectativas numéricas de política.
- DEC-005 (2026-11-26): DA01/DA02/DA04 aprobadas en sus reglas base. CP010/CP014/CP025/CP031 ampliados sin cambiar IDs; los 72 casos siguen PENDIENTE. Representación temporal diseñada en fase 2 EN_REVISION; alertas de límite cero aprobadas en DEC-006.
- Las [políticas conjuntas](policy-proposals.md) añaden escenarios vinculados a CP existentes para privacidad, sesiones/límites, correo y presupuesto cero. Expectativas APROBADAS (DEC-006), ningún caso ejecutado; los 72 IDs se mantienen.

## Identidad y perfil
| ID | Dado | Cuando | Entonces | Nivel |
|---|---|---|---|---|
| CP001 | Un correo sintético nuevo y datos válidos | A se registra y repite con correo equivalente normalizado | Se crea una única identidad, sin contraseña en claro ni duplicado | I/S/E |
| CP002 | Credenciales sintéticas válidas y otras inválidas | Se intenta iniciar sesión | Solo las válidas acceden; error no revela existencia de cuenta | I/S/E |
| CP003 | Una sesión activa | Se cierra sesión y se intenta reutilizar material revocado | La sesión queda revocada y no permite nuevo acceso; móvil elimina material sensible | I/S/E |
| CP004 | Refresh token vigente | Se rota y después se reutiliza el anterior | El anterior no se acepta y se aplica la defensa de reutilización acordada en fase 2 | I/S |
| CP005 | Acceso expirado o sesión revocada | Se consulta una ruta privada o intenta refrescar una sesión revocada | Se deniega; refresco permitido solo con sesión/credencial válida según contrato | I/S/E |
| CP006 | Recuperación configurada en entorno de correo de pruebas aprobado | A solicita y utiliza el enlace recibido | Puede fijar nueva contraseña y revocar sesiones conforme al contrato; no se afirma entrega externa usando un mock | I/S/E |
| CP007 | Enlace de recuperación usado o expirado | Se intenta reutilizarlo, incluso concurrentemente | No permite otro cambio; el token es de un solo uso | I/S |
| CP008 | Correos existentes/no existentes e intentos repetidos | Se prueban login y recuperación hasta límites acordados | Respuesta no enumera cuentas y rate limiting funciona sin revelar secretos | I/S |
| CP009 | A autenticado con perfil | Consulta/edita nombre y zona e intenta moneda no USD | Persisten solo cambios propios válidos; se rechaza moneda fuera del MVP | I/E |

## Movimientos y categorías
| ID | Dado | Cuando | Entonces | Nivel |
|---|---|---|---|---|
| CP010 | MVP sin saldo inicial ni selector de cuenta | Registra ingreso 100.10 y gasto 20.05 sin indicar cuenta; luego un gasto que excede saldo | Saldo general exacto 80.05 en el primer paso y se permite saldo negativo después; cuentas efectivo/banco/tarjeta reservadas a 16A | U/I/E |
| CP011 | Formulario/API de movimiento | Se envían cero, negativo, formato inválido o campos obligatorios ausentes | Se rechaza sin persistir ni alterar saldo; validación servidor aunque se omita cliente | U/I/E |
| CP012 | Gasto 20.05 sobre ingreso 100.10 | Se edita a 25.10 y cambia categoría/periodo válidos | Saldo 75.00, estadísticas y presupuestos recalculados en periodos/categorías afectados | U/I/E |
| CP013 | Movimiento propio existente | Se cancela y después se confirma su eliminación | Cancelar no modifica; confirmar elimina y recalcula agregados, sin tocar otros datos | I/E |
| CP014 | Movimientos al límite de mes y creación distinta de la operación | Se registra y edita fecha y hora de una operación anterior, se vuelve a consultar y se filtra por periodo en zona configurada | Fecha/hora elegidas se conservan conforme al contrato temporal, no se sustituyen por creación; inclusión mensual usa operación y zona configurada, no UTC implícito; editar recalcula periodos afectados | U/I/E |
| CP015 | Una operación con clave idempotente | Se repite tras perder la respuesta y con solicitudes concurrentes | Existe un solo movimiento; reutilización incompatible no modifica el original y se trata según contrato | I/E |
| CP016 | Validación o transacción falla y existe desconexión | Se intenta guardar/reintentar una operación | No hay escritura parcial; UI informa pendiente/error sin inventar éxito y reintento no duplica | I/E |
| CP017 | Categorías iniciales globales | A las consulta e intenta editarlas/eliminarlas | Están disponibles como lectura; mutaciones denegadas | I/S/E |
| CP018 | A y B con categorías propias | A crea/edita su categoría y consulta las disponibles | Solo administra propias y ve globales; no modifica ni enumera privadas de B | I/S/E |
| CP019 | Categoría de ingreso o recurso ajeno | Se asocia a un gasto o movimiento de A indebidamente | Se rechaza por tipo/propiedad en API y restricciones correspondientes | U/I/S |
| CP020 | Categoría propia con movimientos asociados | Se intenta borrar sin reasignación y luego con reasignación autorizada | No se dejan referencias rotas; requiere reasignación explícita válida y atómica | I/E |
| CP021 | Movimientos de fechas conocidas | Se filtra rango, incluido límite mensual | Solo registros propios del rango conforme al contrato de extremos | I/E |
| CP022 | Ingresos/gastos y varias categorías | Se combinan filtros tipo/categoría | Coinciden todos los filtros; no se mezclan registros ajenos | I/E |
| CP023 | Datos sintéticos suficientes para varias páginas | Se busca texto y navega resultados según contrato | Búsqueda/paginación coherentes sin pérdidas/duplicados ni filtros no permitidos | I/E |
| CP024 | Lista vacía, API lenta, error o sin conexión | Se abre la pantalla y se reintenta | Estados carga/vacío/error/desconexión distinguibles, con reintento accesible y sin cifras ficticias | E |

## Presupuestos, metas y aislamiento
| ID | Dado | Cuando | Entonces | Nivel |
|---|---|---|---|---|
| CP025 | Presupuesto general de 100.00 para un mes; escenarios separados con presupuesto general y por categoría de 0.00 | Se define cada presupuesto y se registran ingresos/gastos; en el de cero se consulta antes de gastar y después de gasto 0.01 en su ámbito | Solo gastos consumen; definir presupuesto no cambia saldo; cero se acepta para no gastar y no como ausencia; gasto 0.01 excede límite cero sin porcentajes y con alerta específica única por presupuesto/mes conforme DEC-006 | U/I/E |
| CP026 | Presupuesto por categoría/mes | Se registran gastos en esa categoría y otras/otro mes | Solo computan los del ámbito correcto; editar/eliminar recalcula consumo | U/I/E |
| CP027 | Presupuesto general o por categoría ya creado | Se intenta duplicar usuario/mes/ámbito, también concurrentemente | Unicidad para ámbito general y por categoría, incluso categoría NULL | I |
| CP028 | Presupuesto 100.00 con gasto acumulado 79.99, 80.00, 100.00 | Se cruza cada umbral y se reintenta/recalcula en el mismo periodo | Se genera una sola alerta por umbral/periodo, no alertas de 80% antes de 80.00 ni duplicados | U/I/E |
| CP029 | Preferencia de notificaciones y permiso del sistema | Se desactiva/reactiva o deniega el permiso | Se respetan preferencias/permisos sin fallar el registro financiero; canal y visibilidad según contrato | I/E |
| CP030 | Meta de 200.00 y fecha objetivo válida | A crea y consulta la meta | Tiene progreso inicial cero y solo A puede administrarla; campos inválidos se rechazan | U/I/E |
| CP031 | Meta 200.00 y saldo 80.05 | Se aporta virtualmente 50.00 y después otros 200.00 | Primer aporte: 25% y acumulado 50.00; segundo: acumulado 250.00 y progreso 125%, sin rechazar por superar objetivo; saldo sigue 80.05, sin generar gasto ni dinero nuevo | U/I/E |
| CP032 | Acumulado de meta 50.00 | Se retiran virtualmente 20.00 | Acumulado 30.00 y progreso recalculado; saldo financiero no cambia | U/I/E |
| CP033 | Acumulado de meta 30.00 | Se intenta retirar 30.01, también en concurrencia | Se rechaza sin dejar acumulado negativo; atomicidad de retiros | U/I |
| CP034 | A, B y anónimo, con recursos privados de cada tipo disponible | Se prueba leer/listar/crear/editar/borrar/exportar, cambiar IDs/FK y enviar user_id de B | Anónimo sin acceso privado; A nunca accede ni vincula datos de B. Cubrir categorías, movimientos, metas/aportes, presupuestos, perfil, sesiones, preferencias, notificaciones, archivos y ampliaciones al implementarlas | I/S |

## Dashboard, reportes y funciones condicionadas
| ID | Dado | Cuando | Entonces | Nivel |
|---|---|---|---|---|
| CP035 | Movimientos propios con totales conocidos | Se abre Inicio y se edita/elimina un movimiento | Saldo, ingresos/gastos, tendencias, últimas transacciones y distribución coinciden con datos, no valores de referencia visual | U/I/E |
| CP036 | Dos meses y zonas permitidas con límites conocidos | Se consulta dashboard/reporte por periodo | Agregados usan zona y periodo seleccionados, USD y etiquetas en español | U/I/E |
| CP037 | Reporte propio filtrado | Se exporta CSV | Datos, fechas, categorías y totales corresponden al filtro y solo a A | I/E |
| CP038 | Descripciones sintéticas con =, +, -, @, comillas y saltos | Se exporta y abre CSV en herramienta de prueba | Celdas no se ejecutan como fórmulas; escape y estructura conservan datos según contrato | U/I |
| CP039 | A pide exportar datos personales | Se procesa la exportación autenticada | Incluye el alcance personal acordado, solo A, nunca hashes/tokens/secretos; no se limita a CSV financiero sin validar RF16 | I/S/E |
| CP040 | OCR desactivado o sin consentimiento/permisos | Se intenta capturar/enviar factura | No se envían datos; se ofrece alternativa manual y manejo de denegación | I/E/S |
| CP041 | Archivo sintético inválido, excesivo o proveedor no disponible | Se intenta extraer con OCR autorizado | Valida tipo real/tamaño/esquema, limita tiempo/coste y falla de forma controlada sin movimiento | I/S/E |
| CP042 | Campos candidatos OCR, incluso texto malicioso en factura | Se corrigen y confirma manualmente | Ningún movimiento antes de confirmar; contenido no se ejecuta como instrucciones; confirmación autorizada e idempotente crea uno | I/S/E |
| CP043 | Factura posiblemente repetida | Se revisa advertencia y confirma una coincidencia legítima | Se advierte sin bloquear legítimos; reintento de la misma confirmación no duplica | I/E |
| CP044 | IA desactivada o consentimiento revocado | Se abre asistente o intenta enviar agregados | No se llama al proveedor; activación requiere aprobación y consentimiento vigente | I/S/E |
| CP045 | Respuesta IA inválida o instrucciones maliciosas de chat/factura | Se procesa la salida | Se valida esquema y trata como datos no confiables; muestra aviso educativo sin garantías | U/I/S |
| CP046 | IA propone modificar un gasto o ejecutar pago | Se recibe la propuesta | No se ejecuta ninguna operación financiera ni herramienta con esos efectos | I/S |
| CP047 | IA activa con presupuesto aprobado | Se excede cuota/tamaño o hay timeout/error | Límites aplicados, agregados mínimos sin identificadores innecesarios ni secretos, fallo controlado sin gasto ilimitado | I/S |

## Privacidad y ampliaciones obligatoriamente trazadas
| ID | Dado | Cuando | Entonces | Nivel |
|---|---|---|---|---|
| CP048 | Cuenta propia y sesiones activas | A confirma eliminar cuenta | Revoca sesiones y aplica borrado acordado; B no puede iniciar borrado de A | I/S/E |
| CP049 | Política de retención/borrado aprobada y backup sintético | Se borra cuenta y se restaura backup controlado | Se respeta tratamiento documentado de copias/retención y no se reactivan sesiones ni datos contra la política | I/O/S |
| CP050 | Preferencias/consentimientos de A | Se modifica privacidad y se revoca OCR/IA | Cambios propios persistentes, sin llamadas posteriores no consentidas ni interferencia con B | I/S/E |
| CP051 | Cuenta efectivo con 100.00, banco 0.00 | Se transfieren internamente 20.00 con reintentos y fallo inducido | Saldos 80.00/20.00, consolidado 100.00 e ingresos/gastos sin inflar; operación atómica y propia | U/I/E |
| CP052 | Recurrencia activa con próxima fecha | Se confirma, reintenta, pausa y reanuda según contrato, incluso tras reinicio de API | Como máximo una ocurrencia por periodo; pausa respetada, vencimientos recuperados sin duplicar ni fingir ejecución con PC apagada | U/I/E |
| CP053 | Deuda por cobrar/pagar de 100.00 | Se registra abono 20.00 y se reintenta la vinculación | Pendiente 80.00, vínculo a movimiento único sin doble contabilización; sin acceso cruzado | U/I/E |
| CP054 | Vencimiento en zona configurada y permiso de notificaciones concedido/denegado | Se crea, modifica/cancela y reinicia el teléfono | Calendario correcto; recordatorio local reprogramado/cancelado sin duplicados; denegación manejada sin prometer push remoto | U/I/E |
| CP055 | Preferencia de tema claro/oscuro | Se cambia, reinicia app y revisan gráficos | Tema persiste y conserva contraste, lectura y semántica | E |
| CP056 | Biometría activada con alternativa segura acordada | Se vuelve del fondo, falla autenticación o no hay hardware | Bloquea acceso conforme a política, permite alternativa segura y no sustituye autorización de API | E/S |
| CP057 | Reporte propio de un periodo | Se genera PDF y se intenta compartir | Periodo/totales correctos, sin datos ajenos; compartir solo por acción explícita | I/E/S |
| CP058 | Saldo y recurrencias pendientes conocidos | Se calcula proyección al cierre | Resultado exacto según fórmula acordada, muestra supuestos/incertidumbre/fecha, sin contabilizar ya ejecutadas dos veces ni prometer resultados | U/I/E |
| CP059 | Offline aprobado en 16C, sesión y caché privada válidas | Se registra sin red, reinicia app y reconecta | Cola persiste segura con UUID/estado pendiente; sincroniza una vez sin fingir confirmación del servidor | I/E/S |
| CP060 | Operación pendiente y versión concurrente en servidor | Se sincroniza y repite el envío | Conflicto visible con resolución acordada y sin sobrescritura silenciosa ni duplicados | I/E |
| CP061 | Caché/cola de A con datos pendientes | A cierra sesión o borra cuenta y luego entra B | Datos locales y secretos de A se limpian según contrato; no aparecen ni se envían como B | E/S |

## Calidad y operación
| ID | Dado | Cuando | Entonces | Nivel |
|---|---|---|---|---|
| CP062 | Límites de NUMERIC(14,2) y casos 0.10/0.20 | Se calculan/persisten importes válidos, excesivos y precisión no permitida | Aritmética exacta y restricciones consistentes; desbordamiento/precisión se rechazan según contrato sin sumar floats | U/I |
| CP063 | Móvil/API y PostgreSQL configurados para pruebas | Se inspecciona tráfico, APK/configuración y almacenamiento de sesión | HTTPS validado sin bypass, SQL loopback y solo backend, tokens protegidos con Keystore y no localStorage, sin secretos SQL/IA en APK | I/E/S |
| CP064 | Base de pruebas sintética y backup cifrado | Se restaura en destino aislado autorizado | Integridad y propiedad conservadas; recuperación documentada, sin usar ni borrar producción | I/O/S |
| CP065 | Bases dev/test separadas y roles ejecución/migración distintos | Se aplican migraciones autorizadas y se prueba reversión no destructiva | Reproducibles, restricciones/índices presentes, ejecución sin superusuario ni permisos de migración; RLS, si se adopta, no filtra contexto entre conexiones | I/O/S |
| CP066 | Pantallas implementadas, lector de pantalla y teléfono físico | Se recorren estados, formularios y navegación | Español, foco/etiquetas, contraste AA, objetivos 48 dp, áreas seguras y errores/reintento comprensibles; referencia oficial respetada | E |
| CP067 | Build Android firmado según etapa | Se instala APK en teléfono real, abre/cierra y usa botón atrás | App instalable e independiente del navegador; navegación correcta; guía de API/PC encendida y rollback reproducibles, sin afirmar publicación | E/O |
| CP068 | Dataset, concurrencia, duración y entorno aprobados | Se mide CRUD en API/BD reales con herramienta acordada | Se registra p95 frente a objetivo <500 ms, errores y carga; IA/OCR excluidos; no aprobar con mocks ni carga sin acordar | R/I |
| CP069 | Peticiones inválidas, CORS no autorizado y fallos internos | Se prueban límites/validación y se inspeccionan respuestas/logs | Contratos de error uniformes sin PII/secretos, CORS limitado y consultas parametrizadas, sin desactivar controles | I/S |
| CP070 | Contraseñas y tokens sintéticos en backend de prueba | Se revisa almacenamiento, expiración, revocación y rotación concurrente | Hash adaptativo seguro, tokens sensibles protegidos/hasheados según diseño; ni credenciales en claro ni sesiones revocadas aceptadas | I/S |
| CP071 | Archivos privados OCR/exportación de A y B | Se intenta acceso por URL pública/ID ajeno y carga maliciosa | Sin acceso público/cruzado, validación de archivo real/tamaño y almacenamiento fuera del directorio público | I/S |
| CP072 | MVP antes de 16C sin API disponible | Se abre app e intenta registrar | Se informa desconexión y no se promete cola/offline inexistente ni creación confirmada; luego en 16C se verifica CP059–CP061 | E |

## Registro futuro de ejecución
Por escenario registrar ID, fecha, commit, entorno/versiones, fixture sintético, comando/pasos, resultado esperado/real, evidencia depurada e incidencia. Estados PENDIENTE, EN_PROGRESO, BLOQUEADA, EN_REVISION o APROBADA según evidencia y aprobación humana aplicable. Este catálogo no marca ningún escenario ejecutado.
