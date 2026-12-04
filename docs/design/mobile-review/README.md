# Revisión del prototipo en teléfono físico

Estado: revisión manual declarada por propietario («Ya revise y esta todo bien»), cierre fase 3 APROBADO con «Si, cierra» (DEC-013). No es instalación ni prueba de una app Ionic/Android. Sin capturas recibidas ni verificación detallada de las filas pendientes.

## Archivo listo
`fincontrol-review.html` contiene diseño, scripts y logo del prototipo en un único archivo local. Solo datos ficticios. No usa API, red, almacenamiento, cámara, correo, IA ni permisos del teléfono. Su apertura local no prueba modo offline del producto.

Regenerar después de editar fuentes:
```powershell
node frontend/prototype/build-review.mjs
node --test frontend/prototype/design.test.mjs
node frontend/prototype/browser-check.mjs
```
Tiene CSP con hashes, sin `unsafe-inline`, `unsafe-eval` ni conexiones permitidas. La comprobación automatizada usa Edge en computadora, no certifica compatibilidad del visor Android.

## Pasos manuales
1. Copia **solo** `fincontrol-review.html` al teléfono, por USB y a una carpeta elegida por ti. No copies `.env`, scripts SQL privados ni credenciales.
2. Abre ese archivo local con un navegador que permita ejecutar HTML local. No hace falta APK, servidor ni cuenta.
3. Si el visor muestra código, una página vacía o bloquea scripts, informa navegador y mensaje: **no** deshabilites seguridad, aceptes certificados inválidos ni subas el archivo a un servicio externo. Acordaremos otro medio seguro.
4. Usa datos ficticios; cierra notificaciones/ventanas personales antes de tomar capturas. Comparte solo capturas del prototipo.

Durante la preparación no se detectaba teléfono; posteriormente `adb get-state` devolvió `device` y el propietario declaró haber revisado el prototipo. El agente no copió archivos ni capturó pantalla del dispositivo. Si se obtienen capturas después, dejar visible solo el prototipo y confirmar antes de capturar.

## Lista para completar con el propietario
| Evidencia | Pendiente |
|---|---|
| Modelo/versión Android y navegador (sin identificador ni cuenta) | PENDIENTE |
| Capturas Inicio, Movimientos, Presupuestos, Metas y Perfil | PENDIENTE |
| Capturas de formulario, categorías y preferencias/privacidad | PENDIENTE |
| Comparación con verde, hoja/barras, jerarquía y cinco tabs de referencia | PENDIENTE |
| Desplazamiento y texto legible sin recorte, vertical/horizontal | PENDIENTE |
| Escala de texto grande, teclado abierto sin ocultar campo/acción | PENDIENTE |
| Botones fáciles de pulsar, foco/lector TalkBack y errores asociados | PENDIENTE |
| Abrir/cancelar formularios, confirmar descarte, volver y reintentar | PENDIENTE |
| Botón atrás del navegador/Android y diferencias frente a Escape | PENDIENTE |
| Aceptación del propietario tras estas variantes finales | APROBADA: «Si, cierra» después de declarar revisión en teléfono (DEC-013) |

El prototipo ofrece Cancelar/Escape y confirmación de descarte. **No integra botón atrás nativo**: si el navegador sale del archivo se documentará esa diferencia, sin fingir comportamiento Capacitor. Áreas seguras y tamaños dp reales deben revisarse en la app fase 6/13 además de esta revisión de diseño.

El cierre humano DEC-013 no convierte las demás filas en controles ejecutados: capturas/comparación y accesibilidad detallada permanecen pendientes para fases 6/13. No volver a pedir el cierre ya aprobado ni pasar a fase 4 sin autorización separada.
