# Diseño UX/UI — fase 3

Fecha: 2026-11-27. Estado: APROBADA por propietario «Si, cierra» (DEC-013), tras declarar revisión del prototipo en teléfono («Ya revise y esta todo bien»). Responsable: agente en roles UX/QA/Director secuenciales, sin revisión independiente. No recibidas capturas físicas ni informe detallado de accesibilidad; controles no acreditados continúan pendientes para fases 6/13. Notas previas de aprobación pendiente se conservan como historial anterior al cierre.

## Identidad y alcance
- Fuente visual: [primera referencia oficial](fincontrol-referencia.png), leída antes de diseñar; no alterada ni incrustada como interfaz. Se recrea la hoja/barras en [SVG propio](../../frontend/prototype/logo.svg).
- Nombre FinControl, lema «Tu dinero, en buenas manos». Cabecera verde bosque, tarjetas blancas redondeadas, ingresos verdes/gastos rojos, barras y leyendas.
- [Prototipo local](../../frontend/prototype/index.html) desechable, sin dependencias ni servicios externos; HTML semántico para revisión antes de Ionic/Angular fase 6, no cambio de arquitectura.
- Referencia incluye textos comerciales sobre offline y Supabase: **no se reproducen** porque prevalecen las decisiones de arquitectura y RNF09; no se afirma seguridad certificada, disponibilidad permanente ni IA activa.
- Solo datos ficticios. Las cifras de Inicio concilian 850.00 − 364.50 = 485.50. Últimos movimientos es muestra parcial. Metas principales 250.00 + 70.00 = 320.00; el caso extra de 125% está rotulado independiente.

## Tokens y componentes
Fuente implementada: [tokens.css](../../frontend/prototype/tokens.css).

| Uso | Token |
|---|---|
| Cabecera / principal | #064E3B / #166534 |
| Texto / secundario | #0F172A / #475569 |
| Fondo / superficie | #F8FAFC / #FFFFFF |
| Ingreso / gasto | #15803D / #B91C1C |
| Acentos oscuros accesibles | naranja #9A3412, azul #1D4ED8, violeta #7E22CE, amarillo #854D0E |
| Espaciado / tarjetas | 8/16/24 px; radio 16 px y sombra discreta |
| Tipografía | sistema sans serif, cuerpo 16 px, título 24 px; etiquetas de tabs 10 px a revisar en teléfono |
| Interacción | alto mínimo 48 CSS px; cinco tabs ≥64 px de ancho a 320 px; foco visible 3 px |

Se usan `<button>`, `<label>`, `<progress>`, encabezados jerárquicos, SVG decorativos ocultos a lectores y textos de importe con signo. Las barras incluyen porcentaje en texto; sobreaporte muestra 125% con barra limitada visualmente a 100%. Presupuesto cero nunca divide por cero ni muestra porcentaje. El gráfico se acompaña de leyenda textual, y tendencia de valores por mes.

## Navegación y wireframes
Navegación inferior persistente: **Inicio → Movimientos → Presupuestos → Metas → Perfil**, sin sustituir Perfil por IA. Estado activo anunciado con aria-current; al cambiar, foco al título.

```text
Cabecera [hoja + FinControl] [notificaciones]
Saludo/lema
Título de sección
Contenido desplazable: tarjetas/listas/formularios
Inicio | Movimientos | Presupuestos | Metas | Perfil
```

