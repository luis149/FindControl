# Fase 10 — Actualización del APK corregido para retest humano

- Fecha: 2026-12-04. DEC-080. Estado: **EN_PROGRESO**, pendiente de retest humano.
- Propietario responde «s» a la propuesta explícita de actualizar el APK sin
  borrar datos para repetir la prueba. No aprobación de fase ni permiso para
  operar cuenta/galería/cámara por el agente.
- Responsable: agente principal, Mobile/DevOps/QA secuenciales; sin revisión
  independiente. RF12 parcial/RNF02/06/07/09. Fase9 EN_REVISION/fase10 EN_PROGRESO.

## Actualización operativa — proceso API terminado

Notificación del job `sh_23f82d42e001uRWudJEmM36Swn`: finalizó por timeout
del comando7300s, salida143/SIGTERM; logs confirman `shutdown_started` y
`api_stopped` a **2026-12-04T13:13:34.629Z**. No se reinició.
El temporizador del lanzador estaba configurado para2h; las marcas del log
no acreditan un cierre exacto a2h de reloj de pared. No atribuir la demora a
una causa no investigada. Estado/reverseUSB no inspeccionados por esta notificación.
El APK corregido permanece instalado; respuesta visual humana aún pendiente.

## Evidencia completada

1. Rama `feature/f10-receipt-review`, trabajo previo conservado, staging vacío.
   Sin cambios de implementación/dependencias/backend/BD durante esta actualización.
2. Teléfono USB autorizado detectado. Artefacto local verificado:
   `FinControl-fase10-vista-previa-fix-debug.apk`, SHA256
   `5dc18c20c6f0ef16aa3a4733c7d09e3caa537998ff6f18ccaacb37cc0b5a4da9`.
3. Hash del APK instalado antes: `ba2c02d8d4c646bf0e5e943ba946b3cda466f4cadde4c13f524a0b605f8bd258`,
   el artefacto conocido de cámara. Un hash desconocido habría detenido la tarea.
4. `adb install --no-streaming -r FinControl-fase10-vista-previa-fix-debug.apk`:
   **Success**. Job `sh_23f9cfbf3001t2DS2gZwAaWseU` terminado.
5. Consultado path de ec.fincontrol.app y SHA256 de base.apk instalado:
   **igual al fix5dc18c20…5a4da9**. No desinstalación, clear-data, -g,
   concesión de permisos, borrado/restablecimiento de cuenta o uso de credenciales.
6. Comprobación del servicio **ya existente**, sin reinicio o ampliar su plazo:
   healthready200 con CA existente/SNIlocalhost/TLSestricto. No acceso a cuenta.
   Listener API127.0.0.1:3443 y reverseUSB `tcp:3443 → tcp:3443` presentes.
   API temporalDEC078 conserva su máximo2h desde el arranque anterior.
7. Fixture ya presente en Descargas:
   `/sdcard/Download/FinControl-factura-ficticia-745ea932.png`,
   hash `1735402b3c8c3eaa104f61a904ec817d712794b1762fc6dc9e39731eec52392a`
   comprobado. No nueva copia ni lectura/listado de otras fotos o archivos.

## Pendiente: repetir prueba visual

- Humano abre FinControl → Perfil → Revisar factura de ejemplo.
- Consentir → Elegir imagen local → Descargas → fixture indicado.
- Al volver, volver a consentir → Previsualizar.
- Confirmar que aparece el comprobante **como imagen**, no solo dimensiones,
  y que Cancelar y retirar imagen la quita.
- Si falla, comunicar el texto del error. No dar galería/cámara/UAT por aprobadas.

Instalación verificada no equivale a retest visualAndroid. Mantener incidencia
de selección/preview DEC079 pendiente; fase10 no aprobada. No repetir ensayos9/72.
OCR/API de facturas/duplicados/confirmación financiera siguen pendientes.
No commit/push/publicación ni capturas de pantalla personal.

## Operación

Mantener PC/USB mientras se prueba. El API puede detenerse al cumplir2h;
esta tarea no lo reinició. Para cierre anticipado autorizado: marcador
`backend/storage/mobile-development/stop` y retirar solo reverse3443 propio.
No eliminar fixture, originales o cuenta sin autorización correspondiente.
