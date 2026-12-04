# DERKAS — Control Inteligente de Gastos Personales

**Versión:** 2.1 | **Estado:** arquitectura local autorizada; API base en desarrollo | **Nombre:** FinControl

**Seguimiento vigente DEC-063/064:** fase9 EN_PROGRESO. [Reportes PostgreSQLreal](docs/database/phase-09-reports-validation.md)12checksPASS/retiradaown/testvacío,227backendPASS. [Inicio y consultaReportes](docs/test-results/phase-09-mobile-reports.md) integrados en código,95frontend/lint/typecheck/buildPASS. GuardarCSVAndroid/aperturaCSVherramientareal/Android9 pendientes; por ordenhumana pruebasmóviles **al final al conectarUSBencasa**, sinADB/APK/installahora. Fases0–8 APROBADAS/noaprobación9. Entradas siguientes previas de sinSQL/UI son historia.

**Seguimiento DEC-062:** fase9 EN_PROGRESO, fases0–8 APROBADAS. Dashboard/resumen/CSV implementados en código con repositorio parametrizado/contratos/esquemas/OpenAPI43operaciones29paths;220backendPASS/lint/typecheck/buildPASS, pruebas nuevas con dobles. [Evidencia y límites](docs/test-results/phase-09-reports-api.md): sin SQLreal/UI9/herramientaCSV/Android9 ni aprobación9. Las entradas anteriores de fundamentos sin endpoints que siguen son historia.

**Seguimiento DEC-061:** propietario confirma los siete pasos del APK independiente de notificaciones; revisión manual APROBADA y pendiente humano de canal bloqueado cerrado en ese alcance. [Declaración y límites](docs/test-results/phase-08-notification-review-apk.md): sin captura/informe técnico del teléfono, no certifica configuración del paquete habitual. Fases0–8 APROBADAS y fase9 EN_PROGRESO se mantienen; las menciones siguientes a pendiente reflejan el historial previo.

**Seguimiento vigente DEC-0582026-12-02: fases0–8 APROBADAS; fase9 EN_PROGRESO.** Propietario «Si comienza» aprueba cierre8 con prueba del canal Android bloqueado PENDIENTE explícita y autoriza9. Ensayo conectado57AndroidHTTPSPG1/1PASS519.212s/limpieza propia verificada y revisiónhumana positiva, sin repetirlo. [Fase9](docs/phases/phase-09.md): primerincremento de totales/distribución monetaria exacta y serializaciónCSV segura,200/200backendPASS/lint/typecheck/build/OpenAPIcheckPASS; no endpoints/UI/descarga nuevos todavía ni aprobación9. El resto de entradas iniciales es historial, no sustituye este estado; no modifica requisitos ni arquitectura.

Última evidencia **DEC-0562026-12-02**: prueba de plugin/puente/NotificationManagerreales1/1PASS130.031s, permiso concedido por humano, aviso genérico/privado, dedupe y retirada de fixtures propios. [Límites](docs/test-results/phase-08-native-alert-review.md): no recorridoAngular→plugin/HTTPSPGUI+preferenciasreal ni canaldesactivado/revisiónhumana integral; fase8 EN_PROGRESO/noaprobación8/no9. PermisoAndroidhumano se conserva, sinADBgrant/revoke.

Última evidencia **DEC-0552026-12-02**: teléfono conectado y APKsactualizadossinborrar; revisiónUIAndroidaislada con API dobleRAM1/1PASS6.630s,75cliente/lint/typecheck/AndroidverifyPASS,capturascomparadas. [Límites](docs/test-results/phase-08-android-preview.md): noAPIreal/SQL/permisos ni avisosnativos aún; cuenta habitual intacta. Fase8 EN_PROGRESO/aprobaciónPENDIENTE/no9.

Última actualización **DEC-054**: integración en código de pantallas Presupuestos/Metas, GET/PATCHpreferencias, alertasPerfil y capacidad de avisos Android inmediatos por botones separados de permiso/entrega. Sin dependencias nuevas, datos externos ni trabajos en segundo plano.186backend/71clientePASS; Androidfísico/permisos/entrega real pendientes, sin teléfono detectado. [Evidencia y límites](docs/test-results/phase-08-mobile-planning.md). Fase8EN_PROGRESO/cierrePENDIENTE/no9; reemplaza menciones históricas siguientes aUI/preferencias sin implementar, no acredita su validaciónreal.

