# Contrato REST v1 — núcleo

**Vigente DEC-111:** proveedor del asistente sustituido por Gemini por elección
humana. GET `/v1/assistant/status` ahora devuelve `provider:'gemini'`, incluso
pendiente; cliente anterior OpenAI no debe consentir silenciosamente. Mismas
rutas/payload/errores, 47operaciones33paths. Consentimiento UI nombra Google
Gemini y advierte condiciones del nivel gratuito. Conector Interactions backend
preparado, desactivado por defecto; sin fallback OpenAI ni inferencia realizada.
[Evidencia vigente](../test-results/phase-11-gemini-preparation.md).

**Vigente DEC-110:** 47 operaciones/33 rutas en OpenAPI generado. Dos rutas
Bearer del asistente implementadas pero desactivadas sin configuración:
GET `/v1/assistant/status` devuelve disponibilidad/proveedor/motivo/cuotas;
POST `/v1/assistant/analyze` recibe exclusivamente `{month,question,consent:true}`,
sin query, 4KiB máximo, pregunta hasta 400 caracteres. Exige consentimiento
guardado y sesión revalidada, deriva agregados propios. Devuelve
`{data:{summary,suggestions,month,notice,saved:false}}`; no escritura financiera.
503 `AI_NOT_CONFIGURED` al estar pendiente, 403 consentimiento faltante,
429 cuota/capacidad, 503 análisis fallido sin reintento. GET/PATCH preferencias
ahora reflejan `ai_available:boolean`; consentimiento no activa motores.
[Evidencia, minimización y límites](../test-results/phase-11-assistant-preparation.md).

**Vigente DEC-063/064:** fases0–8APROBADAS;9EN_PROGRESO. Tres rutas dashboard/resumen/CSV, OpenAPI43operaciones/29paths; **227backendPASS/lint/typecheck/build/OpenAPIcheckPASS** y [ensayo PostgreSQLreal12checksPASS](../database/phase-09-reports-validation.md). Inicio/consultaReportescliente integrados,95frontendPASS, sin listeneractivo ni pruebasmóvilesnuevas. GuardadoCSVAndroid/herramientaCSVreal yAndroidpendientes; móvil alfinalconUSBhumano.

**Vigente DEC-054:** GET/PATCH `/v1/me/preferences` implementados en módulosplanning, sesión/propietario revalidados y booleanos estrictos. Respuesta `{data:{notification_enabled,ai_consent,receipt_consent,ai_available:false,receipt_available:false}}`; GETsin cuerpo/query, PATCHparcial no vacío sin claveidempotente obligatoria; no activa proveedores ni concede permisoAndroid. OpenAPI40operaciones/26paths. Pruebas186backend incluyen preferencias con dobles, sin nuevoSQLreal de esas rutas. [UI/capacidadlocal y límites](../test-results/phase-08-mobile-planning.md). Dashboard/reportes/exportación/borrado siguen pendientes; notas siguientes sobre preferencias no implementadas son historial.

Seguimiento vigenteDEC-051/052: fase7 APROBADA por propietario y8 EN_PROGRESO. Implementadas en código14 operaciones de presupuestos/metas/entradas/notificaciones y repositorioSQL/idempotencia. **176pruebasbackendPASS**, lint/typecheck/build/OpenAPI38operaciones/25paths reproducible. Pruebas nuevas con dobles, no PostgreSQL real/TLS/Android de8. Preferencias/dashboard/reportes/exportación/borrado aún no implementados. [Plan/estado](../phases/phase-08.md). API/reverse demo cerrados; código registrado no equivale a servicio activo. Las actualizaciones siguientes son historial.

**Vigente DEC-053:** ensayoAPIinject/authArgon2/PostgreSQLreal de8 completado10checksPASS y183/183localesPASS; test vacío tras retirada propia, sinDEV/cuenta habitual. [Evidencia/límites](../database/phase-08-planning-validation.md). Sustituye el límite «no PostgreSQL real» anterior, no acredita HTTPSsocket/Android8/preferencias/entregaSO/UI8, ni cambia las rutas del contrato por ejecutar pruebas.

