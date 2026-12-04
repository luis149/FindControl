# Fase 0 — Preparación del entorno

- Estado: APROBADA por el propietario (cierre de preparación; no certifica app ni RNF completos).
- Fecha: 2026-11-24.
- Responsable previsto: agente principal en roles Director/DevOps; revisión humana, sin revisión independiente simulada.
- Objetivo: verificar y preparar entorno para Ionic/Angular/Capacitor, API Node.js y PostgreSQL local.
- Dependencia: DEC-001 y DEC-002 autorizadas. Propietario autorizó comenzar fase 0: «Por ahora no, comencemos con la primera fase, en donde puedo ir viendo lo que se va haciendo?». No autorizó commit/publicación ni instalaciones/cambios del sistema.
- Requisitos: base para RNF01–09 y RF01–25; detalle de trazabilidad pendiente de fase 1.

## Completado antes del inicio
- Inspección documental, actualización de arquitectura solicitada y creación de seguimiento.
- Inspección Git no destructiva: `git status --short`, `git branch --show-current`; ambos fallaron por propietario del repositorio superior. Sin cambios de configuración.
- Preparación Git posterior autorizada: Git 2.54.0.windows.1; `git init --initial-branch=main .` y `git switch -c docs/f00-git-setup` completados. Repositorio independiente; sin commits ni remoto ni modificaciones globales.
- `.gitignore` y `docs/GIT.md` preparados para secretos, archivos generados y flujo por ramas con propietario único.
- Verificación: `git status --short`, `git branch --show-current`, `git rev-parse --show-toplevel` y `git remote -v`: repositorio local correcto, rama prevista, archivos nuevos sin staging y sin remoto. `git check-ignore --no-index` confirma exclusiones con rutas sintéticas, sin crear secretos. `git diff --check` sin salida (sin alcance sobre archivos todavía no rastreados).

## Diagnóstico inicial ejecutado
- `git status --short`: archivos nuevos esperados, sin staging; `git branch --show-current`: `docs/f00-git-setup`.
- `node -v`: v22.23.5. `npm -v`: error por npm.ps1 bloqueado por política de PowerShell; `npm.cmd -v`: 10.9.9, sin modificar políticas.
- `java -version`: 1.8.0_202. Compatibilidad Android pendiente de selección documentada de versiones.
- `psql --version`, `adb version`: comando no encontrado en PATH.
- `Get-Service -Name '*postgres*'`: sin coincidencias. Búsqueda de rutas habituales PostgreSQL/Android sin coincidencias; solo directorio Java encontrado. Variables JAVA_HOME, ANDROID_HOME, ANDROID_SDK_ROOT sin definir. No se concluye ausencia total de instalaciones.
- README creado para seguimiento; no hay interfaz ni scripts de aplicación.

## Pendiente
- Confirmar ubicaciones alternativas PostgreSQL/SDK/JDK y disponibilidad del teléfono Android.
- Verificar versiones compatibles y distinguir cliente psql de servidor PostgreSQL realmente disponible.
- Completar procedimientos seguros de configuración tras confirmar herramientas y versiones; README inicial ya preparado.
- Planificar bases de desarrollo/pruebas, credenciales locales privadas, respaldo y conectividad API/teléfono por HTTPS.
- Solicitar autorización específica para instalaciones o modificaciones del sistema si hacen falta.

## Instalación de herramientas
- Propietario autorizó: «Del cable no, de mientras instalame las cosas que me hacen falta».
- Windows 10 Pro x64; WinGet 1.29.380. Revisión de aplicaciones instaladas sin PostgreSQL/Android Studio, solo JDK 8.
- Consultadas fuentes oficiales PostgreSQL, Capacitor y Angular. Capacitor 8 permite Node existente e incluye JDK mediante Android Studio; no se instala Java separado ni se altera Java 8.
- WinGet consultado: PostgreSQL 18.7-2 y Android Studio 2026.2.2.10. Intentos interactivos iniciados, aún sin resultado verificado.
- Comandos: `winget install --id PostgreSQL.PostgreSQL.18 --exact --version 18.7-2 --source winget --interactive --accept-source-agreements --accept-package-agreements --disable-interactivity` y equivalente para `Google.AndroidStudio` versión `2026.2.2.10`. PostgreSQL primer intento expiró al segundo durante descarga; relanzado con límite de 30 minutos. Android Studio también con límite de 30 minutos.
- No se afirma instalación completada; intervención local para UAC/contraseña y asistente SDK puede ser necesaria. Sin secretos en comandos/chat, sin emulador solicitado, sin migraciones.
- `docs/SETUP.md` documenta pasos, fuentes y verificaciones pendientes. Sin cable por ahora; pruebas Android no ejecutadas.
- Resultado posterior PostgreSQL: descarga oficial EDB rechazada con HTTP 403, WinGet salida 1. No instalado por este intento; no cambiar protecciones ni recurrir a terceros. Descarga manual desde página oficial como alternativa pendiente. Android Studio aún sin resultado confirmado.

