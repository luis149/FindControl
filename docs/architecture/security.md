# Autenticación y seguridad — diseño fase 2

Estado: diseño APROBADO por propietario al cerrar fase 2 (DEC-010), no implementación ni certificación. Políticas de [fase 1](../requirements/policy-proposals.md) aprobadas en DEC-006.

Seguimiento vigente: fase4 APROBADA e inicio5 DEC-021. [Entrega3 fase5](../phases/phase-05.md), DEC-024: Argon2id/tokens/repositorio/auth/perfil/cuotas y recuperación local opt-in implementados;80/80 y PostgreSQL+SMTP TLS real/Fastifyinject. SocketHTTPS+SMTP separado con BDdoble; authAndroid/AppLinks pendientes. Recoverydisabled por defecto, `.test`, memoria acotada/nodurable,202 no garantiza entrega. Cuotas HMAC locales, no distribuidas. [Evidencia, fallos y límites](../database/phase-05-local-recovery.md); el diseño siguiente no certifica funciones pendientes.

Actualización DEC-026: fase5 EN_REVISION,94/94locales y [OpenAPI](openapi.md) con serialización allowlist de respuestas, códigos/privacidad preservados. Login/reauth contabilizan contraseña semánticamente inválida en cuota de identificador antes de validar longitud, sin hash costoso de entradas inválidas. [Revisión técnica](phase-05-review.md), sin nuevos ensayos BD/SMTP ni revisión visualbackend; Android/almacenamiento del cliente en fase6. No se afirma auditoría independiente ni seguridad integral.

## Sesiones opacas, no JWT
- Token de acceso y refresh independientes: 32 bytes de CSPRNG, base64url; servidor guarda solo SHA-256, no token recuperable. Al ser aleatorios de alta entropía, no necesitan el hash costoso usado para contraseñas.
- Acceso 15 min, refresh 7 días desde emisión y sesión absoluta 30 días desde login; cada expiración efectiva es el mínimo con la absoluta. Siempre comprobar sesión no revocada y usuario activo al autenticar acceso.
- Refresh se recibe en cuerpo de petición HTTPS, nunca query string/cookie de navegador compartida. Cliente guarda refresh en almacenamiento respaldado por Keystore; acceso en memoria. Navegador de desarrollo no es prueba de almacenamiento Android.
- Refresh bajo bloqueo de usuario/sesión y fila de token. Primera rotación marca used_at y emite nueva pareja; reutilización de token usado revoca la familia y todos sus accesos. Mantener hashes de generaciones anteriores hasta expirar la sesión para detectar reutilización.
- Cliente serializa refresh; dos renovaciones concurrentes no obtienen ambas éxito. Respuesta perdida puede exigir login de nuevo por detección de reutilización; nunca relajar defensa silenciosamente.
- Logout de sesión y logout-all revocan inmediatamente; no esperar vencimiento de JWT. Limpiar almacenamiento móvil privado y cancelar peticiones en vuelo.

## Contraseñas, recuperación y enumeración
- Selección Argon2id: punto de partida técnico 64 MiB, 3 iteraciones, paralelismo 1, salt aleatorio >=16 bytes, salida >=32 bytes. Medir hardware en fase 5 sin debilitar mínimos de seguridad; rehash oportunista al actualizar política.
- Propuesta técnica de contraseña para revisión de fase 2: 15–128 puntos de código Unicode, sin truncar/recortar/normalizar silenciosamente; sin reglas arbitrarias de símbolos ni caducidad periódica. Contar caracteres y limitar bytes antes del hash; no guardar ni registrar contraseña. Al implementar fase 5 revisar guía de seguridad vigente y probar límites con Unicode.
- Login inválido/cuenta desconocida: mismo 401, mensaje genérico y trabajo de hash comparable con hash ficticio fijo. Rate limiting por identificador normalizado representado por HMAC en contadores, además de IP; no registrar correo como clave de log.
- Registro de correo existente devuelve respuesta genérica 202, igual que registro aceptado; no emite sesión en registro para no distinguir duplicado por respuesta. Usuario ingresa por login después de registrarse. No se envía correo externo.
- Recuperación responde 202 uniforme para correo existente/desconocido y para cuota por identificador excedida; límite de IP puede devolver 429 sin revelar existencia. Tiempo de respuesta no depende de entrega síncrona de SMTP.
- Token de recuperación de 32 bytes, hash único; 15 min, una solicitud vigente por usuario, nueva solicitud invalida anterior bajo bloqueo. Consumir token/cambiar hash/revocar todas sesiones en una transacción.
- SMTP de pruebas real: smtp-server en 127.0.0.1, memoria con límites, sin relay, sin salida a internet; nodemailer al mismo loopback. Captura solo cuentas `.test`, nunca imprimir enlaces/tokens en logs.
- Enlace Android a origen HTTPS configurado y ruta `/reset-password`, sin redirecciones arbitrarias; preferir secreto en fragmento que app entrega en POST. App Links/assetlinks y certificado quedan por implementar y probar en fases 4/5/6.
- Reautenticación: contraseña válida actualiza `sessions.reauthenticated_at`, válido 5 min para DELETE /me. No sirve un timestamp enviado por cliente.

