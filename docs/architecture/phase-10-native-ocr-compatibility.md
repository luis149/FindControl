# Fase 10 — Revisión de OCR nativo para Ionic/Capacitor

DEC-108. 2026-12-07. Evaluación **EN_REVISION**; fase 10 EN_PROGRESO,
fase 9 EN_REVISION. Responsable agente principal (Arquitectura/IA-OCR/Seguridad
secuenciales); sin revisor independiente ni aprobación humana de fase.
RF12/RF13/HU08/RNF02/07/10/RB05/06/07.

## Alcance autorizado

«Comprueba entonces» autoriza verificar la recomendación
`@capacitor-mlkit/text-recognition`: licencia, publicación, mantenimiento y
compatibilidad. No autoriza instalación, sincronización, APK, teléfono, envío de
fotos ni migración de OCR backend a dispositivo.

Ionic no incorpora por sí mismo un motor OCR. Este es un plugin comunitario de
Capawesome que envuelve ML Kit; no es un plugin oficial de Ionic ni Cloud Vision.

## Resultado verificado

- Proyecto: Ionic Angular 9.0.14, Angular 22.3.0, Capacitor core/android/cli
  **9.0.0**, confirmado también en lockfile.
- Android: minSdk26, compile/target37, Android Gradle Plugin **9.4.1**.
  No ejecutar builds para esta revisión documental.
- Registro npm: `latest` **8.2.2**, publicado 2026-10-31; ninguna versión 9.x
  devuelta por el registro al consultar. `peerDependencies` core `>=8.0.0`,
  por lo que 9.0.0 satisface el rango declarado, no prueba de funcionamiento.
- Código realmente publicado 8.2.2: desarrollo con Capacitor8, AGP8.13.0,
  Java21, compile/target36 por defecto y minSdk24. Variables del proyecto pueden
  sustituir SDK/AppCompat. Nuestro minSdk26 supera también el mínimo23 de ML Kit.
- **Discrepancia**: documentación actual anuncia plugin9.x/Capacitor>=9 activo
  y 8.x obsoleto; rama main tiene versión textual8.2.2 pero código/peer orientado
  a Capacitor9/AGP9.4.1. No confundir main/documentación con paquete npm.
  No instalar una inexistente9.x ni afirmar que main está publicado.
- Plugin **Apache-2.0**, verificado en package.json y LICENSE del paquete.
  SDK/modelos Google ML Kit sujetos además a términos propios; no calificar
  todo el motor/modelos como software Apache abierto.
- Registra mantenimiento reciente en publicación y documentación; esto no
  certifica ausencia de defectos ni compromiso futuro de soporte.

Inspección del tarball npm **solo en memoria**, sin extraer archivos, instalar
paquetes o ejecutar código descargado. 19,573 bytes comprimidos, contenido
declarado88,364 bytes, 37 archivos según npm. Verificación de integridad PASS:
`sha512-5/XZq6mDoGj6riWSAKrDOD0Kzb78ceJYbeqRZZlzhFcp/nIHfAMVkHlVZKWSRp2+OWGR1HJbrCnOtQUV0oPQlw==`.
Se leyeron package.json, LICENSE, android/build.gradle y manifiesto.
No se descargaron modelos/AAR ni se modificaron package.json/lock/Gradle.

## Funcionamiento, coste y privacidad

- `processImage({path, script: Script.Latin})` procesa archivos locales;
  Android/iOS, no navegador. No recibe automáticamente nuestro Blob/base64:
  hace falta adaptador con archivo temporal privado y propiedad comprobada,
  sin abrir rutas arbitrarias o galería. Cámara actual no expone rutas a JS.
- ML Kit ejecuta inferencia en dispositivo; no necesita una clave Cloud Vision
  ni cuenta de facturación por lectura. No se ha medido reconocimiento de la
  foto manuscrita y no se promete igual resultado que la demo Cloud Vision.
