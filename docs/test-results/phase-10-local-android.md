# Fase 10 — Prueba local aislada en Android

- Fecha: 2026-12-03 (hora local). DEC-072. Estado: **EN_REVISION**.
- Autorización: propietario conecta teléfono y responde «si» a preparar APK
  aislado y probar validaciones/revisión/cancelación con datos ficticios.
- Responsables: agente principal, Mobile/QA/Seguridad/DevOps secuenciales;
  sin revisión independiente. RF12/13, RNF02/03/05/07/09/10, CP040–042 parciales.
- Fase9 EN_REVISION y fase10 EN_PROGRESO, ninguna aprobación nueva.

## Alcance y límites

No es OCR real. Se ejecuta el módulo compilado **real** `receipt-review.ts`
en WebView físico, con adaptador de extracción **doble sintético explícito** y
sesión ficticia en RAM. No se abre cámara/galería, accede a facturas reales, API,
SQL, SessionVault/Keystore habitual, proveedores, red o datos financieros.

Nuevo paquete `ec.fincontrol.app.receiptreview`, distinto de la app habitual,
notificaciones QA y reportes QA. Sin permiso INTERNET/cámara/media/almacenamiento.
POST_NOTIFICATIONS se declara por el código compartido para Lint, pero no se
registra plugin ni se pide/concede permiso. Sin providers/MainActivity en manifiesto.
No Cap:sync, cambio de configuración pública/privada ni instalación global.

## Archivos y protocolo

- Build type `receiptReview` y tarea `android-gradle.mjs receipt-review`.
- `prepare-receipt-review.mjs` toma seis módulos compilados de `dist/tests`,
  revisa grafo cerrado de imports y genera assets solo bajo `.tools` con marcador
  propio. Incluye contrato de once checks y manifiesto de hashes de código/fuentes.
  Los assets generados no son un segundo código productivo ni una librería OCR.
- `src/receiptReview/.../ReceiptReviewActivity.java`: Activity simple sin
  Capacitor/JavaScriptInterface, opt-in synthetic-only y UUID de ensayo.
  Comprueba paquete aislado/sin INTERNET, desactiva storage web/file/content/
  debugging y bloquea navegación/red. Solo GET al allowlist local de assets.
  CSP estricta sin connect, HTML dinámico ni ejecución de texto OCR.
- El runner JS local importa el núcleo real y muestra resultados con textContent.
  El timeout de15s es **real** del WebView, sin parchear reloj.
- Canal de resultados: solo consola desde `checks.js` del origen local exacto,
  prefijo acotado/UUID/checks booleanos, no mensajes arbitrarios ni PII.
  Native valida once nombres/booleans/status/duración y escribe JSON exclusivo
  `files/receipt-review-UUID.json`, luego `.ready` al cerrar el JSON. No sobrescribe.
  Pausa, caída o timeout se registran BLOQUEADA sin reintento.
- `verify-receipt-review-android.mjs` exige flagWindows
  `--confirm-synthetic-receipt-review-android`, único teléfono autorizado,
  awake/unlocked/sininstrumentación/permisosacotados/APKinstaladohashidéntico y
  fuentes actuales iguales al manifiesto.
- **Antes de instalar:** tests/lint/typecheck/sintaxis/Gradle/Lint;
  firma APK y comparación ZIP→hashes de manifiesto/código/staticassets,
  `aapt` confirma paquete/launcher/permisos.
- Instalar con `--no-streaming -r` únicamente paqueteQA, sin clear/uninstall/grants.
  No instalar/abrir la app habitual ni repetir ensayos9/Excel.
- Ejecutar ensayo una vez: iniciar Activity opt-in, esperar marcador `.ready`
  acotadamente, leer solo JSON del UUID, validar todos los checks y guardar informe
  nuevo en `docs/test-results/phase-10-local-android-UUID.json` con `wx`.
  Detener únicamente el paqueteQA al terminar; sin borrar evidencia en teléfono.
  Sin marcador/JSON válido o algún false significa BLOQUEADA, no PASS por adb0.

## Once comprobaciones locales previstas

1. Desactivado/sin consentimiento no invocan adaptador ni procesan imagen.
2. Adaptador predeterminado no disponible.
3. MIME/firma/tamaño iniciales rechazan entradas sintéticas inválidas.
4. Candidatos estrictos, dinero exacto y texto malicioso como dato literal.
5. Confirmación humana obligatoria/correcciones/borrador inmutable/no dobleconfirmación.
6. Categoríaexpenseactiva y fecha/hora/zona, rechazo DST inexistente.
7. Doble toque ocupado, clear/cancel, respuesta tardía descartada y copia cero.
8. Cambio/cierre de sesión ficticia descarta candidatos/borrador previo.
9. Error de adaptador y esquema inválido, sin mensaje privado ni candidatos retenidos.
10. Timeout real15s aborta señal, retira copia y no produce borrador.
11. No bridgeCapacitor/Cordova ni almacén de sesión nativo registrado.

No es JUnit/Espresso ni prueba de UI productiva, motor, precisión, archivo
decodificable, preemptionCPU, cámara, autorización API, idempotencia/duplicados,
SQL, accesibilidad integral o reinicio del proceso. Mantener CP040–043 parciales.

