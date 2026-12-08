# Preparación del asistente OpenAI — DEC-110

> Histórico: el proveedor fue sustituido por Gemini en DEC-111.
> [Configuración y evidencia vigentes](phase-11-gemini-preparation.md).
> No seguir la activación OpenAI de este informe para el runtime actual.

Estado **EN_REVISION**, fase 11 no aprobada. Windows/PowerShell,
Node 22.23.5/npm 10.9.9; comandos npm con `npm.cmd`. Fecha local 2026-12-07,
ejecuciones hasta 2026-12-08 UTC. Sin API key real, inferencia externa, tokens
de OpenAI API consumidos, SQL operativo ni teléfono utilizado.

## Diseño y archivos

`backend/src/modules/assistant/{contracts,values,budget,openai,routes}.ts`:
contratos, minimización monetaria exacta (BigInt), validadores, cuota persistente
y conector real a `https://api.openai.com/v1/responses`. Configuración/runtime/
app lo conectan sin activación implícita; `backend/.env.example` contiene
solo valores públicos vacíos/desactivados. Ningún `.env` privado se cambió.

La pregunta se transmite como dato no confiable junto a agregados del usuario
de sesión: mes, ingresos, gastos, neto del periodo y categorías generales.
Las etiquetas fuera de lista se agrupan en «Personalizadas». No saldo histórico,
presupuestos/metas ni detalles de facturas; no afirmar que esos datos se analizan.
Filtros de pregunta bloquean controles, HTML, enlaces y algunos identificadores,
pero **no son un detector exhaustivo de datos personales**. La UI advierte no
escribir información sensible.

Responses usa `store:false`, JSON Schema estricto y validación local de claves,
longitudes y texto. Rechazos, respuestas incompletas/malformadas, errores HTTP,
timeout y cancelación no generan respuestas sustitutas. No herramientas,
SQL de escritura, pagos, navegación web, SDK ni historial remoto. `store:false`
no garantiza ausencia de retención técnica del proveedor.

El lock exclusivo y `daily.json` en `backend/storage/assistant-budget/`
(ignorado por Git) reservan cada intento **antes** de llamar al proveedor.
Se mantiene consumo aunque falle la llamada o se pierda su respuesta. Cuenta
global por día UTC; no borrar/reinicializar para eludir límite. Tras caída puede
quedar `.runtime-lock`: requiere comprobar proceso y estado con autorización;
nunca se elimina automáticamente. No es una cuota distribuida ni un límite USD.

`frontend/src/app/core/assistant.ts` y `features/assistant.component.*`:
estado pendiente de configuración, consentimiento por pregunta, revocación,
RAM de hasta 10 intercambios y cancelación/limpieza al fondo/salida. Cambio o
caducidad de sesión descarta resultados tardíos. Inicio/Perfil incluyen acceso
sin añadir sexta pestaña; Atrás vuelve a Perfil. Interpolación de texto Angular,
no HTML de modelo. Cambiar mes solo afecta la próxima pregunta.

Preferencias backend/frontend ahora admiten `ai_available:boolean` calculado
por configuración del motor; `ai_consent` no lo activa. PATCH de consentimiento
es la única escritura de esta funcionalidad, no una operación financiera.

Referencia `docs/design/fincontrol-referencia.png` leída: se mantienen cabecera
verde, robot, preguntas sugeridas, conversación y navegación. Diferencias
intencionales: no saludo/respuesta simulada; aviso pendiente, mes y consentimiento
explícitos. Sin capturas Android nuevas ni comparación visual física acreditada.

## Validaciones locales

| Comando (carpeta) | Resultado |
|---|---|
| `npm.cmd run build` (backend) | PASS |
| `npm.cmd run typecheck` (backend) | PASS |
| `npm.cmd run lint` (backend) | PASS |
| `node --test tests/assistant.test.mjs` (backend) | 13/13 PASS |
| `npm.cmd run docs:openapi` (backend) | PASS, 47 operaciones/33 rutas |
| `npm.cmd run docs:openapi:check` (backend) | PASS, reproducible sin servidor |
| `npm.cmd test` (backend) | 290/290 PASS, incluye Google offline y asistente |
| `npm.cmd test` (frontend) | 179/179 PASS |
| `npm.cmd run lint` (frontend) | PASS |
| `npm.cmd run typecheck` (frontend) | PASS |
| `npm.cmd run build` (frontend) | PASS |
| `git diff --check` (raíz) | PASS, avisos de conversión LF/CRLF de Git |

Primera regresión frontend: 177/179, dos fallos por contrato antiguo
`ai_available:false` y regex de navegación previa. Se actualizaron para comprobar
disponibilidad booleana estricta y retorno a Perfil incluyendo asistente; no se
eliminaron comprobaciones. Los datos/respuestas de fixtures existen únicamente
en tests, no como alternativa de ejecución. Avisos de MockTimers experimental
en tests existentes; no se ocultan ni equivalen a errores.

Pruebas nuevas: configuración ausente/desactivada, serialización mínima,
exactitud 100.10−20.05=80.05, contextos inválidos, salida maliciosa estructural,
endpoint fijo/no herramientas/no retry/storefalse, rechazo/refusal/incomplete,
64KiB de respuesta, cuota persistente/concurrente/reinicio/corrupción,
timeout/cancelación, anónimo/A/B y consentimiento/identidad revocados.
Autenticación/repositories/proveedor se sustituyen por dobles explícitos:
**no son integración PostgreSQL ni ensayo real de OpenAI**.

## Activación futura — no ejecutada

1. Obtener revisión humana; elegir modelo vigente compatible con Responses y
   JSON Schema. Revisar su precio, políticas de privacidad/retención y límites.
   Consultas documentales mostraron modelos previamente considerados obsoletos;
   no fijar uno por suposición.
2. Propietario configura localmente `OPENAI_API_KEY` y `OPENAI_MODEL` en entorno
   privado backend. Nunca pegar clave en chat ni incluirla en frontend/APK.
   Mantener `AI_ENABLED=false` hasta autorizar gasto y prueba.
3. Autorizar explícitamente activación, cuotas y ensayo sintético de coste pequeño;
   después establecer `AI_ENABLED=true` y arrancar API según procedimiento existente.
   Clave sola no activa el asistente. Sin clave/modelo sigue pendiente.
4. Validar proveedor real (incluidas negativas/inyección), integración API/BD y
   Android; revisar resultado/coste real sin afirmar calidad por tests con dobles.
5. Para desactivar: `AI_ENABLED=false` y reinicio controlado. No borrar cuota ni
   datos para rollback; no cambios de esquema que revertir.

Fuentes oficiales consultadas:
- https://developers.openai.com/api/docs/guides/structured-outputs
- https://developers.openai.com/api/docs/models/gpt-4.1-mini
- https://developers.openai.com/api/docs/models/gpt-5-mini

OCR manuscrito continúa incumplido y aplazado, no reducido a impreso. Auditoría
integral fase 12 aplazada por uso personal; controles existentes se conservan,
sin certificación de seguridad/privacidad. No revisión independiente disponible:
se solicita revisión humana. No commit/push/PR ni aprobación de fases 9/10/11.