| Pantalla / wireframe | Acciones y jerarquía | RF/RNF/RB / CP (diseño, no ejecución funcional) |
|---|---|---|
| Inicio | Saldo y ocultar importes; ingreso/gasto del mes; distribución y leyenda; movimientos; tendencia; metas/IA | RF10, RNF05/06, RB01/08, CP035–CP036 |
| Movimientos | Buscar; Todos/Ingresos/Gastos; fecha/categoría; grupos por fecha; importe firmado/hora; añadir y editar/eliminar | RF04–06, RNF03/05/06, RB01/03/09, CP010–CP024 |
| Formulario de movimiento | Tipo, monto USD, categoría, fecha y hora editables, descripción; cancelar/confirmar; **sin cuenta MVP** | RF04/05, RB01/03/09, CP010/011/014 |
| Presupuestos | Mes; gasto/límite/barra general; categorías; 80%/100%; límite cero con aviso textual | RF07/09, RB02, CP025–CP029 |
| Metas | Total virtual, progreso/término; crear/aportar/retirar; sobreaporte; no altera saldo | RF08, RB04, CP030–CP034 |
| Perfil | Datos/preferencias, categorías, reportes, privacidad, acceso IA/OCR y ampliaciones rotuladas; cerrar sesión | RF03/05/11/15/16, RNF07/10, RB10 |
| Acceso en diálogos | Bienvenida → login/registro; login → recuperación; correo y contraseña ficticios; respuesta no enumera cuentas | RF01/02, RNF02/06, CP001–CP009 |
| Borrar movimiento | Confirmación con cancelar, consecuencia del recálculo; prototipo sin eliminación real | RF04, CP013 |
| Categorías | Globales solo lectura; crear/editar propia; categoría en uso exige reasignación y confirmación | RF05, RB03, CP017–CP020 |
| Reportes | Rango/tipo; totales/distribución/tendencia de muestra; revisar CSV antes de confirmar sin descarga | RF11, CP035–CP038 |
| Privacidad | Consentimientos desactivados, JSON distinto de CSV, reautenticación ficticia y ELIMINAR; política y estado pendiente sin éxito ficticio | RF03/15/16, RB10, CP039/048/049 |
| Facturas e IA | Comprobante sintético, campos revisables/duplicado/confirmación; asistente con sugerencias y texto editorial de muestra | RF12–14, RB05/07; fases 10/11 condicionadas, sin cámara/modelo |
| Ampliaciones | Cuentas, recurrencias, deudas, agenda, tema/biometría, PDF/proyección, estados futuros de cola | RF17–25, fases 16A–17; wireframes sin activación |

En fase 6 el botón atrás Android cerrará el diálogo abierto, después volverá dentro del flujo; pestañas conservarán contexto de navegación. El prototipo ya confirma descarte al cancelar/usar Escape o cambiar de subflujo con campos editados; Seguir editando conserva el borrador en memoria del diálogo. El cierre elimina campos y devuelve foco. **No implementa ni certifica botón atrás nativo**.

## Estados y mensajes
Cada pestaña dispone de variantes seleccionables en herramientas del prototipo:

| Estado | Mensaje / acción |
|---|---|
| Carga | «Cargando tus datos…», aria-busy, sin totales ficticios como sustituto de API |
| Vacío | «Todavía no hay datos», orientación contextual; en prototipo Ver ejemplo |
| Error | «No pudimos cargar la información», no afirmar modificaciones; reintento |
| Desconexión | Sin conexión con API; computadora/backend deben estar encendidos; no guardado offline MVP |
| Validación | Monto positivo con hasta dos decimales; presupuesto permite cero; error asociado/foco |
| Confirmación simulada | «No se guardó, envió ni eliminó información»; no fabricar un guardado exitoso |

En producción, no confundir vacío con error; reintentos de escritura usarán contrato idempotente, campos conservarán borrador solo con política aprobada; nunca guardar tokens en localStorage. Esos servicios aún no existen.

## Comparación visual y accesibilidad
Capturas reales de **Edge headless**, viewport 390×844 CSS px (no teléfono):
- [Inicio](browser-evidence/1-inicio-390.png), [Movimientos](browser-evidence/2-movimientos-390.png), [Presupuestos](browser-evidence/3-presupuestos-390.png), [Metas](browser-evidence/4-metas-390.png), [Perfil](browser-evidence/5-perfil-390.png).
- [Informe automatizado de navegador](browser-evidence/report.json).
- Secundarias: [categorías](browser-evidence/secondary-categories-390.png), [reasignación](browser-evidence/secondary-category-delete-390.png), [reportes](browser-evidence/secondary-reports-390.png), [privacidad](browser-evidence/secondary-privacy-390.png), [borrado](browser-evidence/secondary-delete-account-390.png), [IA desactivada](browser-evidence/secondary-ai-390.png), [facturas](browser-evidence/secondary-receipt-390.png), [ampliaciones](browser-evidence/secondary-future-390.png).

Inspección visual inicial de Inicio y Presupuestos: preserva cabecera bosque, orden saldo→ingresos/gastos→resumen, tarjetas redondeadas y tabs. Diferencias deliberadas: banner de prototipo, tamaños más grandes para lectura/tacto, espacio de cabecera mayor y menos contenido visible de una vez; colores de gráfico más oscuros para contraste. No copia nombre/fechas exactos ni marcos de teléfonos. Iconos de categorías provisionales con letras, no acabado final; identidad de logo recreada, revisión humana pendiente.