## Estado de ejecución

### Resultado vigente — 11/11 comprobaciones físicas locales PASS

- EnsayoUUID `e14043ce-c766-4986-a657-f23fc3b6e9fb`, ejecutado una vez.
  Instalación `--no-streaming -r` **Success** exclusivamente en paqueteQA,
  tras confirmar que no existía previamente. Sin clear/uninstall/grants.
- [Informehost](phase-10-local-android-e14043ce-c766-4986-a657-f23fc3b6e9fb.json)
  `stage=completed/status=EN_REVISION` y resultado nativo con **11/11 true**.
  Tiempo de comprobacionesWebView **15.093s**, incluido timeout15s real.
- SHA256host:
  `1d96540d3f07de911a526bfaae24e058838b52520893501fc9284ff2d5f92f37`.
  [JSONnativo original](phase-10-local-android-e14043ce-c766-4986-a657-f23fc3b6e9fb-device.json)
  copiado byteporbyte con `wx` y contrastado con resultado incluido enhost,
  SHA256 `4bd3c26f981db6482755a558569a728d68aab4afbe26df09b8b3401ff428682e`.
- Validaciónhost confirma paquete/UUID/manifiestohash/checksnombres/11true/
  duración/solo-sintético/noOCR/API/finanzas/JUnit. No se infierePASSporadb0.
- NúcleoTScompiladoreal en WebView físico; adaptadorysesióndobles explícitos.
  Chequeos de confirmación son **programáticos**, no revisión humana/UAT.
  No se tomó fotografía ni se leyó/decodificó una factura.
- `isolated_package_stopped=true` y postflight `pidof` sin procesoQA.
  AppQA queda instalada pero detenida, ventanaKEEP_SCREEN_ON liberada; no cambio
  de ajustes globales. JSON/`.ready` nativos conservados, sin borrados.
- Sin jobs activos, API/SQL/reverse/SessionVault/cuenta habitual/proveedores/
  peticionespermisos/datosreales/operacionesfinancieras.
- Permiso del ensayo **consumado**: no volver a instalar/ejecutar por inercia.
  Estado de fase10 sigue **EN_PROGRESO**, aprobación pendiente.
  Siguiente acordar UI productiva/evaluación de motor y, más adelante, API real.
  Fase9 mantiene revisiónmanualCSV pendiente; estos checks no la sustituyen.
- Historial inferior de preparación/espera se conserva y no refleja el estado vigente.

- Build incremental final **PASS1m31s**, Lint0errores17advertencias. Verificada
  firma v2, certificadoSHA256
  `745784dac29c37e1d818329d134763ddce4dc796f2f37de2a8240dab4199d92d`.
  Paquete/launcheraislados, sin MainActivity/providers de archivos.
  Únicos permisos declarados: POST_NOTIFICATIONS heredado y permiso interno
  DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION; sin concesiones nuevas.
- APK4,857,162bytes SHA256
  `33b63b50635b7827b084a59ba4180ecdd2daa7992833ff6cc35ae35ac1306be6`;
  manifiestoassetsSHA256
  `f466df5c94d2e92a4e3b0463df9a9ae51820cf6a37e27a463fcc2b7376309e21`.
  ManifestJSON y10assets empaquetados coinciden con hashes esperados.
  Inspector inicial revisó solo classes.dex y no encontró `.ready`; ampliado a
  los8DEX confirma marcador/Activity empaquetados. No fue fallo de prueba física.
- Lanzado job `sh_23e8d0fac001qSXhzi7HV14jBA`: preflightawake/
  sininstrumentación/paqueteQAausente/APKhash, install-rSOLOQA y ejecuciónUNAvez
  del runner. **Resultado pendiente**, no afirmar instalación/pruebaPASS todavía.
  GuardiaGit617candidatos/0hallazgoslimitados y diffcheckPASS.
- Primera validación finalizada: **126/126frontendPASS,0fallos,3.949s**,
  sintaxis/lint/typecheck/preparación de assets PASS. AndroidreceiptReview
  **BUILD SUCCESSFUL5m32s**, Lint **0errores/17advertencias**.
- Compilación incremental final en curso
  `sh_23e8a8385001xYJGiO6JVb2AUx` para asegurar incorporación de `.ready`.
  No instalar hasta resultado y comprobación de firma/ZIP/permisos.
  Teléfono todavía conectado/AWAKE/showing=false. Sin prueba física ejecutada.
- Preparación de código/arnés completa. Regresión+typecheck+Gradle/Lint en curso
  job `sh_23e83e4ae001YaQdqaL0LLTABm`; no instalar ni iniciar prueba todavía.
- Protección `.ready` añadida durante build; verificar compilación final de Java
  y repetir solo build incremental después del job antes de instalar si hay duda.
  No duplicar un build activo ni sondear su salida.
- No evidencia física de fase10 aún. Nueve tests locales previos forman parte de
  123frontendPASS; los tests nuevos del arnés todavía pendientes.
- Riesgos: dispositivo se bloquea/pausa, WebView no entrega consola/módulos,
  APK/assets desfasados o permiso inesperado. Detener sin relajar controles.
- Propuesta de commit pendiente de permiso:
  `test(receipts): verify local review flow in isolated Android WebView`.
