# Fase8 — Ensayo nativo de avisos con permiso humano

- Fecha:2026-12-02. DEC-056, propietario «continua» tras revisiónUI55 y pendientes de avisos nativos.
- Estado: **EN_REVISION**, ensayo nativo completado **1/1PASS130.031s** con permiso concedido por humano. Fase8 EN_PROGRESO, no aprobada, sin fase9.
- Responsable: agente principal, QA/Mobile/Seguridad secuenciales; sin revisor independiente.
- Alcance: capacidad nativa de RF09/15 y CP029, no API/SQL ni sesión habitual.

## Aislamiento y autorización

- ADBinicial confirma teléfono autorizado/despierto/desbloqueado. Consulta de paquetepropio indica POST_NOTIFICATIONSgranted=false, sin modificar permiso.
- Nuevo `NativeAlertsPreviewActivity` solo debug/noexportado, BridgeActivity independiente que registra únicamente BudgetAlertsPlugin y carga HTMLlocal `native-alert-preview/`. No MainActivity/Angular/login/registroSecureSession ni almacén de credenciales.
- Configuración localHTTPS, sin navegación externa/contenido mixto/debugWebView/servicioWorker; intercepta requests ajenos a localhost, CSPconnectnone y DOMstorage desactivado.
- `NativeAlertsInstrumentedTest` invoca plugin/puente/NotificationManager/SharedPreferences REALES, no simula entrega. Opt-inmanualNotificationReview y UUIDdeevento nuevo, sin avisos propios previos y sin claves dedupe coincidentes.
- No `pm grant`, revocación automática, ajuste de canal, acceso a servicios externos ni costes. La petición de permiso solo se dispara cuando el humano pulsa el botón de la pantalla; Androidresponde mediante su diálogo normal.
- Si el humano deniega, termina con cobertura parcial de permiso denegado: no se declara entrega ni dedupe comprobados. Si concede, ese permiso real de FinControl permanece según elección humana; el agente no lo revierte por ADB.

## Secuencia prevista

1. Estado inicial y desarmado: show sinenable no entrega. Si permiso estádenegado, enabletrue/show también niega sin reservar evento ni generar aviso.
2. Esperar hasta10min al botónhumanoSolicitarpermiso y diálogoAndroid. Ventana propia mantiene pantallaencendida durante ensayo, no desbloquea ni cambia configuración global.
3. Si concede: habilitar, mostrar primeraviso genérico y verificar NotificationManagerpropio/título/textogenérico/visibilidadprivada. MismoUUIDno se repite.
4. Desarmar impide otroevento sin reservarlo; rearmar/recruzar no reentrega el primero. Desactivar y clear retiran solo avisos del ensayo tras comprobar ausencia de otros avisos de presupuesto.
5. Mostrar/retirar segundoevento ficticio y recrear BridgeActivity/plugin: dedupepersistente impide volver a notificar ambos. Esto no equivale a reiniciar el procesoAndroid ni el teléfono.
6. finally cancela SOLO dostagsUUIDpropios y retira SOLO sus doshashescreados, verificando claves ausentes alinicio y tamaño final igual alprevio. No borra dedupe ajeno ni configuración de sesión. Finaliza Activity incluso ante error de limpieza.

## Archivos y comprobaciones locales

- `frontend/android/app/src/debug/java/ec/fincontrol/app/NativeAlertsPreviewActivity.java`
- `frontend/android/app/src/debug/assets/native-alert-preview/{index.html,review.js}`
- `frontend/android/app/src/androidTest/java/ec/fincontrol/app/NativeAlertsInstrumentedTest.java`
- `frontend/operations/verify-native-alert-review.mjs`: flaghumano/UUID/Windows, preflight, aminstrumentasync, marcadorWAITING_FOR_HUMAN_PERMISSION, reportes exclusivosJSON/TXT, éxitoJUnit+cleanupobligatorio y cobertura de entrega separada.
- `frontend/tests/native-alert-review.test.mjs`: tres pruebas de guardias/aislamiento/limpieza y ausencia de concesiónautomática.
- Frontend **78/78PASS**, suite1962.3256ms; pruebas nuevas son locales/estructurales, NO prueban aún entrega real.
- `android:verify` `sh_2355e052c001iTDgAERNJDcJjb` terminó **PASS3m33s**. No job de compilación activo. No cambios posteriores de código/artefactos.
- Validación documental/sintaxis:13archivos/296enlaces locales, JS/MJS/XML/whitespace/bidi/conflictos/Gitdiffcached correctos. Sin staging/commits.
- Intento de continuar instalación se detuvo con **PHONE_AWAKE_UNLOCKED_REQUIRED** ANTES de ambos comandosinstall. No actualización de APKs de este arnés instalada, no Activity ni instrumentación nativa lanzada. Esperar que el humano desbloquee/mantenga pantallaencendida y responda listo; no desbloquear por ADB.
- Retoma posterior humana«listo»: preflightdevice/Awake/showingfalse/sinotra instrumentación, ambosAPKactualizados-rSuccess. El bloqueo anterior queda superado, no implica resultado del ensayo.

## Evidencia física y pendientes

- EnsayoUUID **9b84f130-5d97-4bae-a726-c552f4d00230**, job **sh_2356c14bb001Qs5U3AGVR8kVMi** terminado salida0/EN_REVISION; **JUnit1/1PASS130.031s**. No ejecución pendiente ni necesidad de volver a pulsarSolicitarpermiso. [InformeoriginalJSON](phase-08-native-alert-9b84f130-5d97-4bae-a726-c552f4d00230.json), [salidaJUnitoriginal](phase-08-native-alert-9b84f130-5d97-4bae-a726-c552f4d00230.txt).
- `initial_permission_granted:false`, `denied_permission_verified:true`: antes de la decisión humana, el plugin no mostró ni reservó avisos sin permiso. Tras botón y diálogo, `final_permission_granted:true`; el agente no concedió permiso por comandos.
- `native_bridge_real/notification_delivery_verified/native_dedupe_verified:true`: puente/plugin/NotificationManager reales verificaron aviso genérico/privado, ausencia de duplicación porUUID y tras nuevaActivity/plugin, desarmado/desactivado y retirada conclear. No se usó Angular ni API en este arnés.
- `own_cleanup_verified:true`: avisos ficticios retirados y solo sus doshashes nuevos eliminados, tamaño de metadatos restaurado; Activityfinalizada. No sesión/cuenta ni PostgreSQL accedidos, no servidorAPI/reverse. El permisoAndroid concedido por humano queda vigente; no se revocó automáticamente.
- Se conserva espera inicialWAITING_FOR_HUMAN_PERMISSION como historia, no trabajoactivo. No repetir este ensayo ni sus avisos por inercia.
- Sin PostgreSQL/API/SMTP/reverse/MainActivity/cuenta habitual accedidos. EnsayosSQL53/AndroidUI55 anteriores conservados y no repetidos por esta tarea.
- Tras esta prueba, seguirán pendientes integraciónAngularreal→plugin en sesión sintética y recorridoHTTPSPGdeUI+preferencias, prueba de canal desactivado por humano si se acuerda, y revisiónhumana/cierre8. No convertir este arnés en disponibilidad offline/push/monitoreo segundo plano ni certificación integral.
