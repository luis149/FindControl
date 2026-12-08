# Fase 10 — Ensayo nativo separado de FinControl

DEC-109. 2026-12-07. **EN_PROGRESO**, aprobación humana pendiente.
Responsable: agente principal (Mobile/IA-OCR/DevOps/QA secuenciales), sin
revisión independiente. RF12/RF13/HU08/RNF02/07/10/RB05/06/07.
Fase 10 EN_PROGRESO; fase 9 EN_REVISION.

## Resultado vigente — Android ejecutado, manuscrito NO supera aceptación

Esta sección sustituye los pendientes operativos iniciales más abajo,
conservados como historia. **Informe EN_REVISION, candidato BLOQUEADO para el
requisito completo de letra legible impresa/manuscrita**. No integración.

Usuario «yz edta» confirma conexión USB; se detectó un único dispositivo
autorizado. No se registró identificador de dispositivo en informes.
Tras completar builds e inspección, se instalaron **solo** los dos paquetes
de ensayo previamente inexistentes, sin `-r`, sin borrado o sustitución.

### Evidencia real

- [Instrumentación JSON](phase-10-native-ocr-android-0deee578-ed8f-4396-8fb3-eecb8c00350a.json)
  y [salida JUnit conservada](phase-10-native-ocr-android-0deee578-ed8f-4396-8fb3-eecb8c00350a.txt).
- Una prueba JUnit con cuatro sondas: **1 test ejecutado, 1 FAIL**,
  `LEGIBLE_PHOTO_NOT_RECOGNIZED`. No se cambia el test para hacerlo pasar.

| Sonda | Tiempo | Observación |
|---|---:|---|
| Foto manuscrita exacta DEC105 | 785 ms | Lectura completada, 33 caracteres, sin comercio/fecha/importe/USD exactos; solo etiqueta TOTAL detectada |
| Factura impresa validada | 254 ms | 128 caracteres; comercio, fecha, importe y USD exactos y tres etiquetas presentes |
| Blanco sintético | 130 ms | Lectura completada, 0 caracteres, no inventa contenido |
| Imagen corrupta | 1 ms | Rechazo del plugin |

Son sondas dentro de **una sesión**, no cuatro tests JUnit ni p95.
Se observa velocidad y reconocimiento impreso; no acredita manuscrito,
parser/formulario, operaciones financieras ni rendimiento generalizado.
Texto crudo no publicado ni guardado; informe solo señales de referencia.
Hashes de ambas copias privadas comprobados al final y `cleanup:true`.

### Compilación e integridad

- Build completo de plugin8.2.2 con Capacitor9/AGP9.4.1: **PASS**, 7m18s,
  149 tareas. No downgrade ni peers forzados. Hay deprecaciones Gradle y
  aviso de símbolos no eliminados de biblioteca ML Kit; no ocultados.
- Rebuild con reglas de exclusión de backup/transferencia: PASS, 2m27s,
  23 tareas ejecutadas/126 cached. Lint baja de 0 errores/2 warnings a
  **0 errores/1 warning**, icono ausente de harness diagnóstico.
- Rebuild final del APK de test tras fijar lectura compatible API26, limpieza
  solo de archivos efectivamente creados y reporte por `sendStatus`: **PASS**,
  46s, 7 tareas ejecutadas/126 cached. Esta versión es la instalada.
- [Inspección final APK](phase-10-native-ocr-artifacts-1c88230a-ffa8-444c-a27a-b464d66624be.json).
  Inspecciones anteriores se conservan, no son el test final:
  [inicial](phase-10-native-ocr-artifacts-5a3c8687-a1b0-4e9d-9c5c-dc924443b76d.json),
  [segundo build](phase-10-native-ocr-artifacts-a3881f58-62de-4431-8720-931a8c187c92.json).
- APK ensayo: 50,582,554 bytes,
  SHA256 `89b1456b6e4d83d081a1b7344e32c2b7818e2ef0601efe50c1ab3e0e8592f6cf`.
