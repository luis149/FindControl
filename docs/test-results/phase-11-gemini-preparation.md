# Asistente Gemini preparado — DEC-111

> Posterior DEC112: [dos consultas reales sintéticas completadas](phase-11-gemini-live-trial.md),
> corrección de credenciales opacas y permiso consumado. Este informe conserva
> el estado previo de preparación; no repetir el ensayo ni activar la app solo.

**Fecha:** 2026-12-07 local / 2026-12-08 UTC de las ejecuciones.
**Estado:** EN_REVISION. Aprobación humana de fase/activación PENDIENTE.
Agente principal en roles Backend/Mobile/QA secuenciales, sin revisión
independiente. Propietario eligió Gemini y autorizó adaptar en Build («ya»).
No autorizó todavía leer/configurar clave, llamadas reales, gastos o APK.

## Cambios

- `backend/src/modules/assistant/gemini.ts`: Interactions REST a endpoint fijo
  `https://generativelanguage.googleapis.com/v1beta/interactions`,
  header `Api-Revision: 2026-05-20`, clave solo en `x-goog-api-key`, nunca URL.
  Sin SDK/dependencias nuevas ni herramientas, agentes, búsquedas o fallback.
- `prompt.ts`: instrucciones/esquema comunes; `openai.ts` previo conservado y
  probado pero **no importado por runtime**, sin selección ni fallback OpenAI.
- `config.ts`/`runtime.ts`: únicamente `GEMINI_API_KEY` y `GEMINI_MODEL` pueden
  configurar el motor; variables OpenAI antiguas no lo activan.
  `AI_ENABLED=false` sigue predeterminado; clave sola no activa llamadas.
- `routes.ts`/OpenAPI: `provider:'gemini'`; mismas dos rutas Bearer,
  47 operaciones/33 paths; sesiones/propiedad/consentimientos sin relajación.
- `values.ts`: agrega bloqueo básico de claves con prefijo Gemini en pregunta;
  no se presenta como detector exhaustivo de PII.
- `frontend/src/app/core/assistant.ts`, `features/assistant.component.html` y
  tests: proveedor/avisos/consentimiento Gemini, rechaza estado OpenAI antiguo
  o proveedor desconocido antes de permitir consultas. Diseño y navegación no
  cambian; referencia oficial releída. Sin validación visual Android nueva.
- `backend/.env.example`: nombres Gemini vacíos, nunca claves reales.
  No se leyó ni modificó `.env` privado.

Se mantienen agregados mínimos USD mensuales propios, categorías personalizadas
agrupadas, pregunta hasta400caracteres, cuota persistente global5intentos/díaUTC
(configurable1–10), salida900tokens (300–1200), una llamada activa y timeout10s.
Se reserva intento antes del envío, sin retry ni continuación automática.
El lock/contador existente no se reinicia al cambiar proveedor.

`store:false`, `stream:false`, `background:false`, sin ID de conversación;
JSON Schema y validación local estricta. Solo `status:completed` y un contenido
texto de `model_output` son aceptados; pensamientos nunca se exponen.
Respuesta limitada64KiB/1024chunks y JSONfinal12KB; fallos/bloqueos/
continuaciones/salidas malformadas no producen respuesta simulada.
No se cambian filtros de seguridad del proveedor ni operaciones financieras.

## Coste y privacidad consultados

Google anuncia nivel gratuito para ciertos modelos, sujeto a disponibilidad,
región y cuota del proyecto; **no se ha verificado el proyecto del propietario**.
El nivel gratuito puede usar contenido para mejorar productos; paid estándar
declara que no, con condiciones distintas para otros niveles. `store:false`
no sustituye esos términos ni garantiza retención técnica cero. UI lo advierte:
ensayos iniciales solo con datos ficticios, sin finanzas reales.

Candidato a revisar al activar: `gemini-3.5-flash-lite`, anunciado con
Interactions y nivel gratuito; paid estándar consultado USD0.30 entrada /
USD2.50 salida (incluye pensamiento) por millón de tokens. No fijado como modelo
predeterminado ni coste futuro garantizado. Elección/disponibilidad real y
compatibilidad deben confirmarse antes de gasto. No cambiar modelos a otros
más caros automáticamente. Cuota de intentos/tokens no equivale a límite USD.

Fuentes oficiales leídas (solo documentación, no inferencia):
- https://ai.google.dev/gemini-api/docs/interactions
- https://ai.google.dev/gemini-api/docs/structured-output
- https://aistudio.google.com/api-reference/interactions-api/create-interaction
- https://ai.google.dev/gemini-api/docs/pricing

## Validación local

Windows PowerShell, Node22.23.5/npm10.9.9, `npm.cmd`, sin instalación nueva.

| Comando | Resultado |
|---|---|
| backend `npm.cmd run docs:openapi` | PASS, incluye build |
| backend `npm.cmd run lint` / `npm.cmd run typecheck` | PASS |
| backend `npm.cmd test` | 294/294 PASS |
| frontend `npm.cmd test` | 180/180 PASS |
| frontend `npm.cmd run lint` / `npm.cmd run typecheck` | PASS |
| frontend `npm.cmd run build` | PASS |
| raíz `git diff --check` | PASS, avisos LF/CRLF existentes |

Suite assistant incluye17checks backend (4 nuevos Gemini),7frontend.
Fetch de inferencia es doble explícito en tests y fetch global del archivo
backend rechaza red. Incluye cuota/aborto antes de red, timeout/busy/cierre,
clave header/URLsinquery, storefalse/esquema, sin herramientas/continuación,
errores privados y rechazo estructural. Pruebas anteriores A/B/anónimo,
sesión/consentimiento y minimización continúan pasando.

**Límites:** no Gemini real, calidad conversacional, rechazo semántico de toda
inyección, PostgreSQL/HTTPS nuevo ni Android. Compilar frontend no actualiza
APK habitual. Sin claves consumidas, cuenta/datos tocados, migración, listener,
commit/push/PR o aprobación humana. OCR manuscrito/auditoría integral aplazados.

## Siguiente paso (no ejecutado)

Propietario edita localmente `backend/.env` sin borrar sus otras variables:

```dotenv
AI_ENABLED=false
GEMINI_API_KEY=
GEMINI_MODEL=
AI_DAILY_REQUEST_LIMIT=2
AI_MAX_OUTPUT_TOKENS=900
```

Rellenar la clave solo en ese archivo privado, nunca chat/frontend/APK.
Revisar modelo/coste/términos y confirmar selección antes de activarlo.
Dejar `AI_ENABLED=false` hasta permiso explícito para una o dos consultas
sintéticas. Después validar proveedor/integración Android con autorización.
No eliminar contador/lock para volver a disponer de intentos. Para desactivar:
AI_ENABLED false y reinicio controlado, sin borrar datos ni esquema.

Propuesta de commit tras separar/revisar trabajo previo y autorización:
`feat(assistant): prepare disabled Gemini connector`.
