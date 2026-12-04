# Fase 6 — Teclado, errores y vistas privadas

Estado: EN_REVISION. Autorización del propietario: «hazlo» para completar pruebas locales antes de cerrar fase6. Roles Mobile/UX/QA/Seguridad secuenciales, sin revisión independiente.

## Ensayo completado
Informe: `phase-06-mobile-lifecycle-e0bef799-f003-4c58-9cfa-157811a0ae3d.json`, 15 comprobaciones correctas. Capturas en `phase-06-lifecycle-visual-e0bef799-f003-4c58-9cfa-157811a0ae3d/`.

- Teclado real abierto por toque en email, presencia IME comprobada nativamente; campos vacíos antes de capturar.
- Error por una contraseña deliberadamente incorrecta de cuenta sintética, sin revelar contraseña y sin acceso falso.
- Inicio y Perfil con información exclusivamente sintética, cinco destinos de navegación visibles. El dashboard financiero se mantiene expresamente pendiente, no se presentan saldos inventados.
- Desconexión real con vista privada oculta y mensaje/reintento, seguida de recuperación y revocación→acceso.
- Capturas leídas y contrastadas con identidad oficial; no se afirma inspección de todas las combinaciones de teclado, pantalla o error.

## Fallos preservados
- `phase-06-mobile-lifecycle-1b95a4e3-997c-40d7-b04c-b3cef7bdfe2e.json`: captura de Inicio rechazada por guardia de seguridad de campos/transición; no se retiró la guardia. Se añadió espera acotada por el mismo predicado antes de capturar.
- Los informes previos de DEC034 se conservan por separado; no inferir causa por similitud de síntomas.

## Hallazgos y correcciones posteriores
- VIS-006-02: logo blanco sobre cabecera verde perdía barras/curva blancas porque la hoja usaba currentColor; se fija hoja verde#166534 (trazos blancos conservados).
- VIS-006-03: estilo fijo LIGHT adecuado para acceso claro deja iconos oscuros sobre cabecera verde privada. Añadido adaptador SystemBars serializado por ruta y ocultación: DARK en `/app` visible, LIGHT en vistas públicas y cobertura clara. Sin ajustes globales ni dependencias nuevas.
- Estas correcciones pasan 39/39 pruebas locales, lint/typecheck, build/sync531.68kB y Gradle verify. Verificación física de apariencia pública/privada reforzada en el siguiente ensayo; no declarar cerrados los hallazgos antes de su resultado.

## Expiración: distinciones necesarias
`backend/src/auth/tokens.ts` fija acceso15min, refresh7d y sesión absoluta30d. No son equivalentes a revocación ni a expiración de recuperación.

Ensayo adicional iniciado con `verify-mobile-lifecycle.mjs --confirm-isolated-real-access-expiry`: espera real16min en teléfono antes de retorno y exige refresh exitoso observado en API tras login. No cambia reloj/TTL/SQL. Solo ventana de la app mantiene pantalla encendida durante espera y retira flag en finally. Timeout total20min.

Eso acreditará **caducidad del acceso y renovación**, no espera real de7/30d. Estos plazos largos mantienen pruebas de lógica con reloj inyectado, no evidencia de transcurso real en teléfono.

Proceso de ensayo: shell `sh_22fc953b7001Kk0e4HDtQBv06b`, pendiente de notificación. No duplicar ni consultar repetidamente la salida. API temporal y reverse propios se cierran al finalizar; no afirmar que estén cerrados durante ejecución.

## Límites de cierre
App Links automáticos siguen pendientes de dominio autorizado; no se publican ni se omiten sin decisión humana. Fase6 EN_PROGRESO, sin aprobación ni fase7. Cuenta habitual y contraseña intactas; usuarios sintéticos conservados y sesiones del ensayo revocadas al final.

## Resultado definitivo del ensayo coordinado — DEC-038
- `phase-06-mobile-lifecycle-63310b97-dd39-4e3d-a344-0d18532e39b4.json`: **20 comprobaciones correctas**, EN_REVISION. Usuario confirma «listo» tras desbloquear y abrir FinControl cuando el notificador indicó READY_FOR_HUMAN.
- Transcurso real1058870ms (17min38.870s), un refresh exitoso observado después de vencer el TTL de acceso. Formulario y retorno Android, HTTPS y PostgreSQL reales; no reloj simulado ni reducción de TTL.
- Pasan también perfil borrado al fondo, error/ocultación al desconectar, reintento al reconectar y sesión revocada→acceso. Cero diagnósticos/fallos de instrumentación.
- Cinco capturas nuevas en `phase-06-lifecycle-visual-63310b97-dd39-4e3d-a344-0d18532e39b4/`. El test mantiene aserciones de contraste nativo por pantalla y guardas de ausencia de contraseñas/contenido exclusivamente sintético.
- Sesiones sintéticas revocadas204, fixture temporal retirada, reverse propio eliminado, servicios cerrados. Inspección posterior confirma sin mapping ni listener3443. Cuenta habitual intacta.
- Se acredita caducidad **del acceso y su renovación**, NO transcurso de refresh7d/sesión30d. Fallos de intentos anteriores conservados.
- Este ensayo ya terminó: referencias siguientes a procesos activos o resultado pendiente son historial. No repetir por inercia. App Links/dominio y aceptación humana final siguen pendientes; no iniciar fase7 ni autoaprobarfase6.

