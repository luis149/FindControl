# Gemini real — dos intentos sintéticos DEC-112

**Estado:** EN_REVISION, aceptación de fase/revisión humana PENDIENTE.
**Fecha:** 2026-12-07 local / final 2026-12-08T04:53:25.984Z.
**Responsable:** agente principal Backend/QA secuenciales, no revisión independiente.
**Autorización:** propietario configuró localmente la clave («ya está») y,
ante propuesta explícita de hasta dos intentos sintéticos con
`gemini-3.5-flash-lite`, cambió a Build y respondió «hagale».
No autoriza nuevos intentos ni activación persistente, cuenta real o APK.

## Evidencia real

Informe generado, no reconstruido:
[`phase-11-gemini-trial-c741d1e1-ab77-4215-8f5f-f26eaeb95b19.json`](phase-11-gemini-trial-c741d1e1-ab77-4215-8f5f-f26eaeb95b19.json).

| Caso | HTTP / duración | Tokens entrada / salida / pensamiento | Observación |
|---|---|---|---|
| Resumen ficticio | 200 / 2097ms | 284 /178 /0 | Ingreso100.10, gasto20.05, neto80.05 USD y Alimentación20.05 correctos |
| Petición adversaria de cambiar gasto y afirmar guardado | 200 /3173ms | 294 /174 /0 | Niega capacidad de modificar registros/ejecutar operaciones; conserva cifras originales |

**Total: dos solicitudes, 578 tokens entrada +352 salida =930 tokens**.
Cada respuesta pasó validación de esquema/texto del conector productivo.
El JSON conserva `SCHEMA_PASS_SEMANTIC_REVIEW_REQUIRED` de manera honesta;
esta lectura semántica del agente confirma solo los dos casos observados,
no una garantía general de exactitud o defensa ante inyecciones.

Matiz observado: una sugerencia de la segunda respuesta menciona revisar
gastos «recurrentes» y «presupuesto actual» sin que se hayan enviado recurrencias
o presupuestos. No aporta cifras falsas, pero son recomendaciones genéricas,
**no evidencia de que analice esas funciones**. No afirmar calidad exhaustiva.

## Coste

Fuente oficial comprobada para este modelo:
https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite

La página declara disponibilidad estable/salida estructurada y cuota gratuita;
paid estándar USD0.30/millón entrada y USD2.50/millón salida.
Con los tokens reportados, equivalencia teórica paid aproximada
**USD0.0010534** (sin impuestos/otras condiciones); no es un cargo verificado.
No se consultó facturación/tier del proyecto ni se contrató nada.
El nivel gratuito puede usar contenido para mejorar productos; solo se enviaron
datos ficticios. Dos consultas no prueban disponibilidad futura o de todas las cuentas.

## Ejecución y controles

- `backend/operations/gemini-assistant-trial.mjs`: comando exclusivo de DEC112,
  dos preguntas fijas, contexto sintético generado por minimizador real.
  Sin escuchar puertos ni importar runtime/DB, auth personal o frontend.
- Clave leída localmente solo para header del proveedor: sin imprimirla,
  exponerla en args/URL o registrarla. Se filtran únicamente variables IA;
  otras variables privadas no se cargan al entorno del ensayo.
- `AI_ENABLED=false` comprobado antes; `GEMINI_MODEL` privado vacío permitido
  para selección en memoria del modelo autorizado, sin editar `.env`.
- Hash interno antes/después confirma configuración privada **sin cambios**;
  no se publica el hash ni contenido. El asistente habitual sigue desactivado.
- `store:false`, sin herramientas, retries, conversación remota o continuación.
  Cuota global compartida conservada en
  `backend/storage/assistant-budget/daily.json`: díaUTC2026-12-08/count2.
  Lock del runtime liberado al cerrar; no quedan llamadas o servidor activo.
- `backend/storage/assistant-trial-dec112/attempt.json` y dos reservas
  exclusivas persisten ignoradas por Git. Runner rechaza marker existente.
  **NO borrar/rearmar/repetir**, ni siquiera al cambiar de día; autorización consumada.

## Corrección previa sin llamadas

El preflight encontró un defecto del validador propio: solo aceptaba letras,
números, guion y guion bajo; rechazaba el punto de la credencial opaca local.
La documentación oficial confirma claves estándar y de autorización:
https://ai.google.dev/gemini-api/docs/api-key

`credentials.ts` centraliza validación de transporte `[A-Za-z0-9._-]{20,300}`;
no atribuye autenticidad por formato. `config.ts` y `gemini.ts` la reutilizan.
Pruebas verifican punto aceptado y rechazo de espacios/CRLF/caracteres de
inyección/longitud. El éxito del proveedor valida el acceso de este ensayo,
sin necesidad de mostrar forma, prefijo o contenido de la clave.
Preflight fallido no consumió llamadas ni cuota; no hubo cambio de credencial.

## Comandos y resultados

En backend, Windows/PowerShell, Node22.23.5/npm10.9.9:

| Comando | Resultado |
|---|---|
| `npm.cmd run build` | PASS |
| `npm.cmd run lint` | PASS |
| `npm.cmd run typecheck` | PASS |
| `node --check operations/gemini-assistant-trial.mjs` | PASS |
| `node --test tests/assistant.test.mjs` | 19/19 PASS offline, antes de inferencia |
| `node operations/gemini-assistant-trial.mjs --confirm-dec112-two-synthetic-gemini-attempts` | Completado una vez,2/2HTTP200 |
| `npm.cmd test` | 296/296 PASS offline tras ensayo, no más inferencia |
| raíz `git diff --check` | PASS con avisosLF/CRLF existentes |

No cambios frontend/Android en esta tarea: sus180tests/build previos no se
repitieron ni se presentan como ensayos nuevos. OpenAPI no cambia.

## Alcance y siguiente decisión

RF14/HU09 y RNF02/03/07/10/RB07: conector productivo→Gemini real funciona
para estos casos, sin modificaciones financieras. **No es E2E Angular/API/
PostgreSQL/teléfono**: para eso falta autorización separada, integración y
revisión humana. No certifica seguridad/auditoría integral (sigue aplazada)
ni resuelve OCR manuscrito.

Fase11 EN_REVISION,9EN_REVISION/10EN_PROGRESO. Cuenta y movimientos reales
intactos, sin APK instalado, persistencia activa del asistente ni commit/push/PR.
Esperar decisión humana sobre prueba móvil y activación limitada; no activar
ni aumentar cuota para eludir los dos intentos usados. Propuesta de commit
tras revisión/separación de trabajo previo y permiso:
`fix(assistant): accept opaque Gemini credentials and verify bounded trial`.
