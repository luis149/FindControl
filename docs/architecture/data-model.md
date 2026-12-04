# Modelo de datos y transacciones

Estado: diseño APROBADO por propietario al cerrar fase 2 (DEC-010). SQL de test ensayado con ROLLBACK; fase4 aplicó posteriormente 15 tablas/versionado/grants persistentes solo en `fincontrol_dev` tras autorización DEC-017, sin modificar test. Referencia: [migración inicial](../../backend/migrations/1795651200000_core.sql).

## Diagrama ER del núcleo
```mermaid
erDiagram
  users ||--|| profiles : tiene
  users ||--|| preferences : configura
  users ||--o{ sessions : inicia
  sessions ||--o{ access_tokens : emite
  sessions ||--o{ refresh_tokens : rota
  users ||--o{ password_reset_tokens : solicita
  users o|--o{ categories : posee
  users ||--o{ transactions : registra
  categories ||--o{ transactions : clasifica
  users ||--o{ budgets : define
  categories o|--o{ budgets : limita
  budgets ||--o{ notifications : genera
  users ||--o{ goals : planifica
  goals ||--o{ goal_entries : recibe
  users ||--o{ idempotency_operations : deduplica
```

Los trabajos de borrado conservan solo identificador, UUID de usuario y estado/fechas, sin FK que los elimine antes de finalizar la tarea. Registro independiente de supresiones: no forma parte de esta migración, ver seguridad.

## Identidad, tipos y alcance
- UUID generados en backend con `crypto.randomUUID()` o por PostgreSQL con `gen_random_uuid()` nativo, sin instalar extensión.
- `users.email_normalized`: recorte y minúsculas con política de normalización única; índice único. Sin reglas particulares de proveedores que fusionen correos diferentes.
- `user_id` privado obligatorio. Categorías globales tienen `user_id NULL`; las propias, propietario.
- `categories.owner_scope` generado: propietario o UUID cero reservado exclusivamente para ámbito global. Se prohíbe UUID cero como identidad de usuario.
- Movimiento referencia `(category_id, category_owner_scope, type)`; el scope solo puede ser su usuario o global. FK compuesta verifica categoría/tipo; FK de usuario verifica propietario real. Impide usar categoría privada de B aun si la API se equivoca.
- Presupuesto por categoría solo puede referir categoría de gasto propia/global. Presupuesto general tiene los tres campos de referencia NULL, con FK `MATCH FULL`.
- La API siempre filtra por usuario. No se adopta RLS inicialmente: reducir riesgo de contexto de pool incorrecto; no afirmar aislamiento de lecturas SQL por usuario. Rol de ejecución no se entrega al cliente.
- Globales: trigger impide UPDATE/DELETE con rol que no sea propietario de tabla; INSERT global requiere el mismo propietario. Seed solo migrador, pruebas de autorización por API pendientes.

## Diccionario resumido
| Entidad | Restricciones y uso |
|---|---|
| users / profiles | Estado active/deletion_pending; perfil 1:1, USD único, zona IANA validada en API, nombre no vacío |
| preferences | Notificaciones y consentimientos; IA/OCR desactivados por defecto |
| sessions | Usuario, expiración absoluta <=30 días controlada en servicio, reautenticación, revocación |
| access_tokens | Hash SHA-256 único de token aleatorio, FK compuesta sesión/usuario, expiración 15 min y no posterior a sesión |
| refresh_tokens | Hash único y FK sesión/usuario; conserva generaciones usadas para detectar reutilización, hasta limpiar sesión |
| password_reset_tokens | Hash único, fechas expiración/uso; una solicitud vigente por usuario por índice parcial; servicio invalida anterior con bloqueo |
| categories | Tipo income/expense, globales o privadas; unicidad nombre normalizado por ámbito/tipo |
| transactions | Importe positivo, fecha/hora de operación, FK de propiedad/tipo; sin account_id ni saldo almacenado en MVP |
| budgets | Importe >=0, mes primer día; único general usuario/mes y único usuario/categoría/mes por índices parciales |
| goals / goal_entries | Objetivo >0, aporte/retiro >0; FK compuesta de meta/propietario; acumulado calculado, sin techo por objetivo |
| notifications | FK presupuesto/usuario/mes; eventos threshold_80, threshold_100, zero_exceeded; único por presupuesto/mes/evento, leído y resolved_at |
| idempotency_operations | PK usuario/UUID operación; hash de petición/ruta/método, respuesta mínima persistida junto a mutación; sobrevive a borrar movimiento |
| deletion_jobs | Solicitud duradera sin finanzas/credenciales; revocar y bloquear acceso antes de borrar; no es registro independiente de supresiones |