Actualización de seguimiento: **fases0–7 APROBADAS; fase8 EN_PROGRESO**,DEC-051/052. Propietario ordena «cierra el servidor para no seguir consumiendo tokens, cierra la fase 7 y comienza la 8». API/reverse de demo cerrados, datos conservados. [Fase7](docs/phases/phase-07.md): CRUD/categorías/filtros/idempotencia/saldo y pantallaMovimientos; ensayos financieros reales y revisiónvisual/TalkBack con límites documentados, sin certificaciónWCAGintegral ni MainActivity/Keystoreinflow por actividades aisladas. [Fase8](docs/phases/phase-08.md): cálculos exactos y14 operaciones API de presupuestos/metas/entradas/notificaciones con repositorioSQL e idempotencia compartida; **176/176backend/lint/typecheck/build/OpenAPIcheckPASS**,38operaciones/25paths. Pruebas nuevas con dobles: sin SQL real de8, nuevas pantallas ni entrega de notificacionesSO; preferencias pendientes. Frontend61previo sin cambios. Metas archivadas sin nuevas entradas hasta reactivar, elección humanaDEC052. AppLinks aplazadosDEC039; Node24 portable móvil/Node22backend, sin cambios globales. Cambio visual mencionado sin detalle queda pendiente, no descartado. Sin autorización9, commits/push, publicación, gastos ni ampliación implícita de alcance.

Actualización vigente **DEC-053** (sustituye el límite anterior «sin SQL real de8»): [ensayo aisladoAPIinject/PostgreSQLreal](docs/database/phase-08-planning-validation.md)10checksPASS,183/183locales/lint/typecheck/build/OpenAPIreproduciblePASS. Presupuestos/metas/umbrales/idempotencia/retirosconcurrentes/rollback probados, retirada propia/test vacío/conexiones cerradas; sinDEV/cuenta habitual/serviciosnuevos. Permiso de ensayo consumado, no repetir automáticamente. PreferenciasAPI/UI8/entregaSO/Android8 siguen pendientes; fase8 EN_PROGRESO/no9/sin aprobación8 ni commit/push.

## 1. Definición del proyecto
Aplicación móvil para registrar, comprender y planificar las finanzas personales. Centraliza ingresos, gastos, presupuestos y metas; incorpora lectura asistida de facturas y recomendaciones educativas mediante IA. Público inicial: personas mayores de edad que administran sus propios gastos, especialmente estudiantes y trabajadores en Ecuador.

**Objetivo general:** desarrollar una aplicación móvil segura y usable que facilite el control financiero personal.

**Objetivos específicos:** registrar movimientos, visualizar hábitos de consumo, controlar presupuestos, fomentar el ahorro y reducir la digitación manual mediante extracción de datos de comprobantes.

**Alcance MVP:** Android, cuentas individuales, USD, registro manual, categorías, presupuestos, metas, dashboard y exportación CSV. OCR, IA y push remoto son ampliaciones condicionadas a presupuesto, credenciales y aprobación. Fuera de alcance: transferencias bancarias, custodia de dinero, inversiones automáticas, conexión bancaria y asesoría financiera profesional. iOS queda para una versión posterior.

## 2. Stack y arquitectura aprobados
- Ionic + Angular standalone + TypeScript + Capacitor, Android físico como destino inicial. Node.js/npm para herramientas y backend; verificar versiones compatibles con SDK/JDK y fijar lockfiles.
- Backend/API Node.js con TypeScript y PostgreSQL instalado en la computadora de desarrollo, sin Supabase. Framework HTTP, driver y herramienta de migraciones se decidirán en fase 2 con justificación; no se presupone Express ni un ORM. Sin MySQL, Docker Desktop ni WSL. Migraciones SQL versionadas y bases separadas para desarrollo y pruebas; instalaciones y ejecución de migraciones requieren autorización de la tarea correspondiente.
- App → API Node.js → PostgreSQL local. La API autentica y autoriza cada operación, deriva la identidad de la sesión y usa consultas parametrizadas, restricciones SQL y transacciones atómicas. PostgreSQL escucha solo en loopback y no se expone al teléfono ni a internet. Credenciales de BD y claves de IA exclusivamente en backend, nunca en APK.
- Autenticación gestionada por el backend: contraseñas con hash adaptativo seguro, sesiones revocables, expiración, rotación de refresh tokens y recuperación de un solo uso. Almacenamiento móvil seguro respaldado por Android Keystore, no localStorage para tokens sensibles. Notificaciones locales primero; FCM remoto opcional. Git/GitHub, ESLint, pruebas y CI.
- Desarrollo en navegador con servidor Ionic ligero; pruebas nativas con teléfono USB/ADB, sin emulador obligatorio. Compilación Gradle con SDK/JDK compatible. Teléfono y computadora pueden compartir Wi-Fi confiable, con acceso únicamente al puerto de API autorizado; alternativa USB/ADB según entorno. HTTPS con certificado confiable también en pruebas móviles; no deshabilitar validación TLS ni habilitar tráfico inseguro global.
- Para usar la app en esta etapa, la computadora debe permanecer encendida, con backend y PostgreSQL activos y accesibles. El MVP necesita conexión con la API, no necesariamente internet para operaciones locales; correo, IA/OCR externos y otros proveedores sí pueden requerirlo. Alojamiento permanente futuro pendiente de aprobación, sin contratar ni desplegar ahora. No usar datos reales en pruebas.

