# Instalar desde una copia descargada

Cada persona necesita **sus propias credenciales, certificados y bases**.
No copiar `.env`, DPAPI, firmas, datos ni claves del autor.
Esta guía sustituye las instrucciones históricas que suponen su computadora.
Preparación local revisada; **instalación completa en otra computadora aún no ensayada**.
No es una guía de despliegue público ni habilita producción.

## 1. Requisitos

- Windows x64, Git, Node22.23.5/npm10 para backend y PostgreSQL18 local.
- Android: SDK/plataforma37 y JDK25 según el archivo
  `frontend/android/gradle/gradle-daemon-jvm.properties`. Configurar `JAVA_HOME` y
  `ANDROID_HOME` con rutas propias. No copiar `local.properties` de otra computadora.
- Herramientas móviles: Node24.23.0 portable fijado por hash en
  `frontend/operations/mobile-toolchain.json`.
- Instalar/descargar software requiere decisión local. Ningún comando de esta guía
  autoriza al agente a instalarlo en el equipo actual.
- Sin Docker/WSL/MySQL/Supabase. PostgreSQL solo loopback5432 y API loopbackHTTPS.
  Las restricciones de nombre/rol/puerto son deliberadas, no secretos incrustados.

## 2. Revisar código y preparar frontend

Desde raíz, PowerShell (`npm.cmd` evita `npm.ps1`, sin cambiar políticas):

```powershell
node operations/check-repository.mjs
node --test operations/repository.test.mjs
node operations/init-env.mjs
```

El inicializador crea **solo `frontend/.env`** desde la plantilla si falta; conserva
archivos existentes. No crear `backend/.env` antes de la migración inicial:
el migrador se detiene deliberadamente si ya existe.

Desde `backend/`:

```powershell
npm.cmd ci --ignore-scripts --no-fund --no-audit
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
```

Los tests locales no requieren el `.env` del autor ni una BD. DPAPI se prueba con
un fixture sintético del usuario Windows propio. No ejecutar `test:db:*` por rutina.

Desde `frontend/`, después de autorizar descargar el Node portable:

```powershell
node operations/prepare-mobile-node.mjs
node operations/mobile-node.mjs npm ci --ignore-scripts --no-fund --no-audit
node operations/mobile-node.mjs npm test
node operations/mobile-node.mjs npm run lint
node operations/mobile-node.mjs npm run typecheck
node operations/mobile-node.mjs npm run build
```

No hay URL implícita: configurar `API_BASE_URL` explícitamente en `frontend/.env`.
Solo se acepta un origen HTTPS sin `/v1`, usuario, contraseña, query o fragmento.
Su valor es **público y extraíble del APK**; no poner otras variables/secretos allí.

## 3. Preparar desarrollo en otro equipo — supervisado, una sola vez

**No ejecutar esta secuencia en una instalación existente ni sobre datos previos.**
No se necesita copiar ni preparar la base de pruebas histórica para usar desarrollo.

1. El operador configura PostgreSQL con autenticación segura, solo localhost.
   Acceso administrativo local, nunca contraseña por chat/argumentos.
2. Con Git/OpenSSL3.5 compatible instalado y desde `backend/`, autorizar y ejecutar:
   `node operations/prepare-local.mjs --fresh-installation`.
   `FINCONTROL_OPENSSL`, si hace falta, es variable del proceso con ruta absoluta
   a OpenSSL propio. El modo fresh no depende del DPAPI del autor.
   Genera claves aleatorias, DPAPI CurrentUser, SQL con verificadores SCRAM y TLS en
   `backend/storage/phase04-prepared/`, protegido/ignorado.
   **No conecta SQL, instala CA ni inicia servicios**. Rechaza directorio o `.env` previos.
3. Revisar los tres SQL privados generados y ejecutar con sesión pgAdmin local autorizada,
   por separado y en orden: `01-roles.sql`, `02-database.sql`, `03-permissions.sql`.
   Crean `fincontrol_dev`, migrador `fincontrol_dev_migrator` y rol app `fincontrol_dev_app`.
   Si existen nombres o falla un paso: detenerse; no borrar/rotar/reintentar automáticamente.
4. Revisar/autorizar migración inicial y grants:
   `node operations/apply-development.mjs --confirm-persistent-development`.
   Exige base propia vacía, marcador, mínimos privilegios y hash revisado.
   `.gitattributes` fija SQL en LF para mantener el hash al clonar en Windows.
