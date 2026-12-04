# Revisión manual del canal de avisos mediante APK independiente

- Fecha: 2026-12-02. Decisión: DEC-060.
- Estado: **APROBADA por el propietario como revisión manual**, DEC-061. Declaración humana satisfactoria de los siete pasos; sin captura ni informe técnico del teléfono recibidos.
- Autorización: propietario solicita «No me puedes crear el apk para descargarlo?» y confirma «hazlo» fuera del modo Plan.
- Responsable: agente principal, Mobile/QA/Seguridad secuenciales, sin revisión independiente.
- Requisitos: RF09/RF15, CP029; respeto del permiso y canal Android. Fases 0–8 siguen APROBADAS; fase 9 EN_PROGRESO, sin ampliación ni cierre.

## Confirmación humana — DEC-061

- Tras recibir el APK, el propietario declara: **«Está todo bien, funciona»**.
- Se pregunta explícitamente si completó los siete pasos, incluido bloquear el canal, reactivarlo, comprobar que no se duplica y retirar el aviso. Responde: **«Si todo esta bien»**.
- Se comunica que la revisión manual queda conforme y falta registrarla al salir de Plan. El propietario cambia a ejecución y autoriza: **«hazlo»**.
- Se cierra el pendiente de revisión humana del canal bloqueado **en el paquete de prueba independiente** por esta confirmación. No se exige repetir el recorrido.
- La instalación, ejecución satisfactoria y limpieza se registran **según declaración del propietario**, no como observación automatizada del agente. No se recibieron captura, UUID del ensayo ni JSON/JUnit del teléfono; no se inventan métricas, flags o comprobaciones nativas adicionales.
- No acredita la configuración del canal/permiso del paquete habitual, ni amplía cobertura de integración financiera o certificación integral. Fases0–8 siguen APROBADAS y fase9 EN_PROGRESO.
- Esta actualización solo modifica documentación; no recompila ni instala el APK, no ejecuta pruebas financieras ni accede a teléfono/API/PostgreSQL. La evidencia técnica previa permanece sin cambios.

## Aislamiento

- Variante `notificationReview` con identificador **ec.fincontrol.app.notificationreview**, nombre «FinControl · Prueba de avisos» y firma local de depuración. No sustituye la instalación habitual ni comparte su almacenamiento.
- Launcher separado `NotificationReviewActivity`; el manifiesto elimina MainActivity, FileProvider y permiso INTERNET. No se registra SecureSession ni se inicia Angular/API/PostgreSQL.
- Reutiliza **BudgetAlertsPlugin productivo sin modificarlo**. Plugin adicional de QA solo disponible en esta variante: abre ajustes de su propio canal, inspecciona aviso/marcador del UUID generado y retira solo esos objetos.
- No cambia permisos ni importancia del canal mediante código. Solo el humano los cambia en los ajustes normales de Android.
- No dependencias nuevas, servicios, acceso SQL, instalación automática, publicación, secretos, commits ni push.

## Archivos y comandos

