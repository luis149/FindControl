# FinControl — Avances para presentación

Fecha: 2026-12-04. Aplicación Android de control de finanzas personales.

## Objetivo

Registrar ingresos y gastos, conocer el saldo y los hábitos de consumo,
controlar presupuestos y organizar metas de ahorro, con datos separados por usuario.

## Tecnologías

- Aplicación: **Ionic + Angular standalone + TypeScript**.
- Android: **Capacitor**, compilación Gradle y pruebas en teléfono físico.
- API REST: **Node.js + TypeScript + Fastify**.
- Base de datos: **PostgreSQL local**, consultas parametrizadas y migraciones SQL.
- Arquitectura: **app → API HTTPS → PostgreSQL**. La app no se conecta a SQL.

## Implementado y evidencia disponible

| Módulo | Avance |
|---|---|
| Acceso y perfil | Registro, login/logout, perfil, sesiones revocables y rotación de tokens. Recuperación probada en entorno de correo local, no correo público habilitado. |
| Seguridad base | Hash Argon2id, autorización por usuario, HTTPS, validación servidor y almacenamiento de sesión Android respaldado por Keystore. No certificación de seguridad integral. |
| Movimientos | Registro, consulta, edición y eliminación de ingresos/gastos; categorías y filtros. Cálculos monetarios exactos y protección contra duplicación por reintentos. |
| Presupuestos | Límites mensuales generales o por categoría, consumo y alertas de umbral80%/100%, incluido presupuesto cero. |
| Metas | Creación y seguimiento, aportes y retiros virtuales; permiten superar100% sin alterar dos veces el saldo financiero. |
| Alertas | Preferencias, historial y avisos locales Android con consentimiento/permisos. No push remoto ni servicio en segundo plano garantizado. |
| Inicio y reportes | Saldo, ingresos/gastos, distribución por categoría, tendencias, filtros por periodo y exportación CSV. Fase9 en revisión. |
| Facturas, incremento parcial | Pantalla de revisión editable con datos ficticios, consentimiento, cancelación y borrador explícitamente NO GUARDADO; selector y cámara local implementados, todavía con incidencia física en investigación. |

La interfaz mantiene cinco destinos: Inicio, Movimientos, Presupuestos, Metas y Perfil.
Hay ensayos documentados de API/PostgreSQL y recorridos Android con datos sintéticos.
No equivalen a una certificación de todas las combinaciones de dispositivos o a UAT final.

## Estado y pruebas

- **Fases0–8: APROBADAS** por el propietario, con los límites de evidencia registrados.
- **Fase9: EN_REVISION**; quedan revisión humana final y comprobaciones manuales
  de CSV en Excel para prefijos `+`, `-` y `@`.
- **Fase10: EN_PROGRESO**; diagnóstico de cámara instalado, causa del fallo aún
  no determinada y visualización Android pendiente de confirmación.
- Última suite backend registrada: **238/238** (DEC070, no reejecutada hoy).
- Build diagnóstico: **154/154 frontend**, **17/17 JVM**, lint/typecheck/build correctos;
  Android Lint: **0 errores y17 advertencias**. Pruebas JVM no prueban cámara física.

## Lo que todavía no se debe presentar como terminado

- **OCR real:** no hay extracción automática; los campos de ejemplo son ficticios.
  API de facturas, duplicados y confirmación financiera siguen pendientes.
- Asistente IA, push remoto, modo offline completo, cuentas/transferencias,
  deudas, recurrencias, calendario, biometría, modo oscuro y PDF: planificados,
  no implementados en este avance.
- Auditoría integral, privacidad/exportación y eliminación completas,
  rendimiento bajo carga, regresión/UAT final y publicación: pendientes.
- La operación actual depende de **PC encendida, API/PostgreSQL activos y USB**;
  no está desplegada como servicio público ni publicada en Play Store.

## Recorrido sugerido para mostrar el avance

1. Iniciar sesión con la cuenta de demostración, sin mostrar credenciales.
2. Mostrar Inicio y Movimientos con datos ficticios preparados por el presentador.
3. Mostrar categorías/filtros y explicar registro, edición y eliminación.
4. Mostrar Presupuestos, Metas y Reportes; explicar el cálculo exacto y los aportes virtuales.
5. Presentar Facturas como **trabajo en curso**, no como lector automático funcional.
   No depender de una captura en vivo para acreditar una función aún bloqueada.

## Texto breve para exposición

> FinControl ya cuenta con el núcleo de gestión financiera: acceso de usuarios,
> movimientos, categorías, presupuestos, metas, alertas locales y reportes.
> Está desarrollado con Ionic y Angular para Android, conectado por una API
> Node.js/Fastify a PostgreSQL. Se han realizado pruebas automatizadas y ensayos
> en un teléfono físico. Actualmente revisamos los reportes y trabajamos en el
> módulo de facturas; la lectura OCR y el asistente de IA todavía no están activos.
