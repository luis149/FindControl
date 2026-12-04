# Revisiones visuales e imprimibles — FinControl

## Estado vigente — archivado por corrección del propietario (DEC-026)
El propietario indicó: «no era lo que queria, de ahora en adelante ya no vuelvas a hacer eso, solamente haremos las pruebas visuales cuando ya estemos haciendo el aplicativo movil».

**No preparar ni activar nuevas demostraciones/paneles/guías imprimibles para el backend.** Las revisiones visuales se reservan al aplicativo móvil. Este material se conserva como historial, no como puerta de aceptación ni tarea pendiente de activación. No ejecutar `review:auth`/`test:review:browser` por esta guía.

La fase5 continúa por revisión técnica y OpenAPI; ver [entrega vigente](../architecture/phase-05-review.md). No se borraron archivos ni se atribuyó revisión humana de la demostración.

## Historial — formato solicitado inicialmente en DEC-025, ya no vigente
Desde 2026-11-30, las pruebas que se pidan al propietario deben entregarse como **demostración visual + guía imprimible**, en español. Petición: «de ahora todo tipo de prueba que quieres que haga hazmelo en un formato fisico explicandome que es lo que hace o debe de hacer». Aclaración elegida: «Visual y guía imprimible».

Cada caso debe incluir:
1. Qué se está revisando y para qué sirve.
2. Qué hacer, con botones/pasos claros, no exigir interpretar código o JSON.
3. Qué debe ocurrir, incluido cuándo un rechazo es correcto.
4. Resultado observado, separado de la expectativa.
5. Valoración humana: No revisado / Correcto / Hay un fallo / No pude revisar.
6. Espacio para observaciones y forma de detener/terminar con seguridad.

Nunca premarcar una aprobación, atribuir observaciones al propietario, confundir una simulación con integración real ni iniciar otra fase por completar una hoja.

## Historial — paquete de fase5 preparado, no activar
- **[Guía PDF A4, lista para imprimir (7 páginas)](phase-05-guia-62f4d222-1f88-4048-952c-b851346d7372.pdf)**.
- **[Panel visual / guía sin conexión](../../backend/tests/manual-review/index.html)**: abre el archivo `backend/tests/manual-review/index.html` en Edge o Chrome mediante doble clic. Deben conservarse al lado `style.css`, `cases.js` y `panel.js`.
- [Vista previa del panel](phase-05-panel-62f4d222-1f88-4048-952c-b851346d7372.png).
- [Validación real de navegador y PDF](phase-05-review-browser-62f4d222-1f88-4048-952c-b851346d7372.json).

### Comportamiento histórico del material
Leer los 11 pasos y abrir/imprimir el PDF. La guía abierta como archivo indica **GUÍA SIN CONEXIÓN** y sus botones de operaciones están desactivados. No es un error: evita fingir que existe una sesión real activa.

Las marcas/notas del panel viven solo en esa pestaña; no se guardan al recargar/cerrar. Imprime o guarda como PDF antes de cerrar. Para papel, anota tu observación a mano. No se envían tus valoraciones a un servidor ni se convierten en una aprobación automática.

### Qué revisaremos cuando se active
| Paso | Acción guiada | Qué debe ocurrir |
|---|---|---|
| 1 | Crear A y B ficticios | Registros aceptados, sin login automático |
| 2 | Contraseña equivocada | Acceso rechazado, no hay sesión |
| 3 | Iniciar ambas sesiones | A muestra Persona A y B muestra Persona B |
| 4 | Consultar sin sesión | Rechazo, sin perfil privado |
| 5 | Cambiar nombre de A | Persona A revisada; B sigue Persona B |
| 6 | A intenta cerrar sesión de B | Rechazo; B conserva su acceso |
| 7 | Cerrar sesión de A | Acceso anterior ya no sirve |
| 8 | Solicitar recuperación | Mensaje recibido en SMTP local, sin correo a internet |
| 9 | Pedir enlace nuevo | Enlace anterior inválido, sin cambiar contraseña |
| 10 | Confirmar recuperación | Contraseña cambiada; sesión vieja de A revocada; B intacto |
| 11 | Reutilizar enlace y probar claves | Enlace usado/clave antigua rechazados; clave nueva válida |

