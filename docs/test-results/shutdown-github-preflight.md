# Cierre de servicios y preflight de GitHub — DEC-136

2026-12-08. Estado: cierre EN_REVISION; publicación PENDIENTE.
Agente principal DevOps/Seguridad/Director secuenciales, sin revisión independiente.

## Instrucción humana

«ya no actives, ya no voy a presentar, ya cierra el servidor y todo para subir
la app a github» cancela la preparación de presentación de1h/5chat/5OCR.
Esa sesión **no se implementó ni se arrancó**: solo hubo inspección antes de
la cancelación. No nuevos contadores, reservas o consultas.
Se cierra la API de FinControl y su enlaceUSB. No se infiere permiso para
detener servicios globales de Windows, borrar BD, hacer commit/push o publicar.

## Cierre real

- Sesión activa identificada: receipt-mobile-dec135/PID21032/puerto3443.
  Se solicitó cierre con su archivo `stop`, sin matar procesos ajenos.
- Log confirma `api_stopped`2026-12-08T20:49:25.002Z.
  active.json queda `stopped`. Puerto3443 comprobado sin listener.
- Se retiró únicamente el reverseADB `tcp:3443→tcp:3443` del teléfono
 148027057P015192 y se verificó ausente. No adbkillserver/remove-all.
- No presentaciónDEC136 creada ni activada. Sin Googlecalls del agente,
  sin rearmar registrosDEC128/129/131/135 ni modificar.env.
- PostgreSQL continúa en loopback5432; **no se detuvo el servicio del sistema**.
  No hace falta detenerlo para subir código. BD/datos/cuentas conservados.
- No nuevos APK/builds, serviciosHTTP, OCR o MichiConsulta activos desde agente.
  No se cerraron por fuerza aplicaciones del usuario como scrcpy o pgAdmin.

## GitHub: inspección preliminar, no certificación

- Rama `feature/f03-violet-design`, muchos cambios previos conservados.
- Remoto existente `origin`: https://github.com/luis149/FindControl.git.
  No se cambió URL, rama, historial, índice o archivos del usuario.
- `.gitignore` ya excluye.env privados, backend/storage, claves/certificados,
  firmasAndroid, bases/backups, node_modules, herramientaslocales, APK/AAB.
- Comprobados explícitamente ignorados:backend/.env,frontend/.env,
  contadorOCR, copiaAPKlocal y APK de entregaDEC133.
- Auditoría local de rutas/candidatos de commit:659archivos seguidos/
  940candidatos,0rutas sensibles detectadas por las reglas usadas.
- Escaneo de763textos:0coincidencias de patrones de clavesGoogle/GitHub/OpenAI,
  PEMprivado o campos no vacíos de las claves específicas enplantillas.
  Sin imprimir valores sospechosos ni leer.env privados.
- 177binarios/imágenes **no auditados visualmente**,0archivos>20MiB.
  No revisión completa de historial, credenciales de formatos desconocidos,
  privacidad de capturas/informes ni licencias. No afirmar «libre de secretos»
  o «seguridad certificada» por este escaneo limitado.

## Antes de publicar

1. Revisar cambios/diff y capturas/documentos para datos personales y rutas locales.
2. Confirmar visibilidad y rama objetivo del repositorio, alcance del commit.
3. Ejecutar controles pertinentes y preparar lista explícita de archivos;
   no `git add .`, no untrack/borrado/reset de trabajo previo.
4. Obtener permiso explícito para commit y push antes de ejecutarlos.

Sin commit/push/PR/merge, modificación.gitignore, GitHubRelease o publicación.
El backend apagado no borra el código ni los registros dePostgreSQL.
OCRsin campos reconocibles sigue pendiente, no se oculta para publicar.
