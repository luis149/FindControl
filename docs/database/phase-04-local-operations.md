# Fase 4 — Preparación operativa local y HTTPS

Fecha: 2026-11-27. Preparación EN_REVISION (DEC-015), fase EN_PROGRESO. **Preparado no significa ejecutado.**

**Estado vigente DEC-021:** fase4 APROBADA por propietario «Cierra y comienza», fase5 iniciada. A/B/C/D y ensayo SQL/respaldo/restauración ya completados; [evidencia/custodia](phase-04-validation.md), [resumen](../test-results/phase-04-delivery.json). Desarrollo conserva esquema/env, test vacío, API/reverse cerrados. Secuencias siguientes son historial, no orden ni permiso para repetirlas.

## Lo que ya existe y lo que no
| Elemento | Estado |
|---|---|
| `fincontrol_test` y roles limitados de fase 2 | Preexistentes; no modificados por esta preparación |
| `backend/.env.test.dpapi` y SQL privados antiguos | Conservados, sin regenerar ni leer contenido |
| Nuevo directorio privado `backend/storage/phase04-prepared/` | Creado, ACL solo usuario Windows actual, ignorado por Git |
| Tres SQL de desarrollo y credenciales nuevas DPAPI | Ejecutados por operador, confirmó COMMIT / CREATE DATABASE / COMMIT; paso A verificado en lectura |
| CA local y certificado servidor | Generados y cadena/SAN verificados; **no instalados como confiables** |
| Migrador desarrollo | Paso B ejecutado/COMMIT y verificado, no repetir |
| Configurador desarrollo | C autorizado/ejecutado y verificado (DEC-018), no repetir |
| `fincontrol_dev` y roles | Creados por operador; esquema/permisos persistidos y verificados |
| Esquema persistente | 15 tablas, una versión y permisos confirmados en desarrollo (DEC-017) |
| `.env` operativo | Creado con rol app, ignorado por Git y ACL solo usuario actual sin herencia |
| HTTPS con socket real en loopback efímero | Probado con CA explícita; listener cerrado |
| HTTPS en teléfono y confianza Android | PENDIENTE; no CA copiada/instalada ni ADB reverse configurado |

No se instalaron dependencias ni OpenSSL nuevos. Se usó OpenSSL **3.5.6**, ya incluido con Git, por ruta explícita; sin PATH/globales. Generar certificados no cambia el almacén de confianza de Windows/Android.

## Archivos privados y custodia
En `backend/storage/phase04-prepared/`:
- `01-roles.sql`, `02-database.sql`, `03-permissions.sql`: contienen verificadores SCRAM, **no compartir contenido ni capturas**.
- `development.dpapi`: credenciales aleatorias de roles desarrollo, cifradas para el usuario Windows actual. No es contraseña administrativa.
- `ca.key`: clave de CA **cifrada AES-256-CBC**; contraseña aleatoria protegida en `ca-passphrase.dpapi`, nunca en línea de comandos.
- `server.key`: clave de servidor sin contraseña para Node, protegida por ACL del directorio; nunca copiarla al teléfono ni a Git.
- `ca.crt`: certificado público de CA, **único archivo que se copiaría al teléfono para confianza**, previa aprobación y cotejo de huella.
- `server.pem`, `server.csr`, configuraciones OpenSSL y serial: artefactos locales, no secretos para publicar ni archivos que deban copiarse al teléfono.

No volver a ejecutar `npm run ops:prepare`: se detiene si el directorio ya existe para no rotar claves ni sobrescribir. Si hubo fallo parcial, conservarlo y revisar sin borrar automáticamente. La CA dura 365 días; servidor 30 días (fecha exacta en informe). Renovación requiere tarea controlada, no saltarse expiración.

La CA tiene `CA:true,pathlen:0` y restricciones críticas DNS localhost/IP127.0.0.1/::1. El servidor tiene `CA:false`, serverAuth y SAN correspondientes. Instalar una CA sigue siendo sensible: usarla solo en dispositivo de desarrollo autorizado y custodiar su clave; no asumir que todos los almacenes implementan idénticas restricciones de ancla.

## Aprobación A — Crear únicamente desarrollo en pgAdmin
**Paso A completado por operador y verificado (DEC-016). No repetir los tres archivos.** Confirmaciones COMMIT / CREATE DATABASE / COMMIT y [verificación real de solo lectura](../test-results/phase-04-development-verify-e9273efd-74a8-45ee-95c5-b31034f9c080.json) mediante `npm run ops:verify-development`: marcador/dueño, dos roles, login y permisos limitados de app, base vacía. El agente no usó cuenta administrativa ni reintentó contraseñas. Secuencia siguiente conservada como historial/procedimiento, no instrucciones para repetirla.

