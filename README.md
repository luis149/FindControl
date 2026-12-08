# FinControl

Aplicación Android de control financiero personal, con API Node.js y PostgreSQL local.

## Estado de esta entrega — 2026-12-08

- Interfaz oscura violeta, marca F y asistente **MichiConsulta** integrados.
- Adaptadores Gemini para asistente y OCR, consentimiento y cuotas persistentes
  independientes; **desactivados por defecto**. Habilitarlos requiere autorización.
- La lectura de facturas entrega candidatos editables y un borrador **NO GUARDADO**:
  no registra movimientos automáticamente. La extracción móvil sin campos
  reconocibles sigue pendiente; no se garantiza precisión ni lectura manuscrita.
- API temporal cerrada; para usar la app se necesitan API, PostgreSQL local
  y conexión HTTPS configurados. No hay alojamiento permanente ni modo offline.
- Validación de esta entrega: **313 pruebas backend y 208 frontend**, lint,
  typecheck, build y contrato OpenAPI reproducible. No equivale a auditoría
  completa de seguridad, aceptación de fases pendientes ni publicación en Play Store.

Consultar [estado vigente](docs/STATUS.md), [handoff](docs/HANDOFF.md) y
[revisión de publicación](docs/test-results/github-update-dec137.md).
Las entradas DEC anteriores de este README se conservan como historial.

## Descargar y configurar sin compartir credenciales

Consultar **[la guía para una copia limpia](docs/CLONE-SETUP.md)**: requisitos,
variables, bases/certificados propios, compilación y controles antes de Git.
Desde raíz: `node operations/init-env.mjs` prepara la configuración pública faltante;
`node operations/check-repository.mjs` revisa candidatos a publicar sin mostrar secretos.
El backend se configura después del aprovisionamiento autorizado, sin distribuir contraseñas.
Clonar no instala PostgreSQL/JDK/SDK ni crea bases. La instalación completa
en otra computadora sigue pendiente; no es despliegue de producción.

**Estado actual:** fases0–8 aprobadas, fase9 en progreso; CSV Android implementado/compilado,
Android físico y Excel pendientes. Las entradas DEC anteriores siguientes son historial.

**Estado vigente DEC-058:** fases0–8 aprobadas por propietario; fase9 en progreso. Primerincremento de resúmenes exactos/CSV seguro:200pruebasbackendPASS. [Plan y límites](docs/phases/phase-09.md). Dashboard/gráficos/reportes/descarga aún en desarrollo; canalAndroidbloqueado permanece prueba pendiente explícitamente aceptada, no se afirma comprobada.

**Avisos nativos2026-12-02DEC-056:** prueba real de permiso humano, entrega genérica y deduplicación **1/1PASS**; avisos ficticios retirados, cuenta intacta. [Evidencia/límites](docs/test-results/phase-08-native-alert-review.md). Falta integrar y validar el recorrido completo Angular/API real de estas pantallas antes de cerrar8.

**Revisión2026-12-02DEC-055:** actualizaciónAPK instalada sin borrar datos y pantallasPresupuestos/Metas/preferencias probadas en Androidaislado con API dobleRAM,1/1PASS;75pruebascliente y buildAndroidPASS. [Capturas/evidencia/límites](docs/test-results/phase-08-android-preview.md). Aún pendientes avisos nativos y recorridoHTTPSPG de estas pantallas; cuenta habitual intacta.

**Último incremento DEC-054:** pantallas reales de Presupuestos/Metas, preferencias y alertas de Perfil integradas en código; avisos locales Android solo por acción explícita/permiso.186pruebasbackend y71clientePASS, lint/typecheck/buildsync/AndroidverifyPASS(0errores17avisos). APKcompilado, sin instalar esta actualización; validaciónAndroidfísica pendiente (sin teléfono conectado), notificaciones no activadas. [Evidencia y pendientes](docs/test-results/phase-08-mobile-planning.md). Fase8 EN_PROGRESO/no9.

