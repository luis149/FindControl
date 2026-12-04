# Preparar la base de pruebas desde pgAdmin

Estado: EN_REVISION. Propietario confirmó tres pasos manuales y «Continua»; agente verificó preparación y ensayo real de 17 comprobaciones/ROLLBACK con roles limitados. [Informe](../test-results/phase-02-db-pgadmin-verify-fa59f92d-249c-4fb1-8f25-5a653cb8319f.json). No volver a ejecutar archivos de creación; las instrucciones siguientes quedan como referencia. Fase 2 no aprobada automáticamente.

No se necesita revelar, recuperar ni restablecer la contraseña administrativa. Se aprovecha únicamente la sesión que el propietario ya tiene abierta. No borrar la base `postgres`.

## Antes de ejecutar
- Mantener Query Tool conectado como `postgres`, a base `postgres`, servidor local puerto 5432, en los tres pasos.
- Los tres archivos están dentro de `FinControl/backend/`, y sus nombres empiezan con `.env.pgadmin-`. Están ignorados por Git y son locales.
- El primer archivo contiene verificadores de contraseñas de roles sintéticos: **no enviar capturas del editor ni compartir su contenido**. No contienen la contraseña administrativa.
- Claves aleatorias nuevas protegidas por Windows DPAPI en `backend/.env.test.dpapi`. No regenerar ni borrar esa configuración; debe coincidir con los verificadores de los archivos.
- Si aparece un error o indica objetos existentes, detenerse. No volver a ejecutar, borrar roles/bases o cambiar permisos por cuenta propia; comunicar solo el mensaje sin contenido SQL sensible.

## Paso 1 — Usuarios SQL limitados
1. En Query Tool, pulsar **Ctrl+O** o botón de carpeta/Abrir archivo.
2. Abrir `backend/.env.pgadmin-01-roles.sql` dentro de FinControl.
3. Ejecutar el archivo completo con **F5**, sin seleccionar una parte.
4. Revisar **Messages**: debe terminar en **COMMIT** sin error. Comunicar únicamente ese resultado; no una captura del código.

Este paso crea solo `fincontrol_test_migrator` y `fincontrol_test_app`, sin privilegios de superusuario ni capacidad de crear bases/roles. Falla si cualquiera de esos nombres o `fincontrol_test` ya existe, sin reemplazarlos.

## Paso 2 — Base nueva
Solo después de confirmar éxito del paso 1:
1. Abrir `backend/.env.pgadmin-02-database.sql`, manteniendo conexión a `postgres`.
2. Verificar **Auto commit** activado en las opciones de Query Tool.
3. Ejecutar ese archivo por separado con **F5**. Debe aparecer **CREATE DATABASE**.

Es un único comando porque PostgreSQL no permite CREATE DATABASE dentro de una transacción. No copiarlo dentro del primer archivo ni añadir BEGIN.

La nueva `fincontrol_test` pertenece al migrador limitado y nace con conexiones deshabilitadas, para que no quede accesible con permisos públicos antes del paso 3. **No intentar cambiar todavía la conexión a esa base.**

## Paso 3 — Permisos antes de habilitar conexiones
1. Seguir en la conexión administrativa a `postgres`.
2. Abrir `backend/.env.pgadmin-03-permissions.sql` y ejecutar completo con **F5**.
3. Debe terminar en **COMMIT** sin error.

Comprueba marcas únicas de los roles y propietario/estado de la base; revoca permisos públicos únicamente en `fincontrol_test`, permite conexión a los dos roles y recién entonces habilita conexiones. No toca permisos de la base `postgres`, no cambia pg_hba.conf ni firewall.

## Verificación posterior por el agente
Cuando el propietario confirme los tres resultados, ejecutar:
```powershell
node backend/tests/provision-test-db.mjs --verify-pgadmin
```

No solicita contraseña administrativa ni usa credenciales guardadas de pgAdmin. Descifra solo las claves nuevas de prueba bajo el mismo usuario Windows y conecta por TCP como el migrador limitado.

Antes del ensayo exige marcas únicas correspondientes a esta preparación, propietario y roles correctos, privilegios no elevados y base vacía. Ejecuta el mismo SQL de 17 comprobaciones en BEGIN/ROLLBACK, verifica ausencia de esquema en conexión nueva y prueba login real/denegación de DDL del rol de aplicación.

Genera informe nuevo `docs/test-results/phase-02-db-pgadmin-verify-<UUID>.json`. En ese informe `roles_created`/`database_created` acreditan existencia verificada de la preparación manual, no que el modo de verificación las haya creado.

Sin ensayo real no se afirma migración correcta ni cierre de fase 2. API A/B/anónimo, runner y pruebas nativas siguen pendientes de sus fases.
