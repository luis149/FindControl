# Fase 8 — Recorrido Android conectado por Wi-Fi

- Fecha: 2026-12-02. Decisión DEC-057.
- Estado del ensayo: **EN_REVISION**, completado **1/1 PASS, 519.212 s**, seis comprobaciones del host y retirada propia confirmadas. Revisión manual positiva («Todo esta perfecto»). Posteriormente DEC-058, propietario «Si comienza», aprueba fase8 con prueba de canal bloqueado pendiente explícita y autoriza fase9; no altera el informe original ni repite ensayos.
- Responsable: agente principal en roles Mobile, Backend, QA y Seguridad secuenciales; sin revisión independiente.
- Autorización: propietario «Hazlo y me vas diciendo los pasos para probar lo que me dices» tras propuesta de cuentas ficticias, `fincontrol_test`, HTTPS/API/PostgreSQL reales y retirada solo de fixtures propios. Solicitó resolver primero la carga del teléfono.
- No autoriza cierre de fase 8, fase 9, commits, publicación, costes ni acceso a su cuenta habitual.

## Conexión sin cable comprobada

El Infinix X6885/Android 15 anunció ADB TLS mediante mDNS. Se conectó al servicio ya activo, sin `tcpip 5555`, modificación del firewall ni intercambio de códigos por el chat. La identidad se comparó en memoria con el dispositivo USB.

Tras la respuesta humana «desconectado», ADB mostró únicamente el transporte Wi-Fi autorizado; `get-state` y modelo respondieron correctamente. Android indicó `USB powered: false`, sin alimentación AC ni inalámbrica. La dirección/puerto son dinámicos; no se consideran configuración permanente.

La API del ensayo escuchará exclusivamente en `127.0.0.1:3443`, con un mapeo ADB propio `reverse --no-rebind` a través del transporte Wi-Fi cifrado. PostgreSQL seguirá solo en loopback. No se abrirá el firewall ni se desactivará TLS. La computadora debe seguir encendida con Wi-Fi durante el ensayo.

## Aislamiento y límites

- `PlanningNetworkActivity`, solo debug/no exportada, requiere UUID, opt-in y fixture privado **antes** de construir el puente.
- Carga los assets Angular de la aplicación y usa HTTPS, API, autenticación, repositorios PostgreSQL y `BudgetAlertsPlugin` reales.
- **Doble explícito únicamente del almacenamiento de sesión:** `PlanningMemorySessionPlugin` implementa el contrato `SecureSession` en RAM para esta Activity. No registra la clase productiva `SecureSessionPlugin`, no crea `SessionVault`, no accede a Keystore ni al archivo de sesión habitual. Por ello no certifica almacenamiento seguro en el recorrido real.
- Registra también el plugin App existente para los eventos de privacidad. Sin dependencias nuevas, mocks financieros, sustitución de `fetch`, servicios externos ni MainActivity.
- `PlanningTrialScope` reutiliza las guardias revisadas de fase 8, no ejecuta DEC-053 ni recuperadores de fase 7. Exige `fincontrol_test` inicialmente vacía, marcadores/roles limitados/migración exactos y exclusividad. La única migración ya conocida se aplica solo al esquema temporal propio del nuevo ensayo.
- Guarda inventario, semillas y estado; al éxito retira solo el esquema/versionado creados en este ensayo, verificando filas, propietarios, historial, tokens y snapshot con locks. No borra bases, roles ni credenciales. Ante fallo **conserva SQL**, cierra recursos propios y no reintenta ni recupera automáticamente.
- Antes de avisar, instrumentación exige ausencia de avisos previos y obtiene los dos UUID reales de alertas desde un fixture emitido por la API del ensayo. Compara hashes nuevos y baseline; al terminar retira exclusivamente esos tags/hashes propios, sin vaciar preferencias.
- No concede ni revoca permisos Android. El permiso humano de DEC-056 se conserva; si falta se detiene. Desactivar preferencia en esta prueba modifica únicamente la cuenta ficticia.

## Secuencia automatizada prevista