1. Usar la sesión administrativa ya conocida de pgAdmin, usuario/base `postgres`, servidor local TCP5432. No enviar contraseña al chat ni extraer claves guardadas.
2. Abrir y ejecutar **completo** `backend/storage/phase04-prepared/01-roles.sql`. Verifica loopback, base/usuario administrativos y ausencia de nombres previos; crea solo `fincontrol_dev_migrator` y `fincontrol_dev_app`, sin superusuario/CREATEDB/CREATEROLE/BYPASSRLS/INHERIT. Debe finalizar COMMIT.
3. Mantener conexión a `postgres` y Auto commit activado. Abrir/ejecutar **solo** `02-database.sql`, separado de cualquier BEGIN. Crea `fincontrol_dev`, dueño migrador, conexiones inicialmente cerradas.
4. Abrir/ejecutar completo `03-permissions.sql` en `postgres`. Verifica marcas propias y dueño, revoca permisos públicos de BD, concede CONNECT solo a roles y habilita conexiones. Debe finalizar COMMIT.
5. Informar solo resultados COMMIT/CREATE DATABASE/COMMIT, **sin SQL, verificadores ni contraseñas**.

Si ya existen base/roles, aparece error o se interrumpe un paso: **detenerse**, no DROP/ALTER ROLE, no repetir la secuencia ni regenerar. La preparación no ha comprobado ausencia en servidor; los guardias lo comprobarán al ejecutar.

Estos tres pasos no aplican el esquema ni tocan `fincontrol_test`.

## Aprobación B — Migración persistente de desarrollo
**Completada tras autorización «Si» (DEC-017), no repetir.** [Aplicación](../test-results/phase-04-development-apply-6b030a0c-38a2-4c72-b25e-a2379f89fa73.json) con migración/grants confirmados y [verificación posterior read-only](../test-results/phase-04-development-schema-88392ded-9384-450b-b011-9e603637fd55.json): 15 tablas, una versión, ACL efectivas/readiness200 y privado401 por Fastify inject. No es CRUD financiero ni HTTPS Android. El comando siguiente se conserva como historial del procedimiento, **no volver a ejecutarlo**.

Desde `backend/`:
```powershell
node operations/apply-development.mjs --confirm-persistent-development
```

Guardias:
- Destino/roles fijos, claves DPAPI desarrollo, marcador y dueño propios; no conexión administrativa.
- Base nueva sin objetos y sin esquema `fincontrol`, ningún `.env` previo. No migra una base no vacía ni reintenta una migración parcial.
- Un solo archivo inicial y SHA-256 revisado `6717aa31a4e21b92ffec81ca58815e7724b85c595b08e48d1da5dfecefc02f9b`; cambiar SQL o incluso finales de línea exige nueva revisión.
- Bloqueo advisory real antes de comprobar destino, retenido durante runner/grants. Runner `noLock:true` solo porque ese mismo cliente ya posee el bloqueo externo.
- Runner oficial ejecuta up y **COMMIT real**; después grants en otra transacción. App recibe USAGE/CRUD y EXECUTE de trigger, no DDL ni acceso a tabla de versiones.
- Verifica inventario mínimo (15 tablas del dueño y una versión). No sustituye pruebas completas de restricciones/CRUD/permisos negativos.

Para comprobar el esquema actual sin cambios, usar `npm run ops:verify-development-schema`, no el verificador inicial `ops:verify-development`, que deliberadamente exige una base vacía y ya no corresponde después de B. El verificador del esquema fuerza read-only también en el pool de aplicación, no aplica migraciones ni crea `.env`.

**Atomicidad limitada explícita:** si migración confirma y fallan grants, el esquema puede quedar persistido con permisos incompletos. El informe registra `persistent_migration_completed`/`grants_committed`. No volver a correr ni borrar: inspeccionar y acordar recuperación. Un fallo del runner puede dejar metadatos de tracking anteriores a su BEGIN; tampoco se limpian automáticamente. App aún no se arranca y readiness no debe inventarse correcto.

Antes de operar con datos, completar respaldo/restauración y privilegios exigidos. Este ejecutor solo acepta base propia inicial vacía: no hay datos existentes que restaurar automáticamente. No autoriza migración persistente de test: sigue requiriendo tarea separada para pruebas aisladas, sin romper silenciosamente los ensayos que esperan test vacío.

## Aprobación C — Configuración privada de runtime
**Completada con autorización «Hazlo» (DEC-018), no repetir configurador.** [Creación](../test-results/phase-04-development-config-cbf41f99-7643-4d3c-929c-18d29efe5846.json) y [verificación posterior](../test-results/phase-04-runtime-config-verify-3baae32c-e01b-43fa-a76c-4cbe46319ecd.json): ACL/Gitignore/configuración/certificado-clave/login/readiness correctos, sin listener ni confianza. Comandos siguientes conservados como historial:
```powershell
npm.cmd run build
node operations/configure-development.mjs --confirm-local-environment
```

El configurador conecta como app de desarrollo, exige readiness SQL real y certificado vigente para localhost, verifica exclusión Git y crea **solo si no existe** `backend/.env`. Restringe ACL antes de escribir por descriptor propio. No imprime clave, no escribe contraseña de migrador/CA en `.env`, no inicia servidor. Si queda archivo vacío/parcial tras error, conservar e inspeccionar, no sobrescribir.

