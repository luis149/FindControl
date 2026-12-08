# Autorización de lectura y prueba agotada — DEC-132

2026-12-08. Estado EN_REVISION. Responsable: agente principal Mobile/QA
secuenciales, sin revisión independiente. Revisión humana pendiente.

## Autorización y alcance

El propietario informa que la casilla de autorización no permite otro uso.
Tras explicar la limitación de un intento y proponer aclararla, responde «ya»
fuera de Plan. Se corrigen estado y explicación; **no se autoriza más cuota**.
Se conserva la condición de instalar otro APK solo tras extracción exitosa.
RF12/RF13/HU08, RNF05/06/07/10, RB05/07.

## Cambios

- `frontend/src/app/core/receipt-extraction.ts`:
  - `canAuthorize` exige imagen, disponibilidad comprobada y ninguna operación
    pendiente. Marcar por código tampoco concede consentimiento si está bloqueado.
  - `consentHint` explica qué falta: imagen/comprobación, operación en curso,
    lectura desactivada, prueba no disponible o comprobación fallida.
  - Google no disponible muestra «Intento de prueba utilizado o plazo terminado»
    y aclara que remarcar no habilita lecturas. El contrato actual no distingue
    agotamiento de expiración; no se inventa un contador ni una causa exacta.
  - Después de un POST a Gemini se hace **un GET de disponibilidad**, sin imagen,
    sin nuevo POST ni inferencia. Máximo5s; error/plazo deja bloqueado el envío
    hasta una comprobación válida. No cambia cuota ni reintenta extracción.
  - Se conserva el resultado de lectura, incluidos campos vacíos y errores.
    Cancelación/fondo/destrucción/cambio de sesión descartan el GET tardío.
  - «Comprobar lectura» funciona también durante revisión o con borrador
    confirmado, sin borrar campos, borrador o aviso de extracción.
  - Si el servidor sí dispone de lecturas, se permite autorización nueva
    explícita; nunca se marca automáticamente.
- `features/receipt-extraction.component.ts`: motivo visible junto a la casilla,
  enlazado mediante `aria-describedby`, anunciado con `role=status`.
- `tests/receipt-extraction.test.mjs`: ocho pruebas nuevas y comprobaciones
  de la relación accesible entre control y explicación.
- Sin cambios de contrato REST, servidor, límites, persistencia o guardado.

## Evidencia

Desde frontend, con el Node portable existente:

| Comando | Resultado |
|---|---|
| `node operations/mobile-node.mjs npm test` | 208/208 PASS |
| `node operations/mobile-node.mjs npm run lint` | PASS |
| `node operations/mobile-node.mjs npm run typecheck` | PASS |
| `node operations/mobile-node.mjs npm run build` | PASS,19.194s |

Las pruebas son locales con servicios dobles. Cubren un solo POST aunque se
remarque/cancele; explicación de prueba agotada; salida vacía y fallo;
comprobación posterior fallida; borrador conservado; aborto de estado tardío;
timeout5s con reloj simulado y consentimiento nuevo si el servidor lo permite.

No llamadas reales a Google/API, lecturas de cuentas, datos personales, cuotas,
marcadores, `.env`, SQL, reinicio o reactivación de pruebas. No nuevas dependencias.
Backend no modificado;312 pruebas anteriores no se repitieron en esta tarea.

## Límites y siguiente acción

**No CapSync/Gradle/APK/install**: el teléfono mantiene APKDEC129 y aún no
muestra este cambio. Se respeta la condición humana pendiente de extracción
exitosa antes de instalar. No hay captura nueva, ensayo Android ni certificación
integral de accesibilidad.

La extracción que el humano reportó «Sin campos reconocibles» sigue pendiente.
`PASS_OUTPUT_VALIDATED` de DEC131 solo acredita esquema válido, no campos
reconocidos ni precisión. Esta corrección no resuelve ni oculta esa limitación.
Otra inferencia requiere autorización separada; no rearmar DEC129/131/128.

Rama feature/f03-violet-design; trabajo previo conservado, sin staging,
commit/push/PR. Propuesta posterior:
`fix(receipts): explain consent availability without rearming OCR trials`.