Todos los tipos privados tienen timestamps o fechas propias del ciclo de vida; índices iniciales por usuario, orden temporal y FK relevantes. Añadir índices extra solo tras EXPLAIN/medición.

## Dinero y tiempo
- PostgreSQL `NUMERIC(14,2)`; API recibe/devuelve cadena decimal canónica, por ejemplo `"100.10"`. Máximo por campo `999999999999.99`, nunca `NaN`/infinito. Rechazar precisión >2 antes de enviar a PostgreSQL, que puede redondear al convertir: SQL tipado no demuestra rechazo de precisión.
- Backend calcula con centavos `bigint` o SUM NUMERIC; al serializar, cadenas. Totales pueden superar el máximo de un campo individual, nunca convertir SUM a Number.
- Progreso de meta se deriva exactamente; UI puede redondear solo presentación. Objetivo positivo evita dividir por cero; presupuesto cero devuelve porcentaje `null` y estado semántico.
- `occurred_at TIMESTAMPTZ` representa el instante de operación; reemplaza la ambigüedad conceptual `transactions.occurred_on` antes de existir datos. `created_at` es independiente.
- API exige ISO 8601 con offset o Z, conserva instante y devuelve UTC canónico. UI convierte desde/hacia zona IANA del perfil para editar fecha/hora; ante hora local ambigua o inexistente exige resolución explícita, no inventa instante.
- Mes es DATE primer día, por zona de perfil; SQL de rango semiabierto con límites calculados en esa zona. Editar zona cambia cómo se agrupan instantes, no modifica los instantes almacenados; documentar efecto al guardar preferencia.
- goal_entries usa también `occurred_at`; fecha objetivo DATE sin hora. No transformar una fecha objetivo a medianoche UTC para mostrarla.

## Atomicidad y concurrencia
1. Toda mutación financiera toma bloqueo de fila de usuario activo; orden fijo usuario → metas/presupuestos por UUID → operación idempotente. Borrado usa el mismo bloqueo. Reduce concurrencia por usuario, aceptable inicialmente, a medir.
2. Reservar operación idempotente `(user_id, operation_id)` y comparar hash canónico de método+ruta+cuerpo. Misma petición devuelve respuesta persistida; diferente devuelve 409. Todo en una única transacción, no persistir un “éxito” separado.
3. Crear/editar/borrar movimiento recalcula presupuestos de categorías y meses anteriores/nuevos; bloqueo y notificaciones únicas en la misma transacción. Fallo revierte todo.
4. Aportes/retiros: bloquear usuario y meta, SUM de entradas, rechazar retiro mayor al acumulado; insertar entrada. No actualizar movimientos/saldo. CHECK de una fila no puede validar acumulados, por eso la prueba concurrente de servicio es obligatoria.
5. Categoría usada: sin eliminación automática; servicio reasigna todos los movimientos/presupuestos válidos en una transacción con confirmación explícita, y luego elimina. Si duplicaría presupuestos, 409 antes de modificar.
6. Borrado de usuario elimina primero notificaciones, presupuestos, movimientos, metas/entradas y categorías propias dentro del proceso autorizado; no depender de un CASCADE que choque con categorías referenciadas.
7. Registro: usuario+perfil+preferencias+sesión en transacción; duplicado de correo no enumera identidad. No crear datos financieros sintéticos en runtime.

## Migración y reversión
- Una migración inicial aditiva crea esquema/tablas/función/índices y seed global. No contiene DROP/TRUNCATE ni cambios a objetos preexistentes. Rechaza colisiones; no usar IF NOT EXISTS para ocultar esquema incompatible.
- Ejecutor node-pg-migrate 9 instalado y ensayado con API dbClient externa, transacción exterior/savepoints y bloqueo real. COMMIT persistente/CLI operativa se verificará en fase 4; no ejecutar al arrancar API como rol de aplicación.
- Reversión no destructiva del ensayo: comenzar transacción en base aislada vacía, aplicar SQL, ejecutar fixtures/asserts y ROLLBACK; comprobar que desapareció el esquema y permanecen objetos previos.
- No se ofrece `down` destructivo después de commit. Producción futura: migración correctiva hacia delante y respaldo/restauración autorizados; eliminar tablas o bases requiere permiso específico.
- Ensayo SQL real de 17 restricciones/ROLLBACK y conexión limitada sin DDL: [evidencia inicial](../test-results/phase-02-db-pgadmin-verify-fa59f92d-249c-4fb1-8f25-5a653cb8319f.json). [Runner real](../test-results/phase-02-runner-99ae5b2b-5078-46ae-90ae-bd3a0bfb0cf3.json) añade versión, segunda ejecución vacía, contención de bloqueo, fallo revertido y ACL efectivas en catálogo dentro del ensayo. CRUD real sobre esquema persistente pertenece a fase 4; no se certifican API ni restauración.