## Aprobación D — Confianza y conexión física
**Prueba D completada y registrada (DEC-019), API/reverse de prueba cerrados.** [Revisión Android y cierre](../test-results/phase-04-android-https-review-0323dd94-0bc9-4dd2-8a6f-82df6711fe7f.json): capturas live=ok y privado=UNAUTHENTICATED; ready=ok y ausencia de advertencias/excepciones TLS confirmados por propietario. [HTTPS local real con PostgreSQL](../test-results/phase-04-runtime-https-5f47eccb-10c8-4da4-823a-4d361fd7d141.json) aporta códigos200/200/401, no capturados en Android. CA instalada/copia pública conservadas; sin claves transferidas ni confianza Windows modificada. No repetir A/B/C ni copiar CA de nuevo. Secuencia siguiente conservada para futuras pruebas coordinadas, no instrucción de reinicio automático.

1. Cotejar huella SHA-256 de `ca.crt` con [informe de preparación](../test-results/phase-04-preparation-c878566e-29cd-4f10-a510-38343f3801d7.json), campo `ca_sha256`. No confiar en un archivo de origen desconocido.
2. Copiar **solo `ca.crt`** por USB al teléfono de desarrollo. Instalar como certificado de CA de usuario mediante ajustes de seguridad del teléfono, usando su desbloqueo **local**, nunca compartido en chat. El sistema puede advertir el efecto de confiar en una CA; si no coincide huella/origen, detenerse.
3. No hace falta instalar esa CA globalmente en Windows: los tests Node pasan `ca` explícita. No modificar almacenes del equipo por defecto.
4. Con teléfono autorizado por USB, configurar únicamente:
```powershell
& 'C:\Users\Hp\AppData\Local\Android\Sdk\platform-tools\adb.exe' reverse tcp:3443 tcp:3443
```
5. Desde `backend/`, iniciar `npm.cmd start` después de C. Escucha solo 127.0.0.1:3443; PostgreSQL no se expone al teléfono, no abrir firewall/router.
6. En navegador del teléfono abrir `https://127.0.0.1:3443/v1/health/live`: debe mostrar estado ok **sin excepción de certificado**. Después `/v1/health/ready`: debe ser200 solo con BD/grants listos; `/v1/me`:401, todavía sin auth.
7. Si aparece certificado inválido, error de autoridad, hostname o expiración, **no usar «continuar de todos modos»**, HTTP, `-k`, `rejectUnauthorized:false` o `NODE_TLS_REJECT_UNAUTHORIZED=0`. Verificar hora/cadena/SAN y compatibilidad del almacén, sin relajar validación.
8. Registrar fecha/navegador/Android, estados y evidencia sintética sin notificaciones/datos personales. La confianza de navegador **no prueba** que una futura app Capacitor acepte CA de usuario: Android7+ puede requerir configuración debug limitada, a revisar en fase6, nunca trust-all.

Al finalizar revisión, retirar el reverse de **ese puerto** y cerrar API. Al dejar de usar esta CA, retirarla del teléfono con el propietario y limpiar su copia pública de descargas según custodia; no borrar otras CA ni claves del proyecto automáticamente.

## Evidencias ejecutadas ahora
- Preparación local: [informe](../test-results/phase-04-preparation-c878566e-29cd-4f10-a510-38343f3801d7.json), EN_REVISION/prepared: ACL, DPAPI, tres SQL y certificados, **sin SQL ni confianza instalada**.
- HTTPS local efímero: [informe](../test-results/phase-04-local-tls-4e21a1b8-1451-4857-b71a-c8c584eed18f.json), cadena/hostname válidos y rechazo de CA no confiable/nombre incorrecto. Salud200/privado401/ready503; **BD doble explícito**, no integración BD/Android. Listener cerrado.
- `npm test`: 34/34, build/lint/typecheck correctos. Un test inicial confundió el comentario «No envolver en BEGIN» con sentencia SQL; corregida inspección del SQL sin comentarios, sin quitar guardia.
- Migrador/configurador solo tienen guardias/pruebas estáticas/unitarias hasta ejecutar A/B/C autorizados. No certificar COMMIT/grants/configuración por esas pruebas.
- Actualización DEC-017: A y B ya ejecutados y verificados en PostgreSQL real. C/D continúan sin autorización. Resultado local vigente **36/36**, build/lint/typecheck correctos; `.env` ausente. Evidencia de B no depende solo de tests unitarios.
- Actualización vigente DEC-018: C ejecutado/verificado, `.env` existe y es privado; D continúa sin autorización. 36/36 y build repetidos correctamente, sin cambios de código; lint/typecheck previos. No iniciar API ni cambiar confianza/ADB sin D.

Fase4 sigue EN_PROGRESO, sin fase5, commits/push/PR ni despliegues.