Los tokens/contraseñas de ensayo se generan y mantienen en memoria del operador. El panel no los expone, ni pide datos reales ni los guarda en almacenamiento del navegador. El buzón no es Gmail; el enlace se usa internamente, no se muestra su secreto para copiarlo.

**Esto es una herramienta de QA, no las pantallas finales de la app Ionic/Android.** No revisa CRUD financiero, biometría, modo offline ni acredita todos los criterios de fase5.

## Historial — propuesta de activación cancelada por DEC-026
Los pasos siguientes documentan la preparación anterior, NO instrucciones vigentes ni permiso de ejecución.
La petición autorizó **preparar** la demostración; no se han ejecutado migraciones ni abierto API/SMTP nuevos en esta entrega. Antes de activar:
1. Solicitar permiso específico para preparar esquema/grants existentes en `fincontrol_test` vacía, crear A/B/sesiones/reset ficticios con COMMIT durante la revisión y retirar únicamente el ensayo propio al detener normalmente, con guardias. Ante fallo se conserva estado, sin reintentos/limpieza automáticos.
2. Acordar navegador/dispositivo y confianza HTTPS válida. La CA está documentada como instalada en Android; **no asumir confianza en Windows**. No instalar CA Windows ni abrir firewall/reverse sin autorización específica. Nunca pulsar «continuar de todos modos» ni usar flags que ignoren certificados.
3. Tras autorización, el operador puede ejecutar desde `backend/` `npm.cmd run review:auth`. Es un comando operativo con efectos SQL; no forma parte de npm test/CI. No ejecutarlo solo para leer esta guía.
4. El lanzador preparado escucha únicamente `https://127.0.0.1:3445/review/` y SMTP TLS efímero. Genera una URL de acceso privada con fragmento; no compartirla por chat, imprimirla ni copiarla a documentos.
5. Si se acuerda teléfono, autorizar/verificar solo el reverse3445 necesario y retirarlo al terminar. Si se acuerda PC, resolver confianza de CA de forma explícita/controlada antes de navegar. Abrir un archivo local o leer el PDF no requiere instalar certificados.
6. Cuando el navegador valide HTTPS y se abra la URL privada, pulsar «Conectar demostración autorizada». Este botón solo carga estado; las escrituras comienzan al pulsar cada caso. Tiempo recomendado del recorrido: menos de10min; las sesiones reales expiran, no se deshabilita esa protección.
7. Si hay error de red, no repetir la operación: podría haberse realizado aunque no se vea la respuesta. Si una comprobación no coincide, la herramienta bloquea los siguientes pasos; conservar el ensayo para revisión.
8. Imprimir/guardar tus notas, avisar al operador y cerrar controladamente el proceso propio. Cerrar la pestaña no detiene servicios. El lanzador intenta retirada propia SOLO al cierre normal autorizado y sin fallo técnico; verifica inventario, propietarios/filas/locks antes de borrar. El tiempo máximo25min cierra servicios y conserva la BD, no borra automáticamente.

## Validación de preparación
- `npm.cmd test`:85/85 con build, incluyendo5pruebas del conductor/panel con Argon2 real, repositorio y SMTP **dobles explícitos**. Verifica ruta aislada, origen/clave, orden, no repetición, fallo detenido y resultados sin secretos.
- `npm.cmd run lint` y `npm.cmd run typecheck`:correctos.
- `npm.cmd run test:review:browser`:10comprobaciones en Edge headless, archivo local; 320/390/1000px sin desborde, pasos pendientes, notas/valoraciones y medio print. PDF7p y captura revisados por el agente.
- Lanzador persistente `review:auth` preparado y revisado, **NO ejecutado ni validado aún con PostgreSQL real**. No afirmar revisión humana realizada, confianza Windows instalada o demostración activa.
- Sin nuevas dependencias/instalaciones/cambios de `.env`/CA/BD, staging/commit/push/PR ni inicio de fase6. La revisión del agente no es revisión independiente.