- El plugin publicado empaqueta **cinco** modelos ML Kit16.0.1 (latino,
  chino, devanagari, japonés, coreano), aunque se elija latino al ejecutar.
  Tamaño añadido debe medirse en APK; Google describe ~4MB por escritura/
  arquitectura para modelos incluidos, no multiplicar para afirmar tamaño final.
  No asumir que seleccionar Latin elimina las otras dependencias.
- Google declara que no envía imágenes/textos de entrada ni salidas OCR a sus
  servidores, pero sí métricas/configuración/identificadores de instalación e
  información técnica. Puede contactar servidores para mantenimiento.
  No afirmar «cero conexiones» o seguridad certificada. Revisar avisos y datos
  de seguridad antes de adoptar el SDK. Procesamiento sin red no convierte
  FinControl en aplicación financiera offline (RF25 sigue pendiente).
- Digital Ink reconoce trazos dibujados, no la foto del papel; no sustituye
  este ensayo por otra modalidad.

## Dictamen y próximo permiso

**Viable como candidato, compatibilidad binaria aún NO comprobada.**
No hay incompatibilidad demostrada solo por AGP diferente, pero peer permitido
tampoco basta. No bajar Capacitor, forzar peers o cambiar Gradle para aprobarlo.
No garantizar letra manuscrita por ser nativo.

Si se autoriza el siguiente ensayo: fijar publicación realmente disponible e
integridad, comprobar dependencias/compilación en aislamiento y, solo con permiso
de instalación Android, APK de revisión separado sin tocar cuenta/galería.
Probar misma foto DEC105 y fixture impresa, distinguir texto reconocido de
campos parseados, medir duración/tamaño y comprobar limpieza/cancelación.
Si la versión publicada no compila con Capacitor9, informar antes de adoptar
una revisión no publicada o proponer un puente propio con SDK latino.

Integrar en la app requiere además decisión de arquitectura: DERKAS§9 sitúa OCR
en backend. Un ensayo separado no autoriza desplazar ese procesamiento a móvil
ni cambiar contratos/consentimiento. Mantener validación y confirmación manual;
texto nativo sigue siendo entrada no confiable, no operaciones financieras.

## Contexto pendiente que no se altera en esta revisión

Tras DEC107, el propietario probó manualmente demo web Cloud Vision y mostró
comercio/importe/fecha legibles; etiqueta parece «Fecho», no garantizar parser
completo desde captura. Proyecto Cloud Vision habilitado; última pantalla de
facturación muestra **sin cuenta vinculada**. No afirmar cambio posterior.

Preparación backend Google autorizada antes de esta revisión dejó conector de
piloto, decoder aislado, CLI una imagen y plantilla/config local ignorada.
11 tests específicos pasaron; se corrigió una aserción innecesaria de lint;
suite completa/lint/typecheck finales **interrumpidos por usuario**, no certificados.
No conectado a runtime/app, ni proveedor activado por el agente. No leer secretos
o asumir el contenido actual del archivo privado a partir de su creación vacía.
Este trabajo no retoma ni activa ese piloto.

## Fuentes y verificación

- [Documentación Capawesome](https://capawesome.io/plugins/mlkit/text-recognition/)
- [Registro npm](https://registry.npmjs.org/@capacitor-mlkit%2ftext-recognition)
- [Tarball inspeccionado](https://registry.npmjs.org/@capacitor-mlkit/text-recognition/-/text-recognition-8.2.2.tgz)
- [Código main, distinto de publicación](https://github.com/capawesome-team/capacitor-mlkit/tree/main/packages/text-recognition)
- [ML Kit Android](https://developers.google.com/ml-kit/vision/text-recognition/v2/android)
- [Términos/privacidad ML Kit](https://developers.google.com/ml-kit/terms)
- [Datos declarados Android](https://developers.google.com/ml-kit/android-data-disclosure)

Inspección Git/Node22.23.5/npm10.9.9 y archivos locales; comparación de fuentes
y comprobación de integridad, sin build, lint, pruebas de OCR o dispositivo.
Solo seguimiento documental, sin commit/push/PR. Propuesta pendiente:
`docs(ocr): assess native ML Kit plugin compatibility`.
