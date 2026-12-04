# Revisión técnica de fase 5 — entrega para aprobación

- Fecha:2026-11-30. Estado:APROBADA por propietario «Si aprobada», DEC-027. Se conservan evidencia y límites de entrega; referencias posteriores a aprobación pendiente son historial previo. Inicio6 autorizado aparte.
- Autorizaciones:DEC-021 inicio, DEC-022 Argon2, DEC-023 auth/test, DEC-024 SMTP/reset y recuperación específica del ensayo fallido, DEC-026 finalización técnica/OpenAPI y corrección del formato de revisión.
- Responsable: agente principal en roles Backend/Seguridad/QA/Director secuenciales. **No revisión independiente ni seguridad certificada.**
- No se solicita otra demostración del backend: el propietario reservó pruebas visuales para el aplicativo móvil. «Está bien todo, pero no era lo que quería» no se registra como aprobación de fase5.

## Criterios de esta fase y evidencia
| Criterio DERKAS fase5 | Entrega comprobada | Evidencia / límite |
|---|---|---|
| Registro | Alta usuario/perfil/preferencias atómica; normalización, duplicado202 uniforme, sin login automático | Ensayo PostgreSQL real DEC-023/024 y pruebasHTTP locales; no verificación de correo real |
| Login y hash | Argon2id64MiB/t3/p1, Unicode15–128/512bytes, cola singleton, hash ficticio para desconocidos; revalida hash bajo lock antes de sesión | Cripto nativa real, integración rolapp, errores401; sin benchmark concluyente de indistinguibilidad temporal |
| Sesiones/expiración | Access15min, refresh7d, absoluto30d; estado activo/revocación consultados en BD | SQLreal con acceso/refresh/absoluta vencidos y barrera anónima |
| Rotación/reutilización | Lock usuario→sesión→token; generación usada revoca familia confirmando antes401 | Concurrencia real200/401, todos los accesos de familia denegados |
| Cierre | Logout/logout-all y revocación propia por ID | SQLreal y aislamiento A/B; limpieza del almacenamiento móvil queda fase6 |
| Recuperación | SMTP TLS local real, hashSHA256/15min/invalidaciónprevios, consumo+hashnuevo+revocación total en una TX | Ensayo reset13checks:204/422concurrente/caducidad/loginviejo-no-nuevo-sí/AnoB; no correo externo |
| Perfil/middleware | GET/PATCHme propio, USD/zona IANA, campos extra/user_id rechazados, timestamp reauth servidor | A/B/anónimo con rolapp real y pruebas locales; preferencias/borrado/exportación en sus fases |
| Cuotas/validación/errores | IP+identificadorHMAC local acotado, no enumeración por cuerpo, errores uniformes, logs sin PII | Regresiones locales y SQLreal; cuota ahora incluye contraseñas cortas/invalidUnicode; sin limitador distribuido |
| Contrato ejecutable | OpenAPI3.1 generado de14operaciones/13rutas, entradas/salidas compartidas y allowlist de respuestas | [OpenAPI y regeneración](openapi.md); comprobación de deriva en suite |

## Evidencias primarias
- [Fundación criptográfica](../test-results/phase-05-foundation.json), [microensayo](../test-results/phase-05-argon2-baseline.json): no p95 de API.
- [Auth con PostgreSQL real](../test-results/phase-05-auth-database-4c289ae8-31a1-475d-8a19-c0634f087b3c.json).
- [Reset con PostgreSQL+SMTP TLS reales](../test-results/phase-05-reset-database-f66eb6cc-0be8-4d3a-a23f-6c8d1e2e6006.json): Fastifyinject, no socketHTTPS+BD en la misma ejecución.
- [HTTPS+SMTP TLS reales](../test-results/phase-05-local-recovery-c69f6bb2-979f-4796-9587-5b8b780f2060.json): BDdoble explícita, CA/nombre/relay/tamaño/capacidad negativos, puertos cerrados.
- [Incidencias y recuperación de ensayos](../database/phase-05-local-recovery.md): informes fallidos preservados, limpieza específica solo tras aprobación; permisos consumados, no repetir por inercia.
- [Entrega final y comandos](../test-results/phase-05-technical-delivery.json). Última suite94/94+build/lint/typecheck, OpenAPI reproducible. Sin nueva BD/SMTP/HTTPS ni test visual de navegador en esta entrega; los cambios finales (schemas/respuestas/cuota) tienen regresión local, no nuevo ensayo persistente.

## Traspaso trazable, no aceptación falsa de requisitos completos
- Fase6: cliente Ionic/Angular/Capacitor, pantallas reales, sesión en memoria/Keystore, refresh serializado, limpieza en logout, recuperación visual y navegación/AppLinks Android; teléfono físico y TLS válido. No se ha iniciado ni autorizado por completar fase5.
- Fases8/12: preferencias y eliminación/exportación conforme contrato, incluidas tareas durables/reauth/borrado/backups. No publicadas prematuramente.
- Fases12/13: auditoría integral/privacidad, rendimiento/accesibilidad/UAT, regresión completa. No afirmar CP completos si incluyen E2E aún sin app.
- Proveedor real de correo/hosting/costes requieren autorización aparte. El entorno de recuperación actual es exclusivamente local de pruebas, desactivado por defecto.
- Rehash oportunista: política actual única conocida; no hay una política vieja compatible que migrar. Diseñar soporte/pruebas al versionar parámetros; no debilitar hash para compatibilidad ficticia.

## Revisión y riesgos remanentes
- Contratos públicos preservados; no DDL/dependencias/env/certificados/CA/credenciales nuevos ni servicios activos. Test conserva el estado vacío acreditado al finalizar DEC-024 (no se reconectó ahora).
- Limitadores/cola SMTP locales no distribuidos ni durables; disponibilidad exige computadora/BD/API encendidos. La cola acepta solicitudes, no promete entrega tras reinicio.
- CI preparado pero sin ejecución remota; Git permanece sin commits/remoto, sin copia GitHub.
- Fase5 APROBADA por «Si aprobada», DEC-027; fase6 iniciada por orden separada «Comienza la fase 6». No implica revisión independiente, certificación integral ni permisos de operaciones ajenas.
- Commit propuesto `feat(auth): complete API schemas and phase05 technical delivery`, NO realizado. Sin push/PR/merge/despliegue.
