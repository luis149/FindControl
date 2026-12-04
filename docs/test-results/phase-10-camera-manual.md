# Fase 10 — Preparación de revisión manual en APK principal

## Actualización DEC-079 — No aprobar selección/preview

El propietario reporta dimensiones sin imagen visible después de seleccionar
el fixture. Caso de selección/preview **BLOQUEADA**, no PASS. Diagnóstico y
corrección en [informe del defecto](phase-10-preview-fix.md); requiere volver a
probar APK corregido. Cámara/cancelación/fondo/temporales no confirmados aún.

- Fecha: 2026-12-04. DEC-078. Estado: **EN_PROGRESO**, esperando revisión humana.
- Autorización: propietario «Ya esta comienza» fuera de Plan, tras proponer
  actualizarAPK sin borrar datos, reabrirAPI y probar cámara/galería con ejemplos.
- Responsable: agente principal, Mobile/DevOps/QA secuenciales; sin revisión
  independiente. RF12/13 parciales, RNF02/06/07/09. No aprobación de fases9/10.

## Completado y evidencia

1. Inspección no destructiva: rama `feature/f10-receipt-review`, archivos sin
   seguimiento previos conservados; Node22.23.5, PostgreSQL solo localhost5432.
   Teléfono USB autorizado, puerto3443 libre, sin reverse previo.
2. APK instalado anterior verificado por SHA256:
   `3a38d069c18932899470945fcfdf13a072725fa63a1f754797d048c0234263f0`.
   Artefacto nuevo local verificado contra informe DEC077:
   `ba2c02d8d4c646bf0e5e943ba946b3cda466f4cadde4c13f524a0b605f8bd258`.
3. Actualización `adb install --no-streaming -r FinControl-fase10-camara-local-debug.apk`
   **Success**, job `sh_23f82e7c4001fSG6oX7aSGQQhr` completado.
   Hash del `base.apk` instalado comprobado igual a ba2c02d8…f8bd258.
   Sin desinstalar, clear-data, reinstalar desde cero, -g o cambios de permisos.
   No se inspeccionaron tokens/cuenta ni se inició sesión por el agente.
4. Estado anterior API **stopped/accounts_deleted:false** archivado con UUID,
   sin borrarlo/sobreescribirlo; no marcadorstop existente. Cuenta/contraseña/
   `.env`/roles/base conservados, sin consultas financieras ni migraciones.
5. Lanzador existente `node operations/start-mobile-development.mjs --confirm-persistent-development-account`
   desde backend, job **`sh_23f82d42e001uRWudJEmM36Swn` activo**, máximo2h.
   HTTPS loopback3443, CORSWebView exacto solo runtime, sin SMTP/OCR/proveedor.
6. Verificación HTTPS real con CA existente/SNIlocalhost/TLSestricto:
   live200, ready200, privado401, OPTIONSlogin204/origen `https://localhost`.
   Configurado/verificado reverseUSB únicamente `tcp:3443 → tcp:3443`,
   sin conflicto previo. Sin firewall, BD expuesta o bypassTLS.
7. Fixture sintético creado con Node, código fuente:
   `frontend/operations/prepare-receipt-camera-sample.mjs`.
   Archivo `frontend/tests/fixtures/receipt-camera-synthetic.png`, **720×960px,
   6834bytes**, SHA256
   `1735402b3c8c3eaa104f61a904ec817d712794b1762fc6dc9e39731eec52392a`.
   Texto visible «COMPROBANTE FICTICIO / SIN VALIDEZ / SOLO PRUEBAS», tienda
   genérica y monto20.05USD, sin datos personales. No factura real ni salidaOCR.
8. Copiado a destino previamente ausente:
   `/sdcard/Download/FinControl-factura-ficticia-745ea932.png`.
   Hash en teléfono comprobado igual al host. No listar/leer otros archivos de
   Descargas ni abrir galería personal automáticamente.
9. Validación del fixture: `node --check`, generación PNG, CRC de chunks,
   dimensiones, deflate y soloIHDR/IDAT/IEND correctos; segunda generación
   rechazada con EEXIST y hash conservado. No prueba decoderAndroid.

### Incidencia de herramienta, sin debilitar seguridad

Primer intento mediante un scriptPowerShell quedó bloqueado por la política
de ejecución. No se cambió esa política ni se usó Bypass/Invoke-Expression.
El scriptnuevo propio no ejecutado se sustituyó por un generadorNode portátil
con `node:fs`, `node:zlib` y `node:crypto`; sin shell, dependencias o instalaciones.
El fallo queda registrado; no afectó APK/API ni datos del teléfono.

## Revisión humana pendiente — no declarar PASS todavía

Abrir FinControl e iniciar sesión manualmente si lo solicita.
Perfil → Revisar factura de ejemplo:

| Caso | Acción humana | Resultado esperado | Estado |
|---|---|---|---|
| Selección PNG | Consentir, elegir imagen local desde Descargas, volver a consentir y Previsualizar | Ver comprobante ficticio legible, sin rellenar candidatosOCR | BLOQUEADA: propietario reporta dimensiones sin imagen; DEC079 |
| Cancelación | Cancelar y retirar imagen | No queda vista previa ni gasto guardado | PENDIENTE |
| Foto | Consentir, Tomar foto de ejemplo, fotografiar solo fixture, regresar, consentir y Previsualizar | Imagen correcta; si supera5MiB/12MP, rechazo claro sin guardado | PENDIENTE |
| Cancelar cámara | Abrir cámara y volver sin foto | Cancelación sin imagen/gasto ni bloqueo permanente | PENDIENTE |
| Fondo/retorno | Con vista visible, enviar app al fondo y regresar | Imagen retirada, sesión revalidada; no recarga automática | PENDIENTE |
| Temporales | Retirar temporales de cámara | Sin error; comprobación técnica acotada posterior si se acuerda | PENDIENTE |

- El agente no pulsó captura, navegó archivos personales, tomó capturas de
  pantalla ni operó datos financieros. No permiso SO concedido porADB.
- No heredar UAT del demo074, pruebas JVM/puente doble o11/11núcleo072 como
  evidencia de cámara física. No repetir ensayos consumados de9/72.
- JPEG, orientaciónEXIF, cámara ausente, timeout real y muerte de proceso no
  se consideran cubiertos por preparar esta guía.
- MotorOCR/API de facturas/duplicados/idempotencia/confirmación financiera
  pendientes; no fase11 ni publicación/commit/push.

## Continuidad y cierre

- Mantener computadora y conexiónUSB mientras se prueba. API se cierra sola a2h.
- Cierre humano anticipado: marcador `backend/storage/mobile-development/stop`;
  después retirar solo reverse3443 propio. No borrar cuenta/base.
- Fixture en Descargas permanece para selección manual. Retirar únicamente
  ese archivo cuando el propietario termine y autorice su limpieza; no borrar
  originales/capturas guardadas por la app de cámara ni otras fotos.
- Propuesta de commit pendiente: `test(receipts): prepare synthetic Android camera review`.
