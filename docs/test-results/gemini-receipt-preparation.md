# Lectura de facturas con Gemini — DEC-127

2026-12-08. Fase10 EN_PROGRESO, incremento EN_REVISION.
Responsable: agente principal Backend/Mobile/Seguridad/QA secuenciales;
sin revisión independiente. Aprobación integral de fase pendiente.

## Autorización y alcance

Humano: «Deja creada toda la estructura para consumir la API y ver si funciona».
Se prepara integración y ensayo; **no se activa proveedor ni se consume cuota**.
RF12/RF13/HU08, RNF01/02/03/05/06/07/10, RB05/06/07/08.
No nuevos productos/tablas, migraciones, SDK, costes, APK o instalación.
MichiConsulta queda independiente. OCR manuscrito y auditoría integral no se
declaran resueltos por este trabajo.

## Diseño implementado

- `backend/src/modules/receipts/gemini-engine.ts`: adapta ReceiptOcrEngine a
  Gemini Interactions REST. Endpoint fijo, clave por header, imagenPNG inline,
  `store:false`, sin herramientas/FilesAPI/URLs del usuario/reintentos/fallback.
- `gemini-prompt.ts`: extrae establecimiento/fecha/total/moneda, no productos
  ni datos del cliente. Incertidumbre→null, monedaUSD explícita, categoría humana.
  El texto de factura es entrada no confiable, no instrucciones.
- Decoder existente en proceso aislado sin red: valida JPEG/PNG,5MiB/12MP,
  reduce a2048px, orienta y elimina metadatos. No se decodifica en procesoHTTP.
  Los píxeles pueden contener datos personales: retirarEXIF no anonimiza factura.
- Un trabajo global, plazo30s incluyendo preparación, salida64KiB/JSON4KiB,
  esquema remoto más validación local de fechas/decimales/campos/HTML.
  Cancelación/cierre abortan; mensajes externos y razonamiento no se exponen.
- Configuración privada: `RECEIPT_OCR_MODE=gemini`, `GEMINI_OCR_MODEL`
  explícito, misma `GEMINI_API_KEY` del backend. Sin dependencia de `AI_ENABLED`.
  Clave/modelo ausente con modoGemini falla cerrado, no enciende motor local.
- Cuota persistente **OCR propia** en `storage/receipt-gemini-budget`,
  `OCR_GEMINI_DAILY_REQUEST_LIMIT=3` por defecto (1–10intentos globales/díaUTC),
  salida600tokens (300–1200). Reserva previa al proveedor; fallo/cancelación
  posterior a reserva consume intento. Reiniciar no repone contador.
  Misma implementación de presupuesto probada que chat, carpeta distinta.
  Esto no aumenta ni separa las cuotas/facturación reales del proyectoGoogle.
- `runtime.ts` conecta motor solo con modo explícito. `.env.example` documenta;
  **no se leyó/modificó backend/.env ni credenciales reales** en esta tarea.
- API existente, sin rutas nuevas: status informa proveedor opcional;
  POST exige `provider_consent:"google-gemini"` cuando está seleccionado.
  Cliente anterior sin consentimiento específico se rechaza422 antes del motor;
  cuota agotada429, falloexterno503. Sesión y reautenticación intactas.
- Frontend muestra avisoGoogle y casilla por envío, revoca consentimiento al
  comprobar nuevamente, bloquea proveedor desconocido. Revisión manual/borrador
  siguen **sin guardar**, como antes; no se añade guardado automático.
  Confirmar prepara borrador local, no integra todavía registroMovimientos.
- Compatibilidad: status local conserva campos previos si no declara proveedor.
  APK anterior rechaza statusGemini desconocido de forma segura; actualizar
  frontend/APK antes de un ensayo de cámara con este modo.

## Ensayo real preparado, NO EJECUTADO

`backend/operations/gemini-ocr-trial.mjs` genera una factura sintética en RAM
con fecha2026-12-08/total20.05USD. Usa el mismo adaptador y contadorOCR de runtime,
no SQL/sesiones/cuentas. No admite archivos reales del usuario. Una llamada
máxima por ejecución, sin reintentos; no registra imagen, clave ni salida cruda.
Salida soloJSON con coincidencia de total/fecha, `saved:false`; termina con
código1 si falla el proveedor o no coinciden los valores esperados.

**Solo después de autorización humana de envío a Google/cuota**, configurar
localmente el `.env` privado, sin pegar claves en chat, preservando el resto:

```dotenv
RECEIPT_OCR_MODE=gemini
AI_ENABLED=false
GEMINI_OCR_MODEL=<modelo con imágenes e Interactions/JSON compatible revisado>
OCR_GEMINI_DAILY_REQUEST_LIMIT=3
OCR_GEMINI_MAX_OUTPUT_TOKENS=600
```

Reutilizar `GEMINI_API_KEY` existente solo en backend. No cambiar cuotas/marcadores
de DEC112/115 ni borrar locks automáticamente. Revisar límites y condiciones
del proyectoGoogle/modelo antes del ensayo. Desde backend:

```powershell
npm.cmd run test:ocr:gemini:live -- --confirm-one-synthetic-image-to-google-with-quota
```

El flag es obligatorio, no constituye aprobación ficticia. No ejecutar hasta
acordar la activación. El lanzador de revisión anterior fuerzaOCRapagado:
no usarlo para afirmar que se activóGemini. No habilitar en servidor abierto
para uso de cuentas hasta acordar consentimiento, cuota y revisión de privacidad.
Para cerrar activación posteriormente usar `RECEIPT_OCR_MODE=disabled` y reinicio
controlado; no borra registros ni contadores.

## Evidencia local

- Primer conjunto:306backendPASS incluyendo8nuevas deGemini;199frontendPASS.
- Backend lint/typecheck/build PASS; OpenAPI regenerado desde rutas reales,
  47operaciones/33paths; sin conectarPostgreSQL/servidor.
- Frontend lint/typecheck/build PASS,41.239s/initial551.38kB.
- Pruebas con fetch DOBLE y red externa bloqueada. Decoder aislado real
  verificó retiradaEXIF/ICC y reducción2400→2048px.
- **Resultado final:308backend/308PASS** (10pruebas nuevas deGemini, incluye
  guardia del ensayo y persistencia/separación de cuota);199frontend/199PASS.
  Backend lint/typecheck/build/OpenAPIcheck reproducible PASS.
  `git diff --check` PASS con avisosCRLF de cambios previos conservados.
- EnPowerShell `npm` bloqueado por política local; usado `npm.cmd` sin cambiar
  ExecutionPolicy, flagsBypass ni configuración global.

Limitaciones: sin inferencia real, autenticidad de clave/modelo/cuota remota
verificada, evaluación manuscrita, AndroidE2E, APKnuevo ni aceptaciónvisual.
Pruebas API Fastify con auth/proveedor dobles no equivalen a API/BD real.
Rama feature/f03-violet-design, trabajo previo preservado, sin commit/push/PR.
Propuesta futura: `feat(receipts): prepare opt-in Gemini OCR adapter`.

## Fuentes consultadas

- [Gemini: imágenes inline e Interactions](https://ai.google.dev/gemini-api/docs/image-understanding),
  consultado2026-12-08. Reutiliza contrato Interactions ya usado por MichiConsulta;
  no se fija ni se elige automáticamente el modelo de ejemplo de la documentación.
- Adaptadores/normalizador/cuota existentes del repositorio. Ninguna dependencia nueva.
