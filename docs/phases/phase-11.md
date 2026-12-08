# Fase 11 — Asistente Gemini preparado, desactivado

## DEC-124 — Identidad visible MichiConsulta
- Nombre aprobado; subtítulo«Tu asistente financiero», sin «con Gemini» en
  cabecera. ProveedorGoogle explícito en consentimiento/privacidad.
- [APK actualizado](../test-results/michiconsulta-name-update.md), sin activarIA,
  nuevas consultas o cambio de cuota. Backend/rutas intactos.

## DEC-123 — API iniciada, Gemini sigue apagado
- Humano autoriza servidor para revisar APK;APItemporal2h/USB3443lista,
  IA/OCR/SMTPoffforzado. HTTPSlive200/ready200/assistant401anónimo.
- No nuevas inferencias ni cuotas alteradas. Revisión de mascota no activaIA.

## DEC-122 — Mascota del asistente instalada, proveedor sigue apagado
- Humano aprueba mascota y pide APK. [Actualización](../test-results/design-mascot-android-update.md)
  install-rSuccess/hashverificado sin borrar datos. No más inferencias.
- No API iniciada ni nueva validación E2E del proveedor; acceso móvil puede
  mostrar error de conexión mientras servidor esté apagado.

## DEC-115 cierre — Prueba humana satisfactoria
- Propietario confirma experiencia móvil satisfactoria y autoriza apagar.
  Cierre05:36:49.678UTC/puerto3443libre/IAfalse/cuentassinborrado.
- Una reservamóvil,contadorcompartido3(incluye2anteriores);no tokensmóviles.
  Marcadoresconservados/norearmar;fase EN_REVISION sinaprobaciónintegral.

## DEC-115 — Sesión temporal autorizada para prueba móvil ficticia
- Proveedor habilitado solo para identidad sintética indicada, máximo5
  intentosnuevos/plazo1h, no persistencia.env. Resto de cuentas deshabilitado.
- [Evidencia y guía](../test-results/phase-11-gemini-mobile-session.md):
 298backend/lint/typecheckPASS,APIHTTPSlista; consultas humanas pendientes.
- No rearmar contador/marker ni repetirDEC112. FaseEN_REVISION sin aprobación.
  Confirmación humana anterior de estado pendiente registrada sin inferencia.

## DEC-114 — Revisión humana con API temporal autorizada
- «si» autoriza iniciar API sin IA ni envío a Google. Lanzador
  `start-assistant-review.mjs` fuerza proveedores apagados, máximo2h,
  estado/stop propio, sin modificar.env. USB3443/HTTPSestrictoPASS:
  live200/ready200/assistantstatus401sin sesión.
- No cuenta consultada ni nueva inferencia; pantalla pendiente por revisar
  manualmente en teléfono. FaseEN_REVISION sin aprobación.

## Vigente DEC-113 — APK actualizado, revisión humana pendiente
- Autorizado teléfono/«ya»/«continua»: actualización-r habitual instalada,
  sin uninstall/clear/cuenta ni activaciónGemini.
- [Evidencia](../test-results/phase-11-assistant-android-update.md):
 180frontendPASS/lint/typecheck/buildsync/AndroidverifyPASS0errores17avisos,
  firma/manifiesto idénticos y hashpostflightigual/appIdpreservado.
- Asistente incluido en APK; no ensayo físico de pantalla ni nueva llamadaIA.
  API apagada, revisión humana y activación separada pendientes.
  Fase11 EN_REVISION sin aprobación; fases9/10 sin cambios.

## Vigente DEC-112 — Dos consultas reales completadas, app apagada

- «hagale» autoriza hasta dos intentos sintéticos del modelo propuesto;
  se completaron exactamente dos con HTTP200,930tokens y sin reintentos.
- [Evidencia y límites](../test-results/phase-11-gemini-live-trial.md):
  cifras correctas y negativa a modificar registros en el caso adversario.
  Semántica general/revisión humana/E2E teléfono todavía pendientes.
- Corregida validación propia de credenciales opacas con puntos antes de envío.
  296backendPASS/build/lint/typecheck;19checksassistant offlinePASS.
- `.env` privado leído para ensayo sin exponer/modificar; AI_ENABLED false,
  modelo elegido solo en memoria. CuotaUTC2/2 y marcador de ensayo conservados:
  no repetir/rearmar. Sin APK/SQL/cuenta real/activación persistente.