- APK test: 875,045 bytes,
  SHA256 `05bfd1f8205ad33cf646dc8963d5651d63f2da57ddf024a6914deeea601023e1`.
- Ambos certificados SHA256
  `745784dac29c37e1d818329d134763ddce4dc796f2f37de2a8240dab4199d92d`.
- `aapt` confirmó IDs propios y ausencia de fotos en APK principal, ambas
  presentes solo en APK de test. **Sin INTERNET, CAMERA o permisos de
  galería/almacenamiento** en ambos APK.
  APK app tiene ACCESS_NETWORK_STATE y permiso propio de receiver;
  test tiene REORDER_TASKS. No confundir consultar estado con permiso de red.
- SHA del APK habitual `ec.fincontrol.app` comprobado antes/después,
  `mainApkUnchanged:true`. No se abrió cuenta ni base/archivos privados
  habituales, no se abrió cámara/galería, no se modificaron datos financieros.
- Servidor anterior DEC104 se apagó por plazo a
  `2026-12-08T01:57:52.542Z`; no se reinició para esta prueba nativa sin API.

### Comandos finales y continuidad

- `node operations/native-ocr-trial.mjs build`.
- `node operations/inspect-native-ocr-trial.mjs --inspect-isolated-apks`.
- `node operations/native-ocr-trial.mjs build-test`.
- `node operations/run-native-ocr-trial.mjs --confirm-isolated-android-test`:
  instala solo IDs propios ausentes, registra reserva exclusiva
  `.tools/native-ocr-trial/device-attempt.json`, ejecuta instrumentación,
  guarda fallo y compara hash del APK habitual. Exit1 por fallo real del caso,
  **no por incompatibilidad de compilación**.
- `node --test frontend/tests/native-ocr-trial.test.mjs`: **6/6 PASS**, 206ms,
  incluye protección del runner. `node --check` de los tres scripts: PASS;
  `git diff --check` de seguimiento sin incidencias.
  No confundir con instrumentación ni borrar el fallo de manuscrito.

Los dos paquetes de ensayo quedan instalados, **no se desinstalan ni repiten
automáticamente**. No pedir nuevas fotos ni adaptar datos esperados. El
reconocedor nativo no es el mismo que la demo Google Cloud Vision que sí leyó
este manuscrito. Próxima decisión del propietario, sin activar cloud,
integración o cambio de alcance a «solo impreso» implícitamente.
Fase10 EN_PROGRESO/9EN_REVISION, sin aprobación/commit/push/PR.

## Autorización y separación

Propietario «si hazlo aparte» autoriza ensayo Android separado propuesto, sin
reemplazar la app ni tocar cuenta, cámara, galería o datos financieros. Solo
foto ficticia manuscrita de DEC105 y fixture impresa validada; no proveedor cloud.
No es permiso de integrar OCR on-device en FinControl ni modificar DERKAS.

- Proyecto: `frontend/experiments/native-ocr-trial/`.
- Identificador propio **`ec.fincontrol.ocrtrial`**, test
  `ec.fincontrol.ocrtrial.test`; diferente de `ec.fincontrol.app`.
- Sin login/API/SQL, sin permisos cámara/almacenamiento; manifiesto retira
  INTERNET del APK de ensayo. Verificación de permisos del APK compilado
  pendiente; no afirmar aislamiento binario desde solo manifiesto fuente.
- UI mínima de diagnóstico, no nueva pantalla ni identidad de la app habitual.
- Fotos solo en assets del APK de instrumentación, no en APK principal. Fuentes
  de imágenes no versionadas, SHA de ambas verificado antes de copiar, dentro
  de `.tools/native-ocr-trial/fixtures/`, ignorado Git.
- No instala ni usa SDKs globales, Docker o emulador. Firma debug existente,
  no firma de distribución ni almacén de sesión de la cuenta.

## Preparación ejecutada

`frontend/operations/native-ocr-trial.mjs prepare`:
- Marcador propio `.tools/native-ocr-trial/.fincontrol-native-ocr-owner`.
- Instalación npm **solo dentro del proyecto experimental** con scripts
  desactivados, sin auditoría remota automática ni cambios del package.json/
  lockfile de la app habitual: tres paquetes.