## Seguimiento de la primera espera larga y control corto
- Espera larga inicial: `phase-06-mobile-lifecycle-03c51cc2-9c7f-478a-99c9-fcdbbdd614a2.json`, BLOQUEADA tras signed-in; `RETURN_NOT_REVALIDATED`. No prueba caducidad/renovación exitosa. Servicios/reverse/fixture cerrados y sesiones sintéticas revocadas204.
- Diagnóstico del ejecutor: quitaba KEEP_SCREEN_ON antes de HOME tras16min sin interacción. Eso puede disparar timeout de pantalla ya vencido; no se certifica como causa exclusiva sin reensayo. Se añade toque inocuo en cabecera sintética antes de retirar el flag; no desbloquea keyguard ni cambia ajustes.
- Además, el acceso del operador caduca también a15min: ahora se inicia nueva sesión únicamente del usuario sintético antes de revocar. Es un defecto demostrable del ejecutor, distinto de la primera aserción de retorno.
- Se añaden estados de diagnóstico genéricos al fallo de retorno (documento oculto/cargando/error/cobertura), y se registran tiempo transcurrido, refresh exitosos y estado awake/unlocked al cierre incluso si falla. No tokens ni datos privados.
- Control corto separado (`--confirm-isolated-screen-return-control`): **16checksPASS**, informe `phase-06-mobile-lifecycle-869b9f2e-dc63-4874-8717-f1a5d1dd89dd.json`. Usa2segundos, expresamente NO acredita TTL. Fallo previo244347b6 en toque de prueba fuera de zona segura preservado; se corrigió coordenada de cabecera, control final correcto.
- TestAPK recompilado32s e instalado-r, sin cambios productivos de app/API en este diagnóstico.
- Reensayo largo iniciado en shell `sh_22fdfecbd001NzE3iTT2ZHq4qN`, PID17168, espera16min reales/timeout20min. Sustituye el proceso anterior ya terminado; no duplicar ni sondear. API/reverse activos temporalmente durante ensayo; esperar notificación antes de declarar resultado.

## DEC-038 — Sustituir automatismo fallido por retorno humano
El reensayo2d8d75c9 terminó bloqueado: dispositivo awake pero no desbloqueado, refresh0, cleanup propio204. No es prueba de fallo productivo ni caducidad validada.

Se autoriza variante coordinada: usuario sintético inicia sesión y app queda en HOME; tras16min el notificador pide al propietario desbloquear y abrir FinControl. Confirmación humana explícita activa señal privada; instrumentación verifica retorno/refresh y resto del recorrido sin automatizar keyguard. Sin reloj/TTL alterados ni mantener pantalla encendida.

Ensayo63310b97 iniciado en WAITING_TTL, resultado pendiente. Archivos de coordinación solo contienen UUID, estados y plazos; no credenciales. Sesión API temporal y mapping3443 se mantienen durante espera acotada y se cierran al finalizar.

### Resultado del reensayo largo — BLOQUEADA
- Informe `phase-06-mobile-lifecycle-2d8d75c9-ee0a-4e67-8931-d6eb7fad676f.json`:7checks, espera completada,1110s aproximados desde login, cero refresh exitosos observados. Teléfono despierto pero **bloqueado** al cierre (`phone_unlocked_at_end=false`); falla antes de completar interacción de retorno.
- Es evidencia de bloqueo del ensayo por estado del teléfono, no de renovación exitosa ni prueba suficiente de defecto del cliente/API. No extrapolar resultado al origen del primer fallo sin evidencia.
- Cleanup sintético204, reverse retirado, fixture eliminada, servicios cerrados. Proceso terminado; no repetir automáticamente otra espera idéntica.
- Próximo ensayo debe coordinar desbloqueo humano al concluir el TTL real, sin pedir PIN ni deshabilitar keyguard o ajustes globales. Resultado de expiración sigue pendiente; solicitar coordinación antes de reservar otros16min.
