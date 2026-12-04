# Dependencias del primer incremento de fase 4

Consulta: 2026-11-27, antes de instalar. Estado EN_REVISION. Sin coste obligatorio de licencia observado; no autoriza gastos, instalaciones globales ni otros servicios.

| Dependencias exactas | Licencia / compatibilidad / motivo |
|---|---|
| fastify5.12.8 | MIT/OpenJS; Node22, conserva selección aprobada fase2 |
| @fastify/cors11.4.3 | MIT, oficial Fastify; tabla11.x→Fastify5; CORS exacto |
| @fastify/helmet13.2.0 | MIT, oficial Fastify; tabla>=12→Fastify5; cabeceras seguras |
| @fastify/rate-limit11.3.0 | MIT, oficial Fastify; tabla>=10→Fastify5; protección operativa salud |
| typescript6.0.3 | Apache-2.0/Microsoft; >=Node14.17; no TS7 por incompatibilidad peer del analizador |
| @types/node22.20.7, @types/pg8.23.1 | MIT/DefinitelyTyped; tipos coherentes con runtime22 y pg8 |
| eslint10.16.0 | MIT; Node^22.13 soportado; lint propio sin globales |
| typescript-eslint8.74.0 | MIT; Node>=21.1 soportado, ESLint10 y TypeScript>=4.8.4<6.1 |

Se conservan pg8.23.1/node-pg-migrate9.0.0 y override glob14.0.6 del lock anterior, sin ORM. No Argon2/SMTP/Angular aún.

Fuentes:
- Registro oficial `https://registry.npmjs.org/<paquete>/latest`, versiones estables6.0.x de TypeScript y22.x de @types/node.
- [CORS oficial/compatibilidad](https://github.com/fastify/fastify-cors).
- [Helmet oficial/compatibilidad](https://github.com/fastify/fastify-helmet).
- [Rate limit oficial/compatibilidad](https://github.com/fastify/fastify-rate-limit).
- SHAs de acciones CI consultados en API oficial GitHub para actions/checkout y actions/setup-node v4; no workflow ejecutado ni publicado.

Instalación: local, exacta y `--ignore-scripts`. Auditoría final consultada 0 avisos conocidos, no garantía de cadena de suministro. Revisión de actualización/licencias antes de entrega/publicación; lockfile no sustituye pruebas.