```text
FinControl/
  DERKAS.md
  AGENTS.md
  README.md
  docs/design/fincontrol-referencia.png
  docs/phases/
  frontend/.env
  frontend/.env.example
  frontend/src/app/{core,shared,features}/
  frontend/android/
  backend/.env
  backend/.env.example
  backend/src/{auth,modules,shared}/
  backend/migrations/
  backend/tests/
  .github/workflows/
```
Crear carpetas cuando sean necesarias. Las dos carpetas principales de implementación serán `backend/` y `frontend/` (DEC-004); `frontend/` sustituye el nombre anterior `mobile/`, sin cambiar Ionic/Angular/Capacitor ni el destino Android. No contratar servicios sin aprobación.

## 3. Identidad visual aprobada
Referencia obligatoria: [primera imagen seleccionada](docs/design/fincontrol-referencia.png). No usar la segunda imagen ni sustituir el diseño sin aprobación. Nombre FinControl; lema «Tu dinero, en buenas manos». Logotipo de hoja verde con barras ascendentes blancas; recrear como SVG limpio, no recortar la captura como interfaz. La imagen es un prototipo, no una especificación pixel-perfect ni evidencia de implementación.

Tokens propuestos para reproducir la referencia: cabecera verde bosque #064E3B, primario #166534, ingreso #15803D, gasto #B91C1C, texto #0F172A, fondo #F8FAFC, superficie #FFFFFF. Categorías con acentos naranja, azul, violeta y amarillo. Tipografía sans serif del sistema, tarjetas redondeadas, sombras discretas, iconos consistentes, separación 8/16/24 px, objetivos táctiles de 48 dp, contraste WCAG AA. Ajustar tokens si hace falta para accesibilidad sin alterar identidad. Modo oscuro conserva jerarquía y colores semánticos.

### Pantallas y comportamiento
- Bienvenida/login/registro/recuperación: logo, formularios claros, errores y recuperación por correo; perfil con nombre y preferencias.
- Inicio: cabecera verde con logo, saludo y campana; tarjeta verde de saldo con botón de ocultar; tarjetas de ingresos y gastos del mes; gráfico circular de distribución por categoría con leyenda; tendencia mensual, últimas transacciones y acceso a metas. Actualizar desde datos reales, no cifras de la imagen.
- Movimientos: cabecera verde, búsqueda y filtros Todos/Ingresos/Gastos; agrupación por fecha, icono de categoría, descripción, importe con signo, hora; botón flotante +, formulario de monto/tipo/categoría/fecha/hora/descripción, editar y eliminar con confirmación. Fecha y hora del movimiento editables para registrar operaciones anteriores, distintas de la creación del registro. En MVP no hay selector de cuenta: saldo general de ingresos menos gastos; cuentas efectivo/banco/tarjeta y saldos iniciales se incorporan en fase 16A (DEC-005). Categorías iniciales: alimentación, transporte, educación, entretenimiento, salud, vivienda, compras, trabajo y otros; personalizables.
- Presupuestos: selector de mes, gasto total frente al límite, barra global, tarjetas de categorías con barras y porcentajes; alertas al 80% y 100%.
- Metas: ahorro total virtual, barra global, tarjetas con icono, nombre, aportes/objetivo, porcentaje y fecha objetivo; crear meta, aportar o retirar virtualmente.
- Perfil: datos personales, preferencias, privacidad, cuentas, deudas, calendario, reportes, tema y biometría. Asistente IA accesible desde Perfil y acceso rápido en Inicio; cabecera verde, icono de robot, sugerencias, chat y campo de texto. No ejecutar operaciones financieras desde chat.
- Facturas: cámara/galería, previsualización, extracción de establecimiento/fecha/total/categoría sugerida, edición y confirmación manual.
- Reportes: filtros, gráficos de tendencias y distribución, exportación CSV/PDF; calendario con movimientos y vencimientos; cuentas con saldos individuales y transferencias internas.
- Navegación inferior fija: Inicio, Movimientos, Presupuestos, Metas, Perfil. Respetar áreas seguras Android y botón atrás. Todas las pantallas contemplan carga, vacío, error, desconexión y reintento. No usar imágenes de teléfonos como componentes reales.
- Validación visual: capturas en teléfono físico y comparación con referencia en fase 3 y 13; verificar tamaños, contraste, navegación y consistencia. Las cifras y nombres del prototipo son ficticios.