Actualización DEC-049: fase7 EN_REVISION, contrato sin cambios durante revisiónUI. CRUD/listado y reasignación de categorías y movimientos implementados en código y [OpenAPI](openapi.json) (10operaciones financieras); saldo histórico disponible solo como método interno del repositorio, sin nueva ruta pública. PantallaMovimientos/cliente móvil y ensayo **AndroidAngular/fetch→HTTPS→PostgreSQL real11checksPASS**,142backendprevios/61frontendlocalPASS; [evidencia de red/límites](../database/phase-07-mobile-network-validation.md). Revisióncomplementaria UI/TalkBack completada al [nivel documentado](../test-results/phase-07-review-completion.md). ActividaddebugsesiónRAMaislada sin MainActivity/Keystorehabitual, no aprobación7 ni fase8. Las notas anteriores de fases4/5 siguientes son historial.

Seguimiento DEC-027: fase5 APROBADA por propietario y fase6 iniciada por orden separada. Las referencias de entrega EN_REVISION siguientes son historial; el contrato y sus límites no cambian por iniciar el cliente móvil.

Estado: diseño APROBADO al cerrar fase2 DEC-010. Fase4 APROBADA DEC-021. Fase5 EN_PROGRESO DEC-024: registro/login/sesiones/reauth/GET-PATCHme y recuperación SMTP local implementados/probados con PostgreSQL+SMTP reales/Fastifyinject; socketHTTPS+SMTP separado con BDdoble. Recuperación503 por defecto; modo local-test opt-in solo.test/cola no durable,202 no garantiza entrega. Preferencias/exportación/borrado/CRUD financiero pendientes. Tablas siguientes expresan contrato aprobado, no disponibilidad de todas las rutas. [Estado/límites](../../backend/README.md). Prefijo `/v1`, HTTPS, JSON UTF-8 salvo exportaciones.

Actualización DEC-026: entrega técnica fase5 EN_REVISION. [OpenAPI3.1 generado](openapi.json) documenta solo14operaciones actualmente registradas y sus esquemas reales; [regeneración/límites](openapi.md), [criterios de aceptación](phase-05-review.md). Sin Swagger UI ni más paneles backend; las rutas futuras de este Markdown no se presentan como disponibles.

## Convenciones
- Autenticación privada: `Authorization: Bearer <access_token>` opaco. Identidad solo desde sesión; rechazar `user_id`, scopes internos y campos desconocidos en bodies.
- UUID en IDs. Dinero siempre cadena decimal no negativa con exactamente dos decimales, máximo `"999999999999.99"` por campo. Movimientos/aportes/retiros/objetivos >0; presupuesto admite `"0.00"`. Rechazar números JSON para dinero, exponentes, NaN, infinito, separadores locales y precisión extra antes de SQL.
- Instante: ISO 8601 con offset obligatorio, por ejemplo `2026-11-26T09:30:00-05:00`; respuesta UTC `2026-11-26T14:30:00.000Z`. Fechas: `YYYY-MM-DD` válidas; mes: `YYYY-MM`, backend guarda día 1.
- Zona de perfil: IANA válida contra lista soportada por runtime/BD, por defecto America/Guayaquil. Dinero USD único. No enviar hora de creación como si fuera hora elegida por usuario.
- JSON máximo 64 KiB; límites de nombre/descripción en modelo SQL y esquemas del backend. Ninguna ruta acepta SQL, nombre de columna libre o filtro no declarado.
- Listas `{ "data": [], "page": { "next_cursor": null } }`. `limit` 1–100, defecto 50. Cursor opaco validado con sort key e ID; no es control de acceso. Orden movimientos `occurred_at DESC, id DESC`; agregar filtro de usuario aun al continuar cursor.
- Filtros de fecha `from` y `to` son fechas civiles: inicio incluido y fin excluido en zona configurada, transformadas a instantes en backend; `from < to`. `month` usa el rango mensual correspondiente. No aceptar timezone arbitraria para obtener acceso ajeno.
- `Idempotency-Key: <UUID>` obligatorio para POST/PATCH/DELETE de movimientos, presupuestos, metas y entradas; para reassign de categorías también. Scope usuario+clave, hash canónico incluye método/ruta/cuerpo. Repetir mismo payload devuelve status/body originales; clave con otro payload devuelve 409 `IDEMPOTENCY_CONFLICT`.
- Dedupe conserva resultado aunque el movimiento luego se borre; no recrearlo al reintentar una operación antigua. No incluir tokens, contraseñas o datos ajenos en la tabla de operaciones. Política de limpieza técnica se diseñará sin romper garantías aprobadas, no eliminar claves automáticamente por timeout.
- API no ofrece cola offline en MVP. Timeout no confirma ni cancela una escritura: reintentar con la misma clave, no otra.

