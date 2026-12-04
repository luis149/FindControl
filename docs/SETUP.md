# Preparación local — FinControl

## Instalaciones autorizadas
El propietario autorizó instalar herramientas faltantes en fase 0. Se iniciaron asistentes oficiales mediante WinGet:
- PostgreSQL 18, paquete `PostgreSQL.PostgreSQL.18`, versión 18.7-2; incluye servidor, herramientas de consola y pgAdmin.
- Android Studio, paquete `Google.AndroidStudio`, versión 2026.2.2.10; incluye JDK moderno. Android SDK requiere configuración adicional.

Estado: PostgreSQL falló durante descarga EDB con HTTP 403 (Forbidden), salida 1; no instalado mediante este intento. Android Studio iniciado, sin resultado confirmado aún. No se ha creado la base de datos de FinControl ni aplicado migraciones. No se instala un JDK separado ni se elimina Java 8 existente.

Fuentes consultadas:
- https://www.postgresql.org/download/windows/
- https://capacitorjs.com/docs/getting-started/environment-setup
- https://angular.dev/reference/versions
- Metadatos WinGet de los paquetes exactos y manifiesto PostgreSQL en microsoft/winget-pkgs.

La documentación de Capacitor 8 exige Node 22+ y Android Studio 2025.2.1+, con JDK incluido. Node 22.23.5 disponible cumple ese requisito y el rango Node de Angular 22; elección final Angular/Ionic pendiente de comprobar compatibilidad conjunta en fase correspondiente. Herramientas de licencia PostgreSQL y Android SDK respectivamente; no se contratan servicios ni se activan proveedores de pago.

## Intervenciones en el escritorio
1. Aceptar permisos de administrador si Windows los solicita para estos instaladores.
2. En PostgreSQL, elegir contraseña fuerte localmente y guardarla en gestor de contraseñas; no enviarla al chat. No activar StackBuilder ni instalar extensiones adicionales.
3. Conservar autenticación con contraseña; no habilitar `trust`.
4. En Android Studio, excluir Android Virtual Device/emuladores. En configuración del SDK seleccionar modo personalizado, sin imágenes de sistema ni aceleradores de emulador. No crear aún un proyecto.
5. Aceptar personalmente licencias SDK cuando el asistente lo solicite. El SDK se verificará y completará con los componentes compatibles; no se considera instalado solo porque Studio lo esté.

## Verificación pendiente después de instalar
- Comprobar versiones reales de `psql`, servicio PostgreSQL, JDK incluido, SDK y ADB usando rutas concretas si no están en PATH.
- Verificar PostgreSQL solo en loopback, autenticación y ausencia de exposición de red antes de usarlo; no abrir puerto 5432 ni router/firewall. No asumir que el instalador aplica los valores requeridos.
- Definir y autorizar cambios específicos de configuración antes de realizarlos; no cambiar globalmente Java ni políticas PowerShell.
- Preparar posteriormente bases independientes de desarrollo/pruebas y rol SQL mínimo, con autorización de tarea.
- No afirmar integración hasta ejecutar pruebas reales.

## Teléfono sin cable por ahora
Se puede continuar con documentación y posteriormente navegador. Android físico sigue siendo criterio de aceptación; no se reemplaza por emulador.
La depuración inalámbrica requiere teléfono compatible (normalmente Android 11+), red confiable y emparejamiento autorizado; su configuración y prueba siguen pendientes. No se ha habilitado ADB por red.

## Actualización posterior — prevalece sobre el diagnóstico inicial
- PostgreSQL 18.7 y Android Studio instalados. SDK API 36, Build-Tools 36.0.0, Platform-Tools y Command-line Tools disponibles. Infinix X6885 autorizado por ADB mediante USB; no hace falta depuración inalámbrica ni emulador.
- JBR incluido en este Studio es Java 25.0.4, no compatible con Gradle 8.14.3 documentado para Capacitor 8. Propietario autorizó instalar Temurin JDK 21 portátil, sin reemplazar Java 8.
- Instalación aislada EN_PROGRESO en `%USERPROFILE%\.jdks\fincontrol-temurin-21`. Antes de usarla confirmar resultado de descarga/verificación SHA-256 y ruta real de subcarpeta con `bin\java.exe`.
- Al existir proyecto Android, seleccionar este JDK en su configuración Gradle de Android Studio o variables de la sesión de compilación; no cambiar variables globales. No configurar un proyecto inexistente ni afirmar build probado.
- PostgreSQL: segundo ajuste localhost en curso con UAC; comprobar resultado antes de usar BD. No cambiar políticas de ejecución ni autenticación para resolverlo.

### Resultado confirmado
- JDK instalado: `C:\Users\Hp\.jdks\fincontrol-temurin-21\jdk-21.0.13.1+2`; descarga oficial con SHA-256 comprobado, java/javac 21.0.13.1 correctos. SDK CLI funciona con ese JAVA_HOME en proceso; Java global 8 intacto.
- Para una sesión PowerShell de compilación futura: `$env:JAVA_HOME = 'C:\Users\Hp\.jdks\fincontrol-temurin-21\jdk-21.0.13.1+2'`. La configuración del proyecto Android se hará cuando exista; no equivale a cambiar variables globales.
- Teléfono Android 15/API 35 detectado y autorizado por USB.
- PostgreSQL aún wildcard: UAC cancelado. Confirmar con propietario antes de repetir la elevación. No hay firewall abierto por el agente, pero tampoco se ha validado exposición de red completa.

### PostgreSQL — estado vigente tras reintento autorizado
- `listen_addresses = 'localhost'`, servicio reiniciado y activo. Verificado que solo escucha en 127.0.0.1/::1:5432; pg_isready positivo por IPv4/IPv6.
- Copia de configuración conservada junto al archivo original en el directorio privado de PostgreSQL. No copiarla al repositorio ni compartir su contenido.
- Sin cambios de firewall/autenticación/políticas. Autenticación SQL, bases/roles separados, respaldos de datos y HTTPS de la API siguen pendientes de las tareas correspondientes.