## Aceptación y evidencias
- Versiones compatibles verificadas; entorno y alcance confirmados por propietario; sin secretos.
- Pruebas de integración BD/Android: no ejecutadas; solo diagnóstico de herramientas y documentación.
- Riesgos: repositorio superior preservado y aislado; herramientas restantes aún no verificadas, autenticación propia y computadora encendida.
- Commit/PR: ninguno; propuesta futura `docs: adopt local Node.js and PostgreSQL architecture`, sujeta a repositorio y autorización.
- Aprobación humana de cierre de fase: APROBADA posteriormente; ver registro vigente de cierre al final. Las comprobaciones iniciales se conservan como historial.
- Siguiente acción: confirmar herramientas instaladas fuera de PATH, verificar compatibilidad oficial y proponer instalaciones específicas. Sin commit/publicación por ahora.

## Verificación posterior autorizada
- Alcance autorizado: localhost PostgreSQL, diagnóstico Java y teléfono USB. Roles asumidos secuencialmente Director/DevOps/QA; sin revisión independiente.
- Herramientas confirmadas: PostgreSQL/psql 18.7, servicio activo y pg_isready positivo; Android Studio `262.10968.63.0-AI`; SDK android-36 y android-37.0, Build-Tools 36.0.0, ADB 37.0.3 y cmdline-tools/latest/bin/sdkmanager.bat.
- Comandos: rutas absolutas para `psql --version`, `pg_isready -h 127.0.0.1 -p 5432`, `adb version`, `adb devices -l`, Java PATH y JBR `-version`; `Get-CimInstance Win32_Service`, `Get-NetTCPConnection`, `Test-Path`, búsqueda acotada de JDK. `git status --short` y `git branch --show-current`: solo archivos nuevos, rama original; se preservaron.
- RNF02/RNF08: loopback BLOQUEADA. Configuración actual wildcard y sockets en 0.0.0.0/::. Intento UAC con script temporal devolvió 1 sin informe; causa desconocida. Verificación posterior confirma que el cambio no se aplicó. No se deshabilitaron políticas ni se cambió firewall.
- RNF06: herramientas presentes, compatibilidad de compilación PENDIENTE. Java global 8 y JBR 25.0.4; Gradle 8.14.3 documentado para Capacitor 8 no admite Java 25. Propuesta JDK 21 por proyecto pendiente de autorización; no se instaló ni se cambió PATH.
- Fuentes oficiales consultadas: https://capacitorjs.com/docs/getting-started/environment-setup ; https://capacitorjs.com/docs/updating/8-0 ; https://docs.gradle.org/current/userguide/compatibility.html . No se fijan dependencias todavía.
- USB BLOQUEADA: dos listas ADB vacías pese a teléfono conectado según propietario; depuración USB/RSA/cable/controlador pendientes de comprobar. No constituye E2E ni prueba de API/HTTPS.
- Sin scripts de aplicación, por tanto lint/typecheck/build/pruebas de negocio no aplican todavía. Sin consultas autenticadas a BD ni migraciones. Revisión y aprobación humana de cierre pendientes.