1. Dos usuarios sintéticos A/B, login y acceso anónimo denegado por HTTPS real.
2. Desde formularios Angular: presupuesto general de diciembre de USD 0; cortar una respuesta **después de COMMIT**; reintentar la misma clave y comprobar que existe una sola fila. Conservar cabeceras CORS al interrumpir el cuerpo.
3. Editar límite a USD 100; registrar gastos ficticios de USD 80 y USD 20. Consumo 100% y exactamente dos alertas de umbral.
4. Crear meta «Estudios ficticios WiFi», objetivo USD 200; aportar 50 + 200, comprobar 125%; rechazar retiro 250.01; retirar 20, comprobar USD 230/115%. Sin efecto sobre saldo financiero.
5. Perfil: entregar dos avisos genéricos mediante UI/puente real; repetir entrega y verificar cero nuevos; desactivar preferencia, comprobar retirada y persistencia de `false` al consultar API.
6. Dejar Metas abierta para revisión humana durante un máximo de diez minutos. El marcador `WAITING_FOR_HUMAN_PLANNING_REVIEW` confirma que esta pantalla ya está lista; no pedir interacción antes.

## Pasos humanos cuando se anuncie que está listo

1. Revisar en **Metas** la meta «Estudios ficticios WiFi»: USD 230 de 200, **115%**.
2. Pulsar **Aportar / retirar**, dejar «Aporte virtual», ingresar **10** y confirmar.
3. Comprobar **USD 240 de 200 / 120%**.
4. Opcionalmente consultar **Historial**, regresar al listado, mirar **Presupuestos** (100 de 100) y **Perfil** (preferencia desactivada). No crear otras metas/movimientos ni cambiar la preferencia en este ensayo acotado.
5. Pulsar **Terminar revisión de prueba**. Ese botón es del arnés debug, no de la aplicación final.

El host exige el aporte manual de USD 10 y el estado final exacto: presupuesto 100/100, meta 240/200, cuatro entradas, dos movimientos, dos alertas e historial de nueve operaciones idempotentes. Verifica aislamiento A/B y saldo **−100.00**, que no cambia por metas.

Terminar el arnés no significa aprobar la fase ni confirmar que toda revisión visual/accesible pasó; se preguntará al propietario por su experiencia.

## Archivos y validaciones

- `backend/operations/verify-mobile-planning-network.mjs`
- `backend/tests/mobile-planning-network.test.mjs`
- `backend/package.json`: script separado `test:mobile:planning`; guardias en regresión normal.
- `frontend/android/app/src/debug/java/ec/fincontrol/app/Planning{NetworkActivity,MemorySessionPlugin}.java`
- `frontend/android/app/src/debug/AndroidManifest.xml`
- `frontend/android/app/src/androidTest/java/ec/fincontrol/app/PlanningNetworkInstrumentedTest.java`
- `frontend/tests/planning-network.test.mjs`
- Frontend final **81/81 PASS**, suite 1607.2545 ms; `android:verify` **PASS 4m27s**, job `sh_2358c86fa001njX50vLvtT34mw` terminado.
- Primera regresión backend: **187/188**, un fallo de la guardia nueva. Regex `pm.*grant` confundía el fragmento de `development_accessed` con un comando; se delimitó el comando real y se añadieron ejemplos positivos `pm grant` y `['pm','grant']`. No se relajó la prohibición de otorgar permisos.
- Regresión backend corregida **188/188 PASS**, suite 62626.521 ms. Registro completo local: `%TEMP%/opencode/fincontrol-f08-connected-backend-tests.txt`. Sintaxis runner/lint/typecheck correctos.
- Preflight Wi-Fi/despierto/desbloqueado/sin otra instrumentación correcto; `adb -s ... install --no-streaming -r` app/test **Success/Success**, sin borrar datos. La clase PlanningNetworkActivity compilada y APK final tienen fecha posterior a sus fuentes.
- Ensayo `npm.cmd run test:mobile:planning` iniciado como job **sh_23593e76c001SGq5lqoRZbAyGx**, PID8108. No duplicar/sondear. Hasta leer el marcador de revisión no se presume que el teléfono esté listo para intervención ni que API/SQL/UI hayan pasado.
- Una lectura de salida para coordinación confirmó UUID **462cbe5b-9686-45ad-885f-7fe46ccbeaed** y marcador **WAITING_FOR_HUMAN_PLANNING_REVIEW**. El recorrido automático llegó al paso humano; resultado global, comprobaciones finales y retirada propia siguen pendientes. No seguir sondeando: guiar aporte10/120%/Terminar y esperar notificación final.

