# Fase 6 — Aplicación Ionic/Angular/Capacitor

- Estado vigente: APROBADA — propietario«si» al cierre6 con excepciónDEC039 e inicio7, DEC-040.
- Dependencias: fases0–5 APROBADAS. DEC-027 registra «Si aprobada» y autorización separada «Comienza la fase 6».
- Responsable: agente principal, roles Director/Mobile/UX/Seguridad/QA secuenciales, sin revisión independiente. Aprobación humana registrada en DEC-040, no auditoría independiente.

## Incremento vigente — Android/Keystore, DEC-029
- DEC-038 final: [63310b97](../test-results/phase-06-mobile-lifecycle-63310b97-dd39-4e3d-a344-0d18532e39b4.json)20checksPASS,1058870ms/1refreshpostTTL15min. Retornohumano coordinado permitió comprobar caducidadacceso/renovación reales sinbypass; desconexión/reintento/revocación correctos. API/reversefixturecerrados/listenerausente, cuentahabitualintacta. No7/30dreales. AppLinksdominio/aprobaciónhumana6pendientes.
- DEC-038 cambia a retornohumano coordinado: prueba63310b97iniciada, acceso15min/espera16min real/HOME, señalresume solo tras usuario desbloquee/abra. Buildtest32s/install-r/sintaxisPASS; API/reversetemporales, resultado pendiente. No KEEP_SCREEN_ON ni desbloqueo inyectado en esta variante; no7/aprobación6.
- Espera final2d8d75c9BLOQUEADA por teléfono observado bloqueado antes de completar retorno;1109566ms/refresh0. Sin inferirfalloAPI niPASS. Cleanup204/serviciosreversefixturecerrados. Caducidad física pendiente de ensayo coordinado con desbloqueo humano, sin otraesperaautomáticaidéntica.
- EsperaDEC037 inicial03c51cc2BLOQUEADAretorno; diagnósticoejecutor/caducidadoperator ycontrolcorto869b9f2e16checksPASS, sin cambiarapp/API/clockTTL. Reensayo16minreal encurso condiagnósticoampliado, noacreditarhastaresultado. Fallosconservados/informevisualprivadoactualizado; fase6abierta.
- DEC-037: [revisión privada](../test-results/phase-06-visual-private-review.md),15checksPASS+capturas teclado/error/home/profile/offline sintéticos. Logo/cabecera ybarrasporruta corregidos,39/39/buildlinttypechecksyncGradlePASS. Ensayo físico ampliado con espera real16min para acceso15min iniciado, resultado pendiente; API/reverse temporales durante ejecución. No certificar expiración7/30d ni cerrar6/AppLinks.
- VIS-006-01 corregido con configuración SystemBars LIGHT, no cambios globales. Gradle verifyPASS51s/lint0err18avisos/buildsyncPASS; actualización APKs-r y testvisual reforzado1/1PASS4.583s. Nuevas capturasfixed preservan anteriores; iconos oscuros visibles en login. Fallos previos documentados en informevisual. No cierre6.
- DEC-035: TalkBack básico confirmado manualmente por propietario; cuatro capturas nativas de acceso con campos vacíos comparadas con referencia, test1/1PASS4.546s/buildtest34s/install-r. [Informe](../test-results/phase-06-visual-access/README.md). VIS-006-01 pendiente: iconos barraestado blancos/fondoclaro. Sin API/SMTP/cuenta; no auditoría completa ni aprobación6.
- DEC-034 resultado [aa52a1bd](../test-results/phase-06-mobile-lifecycle-aa52a1bd-1b82-40b1-83cf-accabc01831a.json):15checksPASS en formularioAndroid/APIHTTPS/PGdev reales. Retorno revalidado yperfil RAM borrado, error sin exponer outlet al perderconexión, retry recupera yrevocación retorna login. SinSMTP/cuentahabitual; cleanup204 yfixture/reverse/API cerrados/listenerausente. Fallos6df32806/846455deconservados; corte ahora elimina reverse Y sockets HTTPSkeepalive del servidor de ensayo. Solo runners/tests cambian, no lógica productiva. Expiración física/TalkBack/visual/AppLinks pendientes, no cierre6.
- DEC-034: autorizada continuación, implementados ejecutor+test de login sintético/retorno/perfil oculto/desconexión USB/reintento/revocación vía API real, sin tocar cuenta habitual ni SMTP. Build testAPK32s/install-r correctos y39/39+lint/typecheckPASS. Ensayo físico iniciado, pendiente resultado; no acreditar aún. Expiración física/TalkBack siguen pendientes.
- Reensayo accesible con teléfono desbloqueado comprobado: prueba aislada de acceso **1/1 PASS2.214s**, labels/idioma/altura48px/zoom permitido/main sin desborde textZoom200. Timeout previo preservado; no equivale TalkBack ni auditoría completa, no modifica cuenta ni API. Evidencia phase-06-accessibility-followup.json actualizada.
- Resultado final seguimiento accesible:2pruebas/1fallo,394.547s. Navegación/fondo PASS; prueba200% falla al iniciar actividad en45s, antes de sus comprobaciones. Causa pendiente, sin afirmar zoom aprobado ni culpa exclusiva del bloqueo. Esperar desbloqueo para reensayo acotado.
- Accesibilidad posterior DEC-033: cálculo de cinco contrastes CSS correctos, test nativo ampliado/compilado/instalado para etiquetas/viewport/altura/reflujo200%. Ejecución iniciada, aún sin resultado y teléfono detectado Dozing/bloqueado; estado de este ensayo BLOQUEADA, no aprobación inferida. [Evidencia](../test-results/phase-06-accessibility-followup.json). TalkBack y retorno autenticado pendientes.
- DEC-033 añade navegación Atrás/ciclo de vida, limpieza RAM y ocultación al fondo, revalidación por API y foco/táctiles. [Informe](../test-results/phase-06-navigation-lifecycle.json): 39/39, lint/typecheck/build/sync/Gradle PASS, lint nativo 0 errores18avisos; navegación física 1/1 PASS 2.96s. App/test APK actualizados preservando datos, sin API/SMTP/DB. RNF02/06/09 parciales; pendientes retorno autenticado/error/expiración, TalkBack/zoom/capturas. App Links verificados requieren dominio controlado pendiente; no cerrar fase ni omitir requisito.
- RECOVERYDEC032final: [150dc9b5](../test-results/phase-06-mobile-reset-150dc9b5-6a38-4c25-8be8-a8c7ee8644ee.json)13checksPASS HTTPS/PGdev/SMTPTLSreales+formAndroidconfirm204, oldPWD401/new200/refreshrevocado401/tokenusado422/logoutall204/logsnoSecrets. Solicitud202SMTPdesdeoperadorHTTPS; no requestUI/AppLinksauto. PhoneAwake; fallo74cdd079JS_CALLBACK_TIMEOUT corregido navegandosincallbackpáginadestruida, preservadojunto2previos. Fixtureprivateborrada, cuentastrialretenidas/dueñointacto, API/SMTP/reversecerrados ylistenerausente. Recoverydisablednormal; estadofase6EN_PROGRESO/noaprobación.
- Ensayo7dc3bbd2 tambiénBLOQUEADO: ejecucióndeinstrumentaciónspawnSync bloqueabaAPI Node delmismoejecutor, se cambia a spawnasíncrono pendiente nuevoensayo. TeléfonodetectadoDOZING/lockscreen; esperarpropietariodesbloquee. API/SMTPcerradas, reverse3443retirado. Noocultarfallos ni afirmarrecuperacióncorrecta; contraseña habitual intacta.
- DEC032: updateAPK ySMTP TLSlocal+cuentaUUID.testSEPARADA autorizados, sinownerpassword. Ejecutor verify-mobile-recovery.mjs yRecoveryFlowInstrumentedTest entregan fixturesoloprivateappADBstdin/sinlogs/correoreal. Primerensayo14650524...6checksbackendSMTPcorrectos, confirmaciónformAngular noacreditada, BLOQUEADO yconservado. Servicioscerrados/fixtureborrada, trialuserretenido. ReensayoconestadogenéricoHTTP/Androidencurso, noPASShastaresultadoreal. APImanualprevia detuvo, no resetowner/migraciones/env/CA/SQLdelete.
- DEC-031: confirmado manualmente propietario registro/login/restauración/perfil/cierre/restoresto; recovery503no esdefecto. Clienteconfirmación /reset-password preparado desdeYatengoenlace, soloingresomanualenlaceAPIHTTPSexacto/tokenfragmento/Unicode/confirmación, sin autologin ni retry, limpieza campos yclearDurably tras204.36/36testscon6nuevas+lint/typecheck/build/sync/APKdebug correctos, no nuevoAPKinstalado/SMTP/resetreal. [Evidencia](../test-results/phase-06-recovery-client.json). AppLinksauto/ensayofísico yactivación específicaSMTP pendientes, no afirmar recuperacióncompleta.
- Corrección autorizada Crearcuenta: fetchinvocadocomo métodoApiClient fallabaIllegalinvocation enWebView, captura loocultabacomoApiFailure0. Invocacióntransportlocal corrige receptor; testunitnuevo30/30,lint/buildcapsync/androidverifyPASS(0lintErrors18avisos), prueba física reproduceoldIllegalinvocation/newhealth200/registro{}400PASS1test2.155s. AppAPKfixinstall-rSuccessSINborrado. [Evidencia](../test-results/phase-06-fetch-receiver-fix.json). Registro/loginmanual todavía pendientes.
- Diagnóstico conexión autorizado «HAZLO»: testAPK actualizado sin tocar datos/appAPK, WebView real HTTP200health y400registrobody{} (rechazadoantesalta), mismosfetchflags/AbortSignal.timeoutPASS.1/1instrumentado2.19s; no TLS/CORSbypass ni contraseñas/cuentas modificadas. PrimerprobeJSinterfaceTIMEOUT corregidotest(no app): callbacks evaluateJavascript. Error deusuario no reproducido/causa no establecida; pendiente reintento manual. [Informe](../test-results/phase-06-webview-connectivity.json).
- Incremento autorizado: propietario prefiere crear cuenta ficticia persistente y autoriza `fincontrol_dev`/APIHTTPS/USB. Lanzador temporal `backend/operations/start-mobile-development.mjs`, Node22, límite2h, CORSexactohttps://localhost solo ejecución, sin SMTP/migración/cleanup. PreflightDBreadOnly y HTTPSready200/CORS204 con CAexplícita/SNIlocalhost; primerchecker sinSNI fallóTLS sin modificarseguridad. Reverse3443 activo. Registro/login lo realizará propietario enapp, contraseña nunca porchat; NOconfirmado aún. Cierre cooperativo mediante archivo storage/mobile-development/stop y retirar reverse; conservar cuenta.
- Prueba física posterior autorizada por «si», teléfono conectado confirmado «ya esta»: ambosAPKs instalados sin paquete previo, **1/1 instrumentación Keystore real correcta** en InfinixX6885, namespace synthetic-test con cleanup. [Evidencia y límites](../test-results/phase-06-physical-keystore.json). Aún no login/logoutAPI/visual/reinicio proceso/StrongBox; no cerrar fase6. Las menciones siguientes a instrumentación noejecutada son anteriores a este ensayo.
- Verificación final completada: `android:verify` salida0, APKdebug+APKinstrumentación compilados,6/6JUnitJVM (5cifrado+1plantilla), lintAndroid0errores/18advertencias. Instrumentación SOLOcompilada, no ejecutada. [Evidencia](../test-results/phase-06-android-keystore.json).
- Incidencia resuelta: stacktrace identifica `SarifReporter.computeContext` con IndexOutOfBounds, no HTML. Solo salidaSARIF desactivada; HTML/XML/texto y controles intactos. HipótesisHTML inicial refutada/restaurada y fallos preservados. Advertencias de recursos plantilla/densidades/iconomonocromo/shrinking/Gradle másnuevo pendientes, no ocultadas. Las menciones de verificación en curso siguientes son historial anterior al resultado.
- Proyecto `frontend/android/` generado con CapacitorCLI/android9 exactos, MIT; Java25, API37/min26, Gradle9.8.2/AGP9.4.1. Node24 portable mantenido, sin cambios globales ni SDK instalados.
- Plugin local `SecureSessionPlugin`/`SessionVault`/`SessionCipher`: AndroidKeyStore AES256/GCM, AAD/versionado/nonce aleatorio, archivo atómico noBackup, cola nativa acotada16 fuera del hilo UI, errores sin secretos. No afirmar hardware/StrongBox ni biometría.
- Cliente persiste solo refresh/fechas/origen con adaptadorAndroid, mantiene access en RAM y restaura solo tras rotaciónAPI. Elimina generación de disco antes de refresh; fallo/respuesta perdida exige login, sin reintento. Descarte de respuestas tardías y borrado durable serializado, sin fallback webstorage.
- Backup/transferencia deshabilitados; TLS sistema release/CAusuario solo127.0.0.1debug. Sin logs del puente ni inspección WebView. Logo/splash vectoriales propios conforme referencia leída; no captura física todavía.
- Primer APK debug compiló después de generar firma local aislada; [fallo inicial conservado](../test-results/phase-06-android-build-signing-failure.json). No confundir firma debug APK con clave AndroidKeyStore de sesión.
- Retoma:29/29cliente, lint/typecheck correctos; pendiente resultado de `android:verify` con últimos cambios (assembleDebug/testDebugUnitTest/assembleDebugAndroidTest/lintDebug). Tests instrumentados preparados NOejecutados en teléfono. Sin instalación de APK ni conexiónAPI/BD nueva.
- Los párrafos siguientes describen incrementos anteriores cuando faltaban Android/Keystore; quedan superados solo en implementación, no en validación física.
- Requisitos: RF01/02/03 básico, RNF01/02/05/06/08/09, RB06; HU01/11/12, CP001–009/069/070 parciales. No aceptación integral por pruebas unitarias.

