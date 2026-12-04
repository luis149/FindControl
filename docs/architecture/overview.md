# Arquitectura — fase 2

- Preparación: 2026-11-26; actualización: 2026-11-27. Estado: diseño APROBADO por propietario al cerrar fase 2 (DEC-010), no sistema operativo.
- Dependencias: fase 1 y políticas APROBADAS (DEC-006); inicio de fase 2 autorizado (DEC-007).
- Responsable: agente principal, roles Arquitectura/Seguridad/QA secuenciales, sin revisión independiente.

Estado de implementación posterior: [fase 4 iniciada](../phases/phase-04.md), API base en backend, sin auth/CRUD ni HTTPS físico verificado. El contenido siguiente conserva el diseño aprobado de fase 2, no acredita un sistema completo.

## Componentes y límites de confianza
```mermaid
flowchart LR
  Phone["Android físico: frontend/ Ionic + Angular + Capacitor"]
  API["HTTPS API Node.js: backend/ Fastify"]
  DB[("PostgreSQL local: fincontrol_dev o fincontrol_test")]
  Mail["SMTP capturador local de pruebas"]
  Files["Archivos privados fuera de raíz pública"]
  Ledger["Registro independiente de supresiones"]
  Phone -->|"HTTPS, sesión opaca"| API
  API -->|"SQL parametrizado, loopback"| DB
  API -->|"solo correo sintético, loopback"| Mail
  API --> Files
  API -->|"flujo de eliminación"| Ledger
```

- La app solo conoce URL pública de API y sesión. Sin acceso SQL, secretos de servidor, tokens en localStorage ni módulos IA/OCR activos.
- Backend modular: rutas/esquemas → servicios de aplicación → repositorios parametrizados. Middleware autentica, comprueba usuario activo y autoriza siempre; propiedad también en claves foráneas.
- Módulos iniciales: auth, profiles, categories, transactions, budgets, goals, notifications, preferences; privacy/export/deletion por fase 12. No crear servidor ni UI en esta fase.
- Backend obtiene un cliente del pool por transacción; `BEGIN/COMMIT/ROLLBACK` siempre sobre el mismo cliente y liberación en `finally`. Pool inicial máximo 10, a medir; no compartir un cliente entre peticiones.
- Errores SQL se traducen a códigos de dominio; logs estructurados sin cuerpos financieros, correo, contraseña, encabezado Authorization, tokens ni URL de recuperación.

## Tecnologías seleccionadas para revisión
Consulta inicial de fuentes oficiales y metadatos npm el 2026-11-26, verificación/instalación local de pg y node-pg-migrate el 2026-11-27 (DEC-009). Versiones exactas y lockfile en `backend/`; selección técnica aprobada como diseño (DEC-010). HTTP/hash/SMTP/Angular aún no instalados; prototipo visual aislado en fase 3.

| Uso | Selección observada | Compatibilidad / licencia / mantenimiento | Motivo y alternativa |
|---|---|---|---|
| HTTP | Fastify 5.12.8 | Línea 5 documenta Node 20/22; MIT, proyecto OpenJS | Esquemas JSON y serialización, plugins aislados; Express necesitaría ensamblar validación/serialización |
| SQL | pg 8.23.1 | Node >=16, soporte documentado Node 22 y PostgreSQL reciente; MIT | Pool y parámetros explícitos, conserva NUMERIC como cadena; sin ORM para controlar SQL/propiedad |
| Migraciones | node-pg-migrate 9.0.0 estable | Node >=20.11; MIT; proyecto Salsita/comunidad | SQL versionado, tabla de versiones y bloqueo; no usar documentación alpha 10 para asegurar opciones de la 9 |
| Hash | argon2 0.45.2, Argon2id | Node >=16.17; MIT; bindings nativos, compatibilidad Windows por verificar | Hash adaptativo; no implementación casera. Comprobar binarios/coste en fase 5 antes de fijar parámetros |
| SMTP de pruebas | smtp-server 3.21.7 | Node >=20; MIT-0; Nodemailer | Capturador de prueba en proceso, memoria limitada y solo loopback; no Docker, no relay ni envío externo |
| Envío SMTP | nodemailer 10.6.1 | Node >=20; MIT-0 | Transporte a capturador local; proveedor real requiere autorización aparte |