## 4. Actores
Usuario: administra exclusivamente sus datos. Propietario del proyecto: aprueba alcance, costes, cambios y entregas. Operador técnico: mantiene infraestructura sin acceso rutinario a información financiera. No implementar un rol administrador con acceso a gastos ajenos en el MVP.

## 5. Requisitos funcionales
| ID | Requisito | Prioridad | Fase |
|---|---|---|---|
| RF01 | Registro, inicio y cierre de sesión | Alta | 5 |
| RF02 | Recuperación segura de contraseña y revocación de sesiones | Alta | 5 |
| RF03 | Perfil, preferencias y eliminación de cuenta | Alta | 5/12 |
| RF04 | Crear, editar, eliminar y consultar ingresos/gastos | Alta | 7 |
| RF05 | Categorías predeterminadas y personalizadas | Alta | 7 |
| RF06 | Filtrar movimientos por fecha, tipo y categoría | Alta | 7 |
| RF07 | Presupuestos mensuales generales o por categoría | Alta | 8 |
| RF08 | Metas de ahorro y aportes manuales | Alta | 8 |
| RF09 | Alertas de umbral de presupuesto | Alta | 8 |
| RF10 | Dashboard de saldo, ingresos, gastos y tendencias | Alta | 9 |
| RF11 | Reportes por periodo y exportación CSV | Alta | 9 |
| RF12 | Capturar factura y extraer campos candidatos | Media | 10 |
| RF13 | Revisar y confirmar datos antes de registrar factura | Alta si OCR activo | 10 |
| RF14 | Recomendaciones educativas y resumen con IA, bajo consentimiento | Media | 11 |
| RF15 | Preferencias de notificaciones y privacidad | Alta | 8/12 |
| RF16 | Exportación de datos personales | Alta | 12 |

## 6. Requisitos no funcionales
- RNF01: aislamiento por usuario en toda consulta y mutación; pruebas de acceso cruzado.
- RNF02: autenticación y autorización en Node.js, contraseñas con hash adaptativo, sesiones revocables, TLS, secretos fuera de Git, rate limiting y validación server-side.
- RNF03: dinero exacto con NUMERIC(14,2) y aritmética decimal o centavos enteros; no floats para cálculos monetarios.
- RNF04: objetivo inicial p95 < 500 ms para operaciones CRUD bajo carga de prueba acordada (excluye IA/OCR); medir, no afirmar sin evidencia.
- RNF05: interfaz en español, USD y zona America/Guayaquil por defecto; fechas almacenadas consistentemente.
- RNF06: accesibilidad, mensajes claros, navegación consistente y compatibilidad Android definida tras verificar SDK.
- RNF07: minimización de datos, consentimiento, exportación y eliminación; revisar LOPDP de Ecuador antes de publicación.
- RNF08: migraciones reproducibles, pruebas automatizadas, respaldo y restauración verificados.
- RNF09: operación en línea en MVP; mostrar errores de conectividad sin duplicar movimientos. Modo offline completo planificado para fase 16.
- RNF10: IA opcional, límites de consumo, sin secretos ni datos identificables innecesarios enviados a proveedores.