- Plugin publicado `@capacitor-mlkit/text-recognition@8.2.2`,
  `@capacitor/core@9.0.0`, tslib2.9.1; lock experimental versionado.
  Integridad plugin SHA512 de DEC108 verificada al finalizar.
- Capacitor Android9 existente referenciado sin modificar fuentes ni escribir
  salidas del ensayo en su directorio; salida build se redirige a
  `.tools/native-ocr-trial/build/`.
- AGP9.4.1, variables SDK y wrapper9.8.2 del proyecto, hash wrapper comprobado;
  sin downgrade o `--force`/`--legacy-peer-deps`, sin instalar SDK faltante.
- Se conservan las cinco dependencias ML Kit16.0.1 del plugin publicado,
  sin editar node_modules ni debilitar controles para compilar.

## Pruebas y estado real

- `adb devices`: **ningún teléfono conectado** en inspección inicial.
  No se ejecutó instalación, instrumentación ni lectura OCR en teléfono.
- `node --check operations/native-ocr-trial.mjs`: PASS.
- `node --test tests/native-ocr-trial.test.mjs`: **5/5 PASS**, 281ms:
  ID/deps separados, permisos fuente, fotos solo tests, herramientas sin
  downgrade, controles de hashes/limpieza/no texto OCR persistido.
  Estas comprobaciones estáticas **NO acreditan OCR ni manifiesto compilado**.
- `git check-ignore` de imágenes temporales y node_modules experimental: PASS.
- `git diff --check` aplicable: sin incidencias.
- Primer intento de invocación Gradle falló por sintaxis de ruta absoluta con
  espacios en CMD (`java.io.IOException` de nombre/ruta inválidos). Se cambió
  solo invocación a ruta relativa; no se atribuye a incompatibilidad del plugin.
- Segundo `node operations/native-ocr-trial.mjs build` ejecuta
  `:app:assembleDebug :app:assembleDebugAndroidTest :app:lintDebug` en proyecto
  experimental. Job **sh_25357fb320012jYhB1WNGhWPBR**, resultado aún pendiente
  al redactar esta entrada; **no declarar build o lint aprobados todavía**.

## Ensayo Android preparado, no ejecutado

`NativeOcrTest` invoca la clase del plugin publicado con `PluginCall`, registrada
en BridgeActivity/Capacitor9 y callbacks reales del SDK. Mide texto/señales:
comercio/fecha/importe/USD, etiquetas, duración, vacío y rechazo de corrupción.
No es recorrido JS→Angular→API ni integración del parser de campos.
No imprimir ni persistir texto crudo; solo métricas y booleanos de referencia.
No cambiar respuestas del modelo para satisfacer la referencia.

Casos: misma foto manuscrita y factura impresa, blanco sintético, JPEG corrupto.
Referencias mantenidas separadas del OCR, originales privados verificados al
final, eliminación limitada a temporales creados por este ensayo. El test falla
si las fotos no se reconocen; no confundir ejecución terminada con éxito OCR.

Pendiente tras terminar build:
1. Revisar APK y APK de test: IDs propios, firma debug, hashes/tamaños,
   permisos reales (sin INTERNET/cámara/galería/almacenamiento).
2. Con teléfono USB presente, instalar solo ambos paquetes de ensayo; si
   ya existen y su origen es desconocido, parar antes de sobrescribir.
   No `pm clear`, uninstall o instalación sobre la app `ec.fincontrol.app`.
3. Ejecutar únicamente `ec.fincontrol.ocrtrial.test` y registrar resultados
   reales, fallos incluidos. Sin abrir cuenta/cámara/galería.
4. No integrar motor ni cambiar contratos/arquitectura sin resultado y decisión
   humana. Si manuscrito falla, no prometer solución por ser OCR nativo.

Sin commit/push/PR ni aprobación de fase; propuesta pendiente:
`test(ocr): prepare isolated native ML Kit Android trial`.
