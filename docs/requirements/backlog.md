# Backlog priorizado — fase 1

Fecha inicial: 2026-11-24. Fase 1 APROBADA por propietario (DEC-006). BL01 EN_PROGRESO por autorización de fase 2 (DEC-007); los demás elementos de implementación PENDIENTE.

## Prioridad y puertas
- P0: bloquea seguridad, diseño o funcionamiento básico; P1: necesario para completar MVP; P2: ampliación planificada. P2 no significa omitida.
- C: activación condicionada a aprobación/consentimiento/costes (OCR, IA, push). Ningún elemento C se activa automáticamente.
- La fase de DERKAS determina el orden, no la prioridad por sí sola. No saltar fases ni aprobar trabajo propio. Esta entrega solo autoriza documentación de fase 1.
- Estimaciones y selección de librerías se harán tras diseño; no inventar fechas/costes. Framework HTTP, driver, migraciones, tokens y RLS siguen para fase 2.
- DEC-005 (2026-11-26): DA01/DA02/DA04 aprobadas en reglas base; no cuentas en MVP, fecha/hora editables, presupuesto cero y sobreaporte permitidos. Quedan representación temporal, alertas de límite cero y DA03/DA05/DA06 por resolver según fase.
- DA03/DA05/DA06 y alertas de límite cero tienen [política conjunta](policy-proposals.md) APROBADA (DEC-006). Diseño técnico de fase 2 EN_REVISION, sin proveedor de pago autorizado.

| ID | Prioridad | Entregable / historias | Fase | Dependencia / puerta |
|---|---|---|---|---|
| BL01 | P0 | Arquitectura/ER/contratos, decisiones DA01–DA06 que afecten diseño, HT01/HT02/HT03 | 2 | Fase 1 aprobada; decisiones del propietario, migraciones solo en BD de pruebas autorizada |
| BL02 | P1 | Wireframes/tokens/navegación/estados, HT04 | 3 | Fase 2 aprobada; leer referencia oficial, contraste y validación humana |
| BL03 | P0 | API base, roles/bases aisladas, migraciones/errores/CI, HTTPS, HT01/HT03/HT05 | 4 | Fase 3 aprobada; permisos específicos de BD/TLS; nunca SQL móvil |
| BL04 | P0 | Registro/login/sesiones/recuperación/perfil, HU01/HU11/HU12 | 5 | API/BD preparada; resolver recuperación/límites, autorización probada |
| BL05 | P0 | App Android instalable inicial, auth integrada y almacenamiento seguro, HT04/HT06 | 6 | Fase 5 aprobada; SDK/JDK compatibles; teléfono físico |
| BL06 | P0 | Movimientos/categorías/filtros/idempotencia, HU02/HU03/HU14, HT02 | 7 | Fase 6 aprobada; aplicar DA01/DA02 aprobadas y contrato temporal diseñado en 2 |
| BL07 | P1 | Presupuestos/metas/alertas/preferencias, HU04/HU05/HU13/HU15 | 8 | Fase 7 aprobada; aplicar DA04 aprobada y resolver alertas de límite cero antes de implementar; push remoto separado C |
| BL08 | P1 | Inicio/reportes/CSV seguro, HU06/HU07 | 9 | Fase 8 aprobada; totales conciliados; MVP funcional sujeto a auditoría/UAT |
| BL09 | P2/C | Facturas OCR confirmadas manualmente, HU08 | 10 | Fase 9 aprobada; consentimiento, proveedor y coste aprobados; omitir solo con permiso/motivo |
| BL10 | P2/C | Asistente educativo, HU09 | 11 | Fase 10 resuelta; consentimiento, agregados mínimos y coste aprobado; sin herramientas financieras |
| BL11 | P0/P1 | Auditoría/exportación personal/borrado/backup, HU07/HU10/HU12/HU13/HT01/HT03 | 12 | Fase 11 resuelta; DA03/DA05/DA06 según impacto; seguridad aplicada desde antes |
| BL12 | P0 | Pruebas reales, Android, accesibilidad, rendimiento y UAT, todas las historias MVP | 13 | Fase 12 aprobada; sin bloqueantes; carga de CP068 acordada |
| BL13 | P1 | Entrega local reproducible, firma custodiada, guía PC/API y rollback, HT03/HT04 | 14 | UAT aprobada; instalación autorizada; no publicación implícita |
| BL14 | P1 | Manuales/changelog/mantenimiento/handoff del núcleo | 15 | Fase 14 aprobada; reflejar pendientes de ampliaciones, no declarar entrega ampliada final |
| BL15 | P2 | Cuentas/transferencias/recurrencias/deudas/calendario, HU16–HU19 | 16A | Núcleo estable y fase previa aprobada; migraciones autorizadas, CP051–CP054 |
| BL16 | P2 | Oscuro/biometría/PDF/proyección, HU20–HU23 | 16B | Fase 16A aprobada; política biométrica y fórmula acordadas; Android físico |
| BL17 | P2 | Offline seguro/sincronización, HU24 | 16C | Fase 16B aprobada; conflictos/cola/borrado acordados y probados |
| BL18 | P0 | Regresión/UAT/APK y documentación final ampliada | 17 | Fase 16C aprobada; RF17–25 trazados y pruebas reales; publicación aparte |

## Pendientes de preparación heredados (no funciones implementadas)
- Acceso a PostgreSQL comprobado manualmente por el propietario en pgAdmin mediante consulta de solo lectura; el agente no recibió contraseña ni verificó esa consulta por sí mismo.
- Bases dev/test, roles mínimos y migraciones: diseñar en 2 y preparar/operar solo según autorización de 2/4; `postgres` no será el rol de ejecución de la app.
- Backup/restauración: estrategia en 2/4, evidencia en 12/14. Copia de postgresql.conf no es backup financiero.
- Conectividad API/teléfono y HTTPS validado: diseñar en 2, probar en 4 y al integrar móvil en 6; ADB autorizado no demuestra HTTPS funcional.
- Framework/driver/migraciones, versiones conjuntas Ionic/Angular, autenticación y límites: decisión justificada en fase 2; JDK/SDK instalados no prueban build de app.

## Revisión de fase 1
MVP, políticas y fase 1 APROBADOS explícitamente en DEC-006; BL01 iniciado por autorización independiente DEC-007, no automáticamente. Continúan las puertas de revisión de cada fase; no omitir RF17–25 ni activar proveedores de pago.
