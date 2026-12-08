# Mascota del asistente — DEC-121

2026-12-08. Estado EN_REVISION; revisión humana del resultado pendiente.
Agente principal UX/UI/Mobile/QA secuenciales, sin revisión independiente.

## Permiso y límites

Humano «bello bello ñaño, te luciste» aprueba diseño DEC120; después
«de una, ponme a pelusa san» y «hazme a pelusita» fueraPlan autoriza integrar
la ilustración elegida. No implica activar Gemini, instalar APK o bautizar
al asistente: nombre público todavía pendiente.

## Cambios

- `assets/illustrations/assistant-cat.svg`: adaptación del concepto vectorial
  local ya mostrado; elimina fondo opaco y ajusta encuadre, sin modificar
  el concepto original. Ojos azules, collar rojo, pelo claro/gris, sin gafas.
  No se incorpora la foto personal del gato ni se envía a un proveedor.
  Ilustración con volumen/sombras, no render3D real.
- `shared/mascot.component.ts`: imagen decorativa local con variantes144×164
  y compacta44px; mantiene etiquetas textuales del asistente.
- Sustituye robot de cabecera en Asistente y su icono en accesos Inicio/Perfil.
  Layout, marca F y controles aprobados se mantienen.
- Ningún cambio en AssistantFlow, consentimiento, backend o cuotas.
- Demostrador independiente usa AssistantComponent REAL con GET/status y
  preferencias DOBLES que siempre indican Gemini apagado. Mutaciones denegadas
  en el doble, sin respuestas ficticias de análisis.

## Evidencia

- Frontend mediante portableNode existente:
  `npm test`194/194PASS; lint/typecheck/buildPASS(11.597s).
- Builddesign-reviewPASS; `node operations/review-live-design.mjs`40checksPASS:
  recursos locales, Reporting/Choice reales y ahora asistente real a320/390/768,
  zoom200% sin desborde, botón enviar deshabilitado y nombre no inventado.
- [Asistente](../design/mascot-review/fc-mascot-1s8czM-assistant.png),
  [Inicio](../design/mascot-review/fc-mascot-1s8czM-home.png),
  [informe40checks](../design/mascot-review/fc-mascot-1s8czM.json).
- Servidor efímero de assets cerrado; ninguna API financiera, SQL, cuenta o
  proveedor usados. No Android/TalkBack físico ni certificaciónWCAG integral.
- Dos tests nuevos comprueban SVG local transparente, slots visuales,
  consentimiento intacto y ausencia de nombre definitivo.

Rama feature/f03-violet-design, trabajo previo conservado. Sin staging/commit/
push/PR/CapSync/Gradle/APK/install. Gemini continúa apagado, marcadores intactos.
Esperar revisión humana; propuesta futura `feat(ui): add local cat assistant mascot`.