Coste de licencias de uso: sin pago obligatorio observado; no es autorización de gastos, soporte comercial ni certificación de dependencias. Fijar versiones exactas y lockfile al instalar en fase correspondiente; revisar avisos de seguridad y cambios entonces.

Instalación de pruebas: pg 8.23.1 y node-pg-migrate 9.0.0, sin scripts de instalación, reproducida con npm ci. Override documentado a glob 14.0.6 (BlueOak-1.0.0, Node compatible), resuelve avisos moderados de glob/minimatch; lockfile usa minimatch 11.0.9. Compatibilidad del override comprobada con runner real y glob; auditoría final 0 avisos conocidos. Ver [revisión de fase 2](phase-02-review.md).

Fuentes:
- [Fastify LTS](https://fastify.dev/docs/latest/Reference/LTS/).
- [node-postgres: compatibilidad y API](https://node-postgres.com/).
- [node-pg-migrate](https://salsita.github.io/node-pg-migrate/).
- [smtp-server oficial](https://github.com/nodemailer/smtp-server).
- Metadatos públicos `https://registry.npmjs.org/{paquete}/latest` para las seis selecciones; no se descargó ni ejecutó código.

## Entorno y conectividad
- Node comprobado v22.23.5, npm.cmd 10.9.9, PostgreSQL/psql 18.7, Git 2.54.0.windows.1.
- Bases separadas: `fincontrol_dev` y `fincontrol_test`. Test preparado sin esquema persistente tras ensayos; desarrollo creado por operador (DEC-016) y esquema/grants persistidos por tarea autorizada (DEC-017). Nunca apuntar suites de prueba/fixtures a desarrollo ni usar datos reales; verificación operativa dev solo de lectura.
- Roles separados por entorno: propietario/migrador sin superusuario; ejecución sin DDL; pruebas de API usan rol de ejecución. Credenciales exclusivamente locales.
- API HTTPS en loopback y teléfono por USB/ADB reverse como primera opción. Selección del puerto y certificado confiable en fase 4; no se configuran ADB, certificados, firewall ni listeners externos ahora.
- Certificado con SAN del host utilizado por la app y cadena confiable en Android. No aceptar todos los certificados ni habilitar cleartext global.
- Desarrollo en navegador requiere allowlist CORS explícita de orígenes reales, sin comodín con credenciales. CORS no autentica apps nativas.
- Copias cifradas de máximo 30 días y recuperación aislada. Un registro de supresiones fuera del backup restaurado impide resurrección; diseño en [seguridad](security.md).

## Datos y contratos
- [Modelo, ER y transacciones](data-model.md).
- [API REST v1](api-contract.md).
- [Autenticación, seguridad y matriz A/B/anónimo](security.md).
- [Migración SQL inicial](../../backend/migrations/1795651200000_core.sql).
- [Plan y pruebas de base](../../backend/tests/README.md).

## Extensión sin omitir alcance
- RF12–14: adaptadores de archivos/IA aislados, contratos definitivos en fases 10/11, desactivados hasta consentimiento/costes. Ningún resultado ejecuta operaciones financieras.
- RF17–20: cuentas, transferencias, recurrencias, deudas y recordatorios en 16A; agregar account_id con migración y conciliación aprobadas, sin saldo inicial ficticio ni asignación silenciosa de movimientos históricos.
- RF21–24: preferencias nativas de tema/biometría, PDF y proyección en 16B.
- RF25: caché privada y cola con idempotencia/versiones en 16C, no prometer offline ahora. Las rutas futuras no se anuncian como disponibles.
- Compatibilidad conjunta Angular/Ionic/Capacitor y plugins Keystore/biometría se verificará antes de fijar el frontend; no se seleccionan librerías móviles fuera de esta tarea.