5. Tras éxito/inventario confirmado: `npm.cmd run build`, luego
   `node operations/configure-development.mjs --confirm-local-environment`.
   Crea `backend/.env` con rol **app**, ACL privada y rutas TLS propias, sin imprimir claves.
   No usar `postgres` ni migrador para ejecutar la app.
6. Configurar localmente `CORS_ORIGINS=https://localhost` para Capacitor Android
   (origen WebView, distinto de la direcciónAPI). Para navegador, declarar el origen
   HTTPS exacto propio. Vacío rechaza peticiones con Origin; nunca usar `*`.
7. `npm.cmd run config:check` valida configuración y archivos TLS vigentes/SANloopback/
   correspondencia clave-certificado **sin conectar BD**. Después `npm.cmd start`.
   Revisar salud/readiness y permisos según procedimiento aprobado. Un certificado
   correcto no demuestra cadena de confianza, acceso BD ni esquema correcto.

La preparación fresh/SQL/migración **no se ejecutó sobre otra computadora en esta tarea**.
Las herramientas siguen siendo Windows/esquema local; no habilitan hosting remoto.
Los certificados vencen y requieren renovación controlada, no desactivar validaciones.

## 4. Android

- Para USB local: `API_BASE_URL=https://127.0.0.1:3443`. Configurar reverse solo del
  puertoAPI cuando el humano autorice conectar su teléfono; no exponer PostgreSQL.
- Instalar manualmente CA local pública propia en el teléfono de desarrollo, cotejando
  huella/consentimiento; jamás copiar la clave privada. Debug admite CA de usuario solo
  en `127.0.0.1`; release confía en sistema. Sin HTTP/trust-all ni ignorar certificados.
- Desde `frontend/`: `node operations/mobile-node.mjs npm run cap:sync`, luego
  `node operations/mobile-node.mjs npm run android:verify`.
  Compilan APKs, no instalan en teléfono. Cambiar `.env` requiere rebuild/sync/recompilación.
- Firma debug local en `.tools`, no producción; conservarla para actualizar sin problemas
  de firma. Usuarios nuevos se registran en su propia API, no usan cuentas del autor.

## 5. Inventario de configuración y secretos

| Elemento | Dónde vive |
|---|---|
| DB_HOST/PORT/NAME/USER | Backend `.env`; loopback/roles fijos públicos por restricciones locales. |
| DB_PASSWORD | Backend `.env` privado con ACL; plantilla vacía; nunca frontend/Git. |
| TLS_CERT_FILE/TLS_KEY_FILE | Rutas backend hacia archivos protegidos fuera de Git, no PEM incrustado. |
| NODE_ENV/API_PORT/CORS_ORIGINS | Backend; `production` actualmente rechazado. |
| RECOVERY_MODE/CA/ORIGIN | Backend; desactivado por defecto, solo ensayo local autorizado. |
| API_BASE_URL | Única variable frontend, pública. |
| Access/refresh del usuario | RAM/almacenamiento Android protegido por Keystore, no `.env` ni localStorage. |
| Firmas/DPAPI/backups | Archivos privados, nunca compartidos. Password debug estándar no es secreto de producción. |
| JDK/SDK/OpenSSL | Variables/rutas locales de herramientas; no rutas personales obligatorias en código. |

Las sesiones son tokens opacos, **no JWT**: no inventar `JWT_SECRET`.
SMTP externo/IA/OCR/push y firma release no están activos; sus credenciales/cargadores
se definirán cuando se autoricen, no hay integración externa implícita.

## 6. Antes de publicar

- Ejecutar `node operations/check-repository.mjs`. Revisa candidatos Git y staging:
  rutas sensibles, material de clave privada, ciertos tokens y URLDBconpassword.
  Solo muestra códigos/rutas, no valores. CI preparado incluye esta revisión.
- Revisar también `git status --short`, archivos concretos y `git diff --cached`.
  Agregar rutas explícitas, no forzar claves ni publicar un ZIP completo de la carpeta.
- Subir código, `.env.example`, lockfiles y migraciones. No `.env`, storage/DPAPI,
  `.tools`, node_modules/SDK, claves, local.properties, APKs ni respaldos.
- Es defensa adicional, **no detector universal**: no examina todo el historial ni
  todos los binarios, ni reconoce cualquier contraseña. Revisar también capturas,
  metadatos y datos personales antes de publicar documentación/evidencias.
- Secreto ya publicado: revocar/rotar con autorización; borrarlo del archivo no basta.
- No se hicieron commit/push/despliegue por esta corrección.
