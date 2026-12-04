# Fase 4 — Ensayo real, respaldo y custodia

Fecha: 2026-11-27. Fase4 APROBADA por propietario «Cierra y comienza» (DEC-021), tras entrega técnica DEC-020. Historial y límites de evidencia conservados.

## Alcance autorizado
El propietario pidió «Termina la fase 4» y eligió «Autorizar ensayo completo»: migración y COMMIT sintético en `fincontrol_test`, respaldo cifrado, restauración y retirada solo de los objetos propios creados por este ensayo. No se modifican desarrollo, roles, credenciales originales ni migración aprobada.

**No es un comando rutinario de arranque.** Futuras ejecuciones persistentes y limpieza necesitan autorización de la tarea. Si hay error, conservar el estado y el informe, no reintentar ni limpiar automáticamente.

## Resultado verificable
- [Ensayo final PostgreSQL](../test-results/phase-04-database-validation-b9fdcf4e-2ab2-4fdb-bf01-ad00e380d84d.json): 15 tablas/versionado, 17 restricciones, CRUD SQL parametrizado del rol app, COMMIT visible desde otra conexión y saldo exacto 100.10 − 20.05 = 80.05.
- Error SQL real `22012` provoca rollback completo y recuperación del pool. Ocho rechazos reales: cero/negativo, categoría ajena, DDL público/privado, TRUNCATE, lectura de versiones y modificación de categorías globales.
- Esto **no** implementa RF04 ni demuestra autorización HTTP por usuario: la API sigue denegando recursos privados. Auth y CRUD financiero corresponden a fases 5/7.
- `pg_dump`/`pg_restore` **18.7 ya instalados**, sin instalar nada. Archivo custom en memoria, AES-256-GCM con nonce aleatorio y clave de 256 bits protegida por Windows DPAPI. No dump plano en disco, contraseñas solo en entorno del proceso hijo, nunca argumentos/salida.
- Restauración real con COMMIT sobre test vacío: coinciden inventario de relaciones/funciones/restricciones y **todas las filas**, incluida lectura posterior como app. Clases de permisos se reaplican con el contrato aprobado.
- Limpieza autorizada al final: solo esquema `fincontrol` y tabla propia `public.fincontrol_migrations` (su secuencia dependiente cae con la tabla). Advisory lock durante todo el ensayo; locks exclusivos, identidad, inventario y hash de filas antes de cada retirada. Base inicialmente/finalmente vacía; no DROP DATABASE/ROLE ni limpieza general.
- [Regresión test vacío](../test-results/phase-04-api-readonly-c280c96b-3878-4345-8142-16dbf7cf132d.json) y [desarrollo conservado](../test-results/phase-04-development-schema-e540efe6-11f1-47fa-bd28-5444ee176da6.json) verificados después.

El ensayo se ejecutó dos veces correctamente: la segunda añadió guardias para esquemas/rutinas/tipos preexistentes e inventario completo antes de la retirada. No hubo fallo persistente ni reintento de un estado parcial. Se conservan ambos informes.

## Archivos y comandos
Desde `backend/`, solo con autorización específica:
```powershell
npm.cmd run test:db:phase04
```
Implementación: `operations/verify-phase04-database.mjs` y `operations/archive-support.mjs`. No ejecutados por `npm test` ni CI.

El último ensayo conserva **solo artefactos privados sintéticos** en:
`backend/storage/phase04-validation-b9fdcf4e-2ab2-4fdb-bf01-ad00e380d84d/`
- `synthetic-backup.fcbk`: respaldo cifrado.
- `backup-key.dpapi`: clave protegida para el usuario Windows actual.

La primera ejecución conserva su propio directorio UUID, indicado en su informe. ACL del directorio/archivos restringida antes de escribir y exclusión Git verificables sin leer secretos.

## Custodia y recuperación
- No compartir claves, DPAPI, dumps ni SQL privados. No usar cuentas o datos financieros reales.
- Conservar archivos del ensayo hasta revisión humana; retención propuesta de 7 días tras aceptación, eliminación manual específica con permiso. Sin tarea automática de borrado.
- DPAPI depende del usuario/perfil Windows: **no es garantía de recuperación tras perder la computadora**. Respaldo externo, custodia portátil de clave, rotación y restauración de datos reales requieren tarea separada y se profundizan en fase12.
- Para una recuperación futura: verificar procedencia/integridad, usuario DPAPI, versión18.7 y destino aislado autorizado vacío. Descifrar solo en memoria; no aceptar dumps externos como instrucciones confiables. El ensayo valida el archivo que acaba de generar y verifica su SHA256 antes de restaurar.
- Nunca restaurar sobre desarrollo ni añadir `--clean`, `--create`, superusuario o bypass de guardias. Ante estado parcial, registrar la etapa y acordar recuperación antes de operar.

## Archivos privados y logs
- `src/shared/private-files.ts`: servicio interno sin rutas HTTP; root absoluto con marcador propio/ACL, identificadores UUID por propietario, escritura exclusiva, límite5MiB y allowlist PNG/JPEG/PDF con firma básica. Rechaza traversal, junction/symlink y hardlinks en lectura.
- `ownerId` debe venir de sesión autenticada, no del cuerpo cliente. Aún no se activa subida/OCR ni descarga. La firma básica **no** sustituye decodificación/antivirus; archivos siguen siendo datos no confiables. No garantiza defensa frente a un proceso malicioso con el mismo usuario Windows.
- Root de runtime: `backend/storage/private-files`, fuera de HTTP e ignorado; se crea al arrancar con TLS/configuración válidos. Pruebas usan carpetas sintéticas propias.
- Reapertura de root Windows: se verifica ACL existente, no se reaplica Set-Acl al árbol ya protegido. Un primer test falló con `SeSecurityPrivilege`; corregido sin elevar privilegios ni quitar restricciones.
- `operational-log.ts`: JSON a stdout con allowlist de eventos, fecha/run_id, request_id generado por servidor y status HTTP. Sin URL/query/IP/usuario/cuerpo/token/SQL/stack; sin rotación ni recolección externa activadas.
- `runtime.ts` permite cierre cooperativo idempotente. CLI maneja SIGINT/SIGTERM/fatal con deadline10s; en Windows `Stop-Process` es terminación forzada y no prueba ejecución del handler de señal.
- [Ensayo final de ciclo de vida](../test-results/phase-04-runtime-lifecycle-0df31d31-aabb-4135-8d55-cb7440ac25b4.json): HTTPS real con BD desarrollo forzada read-only, CA no confiable rechazada, cierre concurrente una vez, puerto cerrado/rechazo de nueva conexión y error CLI sin secretos. Fallo bind real usa doble de BD explícito para comprobar su cierre.
- Un primer intento del verificador tuvo error de sintaxis de regex antes de abrir sockets; corregido. Regresión final **47/47**, lint/typecheck/build correctos. No simular revisión independiente.

## Límites de aceptación
HTTPS físico conserva [revisión manual Android](../test-results/phase-04-android-https-review-0323dd94-0bc9-4dd2-8a6f-82df6711fe7f.json), no Capacitor. CI preparado pero sin ejecutar remotamente; commit/remoto/PR requieren permisos. No rendimiento p95 medido ni seguridad integral. Cierre de fase4 APROBADO por propietario DEC-021, no revisión independiente ni aceptación de futuros flujos auth/CRUD.