## Privacidad y borrado
1. Bajo bloqueo de usuario, comprobar reautenticación y confirmar solicitud. Marcar deletion_pending, revocar sesiones y guardar deletion_job en una transacción; 202 solo cuando es durable.
2. Trabajador procesa jobs al arrancar y periódicamente, con leases/SELECT FOR UPDATE SKIP LOCKED a diseñar en fase 12; borrar activos/archivos <=24 h con computadora disponible, no prometer finalización si está apagada.
3. Antes de finalizar, guardar supresión duradera en registro independiente de las copias de aplicación; después eliminar datos activos y marcar trabajo terminado. Reintentos idempotentes; fallo mantiene acceso bloqueado.
4. Registro independiente previsto en base operativa `fincontrol_privacy` distinta, fuera de backups de aplicación, con usuario de mantenimiento limitado, UUID de usuario eliminado y fechas, sin email/finanzas. Creación/esquema/custodia y cifrado requieren tarea autorizada fase 12; no se crea ahora.
5. Retener supresión 31 días desde finalización, copias <=30 días desde creación. Conservar registro y comprobar antigüedad de copias antes de restaurar; si registro no está íntegro/disponible, restauración no se habilita para usuarios.
6. Restaurar solo aislado, invalidar todas las sesiones, reaplicar supresiones y verificar archivos/cachés antes de servir. Borrar copias vencidas al reiniciar; auditar plazos/incidencias sin finanzas.
7. Exportación JSON completa desde snapshot REPEATABLE READ de datos propios, directamente autenticada, no tabla de secretos ni enlace público. Adjuntos privados requieren manifiesto cuando exista OCR; no activar esa exportación incompleta.

La base operativa adicional usa el mismo PostgreSQL local; no es otro motor ni backend. Riesgo de pérdida simultánea de equipo/registro: no prometer restauración conforme sin copia independiente del registro custodiada y probada. Revisión legal previa a publicación permanece pendiente.

## Autorización y rol SQL
- Cada repositorio recibe identidad autenticada, no user_id del JSON; WHERE id=$1 AND user_id=$2. Recurso inexistente o ajeno responde el mismo 404.
- Categorías visibles: global o propia. Mutación: solo propia. FKs compuestas refuerzan propiedad y tipo pero no reemplazan WHERE en lecturas.
- RLS no adoptado en núcleo inicial. No probar usuarios A/B conectándose como superusuario: pruebas de seguridad reales son llamadas API A/B/anónimo usando rol SQL limitado.
- Migrador: dueño del esquema, sin SUPERUSER/CREATEDB/CREATEROLE/BYPASSRLS. Ejecución: CONNECT+USAGE+CRUD tablas necesarias, sin DDL ni permiso de cambiar owner; no otorgar acceso a supresiones.
- Grants explícitos ensayados mediante ACL efectivas en catálogos dentro de transacción aislada; login real de rol limitado y ausencia de CREATE/TEMP/DDL comprobados. CRUD real con esquema confirmado y pruebas de globales/API quedan para fase 4/7. Revocar creación pública y comprobar search_path; funciones sin SECURITY DEFINER, objetos calificados. Ver límites en [revisión](phase-02-review.md).
- API timeouts, payloads, rate limits y OCR/IA límites siguen exactamente políticas aprobadas; limitador en proceso solo soporta una instancia local y no sustituye almacenamiento durable de sesiones.

## Matriz mínima de pruebas reales
| Área | Usuario A | Usuario B / IDs ajenos | Anónimo | Casos |
|---|---|---|---|---|
| Perfil/preferencias/exportación | Solo propios | 404 o ruta /me sin identidad arbitraria | 401 | CP009, CP034, CP039, CP050 |
| Categorías | Globales lectura + propias CRUD | No leer/mutar privadas ajenas | 401 | CP017–CP020, CP034 |
| Movimientos/presupuestos/metas/entradas | CRUD propio y cálculos exactos | 404, FK ajena rechazada, sin efectos parciales | 401 | CP010–CP034 |
| Sesiones/recuperación | Rotación/expiración/revocación | No revocar o enumerar sesión ajena | Solo auth pública limitada | CP001–CP008, CP070 |
| Notificaciones | Solo propias | No marcar leído/resolver ajena | 401 | CP028, CP029, CP034 |
| Archivos y ampliaciones | Solo propios al implementarse | Sin URL pública ni FK ajena | Denegado | CP040–CP061, CP071 |

Inspeccionar APK/almacenamiento/TLS, errores/logs y pool con fallos, reintentos y concurrencia. QA SQL preparado en esta fase cubre restricciones, NO certifica esta matriz API todavía inexistente.