## Plan autorizado y archivos
1. Conservar `frontend/prototype/` y reconciliar aprobación5/arranque6 en estado/decisiones/handoff/trazabilidad.
2. Inicializar workspace Angular standalone/Ionic con TypeScript estricto, versiones exactas/lockfile y configuración pública allowlist desde `.env` opcional; jamás importar `backend/.env`.
3. Cliente API HTTPS con rutas limitadas, timeout, errores genéricos, sin cookies ni redirecciones ni reintentos automáticos de escrituras.
4. Acceso/registro/solicitud de recuperación y navegación Inicio/Movimientos/Presupuestos/Metas/Perfil. Perfil real a través de API; módulos financieros rotulados pendientes, sin datos de maqueta como si fueran reales.
5. Sesión temporal en memoria con rotación serializada y descarte de respuestas tardías. Completar almacenamiento nativo respaldado por Keystore y restauración segura antes del cierre de fase.
6. Completar pantallas de confirmación de recuperación, navegación/enlaces autorizados, ciclo de vida/atrás Android y validaciones UX.
7. Generar Android con Capacitor compatible, compilar y probar en teléfono físico; comparar capturas con referencia, login/refresh/logout/red/expiración y accesibilidad. No dar por hecho que build web equivale a Android.

## Inspección y decisiones técnicas
- Leídos AGENTS, DERKAS completo, estado/handoff y referencia oficial `docs/design/fincontrol-referencia.png`. Se recrea logo SVG, cabecera bosque, tarjetas claras y cinco pestañas. No incrustar maqueta; sin Supabase/offline/cifras de muestra.
- PowerShell Windows, Node22.23.5/npm10.9.9/Git2.54.0; Java25.0.5.1. ADB37.0.3 fuera de PATH existe en SDK conocido; plataformasandroid-36/android-37.0 presentes. No se listaron dispositivos ni inició daemon/API.
- Rama no nacida `feature/f06-mobile`, sin commits ni staging; todos los archivos de fases anteriores conservados.
- Fuentes consultadas: [compatibilidad Angular](https://angular.dev/reference/versions), [Ionic/Angular zoneless](https://ionicframework.com/docs/angular/zoneless), [entorno Capacitor9](https://capacitorjs.com/docs/getting-started/environment-setup), [entorno8](https://capacitorjs.com/docs/v8/getting-started/environment-setup), metadatos npm oficiales de cada paquete.
- Angular22/Ionic9 compatibles con Node22 actual. Se usa Zone.js explícitamente mediante `provideZoneChangeDetection`, señales para estado asíncrono, rutas lazy y guard. No se instala CLI Ionic global. Versiones/licencias en DEC-027 y package.json. Primer intento Angular21 detectó16avisos moderados en herramientasCLI; se actualizó a22 compatible/TS6, sin forzar audit ni ocultar resultados. Ionic9 importa standalone desde raíz, no subruta antigua; primer typecheck/lint lo detectó y se corrigió.

## Herramientas nativas y límites vigentes
- **Bloqueo Node resuelto por DEC-028:** propietario «Hazlo» autoriza portable solo móvil. Node24.23.0/npm11.21.3 oficiales verificados con SHA256, ubicados en `.tools/` ignorado; Node22/backend/global intactos. Lanzador con entorno de hijo aislado, sin MSI/NVM/setx. Faltan aún CLI/android package y proyectoAndroid; no confundir herramienta lista con APK.
- Sesión en memoria deliberadamente temporal; nada sensible en localStorage/sessionStorage/Preferences/archivos. Keystore nativo aún NOimplementado. Reiniciar la app pierde acceso local, no revoca automáticamente sesión remota.
- Logout borra acceso/perfil local antes de esperar red; si falla revocación remota se informa, sin afirmar éxito en servidor. Token refresh con respuesta perdida obliga nuevo login, no repetición que active detección de reutilización.
- Recuperación503 por defecto; solicitud202 no garantiza correo. Confirmación/AppLinks/UI aún pendientes, no activar SMTP ni proveedor.
- Config pública de referencia HTTPSloopback no acredita listener/CORS/TLS real; antes de prueba nativa revisar origen WebView permitido y CA de debug limitada sin modificar backend/TLS por inercia. No firewall/reverse ni confianza nuevos.
- CI/frontend, pruebas de componentes/navegador y dispositivo físico pendientes; no WCAG/E2E ni almacenamiento seguro certificado.

## Comandos y evidencia
Incremento DEC-028:17/17pruebas (13cliente+4toolchain), lint/typecheck/build correctos ejecutados con Node24 portable. Descarga ZIP/manifiesto y binario cotejados contra hashes oficiales fijados. [Evidencia Node móvil](../test-results/phase-06-mobile-node.json). No cambios de dependencias/lockfile de app ni nuevas pruebasAPI/BD/navegador/Android; sin revisión independiente.

Desde `frontend/`, usar el lanzador para comandos móviles:
```powershell
node operations/mobile-node.mjs node --version
node operations/mobile-node.mjs npm --version
node operations/mobile-node.mjs npm test
node operations/mobile-node.mjs npm run lint
node operations/mobile-node.mjs npm run typecheck
node operations/mobile-node.mjs npm run build
```
`node` inicial sigue siendo el22 del equipo; el lanzador ejecuta24 y npm incluido por ruta absoluta, prepara PATH solo en su hijo y fija cwdfrontend. No ejecutar backend mediante este lanzador.

### Historial — primer incremento con Node22
Primer incremento:13/13 unitarias con transportes dobles, lint/typecheck estricto/build correctos; regresión backend94/94 con build, sin BD. Auditoría final0avisos; npmci--ignore-scripts reproducido340paquetes. Primeros fallos de import Ionic9 y ERESOLVE al actualizar major corregidos sin suprimir reglas/forzar peers; Angular21→22 resolvió16avisosdev moderados.

`frontend/.env` creado solo con origen público de referencia ignorado, sin secretos; generador produce configuración e index con CSP restringida al origenAPI. Se desactiva CSS critical-inline del builder para no depender de manejadores inline bajo CSP. Sin servidor de desarrollo o navegador iniciados: compilación no acredita renderizado real.

Ver [primer incremento](../test-results/phase-06-foundation.json) para resultados realmente ejecutados. Comandos previstos en `frontend/`:
```powershell
npm.cmd ci --ignore-scripts --no-fund --no-audit
npm.cmd test
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
```
La instalación es local al proyecto, sin scripts de instalación de dependencias. No ejecutar pruebas persistentes de BD heredadas por esta fase. Pruebas unitarias usan transportes dobles explícitos; no afirmar integraciónAPI/BD real.

## Criterio de aceptación y siguiente acción vigentes — DEC-039
- [x] App instalada e iniciada en Android físico; APK actualizado preservando datos.
- [x] Login/logout integrados con API HTTPS real; red, revocación y caducidad de acceso15min/renovación comprobados. No transcurso real7/30d.
- [x] Keystore nativo, persistencia/restore/limpieza y navegación implementados con pruebas físicas y locales delimitadas.
- [x] Recuperación manual verificada con SMTP local y cuenta separada (13checks).
- [x] Capturas físicas comparadas, revisión básica de accesibilidad/TalkBack manual, atrás y teclado documentados. No auditoría exhaustiva ni certificación WCAG.
- [ ] App Links automáticos: **PENDIENTE/APLAZAMIENTO autorizado** por propietario «prefiero aplazarlos», DEC-039. [Plan de retoma](../architecture/android-app-links-pending.md); no implementado ni omitido del alcance.
- [x] Aprobación humana de cierre6 con excepciónDEC039: propietario«si», DEC-040. Fase7 autorizada e iniciada.

Últimos resultados ejecutados conservados:39/39 locales, lint/typecheck/build/sync/Gradle correctos, lintAndroid0errores18avisos;20checks reales retorno/caducidad de acceso,13checks recuperación. Fallos previos y límites de evidencia preservados. Sin revisor independiente: solicitar revisión humana.

Siguiente: continuar [fase7](phase-07.md). AplazamientoAppLinks se conserva; no concede permisos de infraestructura/correo ni commit/push/PR. No repetir pruebas largas ya correctas ni tocar la cuenta habitual.