## Respuestas y errores
Éxito individual `{ "data": { ... } }`, excepto 204 y descargas. Fechas de creación/actualización solo lectura.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Revisa los campos indicados.",
    "fields": [{ "path": "amount", "code": "INVALID_AMOUNT" }]
  },
  "request_id": "identificador-opaco"
}
```

- 400 JSON/filtros malformados; 401 sin sesión válida; 403 operación global de solo lectura o reautenticación requerida; 404 recurso inexistente/ajeno indistinguibles.
- 409 duplicado/estado incompatible/idempotencia; 413 exceso de cuerpo; 422 validación semántica; 429 límite público por IP; 500 error genérico sin SQL/stack; 503 dependencia requerida no disponible.
- Login usa 401 genérico sin enumeración. Recuperación limita identificador de forma no observable (202 uniforme); límites de IP pueden devolver 429. Añadir `Retry-After` cuando proceda, sin mostrar contadores privados.
- Respuestas auth/privadas con `Cache-Control: no-store`; errores no reproducen valores sensibles ni cuerpo enviado.

## Identidad y perfil
| Método / ruta | Acceso y cuerpo | Resultado |
|---|---|---|
| POST /auth/register | Público limitado; `{email,password,name}` | 202 genérico tanto nuevo como existente; alta atómica, sin login automático ni enumeración |
| POST /auth/login | Público limitado; `{email,password}` | 200 `{access_token,refresh_token,access_expires_at,refresh_expires_at,session_expires_at}`; inválido 401 uniforme |
| POST /auth/refresh | `{refresh_token}` | 200 pareja nueva; antiguo usado revoca familia, 401; no cachear |
| POST /auth/logout | Sesión; sin body | 204, revoca sesión y sus accesos; cliente limpia secretos aunque falle red |
| POST /auth/logout-all | Sesión; sin body | 204, revoca todas las sesiones |
| GET /auth/sessions | Sesión | Lista propia sin tokens/hashes; `{id,created_at,absolute_expires_at,is_current}` |
| DELETE /auth/sessions/{id} | Sesión y propiedad | 204; sesión ajena/inexistente 404 |
| POST /auth/password-reset/request | Público limitado; `{email}` | 202 uniforme; SMTP local real requerido para activar recuperación |
| POST /auth/password-reset/confirm | Público limitado; `{token,new_password}` | 204 y revocación total; expirado/usado/inválido 422 genérico |
| POST /auth/reauthenticate | Sesión; `{password}` | 204, marca reautenticación del servidor; inválida 401 |
| GET /me | Sesión | `{id,email,name,timezone,currency}` sin secretos |
| PATCH /me | Sesión; subconjunto `{name,timezone}` | 200 perfil propio; moneda no modificable |
| GET /me/preferences | Sesión | Preferencias y flags de disponibilidad IA/OCR, sin sugerir activación automática |
| PATCH /me/preferences | Sesión; subconjunto booleano `{notification_enabled,ai_consent,receipt_consent}` | 200; consentimiento no equivale a proveedor habilitado |
| GET /me/export | Sesión; sin body | JSON personal completo, no paginado/truncado, attachment y no-store; snapshot propio |
| DELETE /me | Sesión, reautenticación <=5 min; `{confirm:true}` | 202 `{request_id,status:"pending"}` solo con tarea durable; revoca acceso inmediatamente |

Contraseña en diseño aprobado de fase 2 (DEC-010): 15–128 puntos de código Unicode, sin truncar/recortar/normalizar; Argon2id, parámetros y pruebas en seguridad. Correo normalizado por recorte y minúsculas, máximo 254 caracteres, formato validado sin equivalencias particulares de proveedor. No incluir credenciales/correo en logs. Exportación/borrado corresponden a fase 12 aunque su contrato se diseñe ahora.

## Categorías y movimientos
| Método / ruta | Cuerpo o filtros | Resultado |
|---|---|---|
| GET /categories | `type=income|expense`, `active`, `limit`, `cursor` | Globales+propias; `{id,name,type,active,is_global}` |
| POST /categories | `{name,type}` | 201 categoría privada; nunca crear global desde cliente |
| PATCH /categories/{id} | `{name?,active?}` | 200 propia; tipo inmutable para no romper referencias |
| DELETE /categories/{id} | Sin body | 204 solo propia sin uso; en uso 409 `CATEGORY_IN_USE`; global 403 |
| POST /categories/{id}/reassign | Clave idempotente, `{replacement_category_id,confirm:true}` | 204; misma propiedad/tipo, reasignación atómica y borrado; colisión presupuestos 409 |
| GET /transactions | `from,to,type,category_id,q,limit,cursor` | Movimientos propios filtrados; `q` texto <=100 caracteres, literal parametrizado/escapado |
| POST /transactions | `{type,amount,category_id,occurred_at,description?}` | 201 movimiento; backend deriva scope categoría |
| GET /transactions/{id} | ID propio | 200 movimiento |
| PATCH /transactions/{id} | Subconjunto de campos de creación, al menos uno | 200; valida tipo/categoría conjuntamente y recalcula periodos anterior/nuevo |
| DELETE /transactions/{id} | Sin body | 204; recalcula presupuesto/dashboard, conserva operación idempotente |

Reasignación implementada: origen y destino propios (globales403), distintos, mismo tipo y destino activo; confirmación y clave obligatorias. Mueve referencias de movimientos y presupuestos conservando sus IDs/importes/meses, elimina origen y registra204 en la misma transacción. Colisión de presupuestos de ambas categorías en un mismo mes409 `BUDGET_CONFLICT`, sin fusionar. Replay antes de buscar origen borrado; claves comparten namespace con movimientos. Base de reasignación validada en ensayo aislado PostgreSQL realDEC044. Fase8 integra además recálculo de alertas; esta extensión solo cuenta por ahora con pruebas de dobles, no nuevo ensayoSQL real.

Movimiento devuelve `{id,type,amount,category_id,occurred_at,description,created_at,updated_at}`. Sin campo cuenta en MVP. Cambiar tipo requiere categoría compatible; se permite saldo negativo. Autorización en ruta y FK, no solo selector UI.

## Presupuestos, metas y alertas
| Método / ruta | Cuerpo o filtros | Resultado |
|---|---|---|
| GET /budgets | `month` requerido, `limit,cursor` | Propios con consumo derivado |
| POST /budgets | `{month,amount,category_id:null|UUID}` | 201; general o categoría de gasto, único por ámbito/mes |
| GET /budgets/{id} | ID propio | 200 con consumo |
| PATCH /budgets/{id} | `{amount}` | 200 y reevaluación de alertas; mes/categoría inmutables en este contrato |
| DELETE /budgets/{id} | Sin body | 204; borra sus alertas en transacción. Un presupuesto nuevo tiene nueva identidad |
| GET /goals | `limit,cursor` | Metas propias con aportes netos/progreso derivados |
| POST /goals | `{name,target_amount,target_date}` | 201 meta propia |
| GET /goals/{id} | ID propio | 200 |
| PATCH /goals/{id} | `{name?,target_amount?,target_date?,status?}` | 200; objetivo >0, puede quedar menor al acumulado |
| DELETE /goals/{id} | Sin body | 204 con entradas virtuales eliminadas; sin efecto en saldo financiero |
| GET /goals/{id}/entries | `limit,cursor` | Historial propio |
| POST /goals/{id}/entries | `{type:"contribution"|"withdrawal",amount,occurred_at}` | 201 entrada y neto actualizado; retiro excesivo 409, sobreaporte permitido |
| GET /notifications | `unread?,limit,cursor` | Solo propias; `{id,budget_id,event_type,period,read_at,resolved_at,created_at}` |
| PATCH /notifications/{id} | `{read:true}` | 200; marcar leído propio, no permitir falsificar evento o resolved_at |

Presupuesto responde `{id,month,amount,category_id,spent,percentage,status}`. `status` = within_limit/reached/exceeded; límite cero/gasto cero within_limit con etiqueta «Sin gasto permitido»; gasto positivo exceeded. Para cero `percentage:null`; resto cadena decimal calculada para presentación, nunca base de comparación monetaria.

Alertas positivas: cruce 80% y 100%, únicas por presupuesto/mes/evento; salto directo a 100% puede generar ambos eventos una vez. Límite cero usa solo `zero_exceeded`; al crearlo/cambiarlo con gasto positivo, evaluar también. Correcciones resuelven estado sin borrar historial ni duplicar al volver a cruzar en el mismo presupuesto/mes. Notificaciones del SO respetan preferencias/permisos; no bloquear gasto por permiso denegado.

Estado ejecutable de esta sección:14 operaciones registradas en [OpenAPI](openapi.json). Las escrituras de presupuesto/meta/entrada exigen clave idempotente; marcar leído es naturalmente idempotente (`read_at` se fija una vez), sin esa cabecera obligatoria. El historial de alerta no implica entregaSO: reabrir mantiene ID/read_at/created_at, no autoriza otra notificación.

Metas archivadas (elección humana DEC-052): GET meta/historial permitidos; nuevas contribuciones/retiros409 `GOAL_ARCHIVED` hasta PATCH status=active. No se amplía esta restricción a edición de metadatos/borrado previstos por contrato. Replay de entrada ya registrada devuelve resultado original incluso tras archivar/eliminar, sin recrear entrada ni modificar saldo.

## Dashboard y reportes
| Método / ruta | Filtros | Resultado |
|---|---|---|
| GET /dashboard | `month` requerido | Saldo general histórico propio, income/expense/net del mes, distribución, tendencia y últimas transacciones; saldos no incluyen metas |
| GET /reports/summary | `from,to`, `type?,category_id?` | Totales y distribución propios del periodo; respuesta no mezcla saldo histórico con neto del periodo |
| GET /reports/transactions.csv | Mismos filtros que movimientos, sin paginación | CSV completo del filtro, protección contra fórmulas, attachment/no-store |
| GET /health/live | Público sin datos sensibles | Estado del proceso; no versión, secretos o topología |
| GET /health/ready | Acceso local operativo | 200 si dependencias requeridas listas, 503 si no; sin conexión/credenciales en respuesta |

CSV escapa comillas/saltos y neutraliza prefijos peligrosos (=,+,-,@ y controles precedentes) en campos textuales; test CP038 con herramienta real. RF16 usa JSON aparte, no este CSV. Totales se calculan sobre todos los registros del filtro, no solo página.

### Respuestas concretadas — DEC-062
- Dashboard: `data.period={month,from,to,timezone}`, `balance={amount,currency,scope:"all_time"}` histórico, `totals={income,expense,net,currency}`, `expense_distribution=[{category_id,name,amount,percentage}]`, `trend=[{month,income,expense,net,currency}]` y `recent_transactions=[{id,occurred_at,type,amount,category_name,description}]`.
- `trend`: seis meses hasta el seleccionado, ascendente y con ceros para meses vacíos; menos de seis si el rango cruza el inicio del calendario0001. `recent_transactions`: cinco DEL MES seleccionado, orden fecha/UUID descendente.
- Summary: `data.period={from,to,timezone}`, `filters={type,category_id}` con null si no se filtra, `totals` y `expense_distribution` como dashboard. Sin saldo histórico mezclado.
- Cada resumen/dashboard agrupa sus datos en un statement SQL; dinero NUMERIC/texto/BigInt, nunca float. Los nuevos tests usan SQLdoble: integraciónreal/concurrencia/zonas aún pendientes.
- CSV: filtros from/to/type/category_id/q opcionales; máximo5000filas/5MiBUTF8, exceso422 `EXPORT_TOO_LARGE` sin archivo parcial, sin cursor/limit. Respuesta `text/csv; charset=utf-8`, nombre fijo `fincontrol-movimientos.csv`, attachment/no-store/nosniff, sin archivo persistido.10solicitudes/IP/minuto; JSONdashboard/resumen120/IP/minuto.
- Errores CSV siguen en JSON, sin attachment. A/B/anónimo, validación de query, campos extra y límites cubiertos localmente con dobles. Descarga/apertura en herramienta real y Android pendientes.

## Extracción local de facturas — DEC-091

DEC-097 mantiene esquemaHTTP: el parser admite separadores `:`/`=`/espacio,
valor en línea siguiente, RAZON SOCIAL/NOMBRE COMERCIAL, FECHA DE EMISION y
VALOR TOTAL. Fecha con año4dígitos/hora opcional; importe exacto conUSD
explícito o declaraciónMONEDA USD sin contradicciones. `$`aislado no identifica
USD. Comercio sin etiqueta/categoría no se inventan, conflicto→null.
MotorAUTO+unaSPARSEsi faltancampos, mismo timeoutglobal/límites; no garantía
de lectura de fotografías variadas. [Evidencia](../test-results/phase-10-ocr-layouts.md).

Autorización inicial del propietario «hazlo» para integrar extracciónAPI y
formulario corregible, sin registrar gastos. DEC127 añade estructura opcional
Gemini con consentimiento específico; no activa proveedor externo ni autoriza
retención de originales, migraciones o nuevas mutaciones financieras.

| Método/ruta | Contrato |
|---|---|
| GET /receipts/ocr | Sesión; sin cuerpo/query.200 `{data:{available:boolean,max_bytes:5242880,provider?:"local" o "google-gemini"}}`. Modo disabled por defecto; local exige modelos verificados; gemini exige configuración explícita y cuota propia. Instalar paquetes no activa proveedores. |
| POST /receipts/extract | Sesión; JSON exacto `{consent:true,mime:"image/jpeg" o "image/png",data:"base64canónico",provider_consent?:"google-gemini"}`. Gemini exige consentimiento específico por petición; cliente antiguo sin ese campo recibe422 sin envío a Google. Si el proveedor cambió, repetir comprobación/consentimiento. Sin query/user_id/URL/ruta/claveidempotente.200 `{data:{candidates:{merchant,date,total,currency,category:null},warnings:[...],saved:false}}`. Campos ambiguos→null, monedaUSDsoloidentificada, categoría humana. |

- Consentimiento literal específico de envío a PC por solicitud, separado de
  vista local. No altera preferencias durables ni habilita motor.
- Máximo5MiBbinarios/12MP/6000lado; cuerpoJSON hasta ceil(5MiB/3)*4+512bytes
  solo en esta ruta,64KiBgeneral sin cambio. Validarbase64/MIME/cabecera antes
  de decoder, normalizar/eliminar metadatos en hijo.
- Un puesto global reservado antes de parsear JSON grande;5entradas/usuario/min,
 10/IP/min, sin reintentoautomático. Motorlocal15s; Gemini30s incluyendo
  normalización, cliente30s para transporte/servidor. Cancelación termina hijo
  o petición externa; reautenticar sesión al finalizar.
-400esquema/consentimiento/query/campoextra,401sesión,413cuerpo,415contenttype,
 422imagen/consentimientoGoogle ausente o proveedor cambiado,
 429cuota/busy (incluye OCR_LIMIT_REACHED diario),503apagado/proceso/cancelación,
 500internogenérico.
- Sin IDs de factura ni caché pública que permitan recuperar datos ajenos:
  resultado responde solo a la petición autenticada. No persistir imagen/texto
  OCR. No devolver métricas, texto crudo, metadatos o contenido de errores.
- Estado inicial disabled; sin importar motor/descargas si no se habilita
  expresamente. Failstartup si modo local carece de modelos válidos o
  modoGemini de clave/modelo/límites válidos. CuotaGemini propia persistente
  en storage/receipt-gemini-budget,3intentos/díaUTC por defecto.
- EnsayoDEC129: restricción de identidad opcional en status/extract devuelve403
  a otra cuenta antes de leer imagen o usar proveedor;401 anónimo. No otorga
  permisos nuevos. Runtime admite motor temporal limitado, sin activar.env.
- Confirmar formulario solo produce borradorNO GUARDADO. Futuroregistro requiere
  contrato dedicado con advertencia deduplicados/idempotencia y pruebas reales.
- `GET/PATCH /me/preferences` conservan booleanos y ai_available:false;
  receipt_available refleja capacidad habilitada, no el consentimiento.

## Fuera del núcleo actual
Rutas de confirmación financieraOCR/IA/cuentas/transferencias/deudas/recurrencias/
calendario/PDF/offline se concretarán con sus migraciones en sus fases, sin
omitir RF12–14/RF17–25 ni prometer API disponible. Cada nueva ruta hereda
sesión/propiedad, validación, idempotencia cuando haya mutación y matrizA/B/anónimo.

## Contratos aún por convertir a ejecutables
- Salud/auth/perfil básico ya tienen esquemas JSON reales de entrada/salida y OpenAPI generado (DEC-026). Esquemas de módulos futuros se añadirán al implementarlos en7/8/9/12; este Markdown por sí solo no valida peticiones.
- Modelo de campos de dashboard/tendencia concretado arriba (DEC-062); opciones de gráficos, UI y accesibilidad siguen pendientes de fase9, sin deducir datos de la imagen.
- Pruebas sobre API real, roles limitados y PostgreSQL aislado; autorización por recurso, expiración, concurrencia e idempotencia. Sin mocks para certificar integración.