## 7. Reglas de negocio
- RB01: montos positivos, tipo ingreso/gasto determina el signo; saldo = ingresos − gastos. Se permite saldo negativo.
- RB02: presupuesto no modifica saldo; consumo = gastos de la categoría/periodo. Alertas sugeridas al 80% y 100%, sin duplicados por umbral y periodo.
- RB02 (aclaraciones aprobadas, DEC-005/DEC-006): se admite presupuesto de USD 0.00 como intención de no gastar en ese ámbito; no es ausencia de presupuesto. Sin gasto no alerta; primer gasto positivo, o crear/cambiar a cero con gasto existente, produce una única alerta específica por presupuesto/mes, sin porcentajes ni duplicados al recalcular/reintentar. Correcciones actualizan consumo y estado; no dividir por cero ni mostrar porcentaje indefinido. Respetar preferencias y permisos.
- RB03: una categoría pertenece a un usuario o es global de solo lectura; tipo compatible con movimiento. No eliminar categorías usadas sin reasignación explícita.
- RB04: aportes a metas son asignaciones virtuales, no gastos ni transferencias reales; no descontarlos dos veces. Progreso = aportes netos / objetivo. Permitir retiros virtuales hasta el acumulado.
- RB04 (aclaración aprobada, DEC-005): se permite aportar por encima del objetivo; por ejemplo, objetivo 200.00 y aportes netos 250.00 equivalen a 125% de progreso. El sobreaporte no crea un gasto ni modifica el saldo financiero.
- RB05: factura no crea movimiento hasta confirmación; advertir posibles duplicados, sin bloquear coincidencias legítimas.
- RB06: todos los recursos privados se autorizan usando identidad autenticada, nunca user_id arbitrario del cliente.
- RB07: IA no modifica movimientos ni ejecuta pagos; recomendaciones no garantizan resultados.
- RB08: moneda USD única en MVP; no sumar monedas distintas. Ediciones recalculan estadísticas y presupuestos.
- RB09: periodos mensuales según zona configurada; fecha del movimiento distinta de fecha de creación.
- RB09 (aclaración aprobada, DEC-005): guardar fecha y hora del movimiento, editables también al registrar operaciones anteriores. No sustituirlas por la fecha/hora de creación; representación SQL/API y conversión de zona se especificarán en fase 2.
- RB10: eliminación de cuenta revoca sesiones y aplica política de borrado documentada, incluidos respaldos según retención.

## 8. Modelo de datos inicial
Todas las entidades privadas tienen user_id, timestamps e índices apropiados; UUID o identificadores definidos consistentemente. Claves foráneas y restricciones mediante migraciones.

| Entidad | Campos principales |
|---|---|
| users | id, email único normalizado, password_hash, status, timestamps; nunca contraseñas en texto plano |
| profiles | id FK users, name, timezone, currency |
| sessions | id, user_id, refresh_token_hash, expires_at, revoked_at; rotación y detección de reutilización |
| password_reset_tokens | id, user_id, token_hash, expires_at, used_at; uso único |
| categories | id, user_id nullable para globales, name, type, active |
| transactions | id, user_id, category_id, type, amount, occurred_at (instante de operación), description; dedupe en idempotency_operations |
| budgets | id, user_id, category_id nullable, month, amount |
| goals | id, user_id, name, target_amount, target_date, status |
| goal_entries | id, user_id, goal_id, type, amount, occurred_at |
| notifications | id, user_id, budget_id, event_type (80/100/cero), period, read_at, resolved_at |
| preferences | user_id, notification_enabled, ai_consent, receipt_consent |
| receipts (opcional) | id, user_id, transaction_id nullable, storage_key, status, extracted_fields |
| device_tokens (opcional) | id, user_id, token, revoked_at |

Relaciones: usuario 1:N movimientos, categorías, presupuestos y metas; categoría 1:N movimientos; meta 1:N aportes; factura 0..1 movimiento. Restricción de unicidad de presupuestos generales y por categoría/mes, incluso con category_id NULL (diseñar índice compatible con PostgreSQL (índices parciales para NULL y no NULL)). Índices user_id + fecha, user_id + categoría. No almacenar saldo redundante en MVP.

Diseño fase 2 APROBADO por propietario (DEC-010): [modelo y migración](docs/architecture/data-model.md) amplían sesiones con hashes de acceso/refresh por generación, FKs compuestas de propietario/tipo, operaciones idempotentes duraderas y tareas de borrado. `occurred_at TIMESTAMPTZ` sustituye la ambigüedad inicial `occurred_on` antes de existir datos. Esquema de test ensayado y revertido; fase4 creó 15 tablas/versionado/permisos persistentes solo en fincontrol_dev (DEC-017). API base sin auth/CRUD ni app operativa completa.

## 9. Contratos de acceso a la API
Documentar API REST Node.js, rutas, esquemas, autenticación, códigos HTTP y errores uniformes. Endpoints para registro, login, refresh, logout, recuperación, cambio de contraseña y perfil; configurar enlaces de recuperación Android autorizados. CRUD de categorías, movimientos, presupuestos, metas, notificaciones y preferencias siempre autorizado por identidad de sesión, nunca por user_id arbitrario del cuerpo.

Servicios del backend y transacciones PostgreSQL para resúmenes, aportes/retiros, transferencias y confirmación idempotente de factura. IA/OCR, exportación/borrado y tareas programadas se ejecutan en backend, con consentimiento y aprobación aplicables. Archivos privados fuera del directorio público, con acceso autenticado y comprobación de propietario. Consultas parametrizadas, paginación, filtros permitidos, validación SQL, límites de consumo y pruebas de acceso cruzado mediante llamadas directas a API. Decidir y documentar en fase 2 el formato de tokens y la defensa adicional RLS si se adopta; no depender de auth.uid() ni de servicios Supabase.

