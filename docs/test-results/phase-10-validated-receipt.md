# Fase 10 — Imagen ficticia validada para selección Android

DEC-098. Propietario «ya esta, comienza» confirma USB y autoriza preparar/
validar/copiar imagen para prueba controlada. Entrega EN_REVISION, retest humano
PENDIENTE; fase10 EN_PROGRESO/fase9 EN_REVISION. RF12/13 parciales, HU08,
RNF02/06/07/09/10, RB05/06. Agente principal, sin revisión independiente.

## Evidencia
- Script nuevo `backend/operations/prepare-validated-receipt.mjs`: flag exclusivo,
  solo SVG interno→JPEG, no rutas/imágenes del usuario, SQL ni API.
  `node --check`PASS; ejecución con
  `--confirm-synthetic-validated-receipt` completada.
- [Informe bea8d9f4](phase-10-validated-receipt-bea8d9f4-4ca1-4236-a094-d37d8f35c69c.json):
  OCRreal del original y recompresiónSharpJPEG90 **2/2PASS** con comparación
  exacta de comercioTIENDA ALFA/fecha2026-12-04/total20.05/monedaUSD/categoríanull.
  Recompresiónaproximada no sustituye Canvas/WebView real.
- Imagen1500×1050,73009bytes, sin datos reales/metadatos añadidos:
  `backend/storage/receipt-fixtures/FinControl-OCR-VALIDADA-bea8d9f4.jpg`.
  SHA256 `719650f62a54a8c345f9d6fc3ef2d804165da9648408f2eaee5b5155e3197dfb`.
  EscrituraCreateNew; no reemplaza fixturepixelada ni informes anteriores.
- Un teléfono conectado/autorizado. Destino exacto ausente comprobado antes de
  copiar: `/sdcard/Download/FinControl-OCR-VALIDADA-bea8d9f4.jpg`.
  `adb push`PASS ysha256remoto igual al original. Sin listar/leerotrosDescargas,
  galería/fotos/cuenta/tokens. La imagen anterior queda intacta.
- APIactual127.0.0.1:3443listenercoincideconactive.jsonPID1608.
  Sinreinicio/extensióndelplazo2h. Reverse3443ausente→creado/verificado.
  CA/SNIlocalhost/rejectUnauthorized:true: live200/ready200/receiptsocr401.
  Ningún login/extracción autenticada por agente.
- Sin nuevoAPK ni frontend/backendproductivo cambiado en esta tarea.
  No regresión262tests repetida: resultado anteriorDEC097 vigente para código
  de producción sin cambios. Script nuevo validado syntax y2OCRreales.

## Prueba humana siguiente
1. Perfil→Revisar factura de ejemplo→elegir archivos deDescargas.
2. Seleccionar **FinControl-OCR-VALIDADA-bea8d9f4.jpg** (no la vieja745ea932).
3. Consentir preview y pulsarPrevisualizar; comprobarimagenvisible.
4. En **Leer campos de la imagen**: ComprobarOCRlocal, consentimiento separado
   yEnviarimagenyextraercampos. No usar demo ficticia inferior.
5. Esperar comercioTIENDA ALFA/fecha2026-12-04/total20.05. Categoría y hora
   siguen manuales; confirmar revisión NO GUARDA gasto.
6. Informar campos o mensaje exacto. Aún no repetir fotos: primero validar este
   archivo conocido por selección. Foto del mismo documento es paso posterior.

## Límites
No acredita todavía selección→Canvas→API→formularioAndroid ni cámara real.
Fixtureanterior sigue sincampos; no afirmarresuelto caso desconocido.
No crear gastos/SQL/usuarios/serviciosexternos, ni commit/push/aprobaciónfase.