## Pendientes y riesgos

### Resultado final y cierre de recursos — vigente

- [Informe original](phase-08-mobile-planning-network-462cbe5b-9686-45ad-885f-7fe46ccbeaed.json), sin modificar: `status: EN_REVISION`, `stage: completed`, Android JUnit PASS, **519.212 s**; seis checks del host. Job `sh_23593e76c001SGq5lqoRZbAyGx` terminado, no espera humana activa ni necesidad de volver a pulsar el botón.
- `planning_angular_https_postgres_ui_passed`, `planning_angular_native_alerts_passed`, `human_review_finished`, `own_native_cleanup_verified` y `same_key_replay_verified`: **true**.
- Estado final comprobado: presupuesto USD100/consumo100; meta objetivo200/acumulado240/**120%** tras aporte manual10; saldo financiero **−100.00** sin efecto por metas. Se verificaron las nueve operaciones idempotentes, cuatro entradas, dos movimientos y dos alertas, preferencias desactivadas persistidas e aislamiento A/B.
- `own_objects_removed`, `final_test_empty_verified`, `private_synthetic_fixtures_removed`, `api_closed` y `reverse_removed`: **true**. Datos ficticios/esquema temporal propios retirados y base de pruebas vacía según las guardias del ensayo. No nuevos comandos SQL después de ese cierre.
- Postflight independiente de lectura: no proceso del runner, listener127.0.0.1:3443, reverse3443, instrumentación activa ni los dos fixtures privados UUID del ensayo. La conexión ADB Wi-Fi permanece disponible; no se desactivó la elección inalámbrica ni el permiso de notificaciones del propietario.
- `owner_account_modified`, `development_accessed`, `permissions_granted_by_agent`: **false**. No cuenta habitual, cambios de credenciales, costes, dependencias, staging, commits o fase9.
- Regresión final tras corregir guard de diagnóstico: **189/189 backend PASS**, suite37791.6489ms. Esta regresión no ejecuta de nuevo el ensayo PostgreSQL móvil. Frontend81/81 y Androidverify4m27s previos conservados; no cambios Java/UI posteriores al APK instalado ni reinstalación por la corrección del runner.
- El primer check del JSON original menciona ausencia de instrumentación, pero su preflight usó el subcomando inválido descrito abajo. Se conserva esa limitación explícita; no se trata como evidencia fiable de esa ausencia inicial. La ausencia final sí se comprobó con el comando válido. Las comprobaciones financieras/JUnit/retirada no dependen de reinterpretar ese check.

### Historial de coordinación, ya superado

Retoma humana «Todo esta perfecto» y luego «comienza a hacer»: revisión manual declarada positiva, sin inferir aprobación de fase. En ese momento aún no existía JSON final; un diagnóstico puntual confirmó runner Node13404, listener propio e instrumentación `mFinished=false`. No se repitió el ensayo ni se limpió SQL por inercia. El resultado final posterior anterior sustituye aquella espera.

Hallazgo corregido después de terminar el ensayo: `dumpsys activity instrumentation` no es un subcomando válido en este teléfono. El preflight antiguo podía no detectar otra instrumentación al buscar patrones en ese mensaje de error. El runner nuevo usa `dumpsys activity` y `requireNoActiveInstrumentation`: exige cabecera válida, rechaza salida desconocida y `ActiveInstrumentation{`; no confunde `mFinished=false` de una Activity ordinaria. Nueva prueba verifica salida válida, prueba activa y respuestas inválidas/vacías. No se recompiló/reinstaló ni relanzó el ensayo para corregirlo.

### Límites restantes para revisión humana

No acredita modo offline, push, canal Android desactivado por el humano, reinicio completo del proceso/teléfono, seguridad certificada, rendimiento p95 ni auditoría integral de accesibilidad. Almacenamiento de sesión fue doble RAM explícito, no acceso a SessionVault habitual. Estas limitaciones no se convierten en pruebas aprobadas. Posteriormente fase8 APROBADA por propietario en DEC-058 con prueba de canal desactivado PENDIENTE explícita; fase9 autorizada. El cambio visual aludido sin detalle sigue en backlog sin aplicar/descartar, no se elimina mediante esa aprobación.
