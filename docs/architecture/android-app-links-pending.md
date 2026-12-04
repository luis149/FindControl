# Enlaces automáticos Android — pendiente explícito

- Estado: PENDIENTE (aplazamiento autorizado; no implementado ni OMITIDA).
- Decisión: DEC-039, propietario «prefiero aplazarlos».
- Responsable de retomarlo: rol Mobile/Arquitectura; dominio, publicación y activación requieren autorización del propietario.
- Fase 6 puede presentarse a revisión con esta excepción explícita. El aplazamiento no aprueba por sí solo la fase ni autoriza comenzar fase7.
- Actualización DEC-040: el propietario posteriormente responde «si» a la aprobación explícita de cierre6 con esta excepción e inicio7. Fase6 APROBADA y fase7 EN_PROGRESO; el pendiente AppLinks permanece sin implementar.

## Comportamiento conservado
Ingreso manual del enlace en la pantalla de recuperación. Se exige HTTPS/origen API/ruta/fragmento/token válidos; no se aceptan enlaces de orígenes arbitrarios. No es App Link verificado ni manejador automático de intents.

La recuperación continúa desactivada por defecto; solo se ha probado con SMTP TLS local y cuentas ficticias. Aplazar App Links no autoriza correo externo, hosting, gastos ni cambios a la cuenta habitual.

## Condición para retomar
Cuando el propietario disponga y autorice un dominio HTTPS controlado y la estrategia de firma Android, preparar:

1. URL de recuperación y alcance de rutas aprobados.
2. `/.well-known/assetlinks.json` con identificador de paquete y huella SHA-256 del certificado de firma correspondiente, sin claves privadas.
3. Intent filters limitados y verificación Android del dominio.
4. Manejo seguro del enlace con app abierta y cerrada, validación estricta, limpieza del token y sin ejecución financiera.
5. Pruebas físicas de enlace válido, inválido, vencido, reutilizado, dominio ajeno y errores de red; conservar alternativa manual.

Antes de ofrecer recuperación externa como entrega completa, revisar este pendiente con el propietario. No hay fecha de implementación acordada; no trasladarlo silenciosamente a otra fase ni sustituirlo por un esquema personalizado.

## Evidencia previa conservada
Recuperación manual física: `docs/test-results/phase-06-mobile-reset-150dc9b5-6a38-4c25-8be8-a8c7ee8644ee.json` (13 comprobaciones correctas). No acredita apertura automática.