Comprobación de pares de color en Node exige ≥4.5:1 para texto normal sobre superficies previstas. **No certifica WCAG completa**: faltan TalkBack, escala de fuente Android, densidad dp real, teclado nativo, paisaje, navegación atrás y contraste en todas las combinaciones de estados del sistema.

Resultados ejecutados: `node --test frontend/prototype/design.test.mjs` 16/16 (13 pares de contraste y 3 guardias estáticas); navegador 70/70 tras esperar explícitamente el evento asíncrono `close` antes de comprobar retorno de foco. Un reensayo anterior encontró esa carrera del test, preservada en [informe fallido](browser-evidence/report-close-timing-failure.json); no se eliminó la comprobación ni se afirmó que el fallo fuera de Android. Regresión backend `npm.cmd test`: 17/17, sin repetir operaciones contra BD.

### Continuación final de wireframes — DEC-012
- `secondary.js` separa las vistas secundarias; `validation.js` concentra validación UX. Edición ahora precarga cada movimiento de la muestra, categorías cambian según ingreso/gasto; retiro se compara con acumulado de la meta elegida usando centavos BigInt, sin floats.
- Agregadas variantes 100% y cero sin gasto (ambas independientes cuando se indica). El formulario de presupuesto sigue admitiendo cero, los movimientos no.
- Todos los diálogos secundarios contemplan carga/vacío/error/desconexión y volver al diseño sin destruir borrador; son variantes elegidas manualmente, no consultas reales.
- Validación final repetida: **20/20 pruebas locales** (contraste/guardias, dinero, fechas, contraseñas, borrado y archivo reproducible); **447/447 comprobaciones en Edge**, 13 capturas. Se añaden estados de vistas secundarias, etiquetas, anchos 320/440, confirmación de descarte, precarga de edición, retiro exacto, rangos, confirmaciones y dos pruebas de Escape real. Regresión backend 17/17.
- Un intento del test nuevo emitía `change` sin propagación y no activaba el manejador delegado. Se corrigió el evento sintético a `bubbles:true`, como el evento nativo; fallo conservado en `browser-evidence/report-failure-*.json`. No se quitó la expectativa ni se confundió ese test con un fallo de Android.
- Inspeccionadas capturas de reportes e IA: conservan tarjetas, colores y legibilidad, pero usan diálogo desplazable en vez de una pantalla secundaria completa. Este patrón es del prototipo; la navegación/pantallas Angular se implementarán en fase 6. Las vistas condicionales están rotuladas desactivadas.
- [Archivo único de revisión local](mobile-review/fincontrol-review.html): CSS, SVG y scripts embebidos con CSP por hashes, sin `unsafe-inline`/`unsafe-eval` ni red. Generador reproducible; probado en Edge, no Android. No instalar APK, abrir firewall ni exponer servidor para esta revisión.
- Defecto de Escape corregido: cancel podía ser no cancelable al abrir diálogo sin activación de usuario; el navegador cerraba editor y borrador aun con preventDefault. Se intercepta keydown Escape tanto en editor con cambios como en confirmación de descarte. Primera pulsación pide confirmar; segunda cancela solo esa confirmación. Regresiones con teclado real verifican ambos comportamientos, sin simular el evento cancel. Intentos fallidos preservados; no certifica cierre nativo Android.
- Ocultar importes también oculta valores de tendencia en Inicio. Metas incorpora barra conjunta $320.00 / $1800.00 (18% redondeado), excluyendo el ejemplo independiente de sobreaporte. Campos de monto sugieren teclado decimal, por comprobar en teléfono.

## Puertas pendientes
- Comparación de capturas en teléfono físico según DERKAS §3: PENDIENTE. `adb get-state` no detectó dispositivo; solo inició el daemon ADB ya instalado, sin copiar archivos ni capturar pantalla. [Guía de revisión manual](mobile-review/README.md) y archivo único listos, sin confundirlo con la app.
- Revisión final del propietario de las variantes/flujo, logo/iconos y accesibilidad/tamaño real: PENDIENTE. La valoración inicial positiva se registra, no se inventa aprobación de esta continuación.
- Wireframes secundarios, estado 100% y formularios: COMPLETADOS como artefactos de diseño (no cumplimiento funcional RF).
- Ningún CP de API/Android se marca aprobado por estas comprobaciones. Sin fase 4, publicación ni commits.