## Continuación autorizada
- Propietario: «Hazlo y comienza», tras propuesta explícita de instalar JDK 21 sin reemplazar Java actual y corregir localhost.
- ADB verificado: un Infinix X6885 en estado device. Resuelto bloqueo de detección/autorización USB; sigue pendiente prueba de app/HTTPS.
- Instalación portátil Temurin 21 EN_PROGRESO. Distribución OpenJDK bajo GPLv2 con Classpath Exception, mantenida por Eclipse Adoptium, sin coste; evita sustituir Java global. Compatibilidad prevista JDK 21 con Gradle 8.14.3; build real pendiente de fase correspondiente.
- Descarga de metadatos desde `https://api.adoptium.net/v3/assets/latest/21/hotspot?architecture=x64&image_type=jdk&os=windows&vendor=eclipse`; enlace del ZIP validado contra repositorio oficial, hash verificado antes de extracción por el comando. Trabajo en segundo plano, resultado aún pendiente.
- Segundo intento PostgreSQL administrativo EN_PROGRESO mediante UAC, comandos explícitos sin modificar política Restricted. Sin ejecución de SQL ni acceso a secretos. Pendiente confirmar resultado, listeners loopback y pg_isready.
- Evidencia de preparación únicamente. Sin pruebas unitarias/integración de aplicación, build, commit ni aprobación final de fase.

## Resultado de trabajos
- JDK COMPLETADO: Temurin 21.0.13.1+2, hash SHA-256 verificado; java/javac correctos. Ruta aislada `%USERPROFILE%\.jdks\fincontrol-temurin-21\jdk-21.0.13.1+2`. Java global 8 conservado.
- `sdkmanager.bat --version` con JAVA_HOME del proceso: éxito, Android CLI 1.1.16919734 y aviso de transición/deprecación. No es compilación de app ni prueba Gradle.
- `adb shell getprop ro.build.version.release` = 15 y `ro.build.version.sdk` = 35. Consultas solo técnicas, sin lectura de datos personales.
- PostgreSQL BLOQUEADA: UAC cancelado según Windows; no ejecutada modificación. Get-NetTCPConnection confirma wildcard; pg_isready local positivo. Pedir confirmación antes de repetir elevación.
- Git diff --check sin salida (limitación: archivos nuevos sin rastrear). No existe aplicación para lint/typecheck/build/tests.
- Fase EN_PROGRESO, aprobación final pendiente; no comenzar fase 1 sin revisión/cierre del propietario.

## Resolución del bloqueo loopback
- Reintento UAC autorizado con «Hazlo», terminado correctamente (salida administrativa 0). Se comprobó ausencia de clientes activos antes del reinicio, se conservó copia privada junto al original y se cambió solo listen_addresses a localhost.
- Evidencia posterior: servicio Running; Get-NetTCPConnection muestra únicamente 127.0.0.1:5432 y [::1]:5432; pg_isready -h 127.0.0.1 -p 5432 y -h ::1 -p 5432 aceptan conexiones. Lectura acotada confirma listen_addresses localhost.
- Bloqueo RESUELTO. No se probó autenticación SQL, integración API/BD, HTTPS ni app. Sin cambios de firewall, políticas o credenciales.
- Estado de fase sigue EN_PROGRESO y aprobación humana pendiente; no se certifica RNF02 completo por este control aislado.

## Cierre vigente autorizado por propietario
- Fecha: 2026-11-24. Aprobación explícita: «Apruebo el cierre de la fase 0; comienza la fase 1».
- El propietario confirmó en pgAdmin el acceso autenticado y resultado de `SELECT current_user, current_database(), version();` en la base postgres. Evidencia reportada por propietario («Si ya esta»), no consulta ejecutada ni resultado observado directamente por el agente. Sin contraseña recibida.
- Herramientas y loopback según evidencias previas; app Android instalable ratificada, arquitectura híbrida conservada. No hay API/app ni APK compilado.
- Pendientes asignados: diseño de bases dev/test y roles/contratos/HTTPS en fase 2; conexión API/BD/HTTPS desde teléfono en 4; Android integrado en 6; restauración en 12/14. No se declaran realizados por aprobar esta preparación.
- Copia de configuración de PostgreSQL no equivale a backup de datos. Usuario postgres de la comprobación no será rol de ejecución de la app.
- Anotaciones anteriores EN_PROGRESO/BLOQUEADA son historial. Fase 0 APROBADA; fase 1 autorizada. Sin commits/publicación ni permiso para fases posteriores.