**Estado:** fases0–7 APROBADAS por propietario; [fase8 EN_PROGRESO](docs/phases/phase-08.md),DEC-051/053. App Android instalada con acceso/perfil, sesión segura, Movimientos/categorías/filtros y reintentos; evidencia real y límites en [fase7](docs/phases/phase-07.md). Fase8 incorpora cálculos exactos y14 operaciones API de presupuestos/metas/entradas/notificaciones: **183/183 pruebas backend PASS**, lint/typecheck/build/OpenAPI reproducible correctos. [EnsayoAPIinject/PostgreSQLreal10checksPASS](docs/database/phase-08-planning-validation.md), test vacío tras retirada propia; sin tocar desarrollo/cuenta habitual. Pantallas8, preferencias y entrega local de notificaciones pendientes. Frontend61pruebasprevias sin cambios. Demo cerrada, sin nuevos servicios; no modooffline ni publicación. Producto final: APK, no prototipo web.

## Arquitectura
Ionic + Angular standalone + TypeScript + Capacitor → API Node.js → PostgreSQL local.

Backend y base de datos se ejecutarán en la computadora de desarrollo, que deberá permanecer encendida para usar la app. El teléfono accede solo a la API; PostgreSQL no se expone a la red. No se utiliza Supabase.

## Dónde ver el avance
- [Entrega técnica fase5 y criterios para aprobación](docs/architecture/phase-05-review.md) · [OpenAPI generado](docs/architecture/openapi.json).
- [Estado general](docs/STATUS.md).
- [Fase 0: entorno](docs/phases/phase-00.md).
- [Fase 1: requisitos y backlog](docs/phases/phase-01.md).
- [Fase 2: arquitectura y datos](docs/phases/phase-02.md).
- [Fase 3: diseño y prototipo](docs/phases/phase-03.md).
- [Fase 4: API base](docs/phases/phase-04.md) · [comandos y configuración backend](backend/README.md).
- [Fase 5: autenticación en desarrollo](docs/phases/phase-05.md).
- [Fase 6: aplicación y sesión móvil](docs/phases/phase-06.md).
- [Fase 7: categorías y movimientos — aprobada](docs/phases/phase-07.md).
- [Fase 8: presupuestos, metas y alertas — en progreso](docs/phases/phase-08.md).
- [Abrir prototipo visual local](frontend/prototype/index.html) · [instrucciones y límites](frontend/README.md).
- [Revisión técnica de fase 2 y límites de la evidencia](docs/architecture/phase-02-review.md).
- [Arquitectura técnica y decisiones de herramientas](docs/architecture/overview.md).
- [Contrato REST v1](docs/architecture/api-contract.md).
- [Pruebas preparadas del diseño y SQL](backend/tests/README.md).
- [Historias de usuario y decisiones pendientes](docs/requirements/user-stories.md).
- [Políticas aprobadas de fase 1](docs/requirements/policy-proposals.md).
- [Backlog priorizado](docs/requirements/backlog.md).
- [Casos de uso](docs/requirements/use-cases.md).
- [Criterios de aceptación y pruebas previstas](docs/requirements/acceptance-cases.md).
- [Decisiones](docs/DECISIONS.md).
- [Requisitos](docs/requirements-status.md).
- [Continuación del trabajo](docs/HANDOFF.md).
- [Flujo Git](docs/GIT.md).
- [Preparación e instalaciones](docs/SETUP.md).

Para revisar el diseño, abre `frontend/prototype/index.html` en Edge/Chrome. No requiere instalar dependencias. Es una demostración sin guardado ni API, no la app final. Usa solo datos ficticios.

## Entorno inspeccionado
- Git 2.54.0.windows.1; rama actual `feature/f08-budgets-goals`, sin commits ni remoto.
- Node.js v22.23.5 y npm 10.9.9 detectados; versiones conjuntas Ionic/Angular/Capacitor se fijarán tras diseño.
- En el PowerShell actual, usar `npm.cmd` evita el bloqueo de `npm.ps1` sin modificar políticas.
- Java del PATH: 1.8.0_202 conservado; Temurin JDK 21.0.13.1+2 instalado de forma aislada para el proyecto. Ver rutas y uso en SETUP.
- PostgreSQL 18.7 activo, solo localhost; acceso pgAdmin confirmado por propietario. SDK/API 36 y ADB instalados; teléfono Android 15 autorizado. Sin API/app integrada ni build Android todavía.

No instalar herramientas ni cambiar configuración del sistema sin autorización. No guardar secretos, datos financieros reales ni credenciales en el repositorio.

## Documentación normativa
[DERKAS.md](DERKAS.md) define requisitos y fases; [AGENTS.md](AGENTS.md), el protocolo de trabajo.
