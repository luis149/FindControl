# Limpieza visual de Perfil y Reportes — DEC-125

2026-12-08. Estado EN_REVISION. Agente principal Mobile/QA secuenciales;
sin revisión independiente, revisión humana pendiente.

## Autorización

Propietario pide retirar de Perfil notificaciones de presupuesto/alertas/
preferencias para revisarlas después, eliminar pie técnico de desarrollo,
cambiar CSV por «Guardar reporte»/«Compartir reporte» y retirar especificaciones
como5000movimientos. «ya, hazlo» fueraPlan autoriza esta limpieza visual.
No autorización de instalaciónAPK o eliminación de funciones/datos.

## Cambios

- `shell.page.ts`: retira montaje de AlertsComponent y su import; elimina
  pie «Versión en desarrollo · sin modo offline…».
  Retira campana que llevaba a alertas ahora ocultas, conserva accesoPerfil.
- `reporting.component.html`: título «Guardar o compartir reporte» y botones
  «Guardar reporte»/«Compartir reporte». Copia explicativa más breve.
  Sin tabla de límites, tamaño, TTL o número de copias.
- `reporting.component.ts`: estados/errores visibles dicen reporte en vez deCSV;
  reporte demasiado grande recomienda periodo más corto/filtros sin cifras.
- Privacidad breve e importante preservada: contiene información financiera;
  compartir con destinos de confianza. Limpieza explícita de copias temporales
  y advertencias de resultado incierto siguen disponibles.
- Formato de archivo sigue siendo CSV; este cambio no añadePDF ni convierte
  archivo. Nombre sencillo en UI no cambia MIME/seguridad del exportador.
- Sin cambios en límites5000/5MiB/3copias/TTL, protección contra fórmulas,
  permisos, autenticación, lógica financiera, backend o almacenamiento.
- `alerts.component.ts`, servicios/API/historial/preferencias/permisos existentes
  se conservan. Se ocultan del flujo habitual, no se borran ni desactivan
  preferencias persistentes. RF09/RF15 siguen pendientes de revisar en UI
  por decisión humana, no se declaran OMITIDOS.
- Quitar texto de modo offline no implementa offline ni certifica publicación.

## Pruebas

Frontend con portableNode existente:

| Comando | Resultado |
|---|---|
| `node operations/mobile-node.mjs npm test` | 196/196 PASS |
| `node operations/mobile-node.mjs npm run lint` | PASS |
| `node operations/mobile-node.mjs npm run typecheck` | PASS |
| `node operations/mobile-node.mjs npm run build` | PASS,23.279s |

Dos nuevas pruebas en `tests/ui-copy.test.mjs` cubren limpieza de montaje/textos,
implementación de alertas conservada, privacidad/acciones/disabled intactos.
PruebaReports actualiza solo expectativas de etiquetas. Pruebas reales existentes
de límitesCSV siguen pasando sin modificación del exportador.

Sin captura nueva/ensayoE2EAndroid; no afirmar revisión visual física.
Rama feature/f03-violet-design con cambios previos conservados, sin staging,
commit/push/PR,CapSync/Gradle/APK/install. No servidor/SQL/Gemini iniciados
o reconfigurados en esta tarea; sin lectura de cuentas, inferencias o cuota.

Siguiente: revisión humana y autorización aparte si desea actualizar teléfono.
Propuesta de commit tras permiso/separación: `style(ui): simplify profile and report copy`.