- Preparación y ensayo EN_REVISION; fases9/10 no aprobadas. Las menciones
  siguientes a proveedor real pendiente son historia previa a DEC112.

## Vigente DEC-111 — Cambio autorizado a Gemini

- Propietario «ya tengo la clave de la API, voy a usar gemini», seguido de «ya»
  tras cambiar a Build: autoriza adaptación, no activación/envío ni gastos.
- `gemini.ts` usa Interactions REST con `store:false`, revisión 2026-05-20,
  clave header y mismo contrato educativo. Runtime solo Gemini; OpenAI previo
  conservado sin wiring ni fallback. Modelo pendiente, sin SDK nuevo.
- Plantilla `GEMINI_API_KEY`/`GEMINI_MODEL` vacíos, `AI_ENABLED=false`.
  Consentimiento y UI identifican Google Gemini y advierten el uso de contenido
  del nivel gratuito para mejorar productos. No certifica privacidad del proveedor.
- [Evidencia y configuración segura](../test-results/phase-11-gemini-preparation.md).
  Fase EN_REVISION, revisión humana/activación/prueba real PENDIENTES.
- Las secciones siguientes registran la preparación inicial DEC-110 (OpenAI),
  sustituida en proveedor por DEC-111; sus controles y límites se mantienen.

- **Estado:** EN_REVISION (preparación); activación y aprobación de fase PENDIENTES.
- **Fecha:** 2026-12-07 local / validación 2026-12-08 UTC.
- **Responsable:** agente principal, roles Backend/Mobile/QA secuenciales; sin
  revisión independiente. Revisión humana pendiente.
- **Autorización:** propietario «NONO, solamente prepara todo y cuando ya este
  ponemos el token» y después «comienza». Autoriza preparar código, no llamadas,
  credenciales, gastos, instalaciones Android ni aprobación de fases anteriores.
- **Dependencias:** sesión, preferencias y agregados de fases 5/8/9 existentes.
  Fase 9 EN_REVISION y fase 10 EN_PROGRESO; excepción autorizada para preparar 11.
  OCR manuscrito y auditoría integral aplazados por el propietario, no resueltos.
- **Requisitos:** RF14/HU09; RNF01/02/03/05/06/07/09/10; RB06/07/08/09.

## Entregado

- Conector REST Responses de OpenAI, backend exclusivamente; `AI_ENABLED=false`
  por defecto, clave/modelo vacíos en plantilla. Sin SDK/dependencias nuevas.
- GET privado `/v1/assistant/status`, POST privado `/v1/assistant/analyze`.
  Estado pendiente sin configuración; POST desactivado no lee agregados ni llama
  al proveedor. Ninguna conversación/respuesta prefabricada en ejecución.
- Agregados propios mensuales USD y pregunta hasta 400 caracteres. No enviar
  perfil, filas de movimientos, IDs, etiquetas personalizadas ni facturas.
- Consentimiento guardado y literal por consulta, revocable, reautenticación
  antes del envío y antes de entregar resultado. Sin herramientas de escritura.
- Cuota global persistente predeterminada 5 intentos/día UTC (máximo 10);
  salida 900 tokens (300–1200), una llamada activa, timeout proveedor 10s,
  sin reintentos. Límite no equivale a presupuesto monetario garantizado.
- UI desde Inicio y Perfil, icono SVG propio, sugerencias de preguntas,
  formulario, avisos educativos, errores y conversación en RAM solamente.
  Cada pregunta es independiente; no se envía historial. Limpieza al salir/fondo.
- [OpenAPI generado](../architecture/openapi.json): 47 operaciones, 33 rutas.

## Evidencia, archivos y pendientes

Ver [informe de preparación](../test-results/phase-11-assistant-preparation.md)
para comandos, resultados, límites y guía de activación futura.

Pendiente: elegir modelo vigente/precio, configuración privada y permiso
explícito de activación, ensayo real pequeño con datos sintéticos, integración
PostgreSQL/HTTPS y revisión visual/accesibilidad Android. Los tests con dobles
no acreditan calidad real del modelo ni rechazo semántico de toda inyección.

Sin migraciones, cuenta/datos tocados, APK instalado, servidor reiniciado,
commit, push ni PR. Rama existente preservada por trabajo local previo.
Propuesta de commit, solo tras revisión/autorización y separación del trabajo
OCR: `feat(assistant): prepare disabled OpenAI financial assistant`.
Siguiente acción: revisión humana de preparación; no activar automáticamente.