## 10. Plan por fases y puertas de aprobación
Cada fase exige evidencia de pruebas, documentación, revisión de seguridad aplicable y aprobación explícita del propietario. Estado inicial de todas: PENDIENTE. Dependencias secuenciales salvo excepción aprobada. No afirmar que una prueba pasó si no se ejecutó.

| Fase | Tareas y entregables | Criterio de aceptación |
|---|---|---|
| 0 | Inventario de entorno Windows y shell real, Git, Node/npm, PostgreSQL/psql, Java, Android SDK y conexión teléfono/API; repo, README, .gitignore, registro de decisiones y estado | Versiones compatibles verificadas; propietario confirma entorno y alcance; instalaciones pendientes autorizadas; sin secretos |
| 1 | Historias de usuario, requisitos trazables, casos de uso, backlog priorizado, reglas y criterios Given/When/Then | RF/RNF/RB vinculados a historias y pruebas; MVP aprobado |
| 2 | Diagramas arquitectura/ER, contratos REST y autenticación, elección de framework/driver/migraciones, esquema SQL, autorización por usuario y datos sintéticos | Diseño, restricciones e índices revisados; migración y reversión no destructiva probadas en BD local de pruebas autorizada |
| 3 | Wireframes, tokens visuales, navegación, estados y prototipo | Pantallas coinciden con referencia aprobada y propietario valida implementación; revisión de contraste y accesibilidad |
| 4 | Configurar backend Node.js y PostgreSQL local, migraciones, usuario SQL de mínimo privilegio, API base, archivos privados, transacciones, errores y CI inicial | Conexión API/BD y HTTPS desde teléfono verificadas; pruebas de restricciones y errores pasan; rutas privadas deniegan acceso anónimo hasta integrar fase 5 |
| 5 | Autenticación Node.js: registro/login/logout/refresh, hash de contraseñas, sesiones revocables, recuperación con proveedor aprobado o entorno de pruebas, perfil básico y middleware de autorización | Sesión, expiración, rotación, recuperación de un solo uso, cierre y aislamiento probados |
| 6 | Inicializar Ionic/Angular/Capacitor, navegación, componentes, API client, pantallas auth y almacenamiento seguro | App inicia en dispositivo Android físico; login y cierre integrados |
| 7 | CRUD categorías y movimientos, filtros, formularios, idempotencia y saldo | Casos de montos, fechas, duplicados, edición, borrado y acceso cruzado pasan |
| 8 | Presupuestos, metas, aportes/retiros, alertas y preferencias; push opcional | Umbrales sin duplicados, cálculos exactos, metas sin doble contabilización; permisos respetados |
| 9 | Dashboard, gráficos, reportes y CSV con protección contra fórmulas maliciosas | Totales coinciden con movimientos y filtros; CSV probado con datos sintéticos; MVP funcional |
| 10 | Opcional: evaluar OCR, cámara/galería, límites MIME/tamaño, almacenamiento privado y extracción revisable | Consentimiento, confirmación manual, manejo de errores y duplicados; costes aprobados |
| 11 | Opcional: asistente IA con agregados mínimos, límites, avisos, salida validada y manejo de fallos | Sin cambios financieros automáticos; rechazo de instrucciones maliciosas de facturas; pruebas con datos sintéticos |
| 12 | Auditoría de privacidad y seguridad, exportación/borrado, revisión de dependencias, backups, TLS | Sin hallazgos críticos/altos sin resolver; restauración y borrado verificados; revisión legal pendiente si no disponible |
| 13 | Pruebas unitarias, integración Node.js/PostgreSQL local de pruebas, E2E Android, accesibilidad, rendimiento, regresión y UAT | RF MVP trazados a pruebas; fallos bloqueantes resueltos; propietario aprueba UAT |
| 14 | Configuración de entrega local, migración controlada, firma Android, APK/AAB, rollback, arranque backend/BD y guía de conexión; alojamiento futuro solo con autorización separada | Build reproducible, firma custodiada por propietario, smoke tests y limitación de computadora encendida documentada; ningún despliegue implícito |
| 15 | Manual usuario/técnico, arquitectura final, changelog, incidencias, mantenimiento y handoff | Documentación coincide con código; entrega aprobada y backlog posterior registrado |

Las fases opcionales 10 y 11 pueden marcarse OMITIDA únicamente con aprobación y motivo; no bloquearán el MVP. Seguridad se aplica desde fase 0, no se posterga a fase 12.