- `frontend/android/app/build.gradle`: variante separada sin cambiar el applicationId habitual.
- `frontend/android/app/src/notificationReview/`: manifiesto, Activity, plugin QA y pantalla local.
- `frontend/operations/android-gradle.mjs`: objetivo `notification-review`.
- `frontend/tests/notification-review-apk.test.mjs`: aislamiento y simulación explícita del puente para probar flujo y falsos positivos. Estos tests **no acreditan Android real**.
- Desde `frontend/`: `node operations/mobile-node.mjs npm test`, `node operations/mobile-node.mjs npm run lint`, `node operations/mobile-node.mjs npm run typecheck`, `node operations/android-gradle.mjs notification-review`.
- `npm test`: **86/86 PASS**, 1887.1536 ms de suite. Cinco tests nuevos del arnés, con puente DOBLE explícito; no equivalen a ejecución física.
- `npm run lint` y `npm run typecheck`: PASS. Comprobaciones `node --check` de JS/MJS y parseo XML: PASS. Git diff/cached sin cambios seguidos; todo el proyecto continúa sin seguimiento, por lo que no se interpreta ese diff vacío como revisión integral.
- Primera compilación Android: **BUILD SUCCESSFUL 3m27s**, lint **0 errores/16 advertencias** (recursos/versiones/optimización). Se conservan avisos; no se desactiva el análisis.
- Compilación final tras cambios de assets/tema: **BUILD SUCCESSFUL 44s**, lint **0 errores/16 advertencias**. Ambos jobs terminados; no espera ni servidor activos por esta tarea.
- `aapt dump badging` y `aapt dump xmltree`: paquete `ec.fincontrol.app.notificationreview`, versión `1.0-notification-review`, launcher `ec.fincontrol.app.NotificationReviewActivity`, minSdk26/target37; permiso POST_NOTIFICATIONS y permiso interno signature de receptor AndroidX, **sin INTERNET/MainActivity/FileProvider**.
- `java -jar .../apksigner.jar verify --verbose --print-certs`: PASS, firma APKv2/RSA3072/debug existente. Java25 emite advertencia de acceso nativo futuro de Conscrypt, sin fallo; no se modifican opciones globales.
- Inspección ZIP: `index.html`, `review.js` y `review.css` empaquetados coinciden exactamente con sus fuentes finales. Copia sin sobrescribir en **`FinControl-Prueba-Avisos.apk` en la raíz del repositorio**, ignorada por Git.
- Tamaño: **4 822 426 bytes** (~4.82 MB). SHA-256: `547CD772A916664D3569750CDC4AC6F78186F162FD252CDD6B2FC43DF738A5AF`.
- Validación previa a la entrega: seis documentos de seguimiento/334 enlaces locales válidos, sin marcadores de conflicto. El agente no instaló ni ejecutó el APK en teléfono ni lo envió a terceros; la ejecución posterior fue confirmada por el propietario (DEC-061).

## Uso sin USB

1. Transferir el APK de prueba al teléfono por un medio elegido por el propietario. No se publica ni sube a un servicio externo.
2. Abrirlo e instalar **FinControl · Prueba de avisos**. Si Android solicita permitir instalaciones desde esa fuente, decidirlo manualmente para esa fuente; no desactivar Play Protect ni controles globales. Si advierte que reemplazará FinControl habitual, detenerse.
3. Abrir la app de prueba y seguir sus siete botones, en orden.
4. Permitir notificaciones cuando Android lo solicite.
5. Abrir los ajustes del canal y desactivar **solo «Alertas de presupuesto» de la app de prueba**; volver y comprobar bloqueo. Se exige canal bloqueado, notificaciones globales habilitadas, status del plugin false, show false, cero avisos y ningún marcador reservado.
6. Reactivar manualmente el mismo canal y emitir el mismo evento. Se exige status true, show true, un aviso activo en NotificationManager y marcador persistido. Revisar también visualmente la cortina, sin descartar el aviso todavía.
7. Comprobar dedupe: permiso sigue disponible, mismo UUID devuelve show false y permanece exactamente un aviso con marcador.
8. Retirar el aviso y su marcador. Solo el recorrido completo más limpieza muestra `EN_REVISION`; salida anticipada indica `INCOMPLETA`, y fallos `BLOQUEADA`.
9. Enviar captura del resultado y confirmar si se vio el aviso. Puede desinstalarse únicamente esta app de prueba después.

## Límites y riesgos

- Generar, firmar e inspeccionar un APK no prueba su ejecución física, la confianza de instalación ni la entrega visual.
- Esta app usa el plugin productivo, pero permisos/canal/almacenamiento **de su propio paquete**: no cambia ni certifica la configuración de la app FinControl habitual.
- No repite ensayos financieros anteriores ni acredita Angular/preferencias API, segundo plano, push, reinicio, p95 o accesibilidad integral.
- Si se cierra o Android mata la app antes de limpiar, puede quedar su aviso/marcador en **el paquete de prueba**. No afecta al paquete habitual. No se declara limpieza sin confirmarla; desinstalar la app de prueba retira sus datos.
- Referencia visual oficial leída; pantalla utilitaria con paleta aprobada, no una nueva pantalla financiera ni sustitución de la referencia. Sin capturas recibidas para comparación visual independiente.
- No se aloja el APK para descarga pública. La disponibilidad de un enlace del chat depende de la interfaz; se proporcionará también ruta local.