## 11. Historias iniciales y pruebas
| HU | Como usuario quiero… | Aceptación mínima |
|---|---|---|
| HU01 | acceder a mi cuenta | credenciales válidas permiten acceso; inválidas no revelan existencia de cuenta |
| HU02 | registrar ingresos y gastos | movimiento válido aparece y actualiza saldo exacto |
| HU03 | organizar categorías | solo modifico categorías propias y las globales son de lectura |
| HU04 | limitar gastos | al superar umbral se registra una alerta única |
| HU05 | ahorrar para una meta | aporte actualiza progreso sin duplicar gastos |
| HU06 | consultar estadísticas | totales coinciden con periodo y datos propios |
| HU07 | exportar mis datos | archivo contiene únicamente mis registros |
| HU08 | digitalizar factura | puedo corregir campos antes de confirmar (opcional) |
| HU09 | recibir recomendaciones | puedo desactivar IA; respuesta no ejecuta acciones (opcional) |
| HU10 | eliminar mi cuenta | sesiones revocadas y borrado según política |

Casos mínimos: saldo 100.10 − 20.05 = 80.05; rechazo de monto negativo/cero; límites de mes; usuario A no accede a recursos B; presupuesto 100 con gastos 80 y 100; edición posterior recalcula; aporte de meta no reduce saldo; fallo de red/reintento no duplica; token vencido; recuperación de contraseña de un solo uso; CSV seguro; restauración de backup. Expandir en fase 1 y registrar resultados reales.

## 12. Configuración, privacidad y costes
Cada carpeta de implementación tendrá su propio `.env` local y una plantilla `.env.example` versionable sin secretos. `backend/.env` contendrá exclusivamente la configuración privada del servidor; `frontend/.env` solo configuración pública, como `API_BASE_URL`. Todo valor incorporado al frontend puede extraerse del APK y no debe considerarse secreto. Angular no carga archivos `.env` automáticamente: el mecanismo explícito para incorporar únicamente variables públicas se definirá y probará al configurar el frontend en fase 6. Los `.env` reales quedan excluidos de Git mediante las reglas existentes; no crear ni compartir credenciales durante la preparación documental.

Configuración pública móvil: API_BASE_URL; nunca credenciales PostgreSQL ni secretos de autenticación. Configuración privada del backend mediante variables de entorno: DATABASE_URL, secretos de sesión/firma según diseño y credenciales opcionales de correo/OCR/FCM/IA; AI_ENABLED desactivado por defecto y límites configurables. No publicar secretos, .env reales, certificados privados, keystores, facturas o dumps. Usar PostgreSQL en loopback, roles de mínimo privilegio, bases separadas de desarrollo/pruebas y almacenamiento privado con permisos adecuados. Cualquier apertura de firewall debe ser específica al puerto de API y red confiable, autorizada y documentada; no exponer el puerto de BD ni configurar redirecciones del router.

Respaldos locales cifrados y restauración probada con datos sintéticos; retención y custodia documentadas. Consentimiento explícito antes de enviar datos a proveedores; minimizar datos y permitir revocación. Revisar LOPDP Ecuador, aviso de privacidad y procedimiento de incidentes. Verificar costes y cuotas antes de activar servicios externos o alojamiento futuro. No contratar, instalar software global, modificar configuración del equipo, desplegar ni aplicar migraciones sin autorización de la tarea correspondiente.

## 13. Gestión y seguimiento
`docs/STATUS.md`: fase actual, estado, tareas, responsables, dependencias y evidencias. `docs/DECISIONS.md`: decisiones y aprobación. `docs/HANDOFF.md`: último avance, archivos, comandos, pruebas, bloqueos y siguiente paso. `docs/phases/phase-NN.md`: plan, criterios, resultados, PR y aprobación. `docs/requirements-status.md`: trazabilidad RF/RNF/RB → HU → implementación → pruebas. Crear y mantener desde fase 0. Reglas de agentes y Git en [AGENTS.md](AGENTS.md).

## 14. Definición de terminado
Código revisado, requisitos trazados, pruebas ejecutadas o bloqueos declarados, sin secretos, documentación actualizada, cambios limitados a alcance, PR aprobado y fase aceptada por propietario. No confundir APK generado con publicación en Play Store.

## 15. Ampliaciones aprobadas y fases posteriores al MVP
Todas las funciones siguientes forman parte del alcance planificado; no se declaran implementadas. Se ejecutan después del núcleo estable y antes de la entrega final ampliada. Las fases 10/11 conservan condición de credenciales y costes; si se difieren, registrar motivo y fecha de revisión.

| RF | Funcionalidad y criterio de aceptación | Fase |
|---|---|---|
| RF17 | Cuentas manuales efectivo/banco/tarjeta; saldo inicial, saldo por cuenta, transferencias atómicas sin inflar ingresos/gastos; no conexión bancaria | 16A |
| RF18 | Gastos recurrentes con frecuencia, fecha siguiente, pausa y confirmación; una ocurrencia por periodo incluso tras reintentos | 16A |
| RF19 | Deudas por pagar/cobrar, importe, vencimiento, abonos y saldo pendiente; vincular abono a movimiento sin duplicarlo | 16A |
| RF20 | Calendario financiero y recordatorios locales de pagos; permisos, zona horaria, reprogramación y cancelación | 16A |
| RF21 | Modo oscuro y preferencia persistente; contraste y lectura de gráficos | 16B |
| RF22 | Bloqueo biométrico opcional mediante API nativa compatible; alternativa segura y bloqueo al volver del fondo | 16B |
| RF23 | Exportación PDF con periodo, totales y categorías, sin datos ajenos; compartir solo por acción del usuario | 16B |
| RF24 | Proyección de saldo al cierre del mes basada en saldo y recurrencias pendientes; mostrar supuestos, incertidumbre y fecha de cálculo | 16B |
| RF25 | Modo offline: caché privada mínima, cola de movimientos con UUID/idempotencia, estado pendiente, reintentos y conflictos explícitos; sincronizar al reconectar, limpiar datos al cerrar sesión | 16C |

### Fases de ampliación
- 16A: migraciones PostgreSQL y endpoints Node.js, cuentas, transferencias, recurrencias, deudas, calendario y recordatorios. Aceptación: conciliación exacta, sin duplicados, pruebas de vencimiento y acceso cruzado. Tareas programadas del servidor requieren computadora y backend activos; documentar recuperación tras reinicio y distinguirlas de recordatorios locales del teléfono.
- 16B: modo oscuro, biometría, PDF y proyecciones. Aceptación: pruebas Android físico, privacidad de exportación, accesibilidad y cálculos reproducibles.
- 16C: persistencia offline segura y sincronización. Aceptación: crear sin red, reiniciar app, reconectar, resolver conflicto, no duplicar ni mezclar usuarios. No prometer offline antes de aprobar esta fase.
- 17: regresión completa, UAT, actualización de APK/AAB y documentación final. Aceptación: RF17–25 trazados, pruebas de integración Node.js/PostgreSQL y teléfono físico, aprobación humana. Publicación solo con autorización.

### Datos y reglas adicionales
Tablas privadas con autorización por usuario desde la API: accounts(id,user_id,name,type,opening_balance,active), transfers(id,user_id,from_account_id,to_account_id,amount,occurred_on,idempotency_key), recurring_rules(id,user_id,category_id,account_id,amount,frequency,next_due,active), recurring_occurrences(rule_id,user_id,due_on,transaction_id,status), debts(id,user_id,direction,principal,due_on,status), debt_payments(id,user_id,debt_id,transaction_id,amount), reminders(id,user_id,due_at,status), sync_operations(id,user_id,operation_id,version,status). Añadir account_id a transactions con migración y estrategia de datos existentes. Restricciones de propiedad también en claves foráneas y transacciones del backend; la autorización sola no sustituye integridad referencial. Unicidad de ocurrencias y operaciones. Preferencias de tema y biometría en dispositivo. La caché offline no contiene secretos en texto plano. Saldo consolidado = saldos iniciales + ingresos − gastos; transferencias internas netas cero. Metas siguen siendo asignaciones virtuales, no custodia de dinero. Las proyecciones son estimaciones, no promesas.

## 16. Matriz de seguridad API/PostgreSQL obligatoria
Autenticación y autorización por propietario en cada endpoint privado y servicio; filtrar lecturas y mutaciones por identidad autenticada, incluidas operaciones por ID, exportaciones y archivos. Categorías globales solo lectura. Probar usuario A, usuario B y anónimo para cada recurso y operación. Consultas parametrizadas, restricciones de propiedad en claves foráneas y transacciones atómicas; evitar que cambios de FK referencien datos ajenos. Rol SQL de ejecución sin superusuario ni permisos de migración; credenciales de migración separadas. Si se adopta RLS como defensa adicional, probar contexto por usuario y aislamiento del pool de conexiones; no sustituye autorización API.

Probar hash seguro de contraseñas, rate limiting, expiración, revocación, rotación y reutilización de refresh tokens, recuperación de un solo uso y ausencia de enumeración de cuentas. TLS, CORS limitado, límites de petición, validación de archivos, logs sin secretos/PII y archivos no públicos. Las funciones de IA reciben agregados mínimos, no credenciales ni datos bancarios; respuestas educativas y sin ejecución automática. OCR exige confirmación manual y consentimiento; alternativa manual siempre disponible.
