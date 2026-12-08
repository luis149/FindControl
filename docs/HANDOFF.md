# Handoff — FinControl

## Vigente DEC-137 — Publicación de código autorizada, no despliegue
- «haz» responde a la autorización explícita de revisión + commit + push.
  [Informe](test-results/github-update-dec137.md).
- Rama feature/f03-violet-design; origin luis149/FindControl. No tocar main,
  fusionar, abrir PR o cambiar visibilidad. Push verificado hasta `f1376e2`
  (backend `dede604`, frontend `13c00aa`), HEAD remoto idéntico y árbol limpio
  a las 21:02:47UTC. Se agrega constancia documental posterior en la misma rama.
- 313 backend/208 frontend y lint/typecheck/build/OpenAPI PASS en esta entrega.
  Capturas nuevas ficticias e historial existente revisados; sin revisión independiente.
- API continúa cerrada, PostgreSQL loopback intacto. No reactivar presentación,
  MichiConsulta/OCR, permisos consumidos o nuevas llamadas Google.
- Lectura OCR móvil sin campos, manuscritos y aprobación de fase 10 pendientes.

## Vigente DEC-136 — No reactivar nada; preparar publicación segura
- Humano cancela presentación y pide cerrar servidor para subirGitHub.
  [Cierre y límites del preflight](test-results/shutdown-github-preflight.md).
- No se creó/activó sesión5Michi+5OCRDEC136. Únicamente se inspeccionó antes
  de cancelación;no nuevos archivos de esa implementación o consumos.
- DEC135/PID21032 cerró20:49:25.002UTCvíasustop;active.jsonstopped,
  3443sinlistener/reverseADB3443retirado. No adbkillserver/procesosajenos.
- PostgreSQL5432loopback sigueactivo;no detener servicio global sin confirmar.
  No borrar bases/marcadores/.env/temporales ajenos ni rearmar ensayos.
- Rama feature/f03-violet-design/originhttps://github.com/luis149/FindControl.git.
  659tracked/940candidatos/763textos0patrones/177binariosnoauditados.
  .env/storage/firmas/APKs ignorados,rutas sensibles detectadas0.
- Pendiente revisiónvisual/historial/privacidad antes de publicar,acordar
  alcance/visibilidad/rama y permiso explícito decommit/push. No realizados.
- APK instalado sigueDEC133,SHA261bc70d…1c8d88a. OCRvacío sigue pendiente.

## Vigente DEC-135 — Esperar una lectura humana, no consumirla desde agente
- [Informe](test-results/gemini-ocr-mobile-dec135.md). Orden explícita de activar
  OCR para prueba;habilitado1intento ficticio/30min/cuenta de pruebas.
- Jobsh_25760ca6b001COH00pHpIBrYzF/PID21032,20:38:12→21:08:12UTC
  (16:08Ecuador). storage/receipt-mobile-dec135/{active,stop,reserved-1,outcome,diagnostic}.
- ContadorOCR3 al arranque, límite global elevado a4 exclusivamenteenmemoria
  con nuevoflagDEC135;scope1reserva, sin borrar/rearmarDEC128/129/131/135.
- Chat/SMTPapagados/.envintacto;APIordinariaDEC134cerrada20:37:45víasustop.
  HTTPSlive200/ready200/privados401/USB3443verificados.
- APK sigueDEC133. Humano Comprobar lectura,fixtureDescargasDEC129/
  previsualizar,consentGoogle,Enviarimagenyextraercampos. No fotos reales.
- 313backendPASS/checkscriptPASS,sinGooglecallsdelagente/cuotareservadanueva/
  APKinstall/SQLfinanciero/cuentainspeccionada/commitpushPR.
- Revisar resultado tras declaración humana; campos vacíos no son éxito de OCR.

## Vigente DEC-134 — Servidor ordinario activo para usar la app
- Nueva orden humana «Levanta el servidor». Se reutilizó lanzador sin IA/OCR:
  `node operations/start-assistant-review.mjs --confirm-dec123-local-review-ai-disabled`.
- Carpeta nueva storage/assistant-review-dec123-91kLOV; active.json running/
  PID14968/jobsh_2575c1562001GVJgbHxEhOri15. Inicio2026-12-08T20:33:11.570Z,
  cierre automático2h (aprox22:33UTC/17:33Ecuador). Archivo stop permite cerrar.
- HTTPSCAvalidada/live200/ready200/receipts401/assistant401 y USB3443 existente
  verificados. Sin reiniciar PostgreSQL, abrir cuentas o consultar finanzas.
- Gemini/OCR/SMTP forzados apagados; .env intacto, sin inferencias/quotas/
  marcadores de ensayos tocados. No reactivar OCR por esta orden.
- APK sigue DEC133/SHA261bc70d…1c8d88a. Lectura vacía pendiente.

## Vigente DEC-133 — APK con corrección de casilla instalado
- [Informe y postflight](test-results/receipt-consent-android-update.md).
  «actualiza» sustituye espera previa para esta instalación, no afirma éxitoOCR.
- APKFinControl-autorizacion-OCR-755eca6a-53c6-4f4c-bdd0-ae91fb794d9b-debug.apk
  8708848B/SHA261bc70daba8cb532c3a357b121878c4d47be14aaa9cc7e84200055cb1c8d88a.
- Install-rSuccess/hashinstaladoigual/appId10312/firstInstallTime/permisosigual,
  firma/manifiestoidénticos/23www+3extrasantiguos/Ficonosconservados.
- Capsync9.846s/Androidverify1m41s0err18avisos;208frontend previos sin cambio.
  No nuevo AndroidE2E o lecturaGoogle, cuotas/marcadores intactos.
- Ya muestra hintDEC132 en APK; humano revisa. Sin nuevas lecturas autorizadas,
  la prueba agotada no se rearma al instalar. Lectura vacía pendiente.
- No API/SQL/.env/cuenta tocados ni reinicio;DEC131 mantiene cierre original.
  SincommitpushPR,trabajoprevioconservado.

## Vigente DEC-132 — Corrección de consentimiento lista, no instalada
- [Informe](test-results/receipt-consent-availability.md). «ya» fuera de Plan
  autoriza aclarar la casilla; no concede más consultas a Google.
- ReceiptExtraction: canAuthorize/consentHint, GET de estado tras POSTGemini
  con plazo5s, sin nuevo POST. No pierde campos/errores/aviso de lectura vacía;
  reconsulta manual permitida desde revisión/borrador confirmado.
- Template con motivo visible/aria-describedby/role=status.208frontend/
  lint/typecheck/buildPASS, sin backend ni dependencias modificados.
- No APK/install: sigue condición de actualizar solo tras extracción exitosa.
  DEC131 produjo esquema válido pero humano reporta campos vacíos: no éxito OCR.
- No cuotas/.env/SQL/reinicio/cuentas/inferencias tocados. Mantener marcadores.
  Próximo: resolver lectura vacía bajo permiso de inferencia separado, sin
  certificar precisión ni rearmar pruebas. Sin commit/push/PR.

## Vigente DEC-131 — Esperar resultado del teléfono antes de instalar APK
- [Informe y evidencia](test-results/gemini-ocr-mobile-retry.md).
  Humanoautoriza1nuevoensayo yAPKsolo después de saberqueextracciónexitosa.
- Idle10scortabaespera: reproHTTPSdoblesinterrumpe10049ms,fixruta35000duranteOCR/
  restaura10000. RegresiónPASS11.56sHTTP200,312backend/lint/buildPASS.
- Nuevojobsh_2573f6e09001UswYmuKMh1j6iX/PID20116,20:01:46→20:31:46UTC,
  controlstorage/receipt-mobile-dec131/{active,stop,reserved-1,outcome,diagnostic}.
  1nuevaimagen/30min/cuentapruebas;cuotaOCRglobal3UTCsinreset,.env/chatintactos.
- DEC129cerró20:00:08UTCvíasustop,marcadorespreviosconservados. USB3443/
  HTTPSlive200ready200ocr401verificados. NoGooglecallsnuevasdelagente.
- APKen teléfono sigueDEC129SHA7c933fe2…f25341. Yaescompatibleconprueba.
  HumanoabrePerfil/Revisarfacturaejemplo,fixtureDescargasFinControl-prueba-OCR-DEC129.png,
  Previsualizar→Comprobarlectura→consentGoogle→Enviar. No confundirvista conOCR.
- Siguiente: si humanoconfirma camposéxito youtcomevalida, actualizarAPKcorregido
  sinborrar (permiso condicional ya dado). Si falla leersolodiagnósticoseguro,
  no rearmar/no otra llamada sin permiso. SincommitpushPR/cierrefase.

## Vigente DEC-130 — Falló prueba humana DEC129; no repetir automáticamente
- [Informe](test-results/gemini-ocr-mobile-failure.md):outcomeFAILED_NO_RETRY
 19:44:02.709UTC/backend503/remaining0/cuotaOCRcount2(1DEC128+1DEC129).
- No evidencia para causa remota: lanzadororiginalno conservaba diagnóstico.
  Aviso de OCR apagado engañoso para Google no disponible/intento consumido.
- Códigoavisoarreglado + callbackdiagnósticoenums/HTTPsinPII preparado;
  311backend/200frontend/lint/typecheck/buildPASS. No APKnuevo ni proceso recargado.
- TeléfonoconservaAPKDEC129/errorviejo. Repetir requiere permiso aparte/nueva
  sesiónconmarcadoresdistintos+APKnuevo;no rearmarDEC129 ni ocultarfalloconsumiendo.

## Vigente DEC-129 — Esperar prueba humana del teléfono, no repetir llamada
- [Informe/pasos](test-results/gemini-ocr-mobile-review.md).
  APKFinControl-GeminiOCR-f6f5f19d-8c7f-408d-b5a0-ba1a1a3d1e1c-debug.apk
  SHA7c933fe2f5f32a388a4cbeb927c071cb25c860a86b95b04471196bcd30f25341/
  8708848B/install-r/hashpostflight/identidad/permisosPASS.
- Backend310/frontend199/lint/typecheck/buildsync/AndroidverifyPASS0err18avisos.
- Sesiónmobilejobsh_25726d271001Y2j9to2seHKCS7/PID9628,19:34:55→20:04:55UTC,
  estado storage/receipt-mobile-dec129/active.json,stoparchivocierra.
  Runtimeoverride+allowedUserId,1intentoGoogle/cuotaOCR3compartidacontador,
  cuenta declarada luis@findcontrol.test. No leer datos/cuenta ni credenciales.
- FixtureDescargasFinControl-prueba-OCR-DEC129.png,selección/consentGooglehumanos.
  No envioautomático ni APKuninstall/clear/chat/.envedit/finanzasconsultadas.
- Resultadohumanopendiente;outcome.jsonservernoequivaleacapturaAndroid/precision.
  No rearmarDEC129/128/112/115. SincommitpushPR/aprobaciónfase10/manuscrito.

## Vigente DEC-128 — Ensayo real Gemini OCR completado y cerrado
- Humano«si» autoriza1imagenficticiaGoogle; [informe](test-results/gemini-ocr-live-trial.md).
  Run9f018326-3fc9-4b91-842f-bdba4564b9cc/HTTP200/completed/PASS/
  merchantfecha2026-12-08total20.05USDcoinciden/1395tokens.
- .envsinmodeloconfigurado: usógemini-3.5-flash-lite soloenmemoria,
  claverealexistente sinimprimir/.envhashantesdespuésigual/chatOCRsiguenoff.
- Decoderaislado+adaptador+fetchreales,buildPASS,sinservidor/SQL/APK/cuenta.
- storage/receipt-gemini-dec128/{attempt,reserved-1,result}.json ycuotaOCR
  persistente;no borrar/rearmar/repetir. Permiso1intento consumado.
- Próximo: autorizaciónaparteparaAPK/ensayoAndroidacotado,noequivaleaprecisión
  general/manuscrito/guardadofinanciero;sincommitpushPR.

## Vigente DEC-127 — Gemini OCR preparado, no activado
- Humano pide estructura para consumir API. [Informe](test-results/gemini-receipt-preparation.md).
- Motor Interactionsgemini-engine/gemini-prompt, decoder hijo existente,
  configRECEIPT_OCR_MODEgemini+GEMINI_OCR_MODEL explícito+GEMINI_API_KEY backend.
  CuotaOCR3UTCpropia storage/receipt-gemini-budget, sin tocar chat/trialsanteriores.
- APIstatusprovideropcional;extractexigeprovider_consentgoogle-gemini422si falta.
  UIavisoGoogle/consentimientoespecífico/revocaciónalrecomprobar/singuardado.
- EnsayoRAMsintético `test:ocr:gemini:live` con flag explícito, NO EJECUTADO.
  No.envreal/APKnuevo/servidor/SQL/credenciales/inferencias tocadas.
- 308backend/199frontendPASS,lint/typecheck/build/OpenAPIcheckPASS.
- Siguiente: autorización de1envíosintético/cuota ymodelocompatible, luego
  revisiónreal/Androidporseparado. Sin afirmaraprobación10/manuscrito.

## Vigente DEC-126 final — Icono F y Perfil/Reportes limpios instalados
- [Informe](test-results/launcher-cleanup-android-update.md)/postflightee456e2c.
  APKFinControl-logo-F-ee456e2c-398a-413f-ba20-c6b93fb49e44-debug.apk8708848B/
  SHAa096b6501995f2df2527ab4b440ddfe64fb3beb915ed07c119ab021d4657fe01.
- Install-rSuccess,hashinstaladoigual/appId10312/primera instalación/permisosigual.
  Firma/manifiestoidénticos/23www+3extrasantiguos/11iconosPNG verificados.
- PrimeraAndroidverify33avisos→máscaraslegacycorregidas→finalPASS1m11s18avisos.
  197tests/lint/typecheck/capsyncPASS, sinAndroidE2Eprivado.
- Humano revisa launcher/splash/limpiezaDEC125; posible caché del launcher.
  No uninstall/clear/cuenta/API/SQL/IA/cuotas/commitpushPR.

## Vigente DEC-126 — CompilaciónAndroid pendiente, no instalar antes de verificar
- HumanoautorizaAPKlimpieza+launcherlogoF. [Informe](test-results/launcher-cleanup-android-update.md).
- Androidverifyjobsh_254e4d0f5001bQDIeIMocKQo71enprogreso,no repetir/sondear.
- Evidenciafrontend/.tools/launcher-update-ee456e2c-398a-413f-ba20-c6b93fb49e44
  conservaAPKprevio4440ed…395bc yPNGlegacyantes. Nuevoforeground432/caja256.
- 197tests/lint/typecheck/capsyncPASS. Despuésverificarfirma/manifiesto/assets/
  iconos→copiaexclusiva/install-r/hashpostflight. Sin cuenta/IA/cuotas/borrado.

## Vigente DEC-125 — Limpieza UI lista en código, no instalada
- [Informe](test-results/profile-report-copy-cleanup.md). Humano solicita limpiar
  Perfil/pie/Reportes y «ya,hazlo»autoriza, no permisoAPKnuevo implícito.
- ShellsinAlertsComponent/campana/piedesarrollo; componentealertas/servicios/
  preferenciaspersistentesconservados para revisiónposteriorRF09/RF15.
- BotonesGuardar reporte/Compartir reporte,título/feedbacksinCSV,copiareducida,
  límitesocultossolodeUI(5000/5MiB/TTLsiguen). Privacidad/limpieza protegidas.
- 196tests/lint/typecheck/buildPASS,sinE2EAndroid/CapSync/Gradle/install.
  No API/Gemini/SQLtocados;ramafeature/f03-violet-design,sinstagingcommitpush.

## Vigente DEC-124 — Nombre aprobado e instalado
- MichiConsulta / «Tu asistente financiero» / «Pregúntale a Michi».
  [Informe](test-results/michiconsulta-name-update.md).
- APKFinControl-MichiConsulta-e5e72b93-a2f0-401d-9d0d-c36db5bf0938-debug.apk
  SHA4440ed836c59f24beaaf7346d11ab5afdbf57c7c8d395e99fb88410351e395bc/
  8708750B,install-rSuccess/hashpostflightigual/appId10312/firstInstallTimeigual.
- 194tests/lint/typecheck/capsync/androidverifyPASS0errores17avisos.
  Sin cuenta consultada/borrado/Gemini/cuotas/commitpush;DEC123API no reiniciada.
- Clave interna 'Asistente IA' conservada para navegación; proveedorGoogle sigue
  visible en consentimiento/privacidad. Humano revisa textos en teléfono.

## Vigente DEC-123 — API lista para revisión manual del APK
- Humano «levanta el servidor»; jobsh_254a8a706001x2FMD7PiN26FSO/PID20956.
  Inicio2026-12-08T07:58:09.231Z,límite2h. No autorizaIA.
- Comando backend: `node operations/start-assistant-review.mjs --confirm-dec123-local-review-ai-disabled`.
  Carpeta única storage/assistant-review-dec123-D1V6ws; archivo stopcierra.
  No rearmarmarcadoresDEC114/115/112 ni cuotas.
- HTTPSCAexistente/SNIlocalhost/rejectUnauthorizedtrue:live200/ready200/
  assistantstatus401. USB3443creado--no-rebind(serial148027057P015192).
- PostgreSQLyaescuchabaenloopback;sinreiniciarlo/migrar/cuenta/login.
  IA/OCR/SMTPforzadosoff,.envintacto. Humanoabreapp/Asistenteverpendiente.

## Vigente DEC-122 final — APK actualizado; revisión humana del teléfono pendiente
- [Informe](test-results/design-mascot-android-update.md)/postflight723716ad.
  Artefacto FinControl-diseno-mascota-723716ad-723e-423f-aacd-933fdce8f996-debug.apk
  8708750B/SHA62519efdea8d6518247b353abe160d15cd97c89707557e28416b954c85034f79.
- Firmaigual/manifiestoidéntico/23wwwassetsSHAigual+3extrasantiguosidénticos.
  Install-rSuccess/hashpostflightigual/appId10312/firstInstallTime/permisosigual.
- Androidverify3m0errores17avisos,JUnitUP-TO-DATE/noAndroidE2E nuevo.
  PS1 bloqueadopolíticalocal: no bypass, inspecciónNode/interactiva.NET completada.
- No cuenta/finanzas examinadas, no API/Gemini/SQL/launcher/cuotas/calls nuevos.
  Humanoabreapp,puedefallarconexiónpuesAPIapagada. No iniciar sin permiso aparte.
- Rama feature/f03-violet-design/sinstagingcommitpushPR,trabajoprevioconservado.

## Vigente DEC-122 — BuildAndroid en curso para actualizar sin borrado
- Humano«Me parece bien integralo al telefono» aprueba mascota y autorizaAPK.
  [Informe](test-results/design-mascot-android-update.md).
- Androidverifyjobsh_254a0f901001hjGN6DjofkhLGLpendiente;no repetir/sondear.
- Preflight en frontend/.tools/mascot-update-723716ad-723e-423f-aacd-933fdce8f996.
  Después firma/permisos/manifiesto/assets→copiaexclusiva→install-r→hashpostflight.
- No launcher/cuenta/API/Gemini/instrumentación ni borrado. Trabajo previo intacto.

## Vigente DEC-121 — Mascota integrada, revisar antes de APK
- DiseñoDEC120 aprobado «bello bello ñaño»; «hazme a pelusita» autoriza mascota.
- [Informe](test-results/assistant-mascot-review.md), captura
  docs/design/mascot-review/fc-mascot-1s8czM-assistant.png.
- assets/illustrations/assistant-cat.svg transparente, MascotComponent local,
  cabeceraAsistente/accesosInicioPerfil. No nombre público decidido/foto personal.
- 194tests/lint/typecheck/buildPASS/40AngularchecksPASS, Assistantreal con
  GETDOBLESapagados; ninguna inferencia/API/SQL/cuota. Assetsservercerrado.
- No APK/install/commitpush; trabajo previo conservado, revisión pendiente.

## Vigente DEC-120 — Revisar referencia aplicada y logo F suministrado
- [Informe](test-results/reference-logo-review.md) y captura
  docs/design/reference-logo-review/fc-reference-h6DDUw-home.png (390×1200).
- LogoFdearchivo«Cuatro logos modernos de FinControl.png»→WebP256×249/8820B,
  hash12dcb9b6…114e; originalhashc822e3cf…b971intacto. No launcherAndroid todavía.
- BrandComponentimglocal, cabeceracampana/perfil(sinavatarficticio), saldoondas/
  SVGcarteradecorativo, tiles/métricasdegradadas/donutlíderexacto. Saldooculto
  por defecto/fecha según zona/mesdesplegable/reglasfinancieras intactas.
- 192tests/lint/typecheck/buildPASS;35checksReportingComponentREAL+ChoiceREAL,
  servidoresDOBLES RAMsoloenentryreview. assetsservercerrado/fixturesfueraWWW.
- Normalwww/assetscontienelogo+walletidénticosafuentes,READMEignorado.
  AntiguasláminasHTMLadaptadasalogo conreview-brand.mjs,sinusarSVGhojaantiguo.
- No APK/install/CapSync/Gradle/API/Gemini/SQL/cuota/commitpush;esperarrevisión.
  Pelusita pendiente. Ramafeature/f03-violet-design/trabajoprevioconservado.

## Vigente DEC-119 — Revisar paleta oscura amatista, controlesDEC118 intactos
- Usuario pide oscuro como alprincipio/moradoquecontraste y «ya» fueraPlan.
  [Informe](test-results/dark-amethyst-review.md) y docs/design/dark-amethyst-review/
  fc-amethyst-clV0CG{.json,-home.png,-form.png,-signup.png,-selector.png,-overview.png}.
- Fondo0c0f19/superficie171b2b/campos23283d/accentc4b5fd/
  primario7c3aed→5b21b6. TokenRGBIonic/color-schemedark sincronizados.
  Solo CSS/colores del brillo de iconos; CVA/HTML/negocio sin cambios.
- 189tests/lint/typecheck/buildPASS/29checksAngularrealaisladoPASS,
  contraste comprobado y geometríamoderna preservada. Assetsservercerrado.
- No APK/install/backend/IA/cuotastocadas, no mascota niRF21persistente.
  Esperar revisión humana. Rama feature/f03-violet-design, sin stagingcommitpush.

## Vigente DEC-118 — Revisar nueva dirección clara y paneles de selección
- DEC117 no aceptado: humano rechaza Inicio/botones/formularios/color oscuro.
  Pide en Build cambiar también registros y pantalla de select.
- [Informe](test-results/lavender-controls-review.md) y docs/design/lavender-review/
  fc-lavender-dgaZRy{.json,-home.png,-form.png,-signup.png,-selector.png,-controls.png}.
- Nueva paleta lavanda clara, fuenteslocales/botonespíldora/camposrellenos.
  SharedChoiceComponentCVA/12selectores; required/vacíosUUID/labels/fieldsetdisabled/
  cancelar/foco/limpieza conservados. Fechas/cámara/compartir siguen nativos.
- 188frontend/lint/typecheck/buildPASS,27checksAngularreal/selectorrealPASS.
  Buildreviewseparado.tools/design-review; entrysrc/review no está en www(17JScheck).
  Servidor efímeroassetscerrado,sinAPI/SQL/Gemini/cuentasprivadas.
- Fallosconservados EnterCDP/foco e inventarioids estáticos, corregidos sinrelajar
  validación. APKtelefono sin modificar. No Pelusita antes de nueva revisión.
- Rama feature/f03-violet-design,trabajo previo conservado,sin stagingcommitpush.

## Vigente DEC-117 — Revisar diseño antes de Pelusita
- Paleta aprobada por «Ya esta bien, continua con el diseño».
  [Evidencia](test-results/violet-design-review.md), láminas HTML/PNG
  docs/design/layout-review/fc-design-ZNRPjd*; overview uneInicio/Movimientos.
- Tipografía local(displayBahnschrift/Aptos/SegoeUI/Roboto), tarjetas26px,
  campos52px, navSVG, iconostile48px/carrito/taxi/libros/botiquín.
  No modelos3D/fuentesdescargadas. Robot actual se conserva hasta mascota.
- Planificación ahora pasa is_global real al icono, antes usaba fallback.
  Sesión/contratos/cálculos/consentimientos intactos; no backend cambiado.
- 185tests/lint/typecheck/buildPASS/17Edgechecks320390768+zoom/foco/reducedmotion.
  Primer184/185 por parserhexsinfonttoken, corregido inventariotokensgeneral.
- feature/f03-violet-design creada sin perder trabajo previo, no stagingcommit.
  No syncCapacitor/Gradle/APK/ADB/install/API/Gemini/SQL nuevos.
- Próximo: revisión humana de diseño; mascota SOLO tras autorización siguiente.

## Vigente DEC-116 — Esperar revisión de colores, no iniciar diseño aún
- [Informe](test-results/palette-violet-review.md), captura y HTMLlocal
  docs/design/palette-review/fc-palette-VYQsoh*.
- Negroazulado/violeta de adjunto humano, tokens--fc-* aplicados en frontend.
  Distribución/fuente/pathsiconos intactos. Ingresosmenta/gastosrosados.
- 182frontend/lint/typecheck/buildPASS; lámina aisladaEdge4checksPASS.
  No AngularE2E/Androidnuevo; APKinstalado todavía tiene paleta anterior.
- Orden humano: colores→revisión/aprobación→diseño(figuras/letra futurista,
  comprascarrito/transportetaxi)→mascotainspiradaPelusitasin gafas/nombrependiente.
- API/Geminipermanecenapagados, cuotas/marcadores sin tocar. No reactivar,
  instalarAPK/commitear/continuardiseño sin permiso. Trabajo previo preservado.

## Vigente DEC-115 cierre — No servidor/IA activos
- Humano confirma prueba satisfactoria y autoriza cerrar fueraPlan.
  Jobsh_2541bfe34001V5J6eccsO36xoqfinalizóapi_stopped05:36:49.678UTC.
- Estado assistant-mobile-dec115stopped,puerto3443sinlistener.
  reserved-1único/globalcount3=2DEC112+1DEC115;tokensmóvilesnoregistrados.
  remaining_attempts0significacerrado,no5gastados. No rearmarmarkers/contador.
- Cuenta y datos no borrados. Revisiónhumanafavorable,aprobaciónintegralfase
  pendiente. Siguientetarearequiereinstrucción,nonuevoarranqueautomático.

## Vigente DEC-115 — Sesión Gemini humana activa, cinco nuevos intentos
- [Informe/instrucciones](test-results/phase-11-gemini-mobile-session.md).
  Humano autoriza cuenta `luis@findcontrol.test` declaradaficticia, hasta5.
- Jobsh_2541bfe34001V5J6eccsO36xoq/PID15768,1hdesde05:24:14.918UTC.
  API3443HTTPS/CORSlocalhost/USBexistente. DEC114cerrada05:24:05UTC.
- RuntimeoverrideGemini+allowedUserIdsolo para IDresueltoporservidor;
  statusPOST/preferencesIAotrascuentasfalse/denegadas,sinagregadosajenos.
- storage/assistant-mobile-dec115/{active,attempt,reserved-N}.json: NOrearmar,
  stoppara cierre. Cuotaglobalstorage/assistant-budget/daily.jsoncount2previo,
  techo7(2DEC112+5DEC115),limitesesión5persistentesinreembolsos/reset.
- .envAI_ENABLEDfalsepermanece,modelofijoenmemoria900tokenssalida/OCRSMTPoff.
  298backend/lint/typecheckPASS; preparacióntokensnuevos0,humanoensayapendiente.
- Máximo3porusuario/min; avisar esperar60s si límite. No APKnuevo/loginagente/
  lectura movimientos/cambio datos. Fase11EN_REVISION,sincommitpushPR.

## Vigente DEC-114 — Servidor temporal de revisión activo
- Permiso «si» solo servidor local/visual sin Google. Job
  sh_25413301b001LgzPOg40advzS0 con límite externo7300s e interno2h.
- `operations/start-assistant-review.mjs --confirm-dec114-local-review-ai-disabled`
  fuerza AI_ENABLEDfalse/OCRdisabled/SMTPdisabled sin editar.env.
  CORSsolohttps://localhost,fincontrol_dev_app,loopback3443.
- HTTPSstrict live200/ready200/assistantstatus401; USB3443creado--no-rebind.
  Sin autenticación privada/cuenta/finanzas, no Gemini nuevo ni quota tocada.
- Estado backend/storage/assistant-review-dec114/active.json; cierre mediante
  archivo stop en esa carpeta o plazo. No borrar ni rearmar estado automáticamente.
- Humano abre app→Perfil→AsistenteIA, debe estar pendiente; no afirmar pantalla
  revisada físicamente por agente. Fase11EN_REVISION, otras sin aprobación.

## Vigente DEC-113 final — Actualización instalada, revisión humana pendiente
- [Informe](test-results/phase-11-assistant-android-update.md) y postflight6277f5d6.
  APK `FinControl-fase11-asistente-gemini-debug.apk`8708468B/
  SHA68be2a4848c8a1d044e30af6785552ef9d05e4841f90f41b0519b9a9d44ee087.
- Install-rSuccess/hashinstaladoigual/mismacert745784da…99d92d/
  manifiestoidéntico/20assetswwwSHAigual+3extraspreexistentesidénticos.
  appId10312/firstInstallTime/permisosconservados; sin clear/uninstall/login.
- Frontend180/lint/typecheck/buildsyncPASS; Androidverify2m47s0errores17avisos,
  tareasJUnitUP-TO-DATE, no nuevas pruebas físicas. No APKtest instalado.
- No se abrió app/cuenta, API sigue apagada, no Gemini/env/SQL ni quota tocados.
  Humano debe revisar pantalla; sinAPI puede fallarconexión. Activación requiere
  otro permiso; DEC112 consumado/no rearmar. ActualizaciónEN_REVISION/no aprobación.

## Vigente DEC-113 — Build Android en curso, no instalar hasta validarlo
- [Plan/evidencia](test-results/phase-11-assistant-android-update.md).
  Humano autoriza APK sobre app habitual, no borrado ni activaciónGemini.
- Preflight6277f5d6 en frontend/.tools/assistant-update-* conserva APKantes
  SHA9a6df8c1…281e/cert745784da…99d92d/appId10312/firstInstallTime.
- Frontend180/lint/typecheck/cap:syncPASS. Androidverifyjob
  sh_25409b14c0012md4Al1yAPGZVp pendiente; esperar notificación, no poll/repetir.
- Después: firmas/permisos/assetsSinClaves, copiaexclusiva/install-r/hashpostflight.
  Sin cuenta/Keystore/SQL leído ni API/Gemini activado; DEC112 no repetir.

## Vigente DEC-112 — Dos intentos reales consumados, no volver a ejecutar
- [Informe](test-results/phase-11-gemini-live-trial.md) y JSONc741d1e1:
  Gemini3.5FlashLite2HTTP200; resumen exacto/negativa a escritura;930tokens.
  Semántica revisada por agente solo en estos casos, aprobación humana pendiente.
- `credentials.ts` acepta punto de credenciales opacas, config/conector comparten
  validador; runner `operations/gemini-assistant-trial.mjs` fija modelo/preguntas/
 2intentos/synthetic y markerwx consumible, sin SQL/listener/cuenta.
- `storage/assistant-trial-dec112/attempt.json` +reserved1/2 preservados;
  presupuesto compartidoUTC2026-12-08count2, lockruntime ausente/cerrado.
  No borrar/rearmar ni reejecutar aunque sea otro día; no ampliar cuota por suposición.
- `.env` leído privadamente, nunca impreso/modificado; hashinternoigual,
  AI_ENABLED false/GEMINI_MODEL vacío. Modelo solo ensayo en memoria.
- 296backendPASS/build/lint/typecheck;frontend180 previo sin cambio/ensayo nuevo.
  Apphabitual sinUIasistente instalada, APIapagada; falta E2E/móvil/revisiónhumana.
- Esperar permiso distinto para APK/prueba móvil/activación persistente y datos.
  11EN_REVISION/9EN_REVISION/10EN_PROGRESO, sin commit/pushPR; OCR/auditoría aplazados.

## Vigente DEC-111 — Asistente preparado ahora para Gemini
- [Informe vigente y siguiente paso](test-results/phase-11-gemini-preparation.md).
  Elección humana Gemini/«ya» autoriza adaptación, no activación ni gasto.
- `gemini.ts` Interactions REST/revisión2026-05-20/storefalse, prompt común;
  config/runtime solo Gemini, OpenAI conservado sin wiring/fallback.
- UI y provider status Gemini; consentimiento advierte tratamiento gratuito.
  Mismos límites/autorización/agregados, sin acciones financieras.
- 294backend/180frontendPASS, lint/typecheck/buildPASS; plantilla Gemini vacía.
  No leer/añadir claves automáticamente. Propietario la configura localmente en
  backend/.env con AI_ENABLED false y confirma modelo/permiso antes de ensayo.
- Sin proveedor real/SQL/Android nuevos ni APK habitual actualizado.
  Revisión humana pendiente; 11EN_REVISION/9EN_REVISION/10EN_PROGRESO.
  Rama y trabajo previo preservados, sin commit/push/PR; OCR/auditoría aplazados.

## Vigente DEC-110 — Preparación de asistente lista para revisión
- [Fase11](phases/phase-11.md) / [informe y activación futura](test-results/phase-11-assistant-preparation.md).
  Autorización humana de preparación, nunca clave/gasto/envío implícitos.
- Backend `modules/assistant/` real Responses, desactivado por defecto;
  config/runtime/app/preferences/OpenAPI47operaciones33rutas conectados.
  Frontend `core/assistant.ts`, `features/assistant.component.*`, accesos
  Inicio/Perfil, consentimiento y conversación RAM sin respuestas predefinidas.
- 290backend/179frontendPASS; build/lint/typecheck registrados. Nueva prueba
  backend incluida en `npm test`; dobles offline, sin proveedor/SQL real nuevo.
- No leer ni añadir secretos, activar motores, arrancar servidores, instalar
  APK ni consultar cuenta automáticamente. El APK habitual aún no tiene esta UI.
- Revisión humana pendiente, sin revisión independiente. Fase11 EN_REVISION,
  9 EN_REVISION/10 EN_PROGRESO; OCR manuscrito/auditoría integral aplazados.
- Rama existente `feature/f10-receipt-review`, muchos cambios previos preservados;
  sin staging/commit/push/PR. Revisar/separar alcance antes de proponer commit.

## Vigente DEC-109 final — Ensayo separado ejecutado, no integrar candidato
- [Evidencia](test-results/phase-10-native-ocr-trial.md): build7m18sPASS,
  backup/transferencia excluidos y rebuild2m27sPASS; finaltestAPK46sPASS.
  Lint0errores/1warning(iconoharness), no downgrade.
- ConUSBconfirmado«yz edta», packagesec.fincontrol.ocrtrial/.test ausentesantes,
  instaladossin-r/clear/uninstall. Reporte0deee578-ed8f-4396-8fb3-eecb8c00350a:
  Android1JUnit/4sondas/1FAIL LEGIBLE_PHOTO_NOT_RECOGNIZED.
  Manuscrito785ms/33chars/sinmerchantdateamountUSD; impreso254ms128chars
  valores+labels correctos; blanco130ms0chars/corrupto1msrechazado/cleanuptrue.
- APKmain89b1456b…2f6cf/50582554B; test05bfd1f8…23e1/875045B.
  Inspectorfinal1c88230a-ffa8-444c-a27a-b464d66624be, permisossinINTERNET/
  CAMERAgallery/storage. AppACCESS_NETWORK_STATE+permisiopropio, testREORDER_TASKS.
  Certificadoigual745784da…d92d; fotos solo APKtest. SHAhabitualbeforeafterigual.
- run-native-ocr-trial.mjs reserva device-attempt.jsonwx antesinstalar;
  no repetirsinpermiso/revisarestado, scriptsrechazanpaquetesyaexistentes.
  APKsensayoquedaninstalados; no retirar ni tocarapphabitualautomáticamente.
- TextoOCRsóloRAM, señalesJSON/archivoJUnitfallidoconservado. No test
  JSAngular/API/parser ni seguridadcertificada. No pruebasnuevas de backend.
- EvaluaciónEN_REVISION/candidatomanuscritoBLOQUEADO/10EN_PROGRESO/9EN_REVISION.
  Próximo decisiónhumana, no adoptar soloimpreso/sustituirmotor/activarcloud.
  DEC104APIseapagóalplazo2026-12-08T01:57:52.542Z,noreiniciada; no necesita API.

## Vigente DEC-109 — Ensayo nativo separado EN_PROGRESO
- Autorización «si hazlo aparte» para APK separado sin cuenta/galería/cámara.
  [Archivos/comandos/estado](test-results/phase-10-native-ocr-trial.md).
- Proyecto `frontend/experiments/native-ocr-trial`, IDec.fincontrol.ocrtrial,
  .test propio. npm3paqueteslocales/plugin8.2.2/core9/lock propio/integridadPASS;
  deps/Gradleapphabitual no cambiados. Assets fotos solo instrumentationAPK.
- `operations/native-ocr-trial.mjs prepare` completado; build con wrapper/
  AGP9.4.1/SDKexistentes, no downgrade/SDKnuevo. Primera invocaciónrutaabsoluta
  falló; ruta relativa corregida. Segundo build jobsh_25357fb320012jYhB1WNGhWPBR
  pendiente de notificación; no poll ni afirmarPASSsinresultado.
- 5 testsestáticosPASS/nodecheck/ignorePASS. No dispositivo enADB, no install/
  OCRreal/SQL/servidor/commitpush/aprobación. Siguiente inspecciónAPKIDs/
  permisos/signhashtrasbuild; luego conectarUSB para ensayo aislado.
- Java prueba PluginCall→plugin→SDK, no JSAngular/API/parser. Criterios
  detectan valores sin pasar respuesta al OCR; guardar solo métricas/booleanos.
  Fuentes/fotospropias SHA verificadas/cleanup propio, no dar por resuelto.

## Vigente DEC-108 — Revisión nativa terminada; esperar permiso de ensayo
- «Comprueba entonces» autoriza solo licencia/compatibilidad de plugin recomendado.
  [Hallazgos y fuentes](architecture/phase-10-native-ocr-compatibility.md).
- Capacitor9.0.0/AGP9.4.1/min26/SDK37 reales; npm text-recognition8.2.2
  publicado2026-10-31/Apache2/peer>=8/desarrolladoCap8/AGP8.13. Tarball19,573B
  inspeccionado en memoria y SHA512verificado, sin instalar/ejecutar.
- Docs/main orientadosCap9 con versióntextual8.2.2; npm no9.x. No degradar
  ni forzar compatibilidad. Viable candidato, build y manuscrito no probados.
- Empaqueta5modelosMLKit16.0.1; Latin no reduce dependencias. Modeloslocales,
  métricasGoogledeclaradas/no prometercero red. Requierearchivo localprivado;
  camaraactualBlob/base64sinrutas. Integración ondevice requiere decisión
  arquitecturaDERKAS§9, no autorizada implícitamente con evaluación.
- Pendiente anteriorGoogle: conectorbackendpiloto+CLI+decoder+envprivado creado
  desactivado,11testsPASS; lintfixhecho; finaltest/lint/typecheckinterrumpidos.
  No conectado a app/runtime. No leer claves ni reactivar. Últimacaptura
  CloudVisionhabilitado/sinfacturación; demo mostrótextolegible/etiquetaFecho.
- Esta revisión no cambia código/dependencias/Gradle/APK/SQL/cuenta/servidor.
  Sin pruebasAndroid ni build/nuevoOCR. EvaluaciónEN_REVISION/10EN_PROGRESO/
  9EN_REVISION; sin aprobaciónfase/commitpush. Siguiente permiso: ensayoaislado.

## Vigente DEC-107 — No integrar el candidato PaddleOCR ensayado
- Humano «si» autoriza dependencias aisladas/pesos oficiales/prueba local sin
  enviar fotos. [Informe, comandos y límites](test-results/phase-10-paddle-trial.md).
- `backend/storage/paddle-ocr-trial`: marcador propietario, Python3.11.14 portable
  uv sin PATH/registro, venv61paquetes/lockhashes/pesos13.1MB/total~1.55GB.
  No borrar automáticamente. Python3.14.6 previo real descubierto por uv,
  sin modificarlo. aistudio-sdk transitivo sin licencia declarada: no certificar
  licencia/distribución; candidato no integrado.
- Scripts prepare-paddle-trial.py, paddle-ocr-trial.py, verify-paddle-ocr-trial.mjs,
  assess-paddle-ocr-trial.mjs, .in/.lock, sin package.json o código productivo.
- OCR real informe855c97f7-f99b-461f-952b-4d03f28a8bcc: manuscrito17chars/allnull
  frío8.259s/caliente5.224s; impreso TIENDAALFA/fecha/20.05 (falla comercioexacto).
  4 controles financieros correctos, positivos exactos0/3. Arranqueprimer
  resultado88.489s/pico1024659456bytes. Originales hash intacto.
- Red Python bloqueada previamente (4intentos bibliotecas rechazados);
  no sandboxSO certificado ni fotos enviadas. Texto solo pipe descartado.
  AST/Nodecheck/flagrechazado/pipcheck61/ignorePASS; sin suitesprodnuevas.
- Candidato no aceptado/informe EN_REVISION/fase10EN_PROGRESO/9EN_REVISION.
  No API/APK/SQL/reinicio/commitpush/aprobación. Próximo: decisiónhumana de
  pilotoexterno (consentimiento específico/proveedor/costes) u otra investigación
  local; no instalar/activar otra cosa ni pedir nuevasfotos automáticamente.

## Vigente DEC-106 — Próximo permiso: ensayo local de OCR manuscrito
- «Hazlo» autoriza evaluación documental, no instalar ni enviar fotos afuera.
  Usuario exige letra legible tanto manuscrita como impresa; luz/enfoque a su cargo.
- [Evaluación, fuentes y protocolo](architecture/phase-10-handwriting-evaluation.md).
  Propuesto PaddleOCR ligero/latino en CPU aislado primero. TrOCR requiere líneas;
  GOT ejemplo NVIDIA/código remoto, no primera opción. Google/Azure manuscritos
  documentados, requieren consentimiento externo/costes separado.
- i5-7200U/2C4T/8GB, libre~1.5GB temporal/HD620; python/py solo aliasWindowsApps.
  No runtime real ni desempeño comprobados. No paquetes/pesos/APK/API/SQL tocados.
- Esperar autorización de entorno aislado/dependencias/pesos oficiales antes
  del ensayo ciego de fotoDEC105+impresa+negativos. Fijar versiones/licencias/
  tamaños/hashes antes de descarga. No timeout15s ampliado ni integración implícita.
- Diagnóstico previo abierto, evaluación EN_REVISION, 10EN_PROGRESO/9EN_REVISION.
  Sin revisión independiente, commit/push/PR o aprobación humana de fase.

## Vigente DEC-105 — Manuscrito: OCR falla antes del parser, caso reproducido
- Humano autoriza«hazlo»comparar foto y«Ya está»al copiar archivo privado.
  EncontradoWhatsApp Image2026-12-07at19.06.22.jpeg193486bytes/
  SHA93b525e2064408fa242998229c3b73807566891ab9b5d9af2b3ba6f3dbcbc7c3.
- Nuevooperations/diagnose-handwritten-receipt.mjs: pathflaghashfijos/preload
  sinred/modelosverificados/sinrawguardado/sinAPI/SQL/SHAoriginalintacto.
- Informe45046384-b2b9-42cd-ab94-279df3b2db39: producción2.922s todosnull,
  AUTO0charsconf95,SPARSE94conf45,BLOCK128conf36; todos sinlabels/moneda/
  comerciofechaimporteexactos. Parserreferenciahumana sícorrecto(NO salidaOCR).
- [Diagnóstico](test-results/phase-10-handwritten-diagnostic.md). No adaptarparser
  aresultadosadivinados. Conf95con0charsnoeséxito. FotoWhatsApprecibida,nohash
  cámara/BlobAndroidoriginal; casodiferentedeWord, no extrapolar.
- Caso de esta fotoBLOQUEADO/diagnósticoEN_REVISION/10EN_PROGRESO/9EN_REVISION.
  Sin cambios productivos/testsregresión/APK/API/SQL/commitpush/aprobación.
  Siguiente decisiónhumana OCRimpreso/revisiónmanual o evaluarmanuscrito con
  consentimiento separado para cualquier proveedor/coste/envío.

## Vigente DEC-104 — API temporal nueva disponible
- Usuario «Levanta el servidor» para comparar papel frente a foto deWord.
  Confirmado puerto libre/active stopped/stopausente/USB3443presente.
- Estado anterior archivadoUUID; launcherexistente conRECEIPT_OCR_MODElocal
  solo entorno, jobsh_252f12f24001lq45W1dsl8B5tH/PID19964/max2h.
- HTTPSconCA/SNIlocalhost/TLSestricto/CORSexact:live200/ready200/ocr401PASS.
  Sin login/fotos/SQL/APK/cuotasalteradas. Esperar humano prueba ficticia.
  Cierre cooperativo mediante storage/mobile-development/stop; conservar datos.
  No aprobaciónfase ni commitpush;10EN_PROGRESO/9EN_REVISION.

## Vigente DEC-103 — Error de extracción, normalización gris lista para retest
- Humano foto/previewOK pero extraercampos falla; «revisa» diagnóstico.
  API099PID5920/USB3443presentes, log50323:38:48Zcompatible/no causas ni rutas.
- DefectoSharp reproducido: JPEG2592241→PNGRGB9178674>5MiB. Grayscale()
  solo mantiene3canales. toColourspace('b-w') en normalize/enhance asegura
  1canal,3020520/3035358bytes, mismasdimensiones/sinmetadatos.
- 14/15testsantesfallo→15/15después;266backend35.257s/buildlinttypecheckPASS,
  7variantes/5layouts/4APIinjectmotorPASS. Reportes enlazados en
  [evidencia103](test-results/phase-10-receipt-normalization.md).
- APK9a6d…281e intacto/noAPKnuevo; hijonuevo importa distactualizado.
  APIlive200ready200ocr401TLSestrictoCORSexact/USBverificados, sin reinicio/
  extender2h. API099inicio21:52Z/plazo2h: no asumir activa trasplazo.
- Siguientehumano reintentoúnico ficticio consentido; no afirmar caso resuelto
  ni accederfoto/cuenta/guardar gasto. Si persiste diagnosticarotra causa.
  EntregaEN_REVISION/10EN_PROGRESO/9EN_REVISION/sincommitpush/aprobación.

## Vigente DEC-102 — EXIF retomado y pruebas sintéticas autorizadas
- FINALvigente: APK `FinControl-fase10-camara-normalizada-debug.apk`8708468bytes/
  SHA9a6df8c1016c566ae60bf934d0461d19eee2a4aee19463495ba98ff91e0b281e,
  copiawx/firmaV2certigual/permisos/20assets/helperDEXverificados.
  install--no-streaming-rSuccess/hashinstaladoigual/cuentadatosconservados.
- Tests167frontend/24JVM/buildlinttypechecksyncPASS, Android0err17avisos.
  Ensayob4af9521-3b7f-4e68-b6ba-6193e15f9930 **3/3AndroidPASS0.177s**:
  108MP/reducción/>5MiB/orientación90/GPS/ausenciaAPP1APP2APP13COM/corrupción.
  TestsAPK15abafdf…d0d60b; no cámara real/cuenta/fotos/finanzas operadas.
- Postflightappsinproceso; API099PID5920live200ready200ocr401CORS204TLSestricto,
  reverse3443restaurado, sinreinicio/extensión2h. MantenerPC/USB.
- Siguiente humano abreapp→fotoficticia→preview→OCRconsentidoycampos;
  no gasto. EntregaEN_REVISION/10EN_PROGRESO/9EN_REVISION/sinaprobación.
  Historialparcial inferior conservado, no resultadoactual.
- ACTUAL:app795d20f5…6722 instalada-rsinborrado, pero2ensayos3tests/2fallos
  conservados78bff38c/757edeee por metadatos. Orientación0 es defaultvirtual
  AndroidX confirmadoenfuente; se reemplazóassertnull por inspecciónsegmentos
  estricta, que detectaAPP1/2/13/COMenJPEGgenerado. No afirmarGPSfiltrado.
- AñadidoReceiptCameraJpeg.stripmetadata sinleerEXIF; consume/wipeinput,
  conserva píxeles/tablas y3JVMtests. Jobsh_252d7bf7a001xfn6YlBQtWd7Bd
  frontend+Androidverify en curso; después validar/nuevoAPKwx/install-r/
  reensayoclasetreschecks. No repetir binario fallido idénticamente.
- Fuentes y fallos documentados en [informe](test-results/phase-10-camera-exif-update.md).
  No PASSfinal ni cierre9/10; no cámara/cuenta/fotos/SQLoperados.
- Humano pidependientes y«ya»fueraPlan: añadirAndroidXExifInterface1.4.2,
  revalidar/actualizarsinborrardatos; pausa101 sustituida.
- «Sí, probar (Recomendado)»autoriza3testsAndroid108MP/>5MiB/corrupción,
  no abrir cámara/galería/cuenta. Clase aisladaReceiptCameraNormalizerTest,
  subdirnormalizer-test-UUID propio por test/cleanup exacto.
- Job `sh_252cd677c001cR4nMtELqaLNWH` frontend/lint/typecheck/build/sync/
  Androidverify en curso; asegurar cambioaislamiento en build final.
- [Evidencia/plan](test-results/phase-10-camera-exif-update.md). NoAPKinstalado
  ni testsAndroidreal todavía. API099PID5920presente/reverseausentepreflight.
- Siguiente validarfirma/assets/AARhash→copywx→install-r→solo3testssintéticos.
  Sin cuenta/fotos/SQL/gastos/commitpush/aprobación9/10.

## Vigente DEC-101 — Normalización BLOQUEADA por decisión humana
- «hazlo» autoriza adaptar cámara sin ajuste de calidad. NuevosSizing/
  Normalizer y openSource:48MiB/200MPmáx→decode muestreado→2048lado/5MiB,
  EXIForientaciónaplicada y descartada, revocarURI/retiraroriginalantesresolve.
- Job `sh_252a8820c001MEpu87F0Cvgj6i` completado167frontend/lint/typecheck/
  Angularbuild32.422s/sync0.474s/Androidverify3m40sPASS,21JVMnuevosejecutadosPASS.
  Recheckfrontendúltimosguards167/167PASS2.962s. Android0errores18avisos:
  nuevoEXIFinterface advierte seguridad deandroid.media.ExifInterface.
- Fixture108MP interna preparadaSHA6d6fc2fd…8edf9d enfrontend/.tools.
- [Evidencia y límites](test-results/phase-10-camera-normalization.md).
  Tras «Sí, actualizar», propietario elige **«Dejarlo pendiente»** ante propuesta
  deañadirAndroidXExifInterface1.4.2: NOdeps NIinstalar hasta decidirorientación.
  No dependenciaañadida, no instalación, no instrumentaciónejecutada ni cámara.
- App anteriorSHA d1c9eb18…590a sigueinstalada/preflight, sin reducción.
  Código preservado; noAPKfinalenraíz/firmaassets nuevos ni aprobación.
  Siguiente pedirdecisiónEXIF; si autoriza, corregir y revalidar antes de instalar.
- Sin SQL/cuenta/API/nuevasdeps/commitpush/aprobaciónfase;10EN_PROGRESO/9EN_REVISION.

## Vigente DEC-100 — Mejoras OCR listas para retest ficticio
- Declaración humana: archivo reconoce campos salvohora, NO GUARDADO/limpiezaOK.
  FotoWordpreviewOK pero extracciónparcial/totalnull; causa exacta no determinada.
- Autorizado «Cambia, quiero que pueda reconocerlos sin probemas».
  ParserespaciosUSD$/continuaciónnumérica y mejora contraste en segundaSPARSE.
  Sin adivinar dígitos, ignorar contradicciones o cambiar límites15s/2lecturas.
- 265/265backend/build/lint/typecheck/syntaxPASS;7variantes+5layouts+
  4motor+4APIinjectOCRrealPASS. [Evidencia](test-results/phase-10-ocr-photo-improvement.md).
- API099PID5920/USB3443/HTTPSlive200ready200ocr401verificados, sin reinicio
  ni extender2h; hijo nuevo importa dist actualizado en siguiente envío.
- Siguiente humano fotoFICTICIA→preview→consentir→extraer; esperar campos/mensaje.
  No APKnuevo/SQL/cuenta/gastos/commitpush/aprobación9/10 ni precisión universal.

## Vigente DEC-099 — API/USB listos, esperar lectura humana
- 2026-12-07 «hazlo» autoriza reabrir conexión para archivo ficticio VALIDADA.
- JobAPI `sh_2527dd970001xtHrb0E1WoP3AN`, PID5920,
  inicio2026-12-07T21:52:18.913Z/temporizador2h, OCRlocal solo entorno proceso.
- Estado stopped anterior archivadoUUID; sin borrar ni modificar env/datos.
  Reverse3443 creado/verificado; live200/ready200/privados401/CORS204/TLS PASS.
- Teléfono despierto/desbloqueado; archivo VALIDADA SHAigual. Sin reinstalar.
- [Evidencia, comandos, fallo inicial y cierre](test-results/phase-10-ocr-reconnect.md).
  Esperar humano: seleccionar archivo→preview→comprobarOCR→consentir→extraer;
  esperado TIENDA ALFA/2026-12-04/20.05. No gasto, no cámara todavía.
- Entrega EN_REVISION/10 EN_PROGRESO/9 EN_REVISION; sin commitpush/aprobación.

## Vigente DEC-098 — Archivo ficticio validado en Descargas, esperar humano
- «ya esta, comienza»autoriza preparar/validar/copiar sin borrarviejo.
  Scriptprepare-validated-receipt.mjs syntaxPASS/OCRoriginal+JPEG90 **2/2PASS**.
- FinControl-OCR-VALIDADA-bea8d9f4.jpg1500×1050/73009bytes/
  SHA719650f62a54a8c345f9d6fc3ef2d804165da9648408f2eaee5b5155e3197dfb,
  enbackend/storage/receipt-fixtures y/sdcard/Download,shaigual/ausenteantes.
- [Evidencia/guía](test-results/phase-10-validated-receipt.md).
  Humano debe elegir NUEVOarchivo→preview→Leer campos→comprobar→consentirenvío→
  extraer. EsperadoTIENDAALFA/2026-12-04/USD20.05, categoría/hora humanas.
- API096existentePID1608/live200ready200receiptsocr401/TLSestricto;
  reverse3443ausente→restablecido. Sin reinicio/extensión2h/credenciales/
  APKnuevo/SQL/cuenta/fotosreales/commitpush. No jobsnuevos.
- Esperarresultadohumano antes de pasar a cámara, no heredarlo de2OCRPC.
  EntregaEN_REVISION/10EN_PROGRESO/9EN_REVISION.

## Historial DEC-097 — OCR vacío: parser ampliado, retest físico pendiente
- Humano reporta todo vacío con imagenDescargas depreview y luego un papel
  parecido a factura; «hazlo» autoriza diagnóstico/corrección sintética.
- Parser antes9/11tests/2fallos: rechazaba labels sincolon/valor siguiente.
  Ahora aliasesRAZONSOCIAL/FECHAEMISION/VALORTOTAL/separadores/fecha+hora/
  USDdeclarado. $sinUSDsigue ambiguo, sininferircomercio/categoría.
- WorkerAUTO+unaSPARSEsi incompleto,mismo timeout15s/hijo,candidatos
  contradictoriosnull. No contratos/deps/imagenlímites/guardado nuevos.
-5/5OCRlayoutsPASS(dcc795b5),motorregresión4/4(d99856c6),
  APIinjectmotor4/4(acc12aa9),262/262/build/lint/typecheck/syntaxPASS.
- **Fixtureantigua sigue0campos**: diagnósticofijo1e83d38b lee156–159chars
  confianza82–85 enmodos6/3/11. No es «cero texto»; no guardar raw ni afirmar
  resueltala foto desconocida/precisiónuniversal/cámara.
- [Evidencia y siguiente](test-results/phase-10-ocr-layouts.md).
  Sin nuevoAPK/reinicioAPI/lecturateléfono/SQL/cuenta/commitpush; API096 puede
  cargar hijo/dist actualizados en envío, liveness no revalidado/noextendido.
  Siguiente acordar fixtureficticiavalidada/retestAndroid (no repetir personales).
  EntregaEN_REVISION,10EN_PROGRESO/9EN_REVISION, noaprobaciones.

## Historial DEC-096 — APK OCR instalado, revisión humana pendiente
- «hazlo» autoriza build/actualización conservando cuenta/datos y prueba manual
  ficticia sin gastos. Teléfono conectado/instalado8c1a4be4…e97ec.
- Job `sh_243e651dd001CKWbecaqLG2TEz` completado167/167frontend/lint/typecheck/
  build/sync/AndroidPASS2m49s,Lint0err17warn,JVMcachednoejecuciónnueva.
- APKFinControl-fase10-ocr-local-debug.apk creado5054180bytes,
  SHAd1c9eb183219ef421e1a6cfd39df3cd2c232a8c8fb01ac2e201b719f8740590a,
  firma/cert/20assetswww/motorbundlePASS,manifestDEXidénticos8c1previo.
  install--no-streaming-rSuccess/hashinstaladoigual,sinborrado/permisos.
- APIjob `sh_243e7861c001FFvRo2pZj0Bxdn` nueva sesión2h con
  RECEIPT_OCR_MODElocal solo proceso; estado previo preservadoUUID.
  Reverse3443creado, live200/ready200/me401/receiptsocr401/CORS204/HTTPSestricto.
- [Evidencia y guía humana](test-results/phase-10-mobile-ocr.md).
  Postinstalllive200/ready200/receiptsocr401/TLSestricto/reversepresente.
  Esperar humano:papelficticio→preview→Leer campos→comprobar→consentirenvío→
  extraer→corregirhora/categoría→confirmarNO GUARDADO→cancelar.
  No operarcuenta/fotos por agente; sin SQLfinanciero/commitpush/aprobaciónfase.
  EntregaEN_REVISION/fase10EN_PROGRESO/9EN_REVISION.

## Historial DEC-095 — Recuperación PASS y HTTPS/auth/OCR reales12/12PASS
- «si» autoriza recuperación acotada y un ensayo corregido.
  Recuperador a6c5b2a2 exige snapshot/inventario/semillas/filas exactos y
  locks/propiedad;09017ce4 PASS/retirada propia/testvacía.
- Nuevo4b217e38 **12/12PASS**, fixtureALFA/BETA prevalidada antesdeSQL,
  HTTPS/Argon2/PG/OCRreales/sesionesrevocadas/sinfinanzas/cleanupverificado.
  **fincontrol_test vuelve vacía**, no conservar pendienteSQL del fallo.
- [Evidencia/informes/comandos](test-results/phase-10-receipt-https.md).
  Regresión259/259/build/lint/typecheckPASS, stagingvacío/sincommitpush.
  No jobs/servicios de ensayo pendientes. Fallo y diagnóstico preservados.
- Siguiente acordar ensayo Android/build/instalación conservando datos.
  APIhabitual086 sigue detenida por timer; no `.env` modificado ni OCR
  habitual activado/APK instalado. Altaresolución y confirmaciónfinanciera/
  duplicados/idempotencia pendientes. EntregaEN_REVISION,9EN_REVISION/
  10EN_PROGRESO sin aprobaciónnueva; no repetir ensayos consumados.

## Historial DEC-094 — HTTPS/auth reales parciales, fallo OCR conservado
- Preparación/retirada de test autorizada con preservación ante fallo.
  Ensayo **a6c5b2a2** falló tras6checks: HTTPS/nombreTLSrechazado/anónimo/
  registro/login reales A-B/consentimiento/owner externo comprobados.
  No PASS extracción HTTPS/revocación/limpieza.
- [Evidencia y snapshot](test-results/phase-10-receipt-https.md).
  Diagnóstico OCR local lee TIENDA FICTICIAA sin espacio; causa probable de
  comparación exacta, informe original no guarda status/código de assertion.
- Corregido ejecutor: fixture ALFA/BETA + prevalidación OCR antes de SQL y
  mejor diagnóstico seguro. Nuevo ensayo NO ejecutado.
- **test NO vacía**: solo2usuarios sintéticos/sesiones activas/0movimientos,
  inventario/semillas originales coinciden. No limpiar automáticamente.
  Próximo solicitar recuperación acotada al snapshot y nuevo ensayo.
- Final257/257backend/build/lint/typecheck/syntaxPASS; frontend sin cambios.
  API temporal/conexiones cerradas, sin jobs pendientes/commit/push/APK.
  API habitual086 terminó por timer2h (notificación api_stopped01:27:19Z);
  no reiniciar por inferencia. Fase9 EN_REVISION/fase10 EN_PROGRESO.

## Historial DEC-093 — HTTPS/auth real: preflight PASS, permiso de esquema pendiente
- «hazlo» autoriza iniciar prueba real sin gastos ni cuenta habitual.
  Preflight `ReportsTrialScope.open()/close()` PASS: test vacía/roles limitados/
  marcadores/loopback/exclusividad; sin migración, usuarios ni modificaciones.
- BLOQUEADA la operación que prepara/retira esquema de test hasta permiso
  humano específico. No ejecutados ensayos previos ni nuevo servidor/API/APK.
- Siguiente: acordar migración revisada SOLO fincontrol_test y retirada solo
  de fixtures/esquema propios tras inventario/snapshot/locks; ante fallo,
  conservar estado. No hay jobs pendientes.

## Historial DEC-092 — Ensayo API + OCR real, 4/4 PASS
- «si» autoriza ensayo local ficticio sin cuenta habitual ni gastos.
  `npm run test:ocr:api` buildPASS/4checksPASS, informe
  [93ae213c](test-results/phase-10-receipt-api-93ae213c-ff32-4ac1-a48b-f0bbbac62b83.json).
- Anónimo denegado, consentimiento requerido, extracción real con dos
  identidades sintéticas sin guardar. Auth/BD dobles; no socket HTTPS/Android.
- Sin activar `.env`/API habitual ni instalar APK/commit/push.
  Fase9 EN_REVISION/fase10 EN_PROGRESO, entrega EN_REVISION.
- Sin jobs pendientes; siguiente acordar prueba HTTPS/autenticación real y
  Android antes de operar. Ensayo consumado, no repetir automáticamente.

## Historial DEC-091 — API/formulario OCR en código, EN_REVISION
- Propietario «hazlo» autoriza API/revisión sin guardar gastos.
- Rutas `/receipts/ocr` y `/receipts/extract`, consentimiento separado,
  motor local opt-in, cuotas/reserva/cancelación/reautenticación. `.env` real
  intacto, no reinicio ni APK instalado. Formulario real separado de demo.
- Borrador NO GUARDADO; duplicados/idempotencia financiera y alta resolución
  pendientes. Fase9 EN_REVISION, fase10 EN_PROGRESO, no aprobación nueva.
- [Evidencia/recursos/pruebas](test-results/phase-10-receipt-api.md).
  Backend254/254 y último recheck24/24/build/lint/typecheckPASS;
  frontend167/167/lint/typecheck/buildPASS. No jobs de validación pendientes.
  No declarar entrega aprobada. Sin commit/push.
- Siguiente: revisión humana; pedir autorización
  antes de ensayo operativo, activar API habitual o instalar APK.

## Historial DEC-090 — OCR local4/4PASS, antes de API/UI real
- Humano«si»autoriza deps/modelos/ensayosintético. InstaladosTesseractJS7/Sharp
  0.35.6sin scripts/globales, modelosspaengcommit874164…/hashpinnedstorageignorado.
- [Informe](test-results/phase-10-local-ocr.md), [licencias](architecture/phase-10-ocr-licenses.md).
  Primercheck8/8OCR+build/lint/typecheckPASS; parser/Sharp/Nodehijoaislado/
  preloadred/timeout/abort, noAPIruntimeimportamotor.
- Primerosinformesf35658bc/5b59f674fallidos0PASSconservados. Langobjetodata
  rompeinitializev7(l.datausadocomonombre), diagnósticoENOBUFSstderr.
  Cambiadoaidiomasfijosspa+eng/langPathlocalverificado/cachenone/preloadred,
  sin modificar node_modules. Job **sh_2438efeb4001C1hFeBXw3poaLF**4/4PASS,
  informed6ae2762 disponible:reconocimientoreal1.382–1.468stotal/348–453msmotor/
  RSSmuestread~122–123MiB,no pico/p95/precisióngeneral.
- Jobsh_2438f9e4e001Kd1yh8bFSo1lEbfrenóen npmciEPERMbinArgon2Windows;
  regresión noejecutada por ese job. No matar API/elevarprivilegios.
- Reparaciónnpm install--ignore-scripts job **sh_243909a64001MfDoamw3b0obaX**;
  cleanrepro npmci enUUID.local(solo package+lock)job **sh_24390f859001jevvAwZqAHtenW**.
  Amboscompletados:reparaciónPASSconcleanupwarnbinarioArgon2viejobloqueadoen
  node_modules(carpetaNPMpreservada),ci215paquetes/lockSHAigualPASS.
- Regresión finaljob **sh_24392a4f9001pptc8CgBUfoAa6** test/build/lint/typecheck/
  audit/modeloscompletado:246/246PASS110.232s/buildlinttypecheckPASS,audit0,
  modeloslocalesverificadossinred/sobrescritura. Nojobspendientesdeestainstalación.
  No npmciinplace con binarioscargadosWindows; cleanreproaislado yaPASS.
- Auditdevpreexistentecriticalcross-spawn7.0.6 ylowminimatch11.0.9 corregidos
  updatecompatible→7.1.2/11.0.10, audit0. Nodirectmajor/cambiosglobales.
- Solo4casosficticiosinternos, rawOCRnooutput; nofoto/cuenta/SQL/API/Android
  operados. Flagsreceiptfalse/APKdemo sigueficticia, altaresoluciónpendiente.
  PróximocontratoAPI/consentimientos/revisiónmanual/duplicates/idempotenciapendientes.
  Sincommitpush/fase9EN_REVISION/fase10EN_PROGRESO. EntregaOCRlocalEN_REVISION,
  solicitar acuerdo para siguienteincrementoAPI/UI sin activar porinferencia.

## Vigente DEC-089 — Captura/preview manual positivo; elegir motor OCR
- Usuario baja resolución→«Vista local cargada»→«si»a imagen/retirada.
  Registrar declaraciónmanual del recorrido, sin foto/EXIF/datosfinancieros
  ni extrapolar a alta resolución/fondo/orientación/UATcompleta.
- «hazlo»autoriza evaluar siguienteincrementoOCR. TesseractCLI nohalladoPATH,
  TesseractJSausente backend/frontend. [Evaluación](architecture/phase-10-ocr-evaluation.md).
- Propuesta Tesseract.js7.0.0+Sharp0.35.6 backendlocal, Apachewrappers, revisar
  libvips/transitivas, Node22compatible documentalmente/Windowsx64prebuilt.
  LangPathlocal/modelossha spaeng, noCDN/URLimagen/nuevared enrecognize.
- **Siguiente: pedir autorización instalaciónlocal+descargamodelos+ensayo
  sintético**, sinmotoractivo/APIfinanciera todavía. No dependencias añadidas.
  No interpretar vista-localconsent como permiso subirAPI, ni transferencias
  como gasto. Futuro contratoAPI/auth/revisión/duplicados/idempotenciapendientes.
- Altaresolución sigue propuesta noimplementada. API086nooperada/revalidada,
  no afirmaractiva. Sin nuevoscommitpush,9EN_REVISION/10EN_PROGRESO.

## Vigente DEC-088 — Retornofix instalado y servicio verificado
- Humano«si»autoriza actualización. APK8c1a4be4…e97ec instalado--no-streaming-r
  Success/hashbase.apk coincide, previo7f28…conocido. Sinborrar/permisos/cuenta.
- API086existentePID5404/live200/ready200/privado401/CORS204/TLSestricto
  comprobada despuésinstall, reverse3443presente; sinreinicio/extenderplazo.
- [Guía](test-results/phase-10-camera-return-install.md). Humano debe foto
  FICTICIA→✓→esperarFoto recibida→reconsentir/Previsualizarantes60s→cancelar.
  Nooperarcuenta/fotosporagente ni afirmarretornoresueltohastarespuesta.
- Fase10EN_PROGRESO/fase9EN_REVISION; sinOCRreal/commitpushnuevos.

## Vigente DEC-087 — Conservar foto entre callback y foreground
- Humano«arregla eso»tras perder selected al aceptar foto. Galería visible
  declarada por humano en un intento; no guardar captura financiera personal.
- Reproducción previa154/156PASS/2fallos: selectedoculto→backgroundduplicado
  borraBlob; selected59.999s→timeoutapertura60sborraimagenreciénrecibida.
- ReceiptPreview conserva únicoBlobacotado enchoosinghasta foregroundvalidado,
  consientefalse; timerselección60snuevo y timeraperturacancelado.
  No decodeautomático, esperaexpira, clear/dispose/fondonuevorealretiran.
  NativoTTL/límites/revalidación/grants/CSPsin cambios.
- Primerfix158/159, prueba histórica marcabaconsentimientooculto; reforzada para
  reconsentimientovisible trasforeground. Sin retirar tests.
- Job **sh_243720f4a0014Ij3XG3V2cPV5W** completado159/159frontend/lint/typecheck/
  sync/buildPASS,Android3min,Lint0errores17avisos,JVM17cachedsinfallos(no rerun).
  [Informe](test-results/phase-10-camera-return-fix.md).
- CreateNew FinControl-fase10-retorno-camara-fix-debug.apk5054180bytes,
  SHA2568c1a4be4bbc51b86d6adb628ff4b358610e93ee7bb99b2c7a1a8869b51fe97ec.
  Firma/19assets/fixbundle verificados,CSPmanifest8DEXidénticos7f28previo.
  No instalado; solicitar autorización antes de actualizar-rsinborrar.
- Retest humanoFICTICIO pendiente, no incidente físico cerrado/OCRreal/
  aprobación9/10. API086nooperada enesta tarea; docs086previaspreservadas.
  Sincommitpushnuevos; GitHubanterior4a847f8 intacto.

## Vigente DEC-086 — API reanudada, esperando código de cámara
- Usuario«hazlo»autoriza recuperar API/USB y avanzar diagnóstico. Inspección
  limpiafeature/f10; API081 cancelada/PID17784ausente/puertolibre pero
  active.jsonrunningobsoleto. ArchivadoUUIDsin borrar; PGloopback/sinstop.
- Nuevojob **sh_24361eba0001yaFi7US9ytpAu0**, lanzadorexistente/timer2h,
  api_started2026-12-04T23:27:19.944Z. HTTPSfinal200live/ready/401privado/
  CORS204/TLSestricto; primercheckfalló, motivo no determinado.
- ReverseUSB3443propio creado--no-rebind/verificado. APKinstaladohash7f28…a2571.
  [Detalle](test-results/phase-10-api-resume.md). Sin reinstalar/cuenta/fotos/SQL.
- SiguientehumanoPerfil→Revisarfactura→consentir→Tomarfotodeejemplo FICTICIA;
  comunicarcódigoRECEIPT_CAMERA_…; si selected,reconsentir/Previsualizar.
  Nooperarcámara/galeríapersonalniaprobarhastarespuesta. OCRrealnoactivo.
- Cierreautorizadostop+retirarsoloreverse3443propio; conservarcuenta/datos.
  Sincommitpushnuevos/fase9EN_REVISION/fase10EN_PROGRESO.

## DEC-085 — Publicación inicial verificada
- Usuario entrega origin https://github.com/luis149/FindControl.git y ordena
  subir todo proyecto. Local sin commits/remoto vacío; conservar rama
  feature/f10-receipt-review, no main/forcepush/merge.
- [Informe](test-results/github-initial-upload.md):659archivos publicados,
  commitce9ab9d, push normal y hash remoto confirmado, seguimientoorigin configurado.
  Guardia659/0,238backend/154frontend/6guardiaPASS/linttypecheckPASS.
  Staging/workingtree vacíos tras primerpush; actualización de seguimiento en
  commit documental separado. Sin main/merge/PR/forcepush ni Actions acreditado.
- No nuevas aprobaciones9/10/despliegues/APK. Cuenta/env/datos/evidencias intactos.

## Vigente DEC-084 — Fallo de conexión: reverseUSB ausente
- Teléfono conectado/API081PID17784 activa/PGloopback; reverse--list vacío.
  Restaurado SOLOtcp3443 con --no-rebind, lista posterior correcta.
- HTTPSlive/ready200,privado401,CORS204exactWebView/TLSestricto.
  [Evidencia](test-results/phase-10-usb-reconnect.md). No reinicio/extensión de
  plazo/reinstalación/cuenta/fotos/tokens/datos tocados; origen de pérdida no determinado.
- Humano debe reintentar enapp; no afirmar login verificado ni captura resuelta.
  MantenerUSB/PC, fases9/10sin aprobación nueva.

## Vigente DEC-083 — Instalación autorizada y disponibilidad para presentar
- Usuarioautoriza instalar diagnóstico y levantar servidor, pide resumen.
  APK7f28f44b…a2571 instalado-rSuccess/hashbase.apk coincide; sin borrar datos/
  permisos/cuenta. [Evidencia](test-results/phase-10-diagnostic-install.md).
- API081 seguía activa/PID17784: despuésdeinstall live/ready200, privado401,
  CORS204 exactWebView/TLSestricto, reverseUSB3443existente. No reiniciada ni
  extendido su timer2h anterior. No afirmar dos horas nuevas de disponibilidad.
- Resumen [avances-presentacion.md](avances-presentacion.md), separa módulos
  implementados, pruebas históricas, fase9revisión/cámaraBLOQUEADA/OCRnoactivo.
- Siguientehumano retestfotoFICTICIA/códigoerror; sin operar cámara/cuenta por
  agente. Fase10EN_PROGRESO/no aprobación nueva. Sincommit/push/publicación.

## Vigente DEC-082 — Diagnóstico de retorno de cámara, causa aún desconocida
- Usuario«revisa»tras error despuésdetomarfoto. APKinstalado5dc18c20… verificado.
  Solo ls -ln cache/receipt-camera(privada)total0/sinjpgvisible; noimagenextraída/
  galeríapersonal/tokens/cuenta/finanzas. [Evidencia](test-results/phase-10-camera-diagnostics.md).
- Nativeconvertíalectura/dims/cleanupentodoINVALID_IMAGE yTSotrogenericode
  JPEG5MiB12MP. Eso NOpruebatamaño. NuevoJavaFiles.Failure/Reason yplugin
  códigosacotadosEMPTY/TOO_LARGE/FORMAT/INVALID_IMAGE/DIMENSIONS/READ_FAILED/
  CLEANUP_FAILED/PROCESSING_FAILED; TSallowlist/mensajeespecífico/códigoenUI.
- Sin elevar límites ni normalizar origen; sin retenerfotos/metadata/logsnuevos/
  rutas/EXIF. Conserva cleanupblocking/nativeTTL/grants/CSPfix.
- Job **sh_2414f5fb5001OLXIhuowO0XfYu** tests/lint/typecheck/sync/Androidverify
  completado: frontend154/154,JVM17/17(6CameraFiles),lint/typecheck/build/syncPASS,
  Android3m13s,Lint0errores17advertencias. FirmaV2/paquete/19assets/7códigosDEX
  verificados, manifest/CSP igualesAPKfix y permisos sin ampliar.
  CopiaCreateNew FinControl-fase10-diagnostico-camara-debug.apk,5054180bytes,
  SHA2567f28f44bfe78c0cae4b9483fc1604ddbc01257e89820da47f6a62ee9a7aa2571.
- No instalación/captura poragente. CámaraBLOQUEADA/causaNOdeterminada; el
  nuevoAPKsolo permitirá identificarcausaenretestficticio. GaleríaCSP/humano aún
  no confirmado; fase10EN_PROGRESO/fase9EN_REVISION/noaprobaciones.
  API081nooperada/revalidadaahora, preservarhistorial/sincommitpush.


## Vigente DEC-081 — API reabierta para retest humano
- Humano«si»autoriza reabrir tras cierre anterior. **Jobactivo
  sh_24132d954001qp6Yitq86kEF0D**, lanzadorexistente/node22/dev/3443/
  timerconfigurado2h. Estado stopped anterior archivadoUUID, sinstop/puertolibre.
- HTTPSlive/ready200/privado401/CORS204 exactWebView conCA/SNI/TLSestricto.
  USB3443 propio nuevo sinconflicto confirmado. [Evidencia](test-results/phase-10-api-reopen.md).
- Cuenta/contraseña/env/BD/roles/certificados/firewall/APK/permisos intactos;
  no fotos/sesión/finanzas poragente. APKfix5dc18c20… ya instalado080.
- Siguientehumano confirmarimagenvisible ycancelación; no cerrar defecto/UAT
  por reabrirAPI. Fase10EN_PROGRESO/fase9EN_REVISION/sin nuevasaprobaciones.
  Cierre stop+retirarSOLOreverse3443 propio, no borrarcuenta/fixture.

## Aviso operativo vigente — API078 terminada, no reiniciada
- Jobsh_23f82d42e001uRWudJEmM36Swn finalizó por timeout7300s/143SIGTERM.
  Log confirma api_stopped2026-12-04T13:13:34.629Z. No afirmar APIactiva.
  Temporizador configurado2h, no demostrar cierreexacto2h de relojpared.
- APKfix5dc18c20… instalado/verificado DEC080; retestvisual humano pendiente.
  ReverseUSB/estado local no comprobados ahora; reabrir API solo con permiso,
  preservando cuenta/datos y verificando puerto/estado antes de arrancar.

## Vigente DEC-080 — Fix instalado y verificado, esperando retest humano
- Propietario«s»autoriza actualizar-r sinborrar pararepetirprueba. Instalación
  --no-streaming-rSuccess, jobsh_23f9cfbf3001t2DS2gZwAaWseU terminado.
  Hashinstalado5dc18c20…5a4da9 exacto(antesba2c02d8…f8bd258), ec.fincontrol.app.
  Sin desinstalar/clear-data/-g/grants/credenciales/cuentaporagente.
- [Evidencia](test-results/phase-10-preview-fix-install.md). ServicioAPIexistente
  ready200/TLSestrictoCA/SNIlocalhost yreverseUSB3443 presentes, no reinicio ni
  extensión2h. API078máx2hdesdearranqueanterior; no inferirvigenciaposterior.
- FixtureDescargasFinControl-factura-ficticia-745ea932.png hash1735402b…52392a
  confirmado, sin nuevacopia/archivospersonales. Agente no abriófotos/cámara/app.
- Siguientehumano Perfil→demo→consent→elegirfixture→consent→Previsualizar→
  confirmarimagenvisible/cancel. **RetestvisualPENDIENTE**, no cerrarincidencia
  DEC079 niaprobarUAT/cámara/fase10 porhash/installSuccess.
- Fase10EN_PROGRESO/fase9EN_REVISION/OCR/APIpendientes/sincommitpush.

## FINAL DEC-079 — APK de vista previa corregida, retest humano pendiente
- `FinControl-fase10-vista-previa-fix-debug.apk`,5054180bytes,
  SHA256 **5dc18c20c6f0ef16aa3a4733c7d09e3caa537998ff6f18ccaacb37cc0b5a4da9**.
  ec.fincontrol.app/FinControl/MainActivity/firma v2cert745784da…99d92d/19assets
  actuales verificados. CSP soloañadeblobimg;8DEX+manifestidénticos aAPKcamera
  anterior ba2c02d8…hashintacto. Sin cambios nativos/permisos/privacidad.
- [Evidencia](test-results/phase-10-preview-fix.md) y JSONfix-apk-5dc18c20.
  Frontend152/152PASS1.806s/lint/typecheck/build23.108s/sync0.279sPASS.
  Browser3/3PASS reporte751b98e9-ca6e-4e11-9b27-a74e495468f9: CSPoldbloquea/
  fixedcarga720×960/revokederrorSINviolación. SoloDOM/CSPdesktopPNGblob,
  noAngular/Android/canvasnormalization. PerfilesaisladosTemp aprobados.
- Finaljob23f975... AndroidverifyPASS50s/Lint0err17avisos/JVMtaskUPTODATE,
  XML15cached0fallos/errores (noejecuciónnueva). Nojobsdevalidaciónactivos.
- Causas: imgsrcselfdata noadmitíablobgenerado ymodelreadyantesIMGload/sinonerror.
  FixenCSPtemplate(no soloindexgenerado) +rendering/load/error/timeout15s/
  revocación ydimssoloready. TestsdeCSPnoampliarscripts/connect/objects/base.
- Primerosreportsbrowser23817845.../42a07be1...BLOQUEADA preservados: old/fixed
  ya confirmabanCSP, revokedfaltóevento (límitevirtualCLIantescallbacktoBlob).
  PerfileslargosdabanMAX_PATH; futuroperfilTemp corto. Harnessfinalaíslaimg/CSP
  conPNGblobcreadosíncrono/tresassertintactos, sinflagsinseguros/perfilpersonal.
- **NOinstalado** fix, NOAndroidvisualretest/cámara/fotos/cuenta/SQL/APIrestart.
  API078sigueconmax2h/no revalidadaahora; noafirmaractiva sincomprobar.
  Usuario debeautorizarupdate-r oinstalar y reintentarfixture. Selección078
  BLOQUEADAhastaretesthumano; no declarar defectocerrado/UAT/9/10aprobadas.
  OCR/APIduplicados/idempotencia pendientes, sincommitpush.

- **DEC079 al retomar:** frontend152/152PASS1.806s/lint/typecheck/buildPASS23.108s/
  syncPASS0.279s. Primerjob23f9308... detenido antesAndroid por harnessbrowser:
  baselineerrorCSP/fixedload720×960, revoked sin evento. Segundo23f95d...
  mismo: revoked quedóencode, CLIacabóantescallbacktoBlob. Reportes23817845.../
  42a07be1... preservados comoBLOQUEADA, no3/3PASS.
- Harness ahoraaíslaimg/CSPconPNGblobcreadosíncronamente, sin asynccanvas, tres
  asercionesintactas. Perfilesnuevos enTempaprobadofc-preview-UUID(porMAX_PATH),
  sinflagsinseguros/perfilpersonal. **Jobvigente sh_23f975c87001N2fsv6RpKe9E1Z**,
  browser→Androidverify. Esperar notificación/no sondear/duplicar. NoAPKfixentregado/
  instalado todavía. Despuésverificarfirma/CSP/ZIP/copiaCreateNew.

## Vigente DEC-079 — Revisar defecto de dimensiones sin imagen
- Humano reporta selección difícil/dimensiones sinfoto, no UATpositivo.
  Autoriza «revisa el problema». [Defecto](test-results/phase-10-preview-fix.md).
- Comprobado CSP src/index.template.html y APKba2c02d8…sinblobimg; browserport
  generaURLblob. Model marcabareadyantesload/sinimage.onerror.
- Fix: blobsoloimg en plantilla(no solo indexgenerado), rendering→loadready,
  error/timeout15sretiraURL/mensaje, dims soloready. Preserva demásCSP/auth/
  limits/consent/cámara. Testsmodelo+CSP/estructura y navegadorrealaislado nuevo.
- Job `sh_23f9308c1001ggHCS3UNejrKNk` tests/lint/typecheck/sync/
  check-receipt-preview-browser--confirm-isolated-synthetic-preview/Androidverify
  en curso. Esperar notificación/no sondear/duplicar. Reportebrowser UUID nuevo;
  no cuenta/API/Angular/Android en esa prueba. Sin perfilpersonal/flagsinseguros.
- SiPASS verificarfirma/ec.fincontrol.app/CSP+ZIP y copiaCreateNew
  FinControl-fase10-vista-previa-fix-debug.apk; no instalarporinferencia.
  APKcameraold/fuente/evidenciaconservados; selectorBLOQUEADAhastaretesthumano.
  API078nooperada/revalidada aquí. No cámara física ni fase9/10aprobadas.


## Vigente DEC-078 — APK actualizado/API activa, esperando prueba humana
- Humano «Ya esta comienza» autoriza actualización-r y reaperturaAPI/revisión
  cámara/galería ficticias. [Evidencia y guía](test-results/phase-10-camera-manual.md).
- APKprincipal actualizado --no-streaming-r **Success**, hashinstalado
  ba2c02d8…f8bd258 verificado (anterior3a38d069…4263f0). Sinborrar/-g/grants/
  sesiónporagente. No afirmar todavía captura o preview físicoPASS.
- APIdev job **sh_23f82d42e001uRWudJEmM36Swn activo**, max2h; estado stopped
  anterior archivadoUUID, sinstop. HTTPS200live/200ready/401privado/204CORSexacto
  con CA/TLS/SNI correctos. USB3443 propio nuevo confirmado, sinfirewall.
- FixtureNode sin deps: operations/prepare-receipt-camera-sample.mjs y
  tests/fixtures/receipt-camera-synthetic.png (720×960/6834bytes/
  SHA1735402b…52392a). Copia nueva en Descargas
  FinControl-factura-ficticia-745ea932.png/hashhost=device comprobados.
  Solo comprobante ficticio; no datos reales. PNG/CRC/deflate/sinEXIFextra y
  EEXIST nooverwrite PASS; no equivale a decoderAndroid.
- IntentoPSscript bloqueado por política, no cambiada/Bypass/IEX; scriptpropio
  noejecutado reemplazado por generadorNodeportable. Fallo documentado.
- Siguiente usuario abrePerfil→demo, consiente/elegirimagenDescargas/consiente/
  Previsualizar/cancelar; después cámara con fixture/fondo/temporales.
  Esperar resultado humano, no pulsar cámara/galería personal/tokens/finanzas
  porinferencia. Fase10EN_PROGRESO/fase9EN_REVISION/no nuevasaprobaciones.
- Cierre API con stop y retirar soloUSB3443; fixture conservar hasta terminar
  revisión, no eliminar sin permiso. No repetir ensayos9/72 ni commitpush.

## FINAL DEC-077 — APK principal con cámara y selección listo, no instalado
- `FinControl-fase10-camara-local-debug.apk`, ec.fincontrol.app/FinControl/
  MainActivity/debug. **5054180bytes**, SHA256
  `ba2c02d8d4c646bf0e5e943ba946b3cda466f4cadde4c13f524a0b605f8bd258`.
  Creaciónnueva/copiaexacta/firma v2 cert745784da…99d92d,19assetsZIP actuales,
  clasecameraDEX/providerprivadoXMLacotado/permisos/loggingnone verificados.
- [Evidencia](test-results/phase-10-camera-local.md) y JSONcamera-apk-ba2c02d8.
  APKs antiguos (demo10/CSV9/avisos/QArecibos) hashintactos.
- Finaljob23efbc9... **150/150frontendPASS3.212s/AndroidverifyPASS2m47s/
  Lint0err17avisos**; JVMtask ejecutada15/15 XMLPASS, cuatro nuevos archivoscámara.
  Inicial lint/typecheck/buildAngularPASS24.067s/syncPASS1.171s, Android6m17s.
  ÚltimoJava recompilado con guards timeoutcallidentity/loadcleanupscope.
- **No instalación/ADB/cámara física/decoderAndroidreal/instrumentación/cuenta/
  SQL/OCR/API de facturas nuevos.** Captura/selector aún requieren prueba con
  ejemplos sintéticos, cancelación/retorno/grants/limpieza/orientación en teléfono.
  No confundir build/JVM/puentedoble con cámara real o revisión de demo anterior.
- **API DEC075 apagada automáticamente** al cumplir2h: notificaciónapi_stopped
  2026-12-04T04:04:20.285Z. Nojobsactivos por este trabajo. ReverseUSB anterior
  no inspeccionado ni alterado ahora. No afirmar APIactiva/reiniciarla por inercia.
- Siguiente: propietario instala/autoriza prueba del APKprincipal; acordar
  reabrir API si necesita login/revalidación. Después elegir motorOCR justificado,
  API/idempotencia/duplicados/confirmación financiera. No fase11/aprobaciones9/10/
  commits/push. Rama feature/f10-receipt-review y untrackedprevios conservados.

- **DEC-077 vigente:** primer job23ef410... finalizó AndroidverifyPASS6m17s/
  Lint0err17avisos. Revalidación requerida YA iniciada en
  `sh_23efbc9f5001DCDvPXU8UJNEW4` (frontendtests+Androidverify), esperar
  notificación/no sondear/duplicar. Últimas guardias Java de TTL y load incluidas
  en fuentes. No entregar/copiar APK antes de PASS final y firma/ZIP/JVM.

- **DEC-077, atención al retomar:** primer job23ef410... sigue Androidverify;
  frontend150/150PASS4.584s/lint/typecheck/buildPASS24.067s/syncPASS1.171s.
  Guardiarepo23ef9e... terminada642/0hallazgoslimitados/diffcheckPASS/stagingvacío.
  Tras terminar primer job, **rerun frontendtests+Androidverify**: se corrigieron
  timeoutscoped(pendingCall==call) y loadcleanupscoped(!pending&&!awaiting)
  durante revisión posterior, con testsestructurales; no entregar APK anterior
  a revalidar últimoJava. No sondear/duplicar primerjob ni instalar.

## Vigente DEC-077 — Cámara y APK principal en validación
- Continuación autorizada «continua haciendo». [Alcance](test-results/phase-10-camera-local.md).
  ReceiptCameraPlugin/Files/Provider y XML raíz privada, MainActivity/manifest.
  Provider retirado en3variantesQA para preservar aislamiento.
- ACTION_IMAGE_CAPTURE/EXTRA_OUTPUT propios, sinCAMERA ni permisosstorage.
  TTL60s/grantsURIexacto/revoke+deleteantesresolve. ExtraSizeLimitadvisory,
  recheck5MiB/12MP/6000lado; no cap duro del descriptor externo.
- PuenteJSONbase64acotado, sinrutas/URI, BytesJPEGtransitorios conEXIFhasta
  previewcanvas076. Controllergeneración/limpieza/cancel/dispose; dobleconfirmación
  captura→preview. Nuevos7testsJS+4JVMarchivos. No OCR/API/SQL/datosreales.
- Job `sh_23ef4109f001pGd8kvxTfNO4GP` tests/lint/typecheck/sync/Androidverify
  en curso. Esperar notificación/no sondear/duplicar. SiPASS verificarartefacto/
  firma/ZIP/permisos/JVM y copiaCreateNew a FinControl-fase10-camara-local-debug.apk.
- NoADB/install/cuentaporagente; APKs anteriores hashintactos antesbuild.
  Prueba cámara física pendiente; noheredar revisiónmanualdemo como pruebacámara.


## Final DEC-076 — Selector/vista local validados, no APK nuevo
- **143/143 frontend PASS**, 0 fallos/omitidas,5.206s; lint/typecheck/build PASS
  (Angular55.696s, Shell138.14kB). Job23ede214... terminado. Siete pruebas nuevas.
- Incremento EN_REVISION, [evidencia](test-results/phase-10-image-preview.md).
  DOM/decoder con dobles no acredita selector/decodificación real en Android.
- Sin cap:sync/Gradle/APK/install. El APK instalado sigue siendo DEC-074; no
  contiene todavía esta nueva sección. Usuario sí confirmó revisión positiva
  del demo anterior, no del nuevo selector. Cámara/OCR/API aún pendientes.
- Siguiente incremento: cámara con temporales/grants acotados; evaluar motor
  antes de dependencias/activación. No aprobar fase10 ni repetir ensayos9/72.
  El API temporal DEC075 es independiente; no se operó ni reinició en esta tarea.

## Vigente DEC-076 — Selección/vista previa local en validación
- Propietario declara login y revisión positiva de demo APKprincipal, luego
  autoriza continuar. [Incremento](test-results/phase-10-image-preview.md).
- Nuevos receipt-preview.ts, receipt-preview-browser.ts y
  receipt-preview.component.ts; integrados en demo sin enlazar imagen a campos.
  Sin cámara/OCR/API nueva/SQL/deps/permisos/APK/install/ADB.
- Límites5MiB/12MP/6000lado, preview2048lado JPEGcanvas sin copiarEXIF, FileReader
  abortable, bitmapclose/canvasclear/blobURLrevoke, timeout15s/selector60s.
  Solo estado choosing permite retorno tras pausa, sin leer; requiere opt-in y
  acción nueva tras foreground validado. Otros estados se retiran al fondo.
- Job `sh_23ede214f001r1MGt8j4r2Y6lG` test/lint/typecheck/build en curso.
  Esperar notificación, no sondear ni duplicar. DOMdoble no es decoder/Androidreal.
- API DEC075 anterior tiene límite2h; este incremento no la inicia/detiene ni
  opera cuenta. No aprobar fase9/10 ni repetir ensayos consumados.


## Vigente DEC-075 — API abierta para acceso manual
- Propietario declara APK instalado y autoriza identificar cuenta y levantar
  API, sin cambiar contraseña. Correo localizado mediante consulta READ ONLY
  en desarrollo; no registrar aquí correo, hashes ni datos financieros.
- HTTPS local listo: live/ready200, privado401, CORS204 con origen WebView
  exacto y TLS validado. USB reverse3443 propio configurado y comprobado.
- Job `sh_23ecb1842001WslZDEREMzr6m1` mantiene API, límite interno2h.
  Estado anterior stopped/stop archivado con UUID sin borrado.
  [Detalles y cierre](test-results/local-access-recall.md).
- Usuario debe iniciar sesión manualmente; contraseña intacta. Restablecer
  requiere autorización separada. Sin login por agente ni acceso financiero.
- Para cerrar: crear `backend/storage/mobile-development/stop`, esperar cierre
  cooperativo y retirar solo reverse3443 propio. No borrar cuentas ni repetir
  pruebas previas. Fase9 EN_REVISION y fase10 EN_PROGRESO sin aprobación nueva.

## FINAL DEC-074 — APK principal FinControl generado, NO instalado
- `FinControl-fase10-revision-demo-debug.apk` enraíz, creaciónnuevawx/copiaexacta
  **5054014bytes/SHA3a38d069c18932899470945fcfdf13a072725fa63a1f754797d048c0234263f0**.
  Paqueteec.fincontrol.app/labelFinControl/launcherMainActivity, firma v2/
  certexistente745784da…99d92dPASS; NOQA/norelease/publicación.
- [Evidencia](test-results/phase-10-main-apk.md), JSONphase-10-main-apk-3a38d069.json.
  UI73enshellchunk-oPgYLET1.jsSHA63e5b14d…9c375ac y19assetsZIPactualesPASS.
  APKsrootfase09/avisos/QArecibosprevioshashintactos.
- Frontend136/136PASS3.458s/lint/typecheck/build/capsyncPASS; Androidverify2m48s/
  Lint0err17warningsPASS. JVMtaskUP-TO-DATE/XML11tests0fails0errsverificado,
  no afirmarJVMnuevo ni instrumentaciónejecutada.
- **NOADB/install/autologin/cuenta/SQL/APInuevo/renderAndroid** enesta tarea.
  APKprincipal conservaAPI/authmódulosprevios; nuevaFacturas sigueficticia,
  noguarda/ejecutaOCR/noreceiptAPIreal/prefsfalseintactas.
- Job23ea5d3...terminado/nojobsactivos. Siguientepermiso si quiereactualizarAPK-r
  sinborrardatos y definirpruebavisualsincuentareal; no asumirinstalaciónporbuild.
  Fase10EN_PROGRESO/noaprobada/fase9EN_REVISION/CSVmanualpendiente/no11/commitpush.

## DEC-074 vigente — Empaquetar APK principal, sin instalación
- Usuario solicita pantalla en APKprincipalFinControl, noQA. Generardebuglocal
  paqueteec.fincontrol.app/MainActivity/firmaexistente. Demoseguiráexplícita,
  sinmotorOCR/APIrealni guardado; appnormalmantienemódulos/APIprevios.
- [Plan/preservación](test-results/phase-10-main-apk.md).
  Job `sh_23ea5d3f2001e94Qh0P5NjbyVu` tests/lint/typecheck/capsync/
  androidverifyencurso; esperarNOTIFICACIÓN/nopoll/noduplicar.
- AlPASS verificarfirma/package/launcher/permisos/ZIPassetsactuales ydemopresente;
  copiarwx a FinControl-fase10-revision-demo-debug.apk (destinoausente).
  APKsrootfase09a93a999b…31e87d/avisos547cd772…38a5af/QA33b63b50…306be6
  deben conservarse, evidenciaJSONnoalterar. NoADB/install/autologin/publicar.
- Fase10EN_PROGRESO/fase9EN_REVISION/noaprobadas; no releasecertificado/11/commitpush.

## FINAL DEC-073 — Pantalla ficticia implementada y validada localmente
- **136/136frontendPASS3.108s/lint/typecheck/buildAngularPASS24.356s**,
  job23e9facc...terminado/nojobsactivos. Diez testsnuevos modelo+estructura.
  Primera135/136fallóporfrase«ni se transferirá»vs«no se transferirá»;
  UIexplicitada«y no se transferirá», sinquitarprueba/prohibición.
- Perfil→Revisarfacturadeejemplo→Facturas; cinco pestañas/Profileactive/backaPerfil.
  Nuevo core/receipt-review-screen.ts y componentTS/HTML/CSS, Shellmodificado,
  tests/receipt-review-screen.test.mjs+tsconfigtests. [Evidencia/límites](test-results/phase-10-receipt-screen.md).
- Demo marcada/noOCR: escenarioscompleto/faltantes/falloficticio, optinexplícito,
  fecha/hora/categoríarequeridas/importeexacto, edicionesinvalidanconfirmación,
  borradorinmutableNOguardado/noreenvíoAPI/manual. Cancela/fondo/destrucción
  abortan/retirancamposborrador/descartantardíos,norecarga.
- NOnuevoAPI/SQL/guardbypass/motor/cámara/prefsreales/deps/capsync/Gradle/APK/
  ADB/install en esteincremento. ShellPerfil/MovimientosretienenAPIpreexistente
  al salir explícitamente, demo solo sesión+catálogo+adaptador ficticios.
- **Pantalla NO instalada ni render/probada en teléfono**. Ensayo72e14043ce
  permaneceintacto/consumado ysoloacreditócoreWebView,nopantallaAngularnueva.
  Siguiente acordar APKUIaislado/capturas/revisión sincuentareal/norepetir72.
- Guardia625/0hallazgoslimitados/diffcheckPASS/stagingvacío;
  ramafeature/f10-receipt-review/trabajopreviointacto/sincommitpush.
  IncrementoEN_REVISION/fase10EN_PROGRESO/noaprobada;
  fase9EN_REVISION/revisiónCSV+,-,@pendiente/APIrealdiferida/no11.

- **DEC-073 actual:** primerjob23e9dae... terminó135/136PASS; único testdeUI
  exigía«no se transferirá»ytextoera«ni se transferirá». UIahoracláramente«y no
  se transferirá», sinquitarprueba/prohibición. Nuevojob
  `sh_23e9facc1001qzvobTO5btiYiL` test/lint/typecheck/buildencurso.
  Esperarnotificación/nopoll/noduplicar; sinresultadofinalaún. NoAPK/ADB/SQL.

## DEC-073 vigente — UI de revisión ficticia autorizada, en validación
- Humano«COMIENZA»fueraPlan autoriza pantallalocal, noOCR/APIreal.
  [Recorrido/archivos/límites](test-results/phase-10-receipt-screen.md).
- Nuevo core/receipt-review-screen.ts puro+adapterDOBLEdemo explícito,
  features/receipt-review.component TS/HTML/CSS, ShellPerfil→Facturas/
  Perfilhighlight/atrás/cinco tabs. SinAuthService/LedgerService en demo ni
  red/almacenamiento/registro; receipt_availablefalse/prefsreales intactos.
- Escenarioscompleto/faltantes/error; optindemo; revisiónformfecha+hora/
  totalexacto/categoríaobligatorios; editsretiranconfirmación; borradorinmutable
  NOguardado; cancelar/fondo/salir/destruirretiran todo/abortan/no late replies.
  Manualbuttonlimpia y emiteSOLOMovimientos, no transfiere draft.
- Nuevos10tests modelo+estructuraen receipt-review-screen.test.mjs/tsconfigtests.
  Job `sh_23e9dae13001rzE24dAABlY3l8` frontendtest/lint/typecheck/build en curso;
  esperarNOTIFICACIÓN/no sondear/duplicar. Sinresultadofinalaún.
- No capSync/Gradle/APK/ADB/SQL/nuevAPI ni testsfísicos9/72repetidos.
  Antes72(11/11)validócore,nopantallaAngularnueva. Capturas/UIAndroid/UATpendientes.
  Rama feature/f10-receipt-review/untrackedpreservados, sinstagingcommitpush.
  Fase10EN_PROGRESO/fase9EN_REVISION/noaprobaciones/no11.

## FINAL DEC-072 — Prueba Android local PASS, no repetir
- QAec.fincontrol.app.receiptreview instalado--no-streaming-rSuccessSOLOQA,
  ensayo e14043ce-c766-4986-a657-f23fc3b6e9fb completed/EN_REVISION/
  **11/11true15.093s** incluido timeout15sREAL. MóduloTSrealcompilado/WebViewreal,
  extractor+sesiónDOBLESexplicitados; NOOCRreal/API/SQL/SessionVault/owner/JUnit.
- [Evidencia](test-results/phase-10-local-android.md), hostJSON1d96540d…f92f37 y
  nativeJSONoriginal4bd3c26f…428682e contrastados ycopiadoswxsinborrar.
  ManifestSHAf466df5c…309e21/APK33b63b50…306be6 validadosantes/duranteensayo.
- PaqueteQAforce-stopfinalTRUE/postflightpidofsinproceso; permaneceinstalado,
  JSON+.readyconservados. Nojobsactivos; sin cambios globales/permisos/cámara/red/
  API/SQL/reverse/datosreales/cuenta habitual. No UI productiva ni UAT humana.
- Frontend126/126PASS/lint/typecheck/assetsPASS, Androidfinal1m31s/
  Lint0err17avisos/firma+ZIP10assets+manifiesto+aaptpermisosPASS.
- PermisoensayoCONSUMADO,no repetir install/launch/checks/limpiezasporinercia.
  IncrementoQA EN_REVISION; fase10 EN_PROGRESO/noaprobada.
  Siguiente acordar UIproductiva/evaluaciónmotor; APIreal explícitamente diferida.
  Fase9EN_REVISION/revisiónCSV+,-,@pendiente,no11/commitpush.

- **DEC-072 VIGENTE INSTALACIÓN/ENSAYO EN CURSO:** finalbuildincrementalPASS1m31s/
  Lint0err17warnings. Firma v2/aaptpaquete/launcher/sinNETCameramedia/
  MainActivity/providersarchivosausentes/manifest+10assetsHashZIP PASS.
  APK33b63b50635b7827b084a59ba4180ecdd2daa7992833ff6cc35ae35ac1306be6/
  4857162bytes; manifestf466df5c94d2e92a4e3b0463df9a9ae51820cf6a37e27a463fcc2b7376309e21.
  .ready confirmado en8DEX (inspectorprimero mirósolo1DEX,falsealarm,noensayo).
  Job `sh_23e8d0fac001qSXhzi7HV14jBA` preflight/primerinstall-rSOLOQA/
  verify-receipt-review-android --confirm-synthetic-receipt-review-android
  en cursoUNAvez. Esperarnotificación/nopoll/noduplicar; no touchphone.
  Resultadofísicopendiente; alterminarleerJSONUUID+11checks+elapsed≥14s/
  manifestsha+stoppedQA. Sin OCR/API/SQL/owner/JUnit ni ensayos9repetidos.

- **DEC-072 vigente BUILD INCREMENTAL FINAL:** primerjob23e83e4... finalizado
  126/126frontendPASS3.949s/syntaxlinttypecheck/assetsPASS/Gradle5m32s/
  Lint0err17warnings. Java.readyguardnuevo necesita certezaartifactfinal:
  lanzado buildincremental job `sh_23e8a8385001xYJGiO6JVb2AUx` sininstalar.
  Esperarnotificación/no poll/duplicar. Phone148027057P015192AWAKE/showingfalse.
  AlPASS verificarfirmaZIPmanifest/código/aaptpermissions/Mainremoved y
  install-rSOLOec.fincontrol.app.receiptreview; luegoejecutar runnerflagUNAvez.
  Ninguna prueba física10 ejecutada aún. Norepetirensayos9/instalarapphabitual.

## DEC-072 vigente — APK aislado para pruebas locales, build en curso
- Usuario conectaphone y«si»autoriza prepararAPKaislado+ejecutarpruebaslocales;
  NOOCR/APIreal. [Protocolo](test-results/phase-10-local-android.md).
- Nuevo buildtypereceiptReview/packageec.fincontrol.app.receiptreview, sinINTERNET/
  MainActivity/providers/Capacitorbridge/SessionVault/cámara/galería.
  POST_NOTIFICATIONSsoloheredadoLint/nopluginnipetición/concesión.
- prepare-receipt-review.mjs genera6móduloscorecompiladosreales+contract11checks+
  manifiestohashes bajo.toolspropio; assetsHTML/checks.js locales y Activitysimple
  conGETallowlistlocalhost/CSPconnectnone/storageoff/optinUUID/consolaacotada.
  Teststimeout15sREAL/norelojfalso; resultadosnoJUnit/noOCR/candidatosficticios.
- verify-receipt-review-android.mjs flag--confirm-synthetic-receipt-review-android:
  deviceúnico148027057P015192/awake/noinstrumentación/APKhashfuentespermisos,
  launchQAoptinUUID→wait.ready→JSONown11true→informewx→force-stopSOLOQA.
  Noclear/uninstall/SQL/reverse/cuentaowner/finances ni reensayos9.
- Job `sh_23e83e4ae001YaQdqaL0LLTABm` syntax/tests/lint/typecheck/prepassets/
  firmaDebugprep/Gradlereceipt-review en curso. Esperarnotificación/no poll/duplicar.
  Java.readyguardañadidadurantebuild: asegurarbuildincrementalfinaltrasjobantesinstall.
  AúnNOAPKQAinstalado/nuevaevidenciafísica.
- AlPASS verificarfirma/aaptpermissions/ZIPmanifestyhashescódigo, preflightactual,
  install--no-streaming-rSOLOQA y ejecutar UNAvez runner conflag. Si falla detener
  preservandoJSONsinrepetir. NoCapSync ni prodAPKnuevo. Fase10noaprobada.

## FINAL DEC-071 — Primer incremento OCR local validado
- Jobsh_23e494c74001vOvOXgWFMpOJ1f finalizado123/123testsPASS2.838s,
  lint/typecheck/buildAngularPASS43.791s. Nueve pruebas nuevas de receipt-review.
  Dos errores lint iniciales corregidos sin supresión; sin jobs activos.
- Incremento **EN_REVISION**, fase10 **EN_PROGRESO/noaprobada**. Rama
  feature/f10-receipt-review, todo trabajo previo preservado/sin stagingcommitpush.
  [Estado/archivos/pruebas](phases/phase-10.md).
- Implementado solo módulo local receipt-review.ts: validación acotada/firma
  inicial de imagen, candidatos estrictos, revisión humana y borrador inmutable,
  sesión/consentimiento/abort/timeout/clear. PredeterminadoUNAVAILABLE;
  extracciónreal/motor/cámara/UI/duplicados/API/SQL NOimplementados en este incremento.
  No capsync/Gradle/APK/ADB/instalación/proveedor/deps/costes/datosreales.
- APIreal diferida por propietario; siguiente acordar interfaz local o evaluación
  de motor, sin activación implícita. Firma no decodifica imagen y timeout no
  detiene CPU: seguridadbackend/propiedad/idempotencia pendientes.
- Fase9sigueEN_REVISION/revisión+,-,@pendiente, NOaprobada. Nofase11.
  Historia inferior de jobs/fallos preservada, no estado vigente.

- **ACTUALIZACIÓN DEC-071:** primerjob23e46c... finalizó123/123testsPASS5.422s,
  lint2errores require-await/no-unsafe-argument; corregidos en receipt-review.ts
  sin disable/reglas: defaultadapterPromise.reject y prototypeunknown+comparación.
  Nuevojob `sh_23e494c74001vOvOXgWFMpOJ1f` tests/lint/typecheck/build en curso;
  esperarNOTIFICACIÓN/nopoll/noduplicar. Noresultadofinal/buildPASSaún.
  Guardia607/0hallazgoslimitados/diffcheckPASS/stagingvacío.

## Vigente DEC-071 — Fase 10 local autorizada, API real diferida
- Humano confirma explícitamente adelantar fase10 dejando revisión9 pendiente:
  «si de momento pero ya luego la implementeras en la API rwal». Excepción de
  secuencia registrada, NO aprobación9/10. Rama nueva feature/f10-receipt-review,
  trabajo previo sin seguimiento preservado, sin staging/commit/push.
- [Plan/estado](phases/phase-10.md), [contrato local y límites](architecture/receipt-review.md).
  Nuevo frontend/src/app/core/receipt-review.ts: imagencopiadaRAM/firma/MIME/
  tamaño, candidatos estrictos/null/textosnodatosinstrucciones, dinero exacto,
  sesión/consentimiento/availableantesdeprocesar, abort/timeout15s y borrador
  humano con fecha+hora/zona/categoríaexpenseactiva; sin API/registro/almacenamiento.
  Adaptadorpredeterminado UNAVAILABLE, dobles solo tests.
- Nuevo frontend/tests/receipt-review.test.mjs, incluido por tsconfig.tests.json.
  Job `sh_23e46c822001n4GOz0SZfKKZqU` test/lint/typecheck/build en curso;
  esperar notificación/no sondear/duplicar. Aún no resultado nuevoPASS.
- NOmotorOCR/captura/permisos/UI/productiva/endpoint/migración/SQL/ADB/APKnuevo.
  Firma inicial no decodifica imagen; timeout no preempt CPU; duplicados/
  idempotenciaAPI/propiedadserver siguen pendientes. No activar receipt_available.
- Revisión9CP038(+,-,@) sigue pendiente. Ensayos/recoveries9previos consumados,
  no repetir. Siguiente inspeccionar regresión y documentar antes de otro incremento.

## VIGENTE FINAL DEC-070 — Integración real de reportes PASS, no repetir
- Ensayo nuevo1bcf9e4a-1561-4a0b-a021-ea202592dd58 completed/EN_REVISION,
  **Android1/1PASS6.017s**,6checksgenerales+6Androidtrue. CORS204+GETCSVexacto/
  hashcache/loginlogoutHTTPSPGreales observados; saldo130.05hist/80.05netmes/
  filtros/mesvacío/SAFcancel/cache/logoutrevocadoPASS. SesiónRAMdebugdoble explícito,
  NOAPIdouble/NOcuentaowner/SessionVault. [Evidencia/cobertura/límites](test-results/phase-09-mobile-reports-network.md).
- Recuperacióne816c2e9 yensayo1bcf9e4a permisosCONSUMADOS,no repetir/limpiar.
  Ambosownremoved/testemptyTRUE. API/reverse/fixtureUUIDretirados. Postflight:
  nolisten3443/noinstrumentación/reversevacío/cacheSOLOmarker. Nojobsactivos.
  Original99c578sinmodificar; SHA3JSONs eninformes.
- Backend238/238/lint/typecheck/buildPASS; frontend114/build/firma/assetsprevios.
  Códigoúltimocambio soloarnésbackendrecover/observer; APKsno cambiados.
- Fase9 **EN_REVISION**, NOAPROBADA/no10/commitpush. Siguiente revisiónhumana
  coberturaCP035–038: Excelvisual =text/7col/Unicodeconfirmado, pero NOHasFormula
  auto/confirmaciónexhaustivavectores +,-,@; no afirmarCP038integral.
  TTL/processdeath/grantsreceptor/a11yintegral/p95/instalaciónPCajena no acreditados.
  No nuevos exports ni repetirDEC067porinercia. Historialinferiornoestadovigente.

- **VIGENTE DEC-070 NUEVO ENSAYO EN CURSO:** backend238/238PASS47.410s/
  syntaxlinttypecheckbuildPASS. Recuperación99c578 ejecutadaUNAvez **EN_REVISION**
  e816c2e9-2668-42cf-9500-01fa47193c46 own_objects_removed/testemptyTRUE;
  permisoRECOVERYCONSUMADO/no repetir. [Evidencia](test-results/phase-09-mobile-reports-recovery-99c578.md).
  OriginalJSON/APKhashesintactos/phoneAWAKEshowingfalse/reversevacío PASS,
  sininstalación. Lanzadonuevo test:mobile:reportsUNAvez job
  `sh_23e313fca001ax6vcwcrs534ev`; esperarnotificación/no poll/duplicar.
  No tocarphone niabrirhabitual. Después leerJSONnuevo/preservaroriginal.
  Fallonuevo conservaSQL/detener sinretry/cleanup. No aprobación9/10/commitpush.

- **DEC-070 PREPARACIÓN AUTORIZADA:** humano«SI»acepta recuperaciónsegura y nueva
  pruebaaislada. [Plan](test-results/phase-09-mobile-reports-recovery-99c578.md).
  Nuevo recover-mobile-reports-99c578.mjs/flag--confirm-own-99c578-reports-recovery:
  hashJSON/UUID/destinofijos/inventariosemillas/fixturesAB4mov4history3sessions/
  metadata/propiedad/locks/snapshotexactos antesSOLOschema+versionstableownDROP.
  ReportsTrialScope.connectextraído/openSIGUEexclusiveempty. Nuevos3tests
  validadorpuro/16negativos/flaghash/open/finalizers. Nuevophone_csv_preflight_succeeded
  flag204 separado(noacreditaCSV).
  Job `sh_23e2f67b4001zmrIyV4XIeLDe8` backend syntax/lint/typecheck/build/test
  encurso; esperarNOTIFICACIÓN/no sondear/duplicar. Testdirigido14/15fallópor
  regexfinalizersincluíaCLIentrypoint; acotadoalcuerpo,noeliminadaprohibición.
  AúnNOrecuperaciónSQL/nuevoensayo. AlPASS ejecutar recuperaciónUNAvez/
  inspeccionarJSON/testvacío/portphoneAPKpreflight/nuevoensayoUNAvez.
  Fallodetener/conservarSQLsinretry. APKsinstaladossin cambios,noinstallnecesaria.

- **VIGENTE DEC-069 corrección local VALIDADA:** syntax/lint/typecheck/build y
  **235/235backendPASS44.289s**, incluidas regresiones OPTIONS204→GET200 y
  negativosmétodo/status/filtro/bytes/origen. Ambosjobs69terminados/noactivos.
  Guardia598/0hallazgoslimitados/diffcheckPASS/JSONoriginalhashintacto/no3443listener.
  Defecto reproducido LOCAL y corregido SOLOarnés: OPTIONSnoCSV/hash/flag;
  GET200 sigueexigiendobytesexactos+expense. No cambioAPI/APK/nuevainstalación/
  SQL/ensayofísico. SQL99c578d9conservado. Fase9integraciónBLOQUEADA hasta
  autorización específica para preparar/verificar recuperación/continuación.
  No ejecutar runnerbasevacía ni permisosconsumados, noautoDROP/retry.
  Revisorindependienteno disponible; solicitar revisiónhumana/sincommitpush.

- **DEC-069 CORRECCIÓN LOCAL EN VALIDACIÓN:** humano«SI»autoriza diagnosticar/
  corregir SINborrarSQL/SINrepetirensayo. Reproducción local createApp/CORS/
  authBDrepodobles sinlistener/SQL/phone devolvióOPTIONS500conhookoriginal:
  confundía preflight204 con cuerpoCSV. Runnernuevo helperverifyAndroidCsvResponse
  validaSOLOGET200/rutaCSV/filtroexpense/bytesexactos;OPTIONSnohash/noflagCSV.
  2regresionesnuevas (métodos/status/bytes/filter + OPTIONS204→GET200/origendenegado).
  Job `sh_23e273ac5001g2VKv7Oy46Dlda` syntax/lint/typecheck/testbackend en curso;
  esperarnotificación/no sondear/duplicar. Sinproducción/APK/install/SQL/reensayo.
  SQL99c578d9 yJSONoriginalconservados. Causa compatible/reproducidaLOCAL,
  no telemetryOPTIONSoriginal del teléfono/no afirmar físicoPASS.
  Integración9BLOQUEADA; futura recuperación/continuación requiere permisoespecífico.

- **VIGENTE DEC-068 BLOQUEADA2026-12-03:** ensayo nuevo
  `99c578d9-e30b-4f39-8720-5c83054733f6` terminó salida1/etapaandroid,25.105s,
  `REPORTS_NATIVE_CSV_NOT_CREATED` Java102. JSONoriginal SHA24146ecc…630d4f,
  [evidencia y límites](test-results/phase-09-mobile-reports-network.md).
  Preflight/testvacío/migración/AB4movAPI/CSVhostexacto/anónimo401/Baislamiento
  PASS; loginphoneHTTPSreal observado. JUnitfalló, no CSVcache validado ni
  cancel/logoutfinal. SeisflagsfalseporaddResultsalfinal,no6fallosconfirmados.
  APIcerrada/reverseretirado/fixtureUUIDretirado; postflight no3443listener/
  noinstrumentación/reversevacío/cacheSOLOmarker. Nojobsactivos.
  SQLTESTCONSERVADO con migración/fixtures, NOlimpiar/RETRY/runnerbasevacía.
  Causaraízpendiente; no asumir plugin/red/cliente/arnés. Pedir decisión para
  diagnóstico/corrección y autorizaciónespecífica de recuperación/continuación.
  DEV/cuentaownerintactos; ExcelvisualyDEC067vigentes/no repetir.
  Fase9BLOQUEADAparaintegración/noaprobación9/10/commitpush.

- **DEC-068 ENSAYO EN CURSO2026-12-03:** job instalación
  `sh_23e1b2eb0001S1583S2NU298Zf` PASS: hashes/firma v2/awake/noinstrumentación,
  ambos install--no-streaming-r Success sinborrar/abrirhabitual/concederpermisos.
  Lanzado UNAvez `npm.cmd run test:mobile:reports`, job
  `sh_23e1b88d8001Scd4604rpyQKL7`. Esperar notificación SINsondear/duplicar.
  Resultado aún no establecido. No abrir apphabitual/accionarbotones durante prueba.
  AlterminarleerJSONexclusivo; si fallaSQLpreservado detener/no cleanup/retry.

- **RETOMA2026-12-03 DEC-068:** humano«Comienza»fueraPlan. ADB148027057P015192
  AWAKE/showing=false/reversevacío. Job `sh_23e1b2eb0001S1583S2NU298Zf` verifica
  hashesexactos/firma/ausenciainstrumentación e instala ambosAPKs con-rsinborrar.
  NoMainActivity/SQL/API/runnernuevoaún. Esperarnotificación/no duplicar.
  DespuésPASS ejecutar test:mobile:reports UNAvez, conservarSQLantefallo.
  Ramafeature/f09-dashboard-reports/cambiospreviospreservados.

- **VIGENTE DEC-068 espera desbloqueo:** frontend114/114/lint/typecheck/build/capsync
  PASS, Androidverify BUILD SUCCESSFUL2m19s/Lint0err17warnings. Firmav2 ambosAPKs
  y assetreportes actual PASS; hashes en [informe](test-results/phase-09-mobile-reports-network.md).
  ADB148027057P015192device pero policy SLEEP/showing=true. DETENIDO antes de
  install/runner/SQL/API/reverse/instrumentación. Reversevacío/cachehabitualcsvdir
  inexistente, sin modificar. Humano debe desbloquear; no hay jobs activos conocidos.
  Después preflight/install-r/ensayoNUEVOuna vez autorizado; no abrir apphabitual
  duranteAPItest. Excelvisual confirmado. Las menciones inferiores de jobs/build
  pendientes son históricas. Fase9EN_PROGRESO, sin aprobación/10/commitpush.

- **ACTUALIZACIÓN DEC-068 (2026-12-02):** propietario «si» confirma Excel:
  siete columnas, acentos/🌿 y `=1+1` textual/no2. Revisión visual satisfactoria,
  no HasFormula automatizado ni certificación de todas las celdas. Backend
  syntax/lint/typecheck/build/233tests PASS; frontend/Android sigue pendiente de
  notificación del job existente. Sin nuevo SQL/API/instrumentación todavía.
  Las menciones inferiores de Excel pendiente son históricas.

## DEC-068 — Excel abierto/manual pendiente; preparar nuevo AndroidHTTPSPGreportes
- User«haz»fueraPlanautorizaambospendientesexplicados. [Alcance/archivos/guardias](test-results/phase-09-mobile-reports-network.md).
- ExcelOffice16x86 `/x` abiertoCSVficticio29b89e8bvalidadohash9rows/PID5344; noCOM/política/macros/globalesalterados. Humano debeconfirmar7columnas/20.05USD/Unicode/formulastexto(no2); no afirmarPASSaún. WindowsámbitosUndefined, noPS1bypass.
- NUEVO backendverify-mobile-reports-network.mjs/script test:mobile:reports/flag --confirm-test-mobile-reports-https-own-cleanup. UsaReportsTrialScopeguardias(noejecutarSQLrunnerconsumado938ca41d), testvacío/core+grants/AB4movAPI, hostCSVserializadorhash/APIobservaciónphone. CerrarAPI/reverse/fixtureUUID; retirarsoloowntrasexactusers/counts/tokens/history/movements/snapshot/inventory/locks; falloSQLconservado/noretry.
- Nuevo debugReportsNetworkActivitynoexportada/taskAffinityseparada(noMainresume), pluginsCSVreal/App/sesiónRAMDOBLE, TLSallowlist/noAPIdouble. ReportsNetworkInstrumentedTest validaInicio130.05hist/80.05net/mesvacío/filtroscategoría, TipoSINconsultar, guardado→cachehashreal→DocumentsUIBACKsincreararchivoexterno→cancelcleanup/logout. FixtureUUIDprivadocreds/hash solo stdin/nolog. NoSessionVaultowner.
- Jobsactivos: `sh_238e2fa3a001oDbHsT7M8qC9sw` backend syntax/lint/typecheck/test y`sh_238e2fa450012d54tbcaRGbQC5` frontendtest/lint/typecheck/capsync/Androidverify. EsperarnotificaciónNOsondear/duplicar. Affinitymanifesttestmodificadoalcomienzodelbuild; validarassets/apkfinalantesinstall.
- Aún NO SQL/API/reverse/instrumentación9nueva niAPKdebugactualizado. AlPASS inspeccionarfirma/permisos/hash+preflightawake/unlocked/sininstrumentación/reverse/listexportsvacío, install-rdebug/testsinborrar soloautorizado y ejecutarUNAveztest:mobile:reports. UsernoabrirhabitualduranteAPItest. NorepetirDEC067/SQLconsumados, nofase9approval/10/commitpush.

## DEC-067 — Retoma física USB autorizada, build en curso
- **VIGENTE FINAL REVISIÓN AISLADA:** humano «revisión técnica completada», luego«ya»fueraPlan. Extraídovalidado/wx`continuation-e309bb99-09cc-44d2-aaee-857b097a0ea2.json` bajo [UUID68a8b3e5](test-results/phase-09-reports-review-68a8b3e5-417a-464b-9b95-ef327483fadd/README.md):EN_REVISION/11true=8históricos+temporary_cache_empty_on_resume/continuation_fresh_login_logout/logout_and_cache_emptyactuales. Originalresult.jsonBLOQUEADAconservadoSHA8bdd77e7…dbef77, postflightcacheSOLOmarker/nocsv. No repetir botones/export/revisión/instalación/SQL. Nojobs ni APIactivos. Cuentaowner/BDnoaccedidos, externalsavedCSVhumanobajosucontrol. Corrección113tests/Androidbuildlint0err16warnings/firmaassetsPASSprevios. SIGUIENTE planificarAPI/TLS/PGrealAndroidreportes yExcel(realbloqueadops1/no bypass); no darporhechos/ensayosconsumadosno repetibles. Fase9EN_PROGRESO/noaprobar9/10/commitpush. Historialinferiordeespera/BLOQUEADAexplicarecuperación,noestadovigente.
- **VIGENTE CORRECCIÓN INSTALADA/ESPERAHUMANA:** jobsh_238b8900c001oKJdAl2EhjwcRN terminó113/113PASS1884.3289ms+GradlePASS3m2s/Lint0err16warnings. Firma v2/twoQAassetsSHAfinalPASS; APK1e8fa947b0380eb869a840d1e9ebdbb2ed73b0f07ca86a544cdaaab8d7b4c186/4871139bytes. QAinstall-rSuccess/launcherCOLDok1323ms. OriginalresultphoneSHA8bdd77e7…dbef77identicalpostupdate. PedirSOLO**Retomar revisión guardada**→**Finalizar revisión** (freshsyntheticloginlogoutauto), noIniciar/export/share/capturasrepetidas. NuevometadatacontinuationUUIDpendientedehumano; preservaroriginalJSON/capturas, colectararchivonuevowx. Sinjobsactivos/SQL/owner/approval9.
- **VIGENTE CORRECCIÓN RETOMA:** user REQUIRED_STEPS_INCOMPLETE persiste, autoriza «haz». Informe8checks/cacheonlymarkerconservados. QAalreabrirseWARM163ms; UIacotada confirmó «Pulsa Iniciar revisión»: estadoRAMid/checksperdido, nativo noresumía. Nuevo botónRetomar revisión guardada/native.resumeconfirmedtrue conúnicoarchivopropio/UUID/NOFOLLOW/schema/8booltrue; restableceSOLOcheckshistóricos, escribecontinuation-UUID.jsonSINtocarresult.json. native.recordañadesource_evidence/historical_checks/newRAMsession. JSretomacheckcache0, FinalizarhacenuevoLOGIN/LOGOUTficticios (countersAPI/memorysession/DOMreal), noexports/capturasrepetidas. No afirmarlogoutantiguopérdido.
- Jobsactivos`sh_238b8900c001oKJdAl2EhjwcRN` frontendtests+Gradlerecheck y`sh_238b91b03001mJQfK4ZFIyAfWf` checksumoriginalphone/host+guardrepo/diff. Esperarnotificaciones/no sondear/duplicar. Correcciónnoreinstaladaaún. AlPASS inspeccionarfirma/assetsSHA yoriginalpreservado/install-rSOLOQA/abrir; pedirRetomar revisión guardada→Finalizar (sinIniciar/export/share). Capturasprevias/JSONoriginalpermanecen. Guardarcontinuaciónlocalwx, no colectororiginalquechocadirectorio.
- **VIGENTE EVIDENCIA PARCIAL:** humano confirmaautomático/cancelación/guardadocorrecto/chooser y«todo bien»alfinal. Autoriza«hazlo»recogerevidencia. `collect-reports-review`ID68a8b3e5-417a-464b-9b95-ef327483faddsalida0extraeJSON+3PNG; [análisis](test-results/phase-09-reports-review-68a8b3e5-417a-464b-9b95-ef327483fadd/README.md). ORIGINALJSONBLOQUEADA/8checksTRUE; faltanmanual_temporary_cleanup/logout_and_cache_empty. CacheQA `ls cache/csv-exports`salida0vacía(noCSV); activityQAforeground. No falsePASS. Pedir SOLOComprobarretirada+Finalizarrevisión; siacceso noaparece cerrar sesiónficticiaenPerfil. NOIniciarrevisión/norepetirguardar/share/install. Próximaextracción conservaroriginal: destinoactualyaexiste/nooverwrite; crearresultadofinalexclusivoconUUIDmismo yvalidarlo. Nojobs/SQL/API/owner/cleanupdestructivo.
- **VIGENTE ESPERA HUMANA:** tras «ya esta», preflightPASS/install--no-streaming-rQA **Success**/amstartReportsReviewActivity **Status:ok/COLD2003ms**. APKQA70887f…a31bfa instalado, app habitual intacta. Pedir **Iniciar revisión** en «FinControl · Prueba de reportes» y comunicar mensaje. No testsDOM/físicosPASS/UUID recibido aún. Si falla, no repetirexport/instalar por inercia; diagnóstico acotadoQA. Sinjobsactivos/SQL/API. EntradasNOinstall inferiores superadas.
- **VIGENTE FINALBUILD/PREFLIGHT:** jobsh_237e68e3b001fqRLLOFPZGw82e terminóPASS1m15s/Lint0err16warnings. Firma v2PASS (java --enable-native-access=ALL-UNNAMED solo procesoapksigner), APK70887f86356b32edadb7a1b44110f000daaf71983b1b1b0a8947e4aef6a31bfa/assetsQAfinalesPASS. Usuario «continua…telefonoconectado». Serialdevice sigueconectado, pero preflightPHONE_AWAKE_UNLOCKED_REQUIRED ANTESdeinstall: **QAAPKnunca instalado/abierto aún**, sin nuevoUUIDfísico. Pedir desbloquear/dejarpantallaencendida y«listo». Después SOLOpreflightinstall--no-streaming-rQA+amstartlauncher, guiarIniciar revisión. No despertar/desbloquear/cambiarsettingsporADB, norebuild/SQLconsumado. Sinjobsactivos. Las entradasdebuildencurso inferiores sonhistorial.
- **Job actual:** `sh_237e68e3b001fqRLLOFPZGw82e`, targetreports-review-recheck fuerza SOLOlintAnalyze/lintReport/lintCheckcon--rerun; sin disable/baseline. SegundojobtambiénfallóNotificationPermission conlintReportUP-TO-DATE aunque mergedmanifest+aaptconfirmanPOST_NOTIFICATIONS presente/INTERNETausente. DosassetsQAhashZIP=fuentefinalPASS. AúnNOinstall. Esperarnotificaciónsinsondear/duplicar; siLintPASSseguirfirma/preflight/install-rSOLOQA/abrir/pedirIniciar revisión. Si persiste investigar sininstalar ni saltarLint.
- **Rebuild vigente:** job`sh_237e496c2001NOIlmKgeRnlu9E` Gradlereports-review; esperar notificación/no sondear. Primer jobterminado: lint/typecheck/buildAngular32.269s/syncPASS/JavaAPKcompilado, LintAndroid1error16avisos NotificationPermission por quitarPOST_NOTIFICATIONSdelmanifest conBudgetAlertsheredado. Corregido conservando declaración (no pluginni petición/concesión), sin suprimirLint. Noinstallprevio. Avisosdocs de "sinnotificaciones" significan sin uso/permiso concedido, no ausencia de declaración. Fuenteassetsfinaleslista; verificarhashZIPantesinstall.
- Finalfrontend109/109PASS3154.3145ms (jobsh_237e2254d001tEoiqgh1170KOKterminado), inclguardiaextracción4ª. Fallo108/109previo regexconfundía process.env.ANDROID_HOME conarchivoprivado, corregidosinpermitirlecturasenv. Buildprincipalsh_237df066b0016muJODHs8T25BDtodavíaesperanotificación; NOduplicar. AssetsQAeditadosdurantebuild (togglepanel/delayrender/esperarcargainicial), compararhashzipyfuentefinalantesinstall, rerunGradle sihaydesfase. NoAPKQAinstaladoaún.
- Usuario «hazlo» fueraPlan tras confirmarUSBencasa. InfinixX6885/Android15/serialUSB148027057P015192 device/awake/showingfalse/sininstrumentación PASS.
- [Plan/pasos/límites](test-results/phase-09-reports-review.md). Nueva variant reportsReview paqueteec.fincontrol.app.reportsreview sinINTERNET/MainActivity/providerlegacy/notificaciones; Angularreal/APIDOBLE/sesiónRAMDOBLE/CSVpluginreal/provideraislado. Sin cuenta real/SQL/TLSbypass/permisos/envioterceros.
- Scriptsfixture/controlQA con loginficticio optinhumano, totals/historical/empty/filter/errorretry/capturas, luego SAFcancel/savebytecompare/chooseropenonly/clear/logout/finish. Nuevo collect-reports-review flagUUID extrae solo3PNG+JSON, no borra archivosphone.
- ReportingComponent conserva avisoCSVgenérico al volver de selector; borra datos/filtroscomoantes. Pendiente regresiónnativa.
- Jobactivo `sh_237df066b0016muJODHs8T25BD`: frontendtests/lint/typecheck/capsync ygradle reports-review. No sondear/duplicar; esperarnotificación. Revisiónfixture/nativa cambios posteriores antes de compilaciónJava pueden requerir rerunfinal según resultado.
- AlPASS inspeccionar aapt/firma/assets, instalar SOLOQAcon-r/sinuninstall, abrirlauncher, guiarhumano paso1 y esperar. Aún noinstall/nopruebanuevaPASS. APIrealSQLAndroid/Excel/TTL/grantsreceptor siguenpendientes. Fase9noaprobada.

## DEC-066 — Configuración para compartir, EN_REVISION
- Usuario pidió corregir credenciales/configuración para futura descarga desde Git. [Guía](CLONE-SETUP.md), [evidencia/archivos/comandos](test-results/configuration-sharing-review.md).
- Frontend `.env`/API_BASE_URL ahora obligatorios, sin fallback. Inicializador raíz crea solo frontend faltante; **no crear backend.env antes de migrar**, porque guardia existente lo impide. Backend configurador existente crea env con ACL después de schema/grants.
- Preparador `--fresh-installation` explícito genera DEV propio sin testDPAPI original, mantiene freshdirectory/noenv/novaloresoutput y noSQL/CAtrust. FINCONTROL_OPENSSL rutaabsolutaopcional. No ejecutado sobre instalación real nueva; no correr aquí por inercia.
- Guard repo candidatos/staging, ignorarDPAPI/firma/secretos, CIpreparado y SQLLF `.gitattributes`; migraciónhashintacto. `config:check` diagnósticoTLS/configsinDB; no ejecutado con credencialespropietario.
- Resultado230/230backend22202.7974ms,105/105frontend1582.594ms,6/6guardias1317.3784ms; lint/typecheck/buildPASS. Reposcan573candidatos0hallazgos antesdelinforme; no garantíauniversal.
- Sin jobsactivos/instalaciones/servicios/SQL/ADB/phone/commits/push. Siguiente: revisiónhumana y eventual ensayo completo en otraPC con autorización, sin repetir ensayos consumidos. Fase9/Android/Excel límitesDEC065 conservados.

## Resultado final DEC-065 — sin jobs activos
- Sustituye jobs/compilación «en curso» del historial inferior: frontend105/105PASS1904.6991ms, JVM11/11PASS (CSV5/cipher5/example1), lint/typecheck/build/syncPASS y AndroidverifyBUILD SUCCESSFUL2m/lint0errores17warnings. Firma v2/aapt/identidad/proveedor/sinpermisosstorage/assetsSHA256 verificados.
- APK raíz `FinControl-fase09-csv-debug.apk`,5054014bytes,SHA256`a93a999be160e79972e0b69cc05c6d7fcb98caf0c62babdb7c309e682831e87d`; copia sin sobrescritura, avisosAPK conservado. [Evidencia](test-results/phase-09-csv-export.md).
- Siguiente: revisión CSV en hoja real (PS1 bloqueado, no bypass), y pruebas físicas/visuales al final cuando humano conecteUSB. No pedir teléfono ahora, no instalar ni repetir SQL. Fase9EN_PROGRESO/noaprobada, revisiónhumana/independiente pendientes. No commit/push.

## Vigente DEC-065 — CSVguardar/compartir en código; compilación final en curso
- Humano «pues hazlo» autoriza implementación/localtests/APK sinphone; mantenerAndroidal finalconUSBencasa. [Evidencia/archivos/límites](test-results/phase-09-csv-export.md).
- Cliente csv-export.ts streaming5MiB/16384chunks/5000rows/quotedCSV/IDsuniques/UTC6/moneyUSD/textformula-neutralizada; ApiFailureextraída a módulo sin ciclo y reexportcompatible. ReportsClientCSVusa filtrosaplicados; CsvExportFlow1op/epoch/vista/redactprebridge/disposecancel, pausaSAFesperadano cancela elecciónsolicitada. UIbotonesSave/Share/Clear y avisosnofalsosend. NativeCsvExport puente, AuthServiceclearlogout.
- JavaCsvExportPlugin/Files/Provider+nuevoXMLauthoritynoexportadoSOLOcache/csv-exports; nombresfcUUID/marker/3x5MiB/TTLprevisto10min/revokelectura/clearown/UTF8sinNULsurrogates; SAFcontentURIhumano+sharechooserclipdataread-only. Copiasexternasnopuedenborrarse/partialwritewarn/noretry. Providerlegacyimágenesconservado/no usado; notificationReviewremuevenuevoprovider.
- Jobs vigentes: `sh_2379f0e96001cyYQk25cEGzhTe` Androidverify trasfixJavaSetClipDatavoid; `sh_2379f0ea7001Slaidc5WaUrohp` frontendtestsconguardiaExcelnueva. Esperarnotificaciones/no sondear/duplicar. BuildsyncJSpreviamentePASS/linttypecheckPASS/104testspreviosPASS; primer103/104regexxmlnsfalsepositive ylintunboundfueroncorregidos. PrimerAndroidcompilefalló2voidcannotbedereferenced; fixsepararsetClipData yaddFlags (permisosconservados).
- CSVsintético9rows preparado ID29b89e8b-df58-4f78-b768-157b40acea50 .tools/csv-sheet-review-ID. ExcelOffice16x86 detectado. IntentoPS1 BLOQUEADA porExecutionPolicy/UnauthorizedAccess ANTESdeejecutararnés/COM/abrirExcel. No cambiar/evadirpolítica, no otrointentoautomático; [registro](test-results/phase-09-csv-excel-29b89e8b-df58-4f78-b768-157b40acea50-blocked.json). Queda revisiónmanualconCSVficticio/importUTF8coma/general/HasFormula, o mecanismo autorizado compatible conpolítica. No libroreal tocado.
- DespuésPASSbuild: aapt/apksigner/JUnitXML e inspecciónassets, registrarhashAPKsininstalar. Terminar docs ymemoria. Backend227/SQL12previosintactos/consumados,norepetir. Fase9EN_PROGRESO/noaprobación9/10/commits/push/independentreview.

## Vigente DEC-063/064 FINAL — PostgreSQLPASS e Inicio/Reportes integrados; móvil al final
- Ensayo `test:db:reports`938ca41d terminó salida0/completed/EN_REVISION, **12checksPASS**,29resultadosidempotentesexactos. OriginalJSON leído/sinmodificar: own_objects_removed/final_test_empty_verifiedtrue, nodev/owner, sinerroresdecierre.6501fixturesvolumenretiradosconguardias y esquema/versionesownretirados. [Detalle](database/phase-09-reports-validation.md). NOensayoSQLactivo, no repetirrunner/retirada; permisoDEC063consumado.
- **227/227backendPASS32057.4544ms/lint/typecheck/build/OpenAPIcheckPASS**; API43ops29paths sin cambiosproductivos trasDEC062. CubiertoSQLreal: A/B/anónimo, histórico/mes/zonas/DST23h/concurrencia/ediciónborrado/nometasensaldo/CSVfórmulasq/5001vs5000/5MiB.
- Nuevosfrontendcore reports.ts/reports.service + ReportingComponentTSHTMLCSS, apiClientGETdashboard/summaryallowlist y ShellInicio/ReportesPerfil. Saldo ocultable/mes/totales/donutleyenda/trendtextos/recent5DELmes/accesos; reportfromto/type/category. RAMredactadaal fondo/destroy/generaciones ynorespuestatardíatraslogout. Nueve tests nuevos; **95/95PASS1605.2767ms/lint/typecheck/build30.385sPASS**,540.02kBinitial/100.79kBlazyshell. [Evidencia](test-results/phase-09-mobile-reports.md). Sin sync/Gradle/APK/ADB/install, teléfonos/cuenta intactos; jobs terminados.
- **Siguiente:** integrar guardado/compartirCSV móvil y preparar aperturaCSVherramientareal (todavía PENDIENTES); UI indicahonestamente no guardadodisponible. Luego prepararpruebasfísicas/capturas/referenciavisual/integraciónHTTPSPG/teclado/TalkBack/fallos y exportación **al final cuando humano llegue a casa y conecteUSB**; no pedirphone/instalar/instrumentar ahora. No omitir cobertura ni afirmarDOM/Androidporunitarias. Fase9EN_PROGRESO/noaprobación9/10/commitpush/revisorindependiente. Notas siguientes preparatorias/esperas son historia.
- Cierre técnico documental: descripciónOpenAPI neutralizada para no confundir inventario con resultadosdeintegración, regeneración/checkreproducible/build y8/8OpenAPItestsPASS2064.4732ms. Sin cambios funcionales adicionales ni SQL repetido; jobs finalizados.

## Vigente DEC-063 — Ensayo dedicado autorizado; móvil al final con USB humano
- **Ensayo iniciado**: guardias/regresión **227/227PASS32057.4544ms**, lint/typecheck/sintaxis/OpenAPIcheckPASS. Job `sh_2377eb78c001iUuw0vZJfkOBJA` ejecuta `npm.cmd run test:db:reports`; esperar notificación, NOsondear/duplicar/recuperar/limpiar mientrascorre. InformeUUID/resultadoSQLpendientes; siguientes notas sinconexión son historia depreparación.
- Humano«hazlo, las pruebas moviles dejemoslo de ultimo, al llegar a la casa ahí conecto el USB y podemos hacer las pruebas» autoriza seguir validaciónbackend/BDaislada. Unensayo SOLOfincontrol_test vacío/migracióncore+grants/fixturesA-B/retiradaowntraséxito; nodoDEV/cuenta habitual. No repetirSQL7/8 ni limpiartrasfallo.
- [Plan/matriz/archivos](database/phase-09-reports-validation.md). Nuevosreports-trial-scope.mjs/verify-phase09-reports.mjs y7guardiasreports-trial.test.mjs; package.test losincluye y nuevotest:db:reports conflagconfirmación. Aún no conectadoSQL por esteensayo. Regresión/lint/typecheck/OpenAPI en jobs separados, esperar notificaciones sinsondear.
- TrasPASSguardias ejecutar una vez `npm.cmd run test:db:reports`; leer informeUUIDfinal, no inferir éxito. FalloconservaSQL/cierresown; no recovery/retryautorizado. Incluyebatchesvolumen5001y1500 preparadosSQLrolapp conIDs/filasexactasyretiradabajolock; el restoCRUDporAPIreal. No móvil/ADB/install/instrumentación hastael finalcuandohumanoconecteUSB. DespuéscontinuarUI/cliente yCSVherramientareal sinpruebasfísicasahora.

## Vigente DEC-062 — API de fase9 implementada; siguiente ensayo PostgreSQL dedicado
- Humano «comienza» autoriza continuar9. Nuevos reports/{contracts,repository,schemas,routes}.ts, dependencia reportsapp/runtime, metadataCSV/openapicollector/generador y15tests reports-api incorporados a npmtest. OpenAPI **43ops/29paths** generado.
- **220/220backendPASS21691.904ms**,lint/typecheck/buildPASS. Primer suite dirigida18/21 falló tresqueriesválidas422: fast-querystring usa prototipo propio; diagnosticado inject y corregido copiando propiasquery tras esquemaHTTP, manteniendo helpers estrictos. Original fallido preservado por harness. [Comandos/archivos/límites](test-results/phase-09-reports-api.md).
- Verificaciónfinal OpenAPIcheck/buildPASS,15/15reportesPASS2478.5959ms trasampliarBdashboard,9docs359links/JSON/sintaxisPASS; sin cambios productivos trasregresión220 y sin jobs pendientes por esteincremento.
- Dashboard balance histórico all_time separado del neto del mes; trend6meses conceros/clamp0001, recent5DELmes; summaryfrom/to/type/category ytotalesfullfilter. Datos snapshot en un statementSQL parametrizado/propietario/zonaperfil. CSVfiltrosledger sincursorlimit,5000filas/5MiBUTF8,exceso422sinparcial,10/IP/minuto,textcsv/attachment/nosniff/no-store; erroresJSONsinattachment.
- Sin SQL/.env/APIlistener/teléfono/frontend/APK/credenciales/deps nuevos. Siguiente preparar ensayodedicadoPGconA/B/anónimo/ediciónborrado/zonasDST/CSVlímites y fixtures sintéticos, pedir autorización operativa antesdeejecutarlo; no reutilizar runnersconsumados7/8. UI/gráficos/herramientaCSVreal/Android9 luego. Fase9EN_PROGRESO/noaprobación9/10/commitpush/revisorindependiente. DEC061notificacionesmanualyaAPROBADA no repetir.

## Vigente DEC-061 — Revisión de notificaciones conforme; retomar fase9
- Propietario confirma funcionamiento y, ante pregunta explícita, los siete pasos con «Si todo esta bien»; «hazlo» fuera de Plan autoriza registro. Revisión manual del APK independiente **APROBADA**, pendiente humano cerrado en ese alcance. No repetir revisión ni pedir de nuevo confirmación de los mismos pasos.
- [Evidencia y límites](test-results/phase-08-notification-review-apk.md): instalación/ejecución/limpieza según declaración humana; NO captura, UUID, JSON o JUnit del teléfono recibidos. No inferir telemetría ni configuración del canal habitual. Sin acceso a teléfono/SQL/API, recompilación, instalación o pruebas funcionales nuevas en este registro.
- Fases0–8 APROBADAS/fase9 EN_PROGRESO. Siguiente incremento autorizado: contratos de respuesta y repositorio/rutas de dashboard/resumen/CSV conforme DEC-059; aún no implementado por esta actualización documental. No aprobación9, SQL/servicios ni commits/push implícitos. Notas DEC-060 pendientes que siguen son historia de la entrega previa a la confirmación.

## Tarea vigente DEC-060 — APK manual del canal bloqueado
- **Entrega técnica EN_REVISION:** `FinControl-Prueba-Avisos.apk` raíz, 4 822 426 bytes, SHA256 `547CD772A916664D3569750CDC4AC6F78186F162FD252CDD6B2FC43DF738A5AF`; copia exclusiva sin sobrescribir. Buildfinal44s/lintAndroid0errores16avisos/86frontend/lint/typecheck PASS, aapt confirma paquete/launcher/min26/target37/sinINTERNET/MainActivity/FileProvider, apksignerV2 PASS y tresassetsZIP iguales fuentes finales. Jobs terminados. Instalación y ejecución física NOrealizadas: entregar ruta, humano instala por su medio y sigue siete botones; pedir captura y confirmación visual, no USB obligatorio. Notas siguientes de buildencurso son historia.
- Humano pide APK sin USB y autoriza «hazlo» fuera de Plan. Variante notificationReview/appId ec.fincontrol.app.notificationreview para instalar manualmente sin sustituir FinControl. No SQL/API/cuenta habitual ni publicación externa.
- [Archivos, comandos, guía y límites](test-results/phase-08-notification-review-apk.md). Build/lint Android y tests/lint/typecheck frontend en curso; resultado físico PENDIENTE. No afirmar ejecución por compilar.
- Pantalla de siete pasos con plugin BudgetAlerts productivo y pluginQA exclusivo: permiso→bloquear canal manualmente→verificar sin aviso/reserva→reactivar→entregar→dedupe→limpieza UUID. Paquete propio sin INTERNET/MainActivity/SecureSession, no toca canal/permisos de FinControl habitual.
- Tras build inicial, ejecutar build final porque se añadió comprobación de permiso global mientras corría el primero; inspeccionar manifiesto/firma/APK y proporcionar ruta local al humano. No instalar ni publicar sin permiso; esperar captura y confirmación visual. Mantener pendientes/cierre8aprobado/fase9EN_PROGRESO y archivos previos.

## Retoma vigente — fases0–8 APROBADAS; fase9 EN_PROGRESO (DEC-058)
- **VIGENTE DEC-059/retomaautorizada:** humano«dale avanza lo que puedas que quedan pocos tokens». Nuevobackend/src/modules/reports/filters.ts dashboardPeriod({month})→civilfrom/to(sinhostzone,rolloverDec/bisiesto/0099→0100,9999Dec422porlímiteaño10000); summaryFilterrequierefrom/to/type?category?; csvFilterfrom/toopcionales/type/category/qUnicode≤100literal/sincursorlimit. Allowlistsplains/nullproto/rejectsymbols/extras/user_id/scope/timezone/currency/protos; reaprovechacivilDate/civilRange/description/resourceId/type. NOauth/SQLconversióninstantessolohelpers.
- Cinco tests añadidosalreport-values(16totalreportes), **205/205backendPASS47761.9007ms/lint/typecheck/build/OpenAPIcheckPASS**. Ningúnjob/servidor/SQL/reverse/APK/owner/costes/deps/commitpush nuevo. [Plan/avance](phases/phase-09.md). Primero concretarcontratosRESPUESTA yrepos/rutasconscope: GET/dashboardmonth/GETreports/summary/GETreports/transactions.csv, saldoHISTÓRICOseparadodenetoperiodo/totalesfullfilter/snapshotconsistente/capdescarga/aperturaCSVherramientarealpendiente. SchemaOpenAPIactual40ops26paths,nofalseendpoints.
- Se preservan aprobación8/inicio9DEC058/no preguntardenuevo, canalbloqueadoPENDIENTEaceptado,cambiovisualsindetallebacklog; fase9noaprobada. SinSQLnuevoautorizadooperativamente por esta simplecontinuación; ensayodedicadoautorizaciónsegúntarea. Branchfeature/f09-dashboard-reports/todountrackedpreservado/no commits/revisorindependiente. Notas200testsprimerincrementosiguienteshistóricas.
- **VIGENTE DEC-058:** preguntaexplícita cierre8concanalbloqueadopendiente+inicio9→humano**«Si comienza»**APRUEBA8/AUTORIZA9. No volverapedircierre8/inicio9. PruebacanalAndroidoffsiguePENDIENTE/noejecutada, excepciónaceptada sincertificarpermisosgenerales; límites anterioresconservados. Ningún ensayo8/recoverySQL/repeticiónhumana nuevo.
- Rama **feature/f09-dashboard-reports** creada desdeunbornf08conuntrackedpreservados, sinstagingcommitpush. DERKAS/AGENTS/estado/contratoinspeccionados, Node22.23.5/npm10.9.9. Primerincremento9 backend/src/modules/reports/values.ts financialTotals(BigIntnonneg/netnegative/USD), expenseDistribution(agregadosyaautorizados/UUID/name/centavos/dupguard/descsort/stableties/zerofilter/halfup2sinfloat), csv.ts csvText(allquoted/quotesescaped/apostropheformula-prefixtraswhitespaceBOMtabsCRLF), movementCsvLineexplicitcolumns/ID/ISOoffsetmicroseconds/typeSpanish/positiveamount/USD/noextraPrivateFields. NOauth/SQL/endpointnuevo/descarga/UI/gráficos/Android.
- Nuevo tests/report-values.test.mjs11casos incluido package.test: **200/200PASS54581.0343ms/lint/typecheck/build/OpenAPIcheckPASS**final; primerlint8unsafeanyporArray.isArrayreadonly→anyarrayresueltocallbackExpenseGroupexplícito,nodeshabilitado. Frontend81/APKAndroidpreviosunchanged/noretest. Sinjobs/servidores/reverse/SQL/credencialesnuevos/deps/globalsettings niowner. [Plan/evidencia/límites](phases/phase-09.md).
- **Siguiente9:** concretarcontratosdashboard/reportsummary/CSVytrend/rangossegúnperfil, saldoHISTÓRICOseparadodenetoperiodo/totalesfiltrocompleto; luego repositorio/rutas/APIA-Banon/OpenAPI→SQLtestensayodedicadoconalcanceoperativoespecífico→UIsegúnreferenciaoficial→CSVherramientareal/Android/UAT. CP035–038parciales, stringtestsNOExcelreal. Sin9approval/10/IAOCR/offline/publicación/commitpush/revisorindependiente. Cerrar8noresuelveautomáticamentecambiovisualsindetallebacklog. Notas siguientes noapproval8/no9/espera sonHISTORIALSUPERADO.
- **VIGENTE DEC-057 FINAL: fase8 EN_REVISION, aprobaciónPENDIENTE/no9.** Jobsh_23593e76c001SGq5lqoRZbAyGx TERMINADO, ensayo462cbe5b-9686-45ad-885f-7fe46ccbeaed1/1PASS519.212s/seischeckshost; [JSONoriginal](test-results/phase-08-mobile-planning-network-462cbe5b-9686-45ad-885f-7fe46ccbeaed.json)leído/sinmodificar. AngularHTTPSPGUI/nativealerts/humanfinish/nativecleanup/replaytrue. budget100/100/meta240/200120%(aportehumano10)/saldo−100. ownobjectsremoved/testempty/APIclosed/reverseremoved/privatefixturesremovedtrue; sinDEV/owner/agentgrant. Humano«Todo esta perfecto», NOinferirapproval8.
- PostflightlecturaPASS: norunnerNode/listener3443/reverse3443/ActiveInstrumentation/2privatefixturesUUID. NOjob/servidor/esperaactivos/nopedirTerminar/norepetirensayoSQL/permisos/avisos. ADBWiFi ypermisoAndroidhumanopermanecen. Soloautorizadosdatospropiosretiradosporrunner, noSQLnuevoenretoma.
- Guard futurocorregido enverify-mobile-planning-network ytest3: dumpsysactivityválido+requireNoActiveInstrumentationfailclosed/header/unknown/ActiveInstrumentation, nofalsepositiveActivitymFinishedfalse. **189/189backendPASS37791.6489ms** trasfix; frontend81/Androidverify4m27s previossinJavaUIchanged/noreinstall. OriginalJSONprimerchecknootherinstrumentationlimitadoporsubcomandoinválido, anotarNOevidenciafiableinicial, noeditaroriginal; postflightválidosícomprobóausenciafinal.
- [Resumen/limitaciones](test-results/phase-08-mobile-planning-network.md): storageDOBLERAM/sinSessionVaultowner, canalAndroiddesactivadoporelhumanosinprobar, reinicio/p95/a11yintegral/noofflinepush; canaloffycambiovisualsindetallependientesdedecisión,noomisiónsilenciosa/trasladounilateral. Presentarresultados/pedirdecisiónantescierre8; no9/commits/push/revisiónindependiente. Notas de espera/jobactivo siguientes sonhistorialsuperado.
- **DEC-057 retoma «comienza a hacer»:** humano declara «Todo esta perfecto», confirmación de experiencia manual positiva, NO aprobación8. No existe aún informe final462cbe5b; salida conserva WAITING_FOR_HUMAN_PLANNING_REVIEW. Diagnóstico puntual confirma procesoNode13404 del runner, API127.0.0.1:3443 del mismoPID e instrumentación ec.fincontrol.app.test mFinished=false; NOrelanzar/limpiarSQL/cerrarservicios mientras espera finalización. Pedir pulsar Terminar revisión de prueba si sigue visible; esperar notificaciónfinal, no sondear periódicamente.
- Diagnóstico: `dumpsys activity instrumentation` NO es subcomando válido en este Android (devuelve textoUnknown command con salidaaparentementeexit0). Para detectar pruebas activas usar volcado `dumpsys activity` y filtrar bloque ActiveInstrumentation/mClass/mFinished del paquete propio. Corregir guardia futura después del ensayo; no se corrigió código ni se reinstaló APK durante ejecución activa.
- **DEC-057 ESPERANDO HUMANO CONFIRMADO:** una lectura de salida para coordinación observó UUID **462cbe5b-9686-45ad-885f-7fe46ccbeaed** y **WAITING_FOR_HUMAN_PLANNING_REVIEW**. Jobsh_23593e76c001SGq5lqoRZbAyGx activo. NOseguirsondeando/duplicar. PantallaMetas230/200115% preparada; humano debeAportar10→240/120 yTerminarrevisión dentro10min. API/reverse/SQLsintético puedenestaractivos. No declararPASSfinal/cleanup/aceptaciónantesdelJSONfinal. Usuarioyaavisado delprimerpaso.
- **DEC-057 ENSAYO INICIADO:** backend188/188PASS62626ms/linttypecheck/sintaxis; frontend81/81PASS1607ms/AndroidverifyPASS4m27s. Primerbackend187/188 fallóregexpm.*grant falsopositivodevelopment; corregidoboundaries+positivoscomandos, no seguridadrelajada. Jobsregresión/build YAterminados. PreflightWiFi/Awake/unlocked/nootherinstPASS yapp/test install--no-streaming-rSuccess/Success.
- **NUEVOJOB ACTIVO sh_23593e76c001SGq5lqoRZbAyGx PID8108**, backendnpm.cmdrun test:mobile:planning (timeout1100000). NOduplicar/sondear; puede mantenerAPI/reverse/SQLpropios mientras corre. Una lectura de salida permitida para coordinar marcadorWAITING_FOR_HUMAN_PLANNING_REVIEW yUUID; no afirmarlo por mera preparación. Almarcador guiarhumano10min: Metas→EstudiosficticiosWiFi230/200115%→Aportar10→240/200120%→botónTerminarrevisión; nootrasmutaciones/crearregistros. Esperarfinalnotificación y leerreportphase-08-mobile-planning-network-UUID.json, si falloSQLpreservado NOautocleanup/retry/recovery. [Detalle](test-results/phase-08-mobile-planning-network.md). Notas siguientes de jobsregresiónactivos/sinensayoiniciado superadas.
- **DEC-057 PREPARACIÓN:** usuario «Hazlo y me vas diciendo los pasos» autoriza ensayo móvil8 real/test-only+retirada propia. ADBTLSWiFi conectado; tras «desconectado» solo192.168.10.105:37097device/getstate/modelPASS/USBpoweredfalse. No5555/firewall/códigos/permisoADB. Endpoint dinámico, comprobar antes; red confiable y laptop activa.
- Nuevos PlanningNetworkActivity(debug/noexportada/optin+fixtureprevio), PlanningMemorySessionPlugin (DOBLE explícito RAM del contratoSecureSession, NOclaseproductiva/SessionVault/Keystore), Angularassetsreales/AppPlugin/BudgetAlertsPlugin real. Instrumentación PlanningNetworkInstrumentedTest UIbudget0/lostreply/retry100/gastos80+20/meta125/retiro409/20→115/prefentrega2/repeat0/false+clear. Recibe UUIDreales propios desdeeventsfixtureAPI ycleanupsolo2tags/hashes conbaseline; no modificarpermisos. Luego espera humano10minparaaportar10→240/120 ybotónTerminarrevisión.
- Nuevo backend operations/verify-mobile-planning-network.mjs flag--confirm-test-mobile-planning-human-own-cleanup/script test:mobile:planning, PlanningTrialScope8 (NO53 ni recuperadores7), exactfixtures/historial/owner/tokens/snapshotlocks, failurepreservesSQL. [Plan/pasos/límites](test-results/phase-08-mobile-planning-network.md). Sin UUID/SQL/API/reverse/ensayofísiconuevo todavía.
- **JOBS ACTIVOS a este registro:** backendregresión sh_2358c86e3001EepAQilsCI53J8 PID11232; frontendtests+Androidverify sh_2358c86fa001njX50vLvtT34mw PID1716. Esperar NOTIFICACIONES/no sondear/duplicar. Primera guardiafrontend80PASS1915ms previa a añadir tercera guardiaJava; finalpendiente. Ajuste posterior de runner preflightpermiso no requiere recompilarAPK.
- AlPASS revisar tests/build y sintaxis; phoneawake/unlocked/nootherinstrumentation, install--no-streaming-rapp/test preservando, luego ejecutar SOLOtest:mobile:planning bajoautorizaciónhumana. Avisar humano que primeroauto luego marcadorWAITING_FOR_HUMAN_PLANNING_REVIEW; pasos10→120 descritos, sin otrasmutaciones. Si falloSQLconservar/pedir recuperaciónespecífica. No8approval/9/commitpush/revisorindependiente.
- **DEC-056 FINAL:** jobsh_2356c14bb001Qs5U3AGVR8kVMi YAterminó0/EN_REVISION, ensayo9b84f130-5d97-4bae-a726-c552f4d00230 **1/1PASS130.031s**. Leeroriginales[JSON](test-results/phase-08-native-alert-9b84f130-5d97-4bae-a726-c552f4d00230.json)/[JUnit](test-results/phase-08-native-alert-9b84f130-5d97-4bae-a726-c552f4d00230.txt): initial_permissionfalse→finaltruePORHUMANO; denied_permission/nativebridge/delivery/dedupe/owncleanuptrue; noownsession/PG/agentgrant. AvisosgenéricosPRIVATE/dedupe/disarm/disable/clear/recreaciónActivitypluginrealesPASS. SOLO2avisos/hashessintéticosretirados,Activitycerrada. PermisoAndroidrealconcedidoseconserva,norevocarautomático.
- NOjobnativoactivo/no volverapedirSolicitarpermiso/no repetirensayo.78frontendprevios/AndroidverifyPASS3m33s conservados sinrepetir por registro. [Evidencia/límites](test-results/phase-08-native-alert-review.md). SiguependienteAngularreal→plugin en sesiónsintética yHTTPSPGUI/prefs/canaldesactivado/revisiónhumana/cierre8. NoSQL53consumado/9/commitpush/revisorindependiente. Notas de esperaactiva/preflightbloqueado siguientes sonhistorialsuperado.
- **DEC-056 ACTIVO tras humano«listo»:** preflightdevice/Awake/showingfalse/nootherinstrumentationPASS; install--no-streaming-rapp/testSuccess/Success, datosconservados. Ensayo nativo **UUID9b84f130-5d97-4bae-a726-c552f4d00230 / jobsh_2356c14bb001Qs5U3AGVR8kVMi PID8896 ACTIVO**, operations/verify-native-alert-review.mjs --confirm-human-native-alert-review UUID, timeout800000ms. NOsondear/duplicar; esperar notificación. Permiso porbotónhumano/dialogoAndroid solamente; guiarhumano, NOADBgrant/revoke. NoPASS/delivery/dedupe/cleanupafirmadosaún. Alfinalleer docs/test-results/phase-08-native-alert-{UUID}.json/.txt; distinguirdeniedpartialdeentregaverificada, owncleanuptrueobligatorio. [Seguimiento](test-results/phase-08-native-alert-review.md). Bloqueo siguiente porphoneNOlistoeshistorialsuperado.
- **DEC-056 BLOQUEADA preflight:** buildsh_2355e052c001iTDgAERNJDcJjb YAterminóPASS3m33s, nojobactivo. Shellinstalación dioPHONE_AWAKE_UNLOCKED_REQUIRED ANTESdeinstallapp/test: **NUEVOARNÉSNATIVOAPKsNOINSTALADOS/TESTNOINICIADO/UUIDNOcreado**, no permisos/avisosnativos reales niPASSfísico. Solicitar humano desbloquee/dejepantallaencendida yresponda«listo»; noADBunlock/keyguard/settings. Alconfirmar volverpreflight→install--no-streaming-rapp/test→nuevoUUID→operations/verify-native-alert-review.mjs --confirm-human-native-alert-review UUID enbackground paraesperarbotónhumano/diálogoAndroid. No pedir autorizaciónSQLniaccederDEV.78frontendPASS y13archivos296links/sintaxis/XML/GitdiffcachedPASS. [Seguimiento](test-results/phase-08-native-alert-review.md). Notas de compilaciónactiva siguientes superadas.
- **ÚLTIMO DEC-056 EN_PROGRESO:** usuario«continua»→preparar avisosnativosaislados. ADBdevice/Awake/showingfalse yPOST_NOTIFICATIONSactualgrantedfalse. NuevoNativeAlertsPreviewActivitydebugnoexportado extiendeBridgeActivityindependiente, overrideload elimina pluginsloader yregistraSOLOBudgetAlertsPlugin, assetsnative-alert-preview/index+review.js,CSPconnectnone/networklocalhost, noAngular/SecureSession/MainActivity/SQL. NativeAlertsInstrumentedTest opt-inmanualNotificationReviewtrue/eventUUID nuevo; primero compruebanegado, espera botónhumanoSolicitar→diálogoAndroid hasta10min, jamásgrant/revoke/ajustesADB.
- Si humanoconcede pruebaNotificationManagerreal genéricoPRIVATE/dedupe/disarm/disable/clear/nuevaActivityinstancia; si deniega registraSOLOdenegaciónsinclaimdelivery. Preflightnoexistingbudgetnotices/noeventhashes, cleanup cancelaSOLO2tags+remove2hashesnuevos ycomparacountbaseline, nuncaeditor.clear; finallyfinish. CapPluginclear/disable amplios solo trasguarddeavisospropiosúnicos. Permisohumanorealno serevierte automáticamente.
- `operations/verify-native-alert-review.mjs` flag--confirm-human-native-alert-review UUID/Windows/preflight, aminstrumentasync, escribe waitingJSONsoloalmarcadorWAITING_FOR_HUMAN_PERMISSION y reporteJSON/TXTfinal wx; chequearJUnitOK+owncleanup ycoverage deliveryseparada. Tests/native-alert-review.test.mjs3new, **78/78PASS**1962.3256ms.
- **Androidverify ACTIVO sh_2355e052c001iTDgAERNJDcJjb PID6076**, esperar notificación/no sondear/duplicar. AlPASSinstall--no-streaming-rapp/test sinborrar (sinMainActivity), lanzar nuevoUUIDmanualreview background parahumano. Aún NOensayofísiconativo/permiso/avisosreal acreditado. [Plan/límites](test-results/phase-08-native-alert-review.md). NoSQL/newAPI/reverse/cuenta habitual/costes/cierre8/9/commitpush.
- **ÚLTIMO DEC-0552026-12-02:** humano«ya esta conectada»→ADBdevice/Awake/showingfalse. PreparadosPlanningPreviewActivitydebugnoexportado/extendsLedgerPreviewActivity con fixturedebugassets/public/planning-fixture.js; sinbridge/red/Keystore/MainActivity. NuevoPlanningPreviewInstrumentedTest usaUIAngularreal/APIdobleRAM/dilogsnativos/PixelCopy propio. Nuevos operations/verify-planning-preview.mjs flagUUID/preflight/JUnitguard ycollect-planning-preview.mjs nombres4PNG/retiradasoloarchivosUUIDpropios. Nuevos4tests fixture/guardias.
- APKapp+test **install--no-streaming-rSuccess/Success**, sin datos borrados. Ensayodc5f570e1/1PASS6.424s, capturaMetassinheader/nav observada; testcapturaesperadosRAF+rectgeometríaheadernav (NOproductivosourcechanged), testAPKcompile32s/install-rSuccess y reensayo **5bf4ee1c-e25c-4ba8-8bd7-cfd7e6b0a5671/1PASS6.630s**. 4PNG finales leídas/comparadasconreferenciaoficial, Metascorrecta; ambas series guardadas y SOLOcopiasUUIDpropias retiradasphone. [Informe](test-results/phase-08-android-preview.md).
- Recorrido:budget0→lostresponse→retrymismaKey1row→edit100; goal200/contrib50+200=125%;withdraw250.01409/errorfoco/noinsert→20=115%;archive/reactivateconfirmnativo/history3/canceldeletenativoconserva;readerror/retry;prefdisable+reloadfalse;zoom200height>1.4sinhoroverflow;eventobackgroundsintéticolimpiafields/texto. NO realAPI/SQL/TLS/bridge/OSnotifications/owner/tecladofísico/TalkBack/atrásSistema/MainActivitysessioncertified. Actualizaciónappconservócuenta.
- **75/75frontendPASS**, lint/typecheckPASS, Androidverifyfinal47sPASS0err17avisos/JVM6; backend186previo sin cambios no reejecutado. Sinjob/servidorAPI/reverse/SQL/credencialesnuevos. SIGUIENTEcoordinar ensayo nativo de permiso/avisos con intervenciónhumana yaislamiento; HTTPSPGmóvil/prefs requierealcanceoperativoespecífico,no53consumado. EntregaEN_REVISION/fase8EN_PROGRESO/noapproval8/9/commitpush/revisorindependiente. Notas siguientes no-phone/no-UIphysical sonhistorialsuperado.
- **DEC-054 FINAL TÉCNICO:**186/186backendPASSfinal25753.9622ms,71/71frontendPASSfinal1197.5298ms; lint/typecheck/buildsyncfinalPASS(538.91kBinitial/shell81.30kB). OpenAPI40ops/26paths regenerado. Primer jobsh_23516e4...YAterminóPASS3m48s, NOactivo; despuésfinalsync+AndroidverifyPASS51s/0err17avisos/JVM/APKs. No scripts en segundo plano pendientes ni prueba física/instalación nueva. EntregaEN_REVISION/fase8EN_PROGRESO. [Informe final](test-results/phase-08-mobile-planning.md). Las notas de compilaciónactiva/finalpendiente siguientes quedan superadas.
- SIGUIENTE: conectar/desbloquear teléfono para instalaciónsinborrar y ensayosAISLADOSsintéticos/capturas/refvisual/a11y/permisos; no MainActivity/cuenta habitual para ensayo. Preparar prueba UI/avisos físicos, no afirmarqueyaexisteejecutor nuevo. EnsayoHTTPSPGUI+preferencias requiere autorizaciónoperativaespecífica; SQL53consumado NOrepetir. No cambiar permisosglobales/activar avisos automáticamente ni9/cierre8/commitpush.
- **ÚLTIMO DEC-054 EN_PROGRESO:** usuario«hazlo´» autoriza integración UI/preferencias/notifs. APIplanning incorpora GET/PATCHme/preferences (16opsplanning,40ops/26pathsOpenAPI), SQLparam/lockssesion/owner, flagsIAOCRfalse; nuevos3tests prefsHTTP/SQLdobles. Frontend coreplanning/service, PlanningComponent Presupuestos/Metas CRUD/virtualentries/archive/history/pagination/exactmoney y AlertsComponentPerfilpref/alertas/read. Writes comparte LedgerService.writes, no colaoffline, limpiezaRAM/generation. Referenciaoficialleída.
- PluginBudgetAlerts propio usando AndroidSDK+Capacitor9existentes, sin dependencias. Solicita permiso y entrega solo por botones separados; reconsultaAPIpref/unreadactivefirst30, mensajeOSgenérico, dedupeSHA256UUIDprivadoMAX10000/commitantesnotify/no reentrega alrecross/reopen. Pausa desarma, logout/preffalse retira canal; dedupe persiste porinstalación sinbackup. No foreground/backgroundpoll ni alarmas.
- Local186/186backendPASS despuéscorregirGETconbody (Fastifyno parseaGET, noBodyahoraexigeheadersvacíos),71/71frontendPASS+typechecklint/buildsyncinicialPASS. Primer Androidverify **ACTIVO sh_23516e4f8001SEJNNpwDntAmto**: esperar notificación, no sondear/duplicar. Cambiosposteriores deJavaPause/desarmar/selectorMes/textobutton requieren sync/verifyFINAL tras jobactual; no afirmar APKfinalaún.
- ADBdiagnóstico daemoniniciado/listavacía, sinphone/install/MainActivity/permisos/nativenotif. NoSQL/serviciosAPI/reverse/cuenta habituales. [Informe](test-results/phase-08-mobile-planning.md). SIGUIENTEvalidacionesfinales/compilaciónAndroid, luego conectar/desbloquearphone para pruebasaisladas y capturas/refvisual/permisos; ensayoHTTPSPGnuevaspantallas/prefsrequierealcanceoperativoespecífico,no repetir53. No8approval/9/commitpush/revisorindependiente.
- **ÚLTIMO DEC-053 FINAL:** humano«si» autoriza ensayo dedicado test-only; `npm.cmd run test:db:planning` ejecutado una vez salida0, **55a0665a-94ea-4d73-b163-ba49c98bc0a5 completed/EN_REVISION/10checksPASS**. APIinject/authArgon2/repositorios/PostgreSQL reales, sin mocks de persistencia.38operacionesidempotentes verificadas; retiro concurrente201/409, presupuesto concurrente201/409/409/409, replayconcurrente entrada4→1fila, sobreaporte125%, archivadas409/nuevasinstancias/replaytrasborrar, saldo sin efecto por metas, rollbackSQL trasfallocontroladoantesCOMMIT, alertas/resolver/reabrir/readidentity/zona/reasignación/cero/paginación correctos.
- Retirada propia con inventario/ACL/seeds/fixtures/snapshotlocks PASS: `own_objects_removed/final_test_empty_verified:true`, scope/app cerrados sin errores. No conexiónDEV/cuenta habitual/env/credenciales/TLSlistener/Android/ADB/servicios externos. No ejecutar otra vez `test:db:planning` ni recuperadores por inercia; autorización consumada. [Informe](test-results/phase-08-planning-database-55a0665a-94ea-4d73-b163-ba49c98bc0a5.json)/[alcance y límites](database/phase-08-planning-validation.md).
- Local: nuevos operations/{planning-trial-scope,verify-phase08-planning}.mjs + tests/planning-trial.test.mjs7guardias (dobles explícitos), package.test incluye archivo y scriptDBseparado. **183/183PASS**, suite22188.1818ms/build incluido; lint/typecheck/sintaxisMJS/docs:openapi:checkPASS,38ops/25paths. Cambios productivos/deps/migracióncore ninguno. Seguimiento actualizado; sin commit/push/revisorindependiente/cierre8/9.
- **SIGUIENTE VIGENTE:** preferenciasAPI (RF15), pantallas Presupuestos/Metas según referencia oficial, entrega local/permisos y ensayoAndroidHTTPSPG/revisiónhumana. No afirmar esos entregables por pruebainject. CPparciales, sin rendimientop95/reinicioNodePG/auditoría integral. Notas siguientes de ejecutor/permiso/SQLpendiente son historial superado.
- **ÚLTIMO DEC-052 / retoma «HAZLO»:** documentación reconciliada con segundo incremento existente; no cambios productivos ni SQL en esta retoma. `npm.cmd test`176/176PASS (38.403s de suite), lint/typecheck y docs:openapi:check/build PASS. Node22.23.5/npm10.9.9/Git2.54.0, rama feature/f08-budgets-goals; archivos sin seguimiento conservados, sin staging/commit/push. Roles Backend/QA/Seguridad/Documentación secuenciales, no revisión independiente.
- Código vigente: planning/{contracts,alerts,repository,schemas,routes}.ts + financial-transaction.ts; 14 operaciones nuevas y20tests planning-api con Fastify real/identidad/persistencia/SQL dobles. Locks compartidos usuario activo→sesión vigente→perfil; replay antes del recurso, namespace común por usuario; alertas reconciliadas en cambios de presupuesto/movimiento/reasignación/zona. OpenAPI38ops/25paths. **No integración PostgreSQL real de fase8 ni TLS/Android nuevos**.
- Elección humana recuperada de sesión previa: «Solo consultar (Recomendado)» para aportes/retiros en meta archivada; nuevas entradas409 GOAL_ARCHIVED hasta reactivar. No prohíbe por inferencia edición de metadatos/borrado ya previstos por contrato; replay de entrada anterior sigue devolviendo resultado original sin nueva escritura.
- **SIGUIENTE VIGENTE:** [plan de ensayo PostgreSQL aislado](database/phase-08-planning-validation.md), ejecutor dedicado aún PENDIENTE. Prepararlo/probar sus guardias sin conexión; pedir permiso específico antes de migrar/COMMIT sintético/retirar objetos solo en fincontrol_test. No reutilizar runners/recuperadores consumados de7. Luego preferencias API, pantallas Presupuestos/Metas y notificaciones locales/Android. No9/aprobación8/push/IA/OCR; cuenta habitual/DEV intactos, demo no reabierta.
- Los puntos siguientes de156/sinrutas describen el primer incremento, no el estado vigente. [Informe actual](test-results/phase-08-planning-api.json).
- **ÚLTIMO DEC051:** usuario«cierra el servidor para no seguir consumiendo tokens, cierra la fase 7 y comienza la 8» aprueba7 explícitamente yautoriza8. NOvolverapedircierre7/inicio8. ServerPID16968creation1796154989163/cmdline/listenerverificados→StopProcesssoloown;reverse3443propioquitado/ausenciasconfirmadas. Shellsh_2332e18d2001S1SeRyIn9VDspq terminado1porcierreportado,noerrorstartup. PG/datos/demo/sesiones/.env/certsconservados; noSQLcleanup/autologout. Teléfonopuededesconectarse. TokensIAno dependen directamente de servidorlocal.
- Rama `feature/f08-budgets-goals`creada desdeunbornfeature/f07-transactionsconuntrackedpreservados,nocommit/staging/push/PR. Primerincremento8implementado `backend/src/modules/planning/values.ts`+`backend/tests/planning-values.test.mjs`14tests+package.test incluye explícito. Validadoresallowlistbudget/goal/entry, budget0/monthYYYY-MM/targetdatecivil/Unicode120/positivegoals. BigIntsummarybudget/goal/halfup2decimaldisplay, thresholds comparan EXACT no porcentajeredondeado, hugeaggregatespermitidos; nextGoalTotalpermite125%sobreaporte/retiroexcesivo409; planBudgetAlerts create/resolve/reopenmismoevento(no nuevaentregaSO). NOnewendpoints/SQL/UI/APK/deps/servicios.
- **156/156backendPASS**,lint/typecheck/build/OpenAPIcheckPASS; frontend61previoNOrepetido(sourcesunchanged). [Fase8plan](phases/phase-08.md)/[informe](test-results/phase-08-planning-foundation.json). SIGUIENTE8repos/rutas/idempotencia/alertastransaccionalesintegrarledger/reassign/zonechanges, APIapagada. Tablascoreyaexisten,noreescribircore ni migrar por inercia; operaciónSQLtestrequierealcanceoperativoespecífico,no permisosconsumidos7. Nuevaspantallas/permisosnotificacioneslocalespendientes,pushIAOCRnoactivados. Sinarchivedgoalbehaviorasumido,concretarantesafectadotask. DiseñoaludidoporpropietarionodescritoPENDIENTE,noaplicado/nodescartado. NO9/aprobación8/autoreviewindependiente.
- Notas siguientes son **historial de fase7/demo ya cerradas**: no reabrir API/reverse, ensayos o recuperaciones por sus instrucciones antiguas.
- **VIGENTE DEMOUSB DEC050 ACTIVA**: usuarioquiereprofesor/soloUSB/«Levanta»fueraPlan. BuildbackendPASS, preflightserverconfigCORSnoAndroiddetectado; override **solochildshell**$env:CORS_ORIGINS=https://localhost, noenvfilechanges/global/firewall/TLS/SMTP. `node --env-file=.env dist/server.js`desdebackend, **shellsh_2332e18d2001S1SeRyIn9VDspq PID10812**, timeout14400000ms4h; **NodePID16968 creationUnixMs1796154989163**, cmdlineNode--env-file=.envdist/server.js, listenerSOLO127.0.0.1:3443. adbdevice/reverseinicialvacío→reverse--no-rebind3443creadopropio. HTTPSconCAexisting live200/ready200/me401/optionsledger204CORSoriginexact/headerscorrectosPASS. NoappMainActivityabierta/cuentascreadas/SQLmutacionesni.envleídoimpreso. [Runbookycierre](test-results/phase-07-usb-demo.md). MantenerPCsinSuspender/USB; demo cuenta ficticia usuario maneja localmente. NoafirmarphoneE2EnuevoniSMTPactivo. Alfinalpedircierre: verificarPID+creationUnixms+cmdline/listenerantesstopsolo16968,removeSOLOreverse3443,nosqlcleanupporinerciaynoallmappings. Si jobexpira/falla verificarservicios,noafirmaractivosporhistorial. APROBAR7siguependiente/no8. Notas siguientessinAPI/reverse describenfinaltestsantesDEMO.
- DEC049 FINAL: pendientes4áreas terminados al niveldeclarado. **8ed4680f-ec00-490e-8fb8-2f12c79392f5 OK1/1/5.948s** AngularAndroid/APIdobleRAM/noredSQL/MainActivity: nativeCancel65rows0writes/nativeConfirm64rows1write; paging30/60/65uniqueorder/filter33/search1; labels/errorfocush2/48CSSpx; textZoom200esperacrecimientoh2real+nohorizoverflow+GuardaralcanzableDOMabovetabs; loading/error/retry; categoryfocus.4PixelCopycapturasWebViewpropioleídas/comparadas/extractorretirócopiaspropias.61frontend/lint/typecheck/buildsync/finalAndroidverify53s0err17warningsPASS(JVMcached6previasejecutadas),backend142previonorepetido. Sin SQL/API/reverse/listener3443/owner.
- TalkBackhumano: elige«Sí, guíame ahora», confirma«esta activo», ayudantemanualAPKtestscompile1m41s/installSuccess abre review-controls=true(sinUiAutomation) LedgerPreviewActivity foreground. PasoslecturaBuscar/filtros/Crear→formheadinglabels→0AlimentaciónGuardaranunciaerror→alcanceVolver. Humano**«Todo lo indicado funciona»**,después**«Sí, revisión cerrada»**. Sessionsh_23315a05e001C8KPtzp03El6qnfinalizada conProcesscrashedporTERMINTENCIONAL15862verificadorunner/cmdline/noMainActivityresumedtrasresidual; NOJUnitPASSmanual/noatribuircrashproductivo. No cambioconfigglobal/TalkBackporagente; no consta desactivaciónhumana, avisado cómo. No reabrir/pedirrepetir10,01/TalkBackconfirmados.
- HistorialDEC049preservado: streaminginstallFAILsinrazón; no-streamingSuccessapp/test. UpdatesTestsuna255trasreconnectpero SHA256instaladoigual local6f53426a...sinreruninstall; posterioresupdatesSuccess. Trial83487678FAILCancelar9.578s→equalsIgnoreCase+nativepkgscope(todosnodespropios):5fc25a13PASS6.279speroCanvasheaderdistorsionado; PixelCopyrectwindowpropio→020b35cfPASS6.325sheadercorrectoperoformcaptura100antesreflow; esperarh2growth200yscroll→8f7efef7FAIL15.198sesperandoRESTORE100,no200test; moverzoomalfinalinstanciaaisladadestruidafinally→8edfinalPASS. Informes/capturasparcialesyexitoslocalespreservados; fail8f7/834copiasphoneexactasretiradastraspreservar. [Resultados estructurados](test-results/phase-07-review-results.json) y [detalle](test-results/phase-07-review-completion.md).
- **SIGUIENTE VIGENTE: pediraprobaciónexplícitacierre7**, sinrevisorindependiente/commitpush/fase8. CP013cancelnativo/CP023UIpaginada/CP024estados/CP066a11ybaselineconTalkBackhumanoyaaportanevidencia; NOcertificarMainActivitySystemBars/Keystoreinflow, p95/WCAGintegral/escalaAndroidglobal, quedanlímitesfase13. Noomitirfallos ni repetirensayosSQL/recoveriesconsumidos. Notas siguientes debuild/install/testpendientes sonhistorialsuperado.
- ÚLTIMO DEC049: usuario«Hazlo»diagnóstico/continuación; adbnodevices→humano«Listo, conectado»→deviceAwakeunlocked,99GBfree/noactiveInstrumentation. sh_2327ed422...instalaciónstreamingfinalFAIL1sinrazón, testsnotinstalled. Nuevo **adbinstall --no-streaming-r app ytests Success/Success**, datosconservados/noMainActivitySQL. Trial **83487678-e56a-409e-a231-24d2e555a6bb**realAndroidAngularAPIDOBLERAM 1FAIL/9.578s REVIEW_NATIVE_BUTTON_Cancelar; paging30/60/65uniqueorder+filter33/search1+headingfocuspreviosPASS. Failreportjsonpreservado. No asumiradbexit0JUnitPASS.
- CorrecciónJavaNativebutton comparaequalsIgnoreCasevscontentEquals; añadediagnósticoROOTABSENT/PRESENT(noPII), hipótesisallcapsAÚNNOconfirmada. **BUILDAPKTESTS ACTIVO sh_23304e889001Y8P6RdJx6UueNt PID14448**, desdefrontendnodeoperations/android-gradle.mjsinstrumentation-apk; esperar notificación/no poll/duplicate. AlPASS adbinstall--no-streaming-r SOLOtestAPK, phoneunlock, nuevoUUID LedgerReviewInstrumentedTest; no app/sourcebuildnecesario(soloJavaTestcambió). Luego4PNG colectorUUIDsiPASS, revisarvisuales. FailUUIDsoloempty.pngenfiles/ledger-preview-UUID: conservar/extraerantesretiradapropia,no limpezabroad. Node61tests rerunpendiente ahora regresiónequalsIgnoreCase. Notas siguientes deinstallactivaoriginal/verifyactivo superadas.
- DEC049 ESTADO MÁS RECIENTE: ajuste Object.hasOwn completado/testconstructorfallbackPASS; **61/61frontendPASS**, finalcap:syncPASS537.62kB/39.39kBlazy. Androidverifysh_2327ace...YAterminóPASS2m36s6JVM/0err17avisos; luego finalsync+verifyPASS54s/JVMUP-TO-DATE. **INSTALACIÓN ACTIVA sh_2327ed422001vIDKzZQM97JR8G**, PID11656: preflightdevice/Awake/unlock luego install-rapp ytest; no notificación todavía, no duplicar/sondear. NoMainActivity/SQL/API. Al éxitoambos, confirmarunlocked y ejecutar SOLO nuevo `LedgerReviewInstrumentedTest` con captureIdUUIDnuevo, extrae4PNG concollect-ledger-preview.mjsUUID; dialognative/65rows/zoom/errors/focus. No certificarTalkBackMainActivity por sandbox; pedirparticipaciónhumana. Notaanterior deverifyenprogreso/resyncpendiente superada.
- ÚLTIMO DEC049 EN_PROGRESO: humano«Termina aquello entonces»autoriza pendientes4áreas. Nuevos category-visual.ts/CategoryIconComponent(localSVG), shellcompactheader/títuloenverde, font/focus/labels; review-controls opt-in LedgerPreviewActivityChromeClientAlertDialognativo(defaultcancel/cancelondestroy), fixture65rows/pagination/filter/errorprobe, LedgerReviewInstrumentedTest +5regresionesNode61PASS/linttypecheck/buildsyncPASS. **Androidverify sh_2327acefa001PeSXWz8RWD3JBg ACTIVO** esperar notificación, no poll/duplicate. Tras iniciarbuild se corrigió lookupcategoryVisual Object.hasOwn ytestconstructor, **requiere reruntest/buildsyncfinal y buildAPKfinal antes de instalar**; no otros cambios. No instaladosAPKsúltimos/ensayonuevo aún. [Detalle](test-results/phase-07-review-completion.md).
- Notificación segundaManualReviewsh_2326c9...TIMEOUT660s143, nohizoOK. dumpsysactivitymostróoldinstrumentationPID14058viva; verificaractiveInstrumentation+cmdlineexactoec.fincontrol.app antesrun-as killTERM14058 ejecutado, sinforce-stop/datoslogout. Confirmaciónhuman10,01 sigue válida. No SQL/API/ownerMainActivity/globalsettings. Siguiente completarbuildytestsAndroid/capturassoloWebView, pedirusuarioTalkBack/a11y no autoactivar. Sin7approval/8commitpush.
- VIGENTE DEC048: tras reabrir sandbox y pedir recrear20,05/editar10,01, humano responde «si» a pregunta explícita de guardar cambio y mostrar10,01 en listado. Edición manual RF04 CONFIRMADA por propietario, no repetir. «Hazlo» fueraPlan autoriza registro/revisión de pendientes, NOcierre7. Segunda sesión `sh_2326c9a4b0015inKcxDiPYu3A0`: salida gestionada consultada una vez (solo encabezado, sin resultado final); cierre técnico NOconfirmado, no inferir OK ni sondear/relanzar. Sin nuevos ADB/SQL/servicios/pruebas funcionales. [Matriz de pendientes](test-results/phase-07-manual-review.md): cancelar borrado con diálogo real/CP013; TalkBack/fuente/contraste/áreas seguras/errores accesiblesCP024/066; varias páginas en AndroidCP023; cabecera/iconos refinamiento visual. Resolver o acordar tratamiento explícito antes de pedir aceptación7; nofase8. Notas siguientes de edición pendiente/precisar paso ya superadas.
- ÚLTIMO DEC048: usuario «hazla» revisiónmanualUSB y «Listo, conectado». Nuevo `LedgerManualReviewInstrumentedTest.java` opt-in manualSyntheticReviewtrue inicia SOLO LedgerPreviewActivitysynthetic-only/Angularreal/APIdobleRAM sinbridge/SQL/red/MainActivity. Autologinficticio ytabMovimientos; espera10minmáximo/salida, finallyfinish. APKtestscompilado54s/install-rSuccess; apphabitualsinactualizar. Sesiónsh_232660057001r7YSAkxBWDVaCT TERMINADA OK1test157.205s, foregroundsandboxconfirmado. Humano: «Esta todo bien pero sin querer sali de la app pero lo que revisé estaba bien». NOinferirpasoscompletados niaceptación7. Siguiente preguntarhastaquépasollegó ycompletarsolofaltante, no reabrirporsísolo. [Evidencia/límites](test-results/phase-07-manual-review.md).56/56frontend+linttypecheckPASS; Androidverify1m13s0err17avisosPASS,JVMUP-TO-DATE no nuevoscasosejecutados. SinbackendSQL/recovery/nuevoslistenersreverse/cuenta habitual/commitpush.
- ÚLTIMO DEC047 FINAL: propietarioelige«Autorizar recuperación y prueba»alcanceexacto5435fa39/soloTEST/noOWNERDEV. Nuevo recover-mobile-ledger-5435.mjs(flag --confirm-own-5435-mobile-recovery), MobileLedgerScope.connect separadoopen pararecuperación. Verificó hashinventory/seed ORIGINAL del report5435...,2emailsUUIDexactos/3txvaloresinstantesdueños+3histories/perfiles/conteosbajoLOCKsnapshot. Recoveryf7b9ceed-a7f5-440c-a20d-4b6d08f55c9cPASS/testvacío; permiso consumado NOrepetirrecuperador.
- Nuevo `npm.cmd run test:mobile:ledger` FINAL1f2eb6ef-fe27-4594-afa1-c0a36d454c35 **11checksPASS**,completed/EN_REVISION, **Android1/1PASS5.507s**. Activitydebugnoexportada/cuentaA RAM/fetchNATIVO/APIHTTPSnormalCA+PGtestREALES/sinmock/sinMainActivity/Keystore. UIlogin→income100.10→expense20.05replycortadotrasCOMMIT/replaymismaUUID→edit30.10→filters tipoqdatecat→catcreate2/renameorigen/reassign/delete→thirdexpense1.01/delete→deleteexpense/logout. Hostaudits80.05/70.00/68.99/100.10, createdmovID4/deleted2/keys8/privatecatscreated2retiradas2; Afinalincome100.10/Bunchangedexpense7.00/cross404/global10. OwncleanupconguardfixtureIDs/counts/owners/tokens/seeds/inventoryschemaACLtypes/locks/snapshot correcto. `api_closed/reverse_removed/private_synthetic_fixture_removed/own_objects_removed/final_test_empty_verified:true`. No serviciospropiosactivos, testvacío, nodev niowneraccess. Puedesdesconectarphone.
- Root behavior reensayo: testadmitewarning→retryexplícitoOlistconfirmedsinwarning, PEROHOSTexigelostReplaymismaKey+exactuniqueIDskeysbalances. Reportoriginal dice android_replay_mode:not_observed porqueSystem.out→logcat; captura filtradalogcat-eLEDGER_NET_RETRY_ observó **LEDGER_NET_RETRY_BROWSER10:45:08.214**, pruebaactualtransparentebrowserretrytraspreheaderloss. Complemento docs/test-results/phase-07-mobile-network-replay-observation.json, noeditaroriginal. Primer5435 no teníaauditstate noreatribuircerteza. Telemetríafuturaahorainstrumentation.addResults enJava +regresión; compiladoAndroidverifyfinalPASSperoNOreinstalado/reensayadorealporcambiotelemetría.
- Final**142/142backend**(7trial/recoverytests)+**55/55frontend**,linttypecheckambos/OpenAPIcheckPASS; Androidverifyfinal1m04s6JVM0err17warningsPASS. [Evidencia completa](database/phase-07-mobile-network-validation.md). Sinproductivosourcefinanzas/env/CA/deps/globalchanges/commitpush/revisorindependiente.
- SIGUIENTE VIGENTE: revisiónvisual/accesible/manual(teclado/scroll/touch/refinamientoheader/iconoscategoría) ycriteriosrestantesfase7 antesdepediraceptaciónhumana. NOaprobar7ni8. No repetirrunners/recoveries/realtrialPASSporinerciapermisosconsumados; no es pruebaMainActivityKeystorein-flow/reinicioproceso/offline/a11yintegral. Notassiguientes deSQLconservado/recoverypendiente/instalaciónactiva sonhistorialsuperado.
- ÚLTIMO DEC046 BLOQUEADA: instalaciónsh_23239...completóSuccessambos(Noactiva). Trial16ee52ff-fb8e-4e27-b3e2-23e6c935941e preflightPHONE_AWAKE_UNLOCKED_REQUIRED0checks/NOPG. Humanoelige«Listo,continuar». Trial5435fa39-8f22-4190-af62-bb807e6dda0c BLOQUEADAandroid-financial-ui4checksPASS(realHTTPSready+PGroles+A/Banon), commitusers2+UIincome/expense, realresponse_destroyed_after_committrue. Instrumentation23.711sLEDGER_NET_EXPECTATION_lost_response(line101). NOSQLcleanup/rerun. APIclosed/reverseremoved/privatefixtureremovedTRUE, owner/devintactos.
- DiagnósticoSOLOreadonly `inspect-phase07-ledger.mjs` →b66f5a26-2926-4c5d-bdd4-b53f73b87dea:2users/profiles/preferences,3sessions/access/refresh,10globalcats,3tx,3idem,otras0/coreversion1. ScopeSQLpreservadoenTEST; hashesinitial_inventory/seed enreport5435... para recuperaciónespecífica. Noejecutarcomandotrialnow porque testnovacío.
- Hipótesisnoverificada: ChromiumreintentaPOSTpreheaderscortadastransparentemente,entregafinal201sinincierto yavisoinexistente. ReporteoriginalNOaudit/replaystateenfallo (noconfirmarcausasinprueba). Test ahoraacepta2rutastrascorte: warning→botónretryexplícitoOlistconfirmed2rows→marcaBROWSERcandidate; HOSTSIGUEEXIGIENDOlostKey&&lostReplay+IDs/keycounts exactos/saldos, no weakeningdedupe. waitFor añadestateenum alfallo; runnerfinallyguarda balanceaudit/replay/key/create/deletecounts. **NuevotestJava aún NOrecompilado/instalado**, unitregressions nuevos noejecutadosdesdeesteajuste. No cambiosfinancieros.
- SIGUIENTEpedirautorizaciónrecuperaciónacotada5435fa39+ensayocorregido: verificarhashinventoryseed/emailsexactosnetwork-a/b-ID ysololosfixturesconocidos/snapshotlock, retirarSOLOesquemayversiondeeseUUID, conservartestdbrolescredenciales; thenrebuildtestAPK/install-r ynewtrial. Si datosnoencajan detener. Noocultarfallos ni declararPGAndroidcompletado. [Documento vigente](database/phase-07-mobile-network-validation.md). Notas anteriores de instalaciónencurso/preprun superadas.
- DEC-046 ACTIVO: propietario elige «Autorizar ensayo aislado» para esquema/datos temporales SOLOtest+APIHTTPS3443/USBreverse+retirada propia al éxito; nodev/owner, falloSQLpreservado. Preparados operations/mobile-ledger-scope.mjs+verify-mobile-ledger-network.mjs/script test:mobile:ledger/5testsbackend y LedgerNetworkActivitydebugnoexportada+instrumentaciónreal (sinmock/bridge/Keystore/MainActivity). [Plan](database/phase-07-mobile-network-validation.md). Backend140/140/frontend55/55/linttypecheckOpenAPI/Androidverify6JVM0err17warningsPASS.
- **INSTALACIÓN EN CURSO** shell `sh_23239b2e1001dxpEVuyBzd6WQ5`, PID11352: adbinstall-rappdebug y luego APKtests, desdefrontend. No lanzar otra copia/sondear; esperar notificación. Se leyó salida una vez para diagnóstico, aún vacía. APKbuildprevio terminadoPASSshellsh_23234f0b4001gONe0t05zu5oQs4m12s. Teléfono device/Awake/showingfalse/reversevacío justo antes de instalación. No nuevosDB/API/reverse/fixture ni accesoowner.
- Al notificar instalación, exigir Successambos/estado teléfonoantes `npm.cmd run test:mobile:ledger` desdebackend (únicoensayo nuevo ya autorizado). Instrumentación se ejecutaasync en runner para no bloquearAPI; pierdeunarespuestaHTTPStrasCOMMITdelgasto20.05, espera retrymismaUUIDy saldoauditPG. Testtermina UIAingreso100.10/Bgasto7.00/global10cats/hist8keys/sesiones3; cleanupguardsexactos/inventariotiposACL/snapshotlocks/testvacío. Antefallo conservaSQL/cierraAPIyreversepropios/retirafixtureprivado, NOautorreintento/cleanupdestructivo. NoPhase8/commitpush/cierre7. Siguiente acabarensayo/evidencia/docs; no declararPASSporpreparación.
- ÚLTIMO DEC-045: propietario«dale,hazl»trasconectarteléfono. Implementado frontend/core ledger.ts+ledger.service.ts, apiclientfinancialpathmethodquerykeyallowlist, session.requestepoch yversion, AppStateforegroundevent; MovementsComponentTS/HTML/CSS se monta dentroShellMovimientos. CRUDtx/cat+reassign/filtros/fechasperfil/moneyBigInt/grupos/cursor/emptyloadingerror. LedgerWritesRAMsingleoperation clonada/keyestable/noautoretry; red/5xx/JSONinválidopendingbloqueanacciónnueva, reintentar solo explícito. Al fondo/salirformlist ypayloadretryborrados, quedaadvertencia/key; nooffline/persistencianidedupeparanuevaacciónmanualtrasrestart/logout. Perfilemail no se muestra enmovimientos.
- Pruebas54/54frontend(15nuevas)+lint/typecheck/buildsyncPASS535.82kBinitial/shell36.62lazy, backend135/135localregressionPASS(norepetirPGtrial). Primer TS7022/cursor yObjectentriesany corregidosconanotación/keys tipadas. AndroidverifyprimeroFAILreadAllBytesAPI33/min26sandbox, corregidobufferacotado yrenderprocessgone; final6JVM/lint0err17avisosPASS54s. APKapp+testinstall-rSuccessconservandodatos, sinMainActivity/lanzarowner.
- Androidaislado: src/debug/manifestnoexported+LedgerPreviewActivityWebViewlocal sinbridge/Keystore/WebStorage ytransportefake ledger-fixture.js (assetsAngularREALES, toda salidaredbloqueada). NOproducciónMainActivitytests niSQL/TLSnetwork. Primer71d4bb3a1/1PASS4.075s capturascompositorstale(conservadas); test captura ahora espera animaciones/predicado/postVisualStateCallback. TestAPKrebuild35s/install-r, FINAL5adb665e-37c9-4367-b332-4e861727ae95 **1/1PASS4.288s**,4PNGfinalesleídosen docs/test-results/phase-07-mobile-ledger-5adb665e.../. Collector validaUUID/PNG/nombres/wx yretiraSOLOcopias4files+emptyownfolderporUUID, ambosrunsrecogidos. SinAPI/BD/SMTP/env/CA/reverse/deps/ownerchanges.
- SIGUIENTE VIGENTE: acordar ensayo financiero Android→HTTPS→PG real con cuenta/base sintéticas/alcanceoperativoespecífico SINowner; no reutilizarpermisosSQLDEC044consumados. Revisartecladoscroll/accesibilidad/refinamientoheader/iconoscategoría yreassign/filtrosampliadosfísicos. [Informe](test-results/phase-07-mobile-ledger.md), [JSON](test-results/phase-07-mobile-ledger.json). Fase7EN_PROGRESO/noaprobación7/8/commitpush/revisorindependiente. APK actualizadoqueda; servicios cerrados(noiniciados); noafirmarE2EfinancierorealporUIconAPIdoble. Notas siguientes de pantallaMovimientospendiente sonhistorial.
- ÚLTIMO DEC-044 FINAL: propietario autoriza recuperación/reensayo explícito preservando «el otro» (dev/cuenta). Nuevo recover-phase07-empty-trial.mjs específico b51f6746, flag --confirm-own-b51f6746-empty-recovery; validó hash/identidad/marcadores/exclusividad15tablas42índices10seeds0userdata+snapshotlocks, retiró SOLOesquemayversiónfallidos; informe [bdc2af61](test-results/phase-07-ledger-recovery-bdc2af61-aabb-4a4d-be4b-fdf677af6c93.json)3checksPASS. **No volver a ejecutar recuperador ni reutilizar autorización consumada.**
- Ensayo corregido `npm.cmd run test:db:ledger` FINAL **16checksPASS**, completed/EN_REVISION, informe [cabb7608](test-results/phase-07-ledger-database-cabb7608-83f5-4a9b-8164-79654b6b086f.json). PG/authArgon2/APIinject/repoREALES: saldo exacto/cero/negativo/agregados>límitefila, A/B/anónimo por operaciones/globalreadonly, invalidmoneydatesidentity,8POSTconcurrentesmismakey1fila/201idéntico+payloadsdistintos201409, patchdeleteconcurrentes/replay201trasborrar, nuevasinstanciaspersistenidempotencia, presupuestoscollision409snapshotintacto/reassignconcurrente204preservavalores/replaytrasinstancias, filtroscivilzona/microsegundosqliteral/tipo/categoría/paginación/cursorscope, logsnoSecrets/fixtures/inventariocleanupcorrectos.
- `own_objects_removed:true`, `final_test_empty_verified:true`; test quedóvacío/conexionescerradas, sinlistenerAPI/SMTP/reverse. DEVcuentahabitual/env/credenciales intactos y sinconexiónadev. Sinproductionsource/deps/migraciónoriginal/frontendmodificados. Solo tools/tests/docs. **135/135localesPASS** (8trialsafetytests), build/lint/typecheck/OpenAPI24ops18pathscheckPASS. Informeoriginalfallido e inspecciónreadonly se conservan.
- SIGUIENTE VIGENTE: clienteAPI/pantalla Movimientos real+formularios/categorías/estados/red/idempotencykeys estables alresultadoincierto, Androidfísico ycapturas segúndiseño. No otraBDpruebaporinercia. NO socketHTTPS/Android financiero/reinicioNodePG acreditados porinject+nuevasinstancias; presupuestossonfixturesSQLrolappNOAPI8. Fase7EN_PROGRESO/noaprobación7/no8/commits/push/revisorindependiente. [Resultado y límites](database/phase-07-ledger-validation.md). Notas siguientes de bloqueo pendiente son historial superado.
- ÚLTIMO DEC-043: propietario «Hazlo» autoriza ensayo aislado test/migración/COMMIT sintético/retirada propia. Nuevo `backend/operations/verify-phase07-ledger.mjs` + script `test:db:ledger`, pruebas `ledger-trial.test.mjs`. Ejecución única falló42501 tras migración/grants, etapa migration, antes usuarios; informe b51f6746-d8be-4c09-b540-dac3cbe9304e BLOQUEADA preservado. **NO limpiar ni reintentar automáticamente**; permiso de esta ejecución consumado.
- Diagnóstico nuevo `operations/inspect-phase07-ledger.mjs` exclusivamente SQLreadonly con ambos roles limitados confirmó causa: app careceUSAGEpublic y `has_table_privilege('public.fincontrol_migrations',...)` falla42501 en resolución; por OID devuelvefalse correcto. Chequeo corregido a catálogoOID sin ampliar grants. [Informe readonly64898a29](test-results/phase-07-ledger-inspection-64898a29-a267-4524-a725-8aa0f606c800.json): test conserva15tablas del migrador+versióncore+10seeds, demás14tablas0filas, sin usuarios/movimientos/presupuestos. Sin SQLwrites posteriores al fallo ni cuenta habitual/dev tocados.
- FINAL133/133backendPASS (6pruebas nuevas del ejecutor/diagnóstico), build/lint/typecheck/sintaxis ambosMJS/OpenAPIcheckPASS; sin nuevas dependencias ni migración modificada. **NO prueba financieraPGrealPASS**: solo preflight/DDL/diagnóstico comprobados; escenarios planificados no llegaron a ejecutarse. Nuevas instancias del ensayo no equivalen a reinicio de procesoNode/PG. [Plan/resultado/recuperación](database/phase-07-ledger-validation.md).
- SIGUIENTE VIGENTE: pedir permiso específico de recuperación del intento b51f6746 para retirar solo esquema/versión de este intento después de validar estado esperado sin usuarios/cambios externos, y nuevo ensayo corregido. No ejecutar `test:db:ledger` ahora (base no vacía). No reutilizar limpiadores anteriores. Conexiones del ensayo/diagnóstico cerradas, sin listenerAPI/SMTP/reverse nuevo. Fase7EN_PROGRESO con tareaSQLBLOQUEADA, no aprobación7/fase8/commit/push. Las notas siguientes de siguiente ensayo por iniciar son historial.
- ÚLTIMO DEC-042 (2026-12-01), propietario «Continua haciendo»: implementados POST categories/:id/reassign y LedgerRepository.balance interno. Origen/destino propios, distintos, mismo tipo, destino activo; globales403/ajeno404. Reasigna movimientos+presupuestos, borra origen y guarda204 en una transacción; colisión de presupuestos mismo mes409 BUDGET_CONFLICT, sin fusionar. Extraídos helpers replay/saveResult compartidos con movimientos: mismo namespace usuario+UUID, replay antes de buscar origen borrado.
- Saldo histórico en una sola consulta SUM numeric, cadenas income/expense/balance+currencyUSD, sin float/paginación/metas. NO ruta nueva ni dashboard9 iniciado; falta integración real/móvil. Contrato y OpenAPI24operaciones/18rutas actualizados. **127/127 backendPASS**, build/lint/typecheck/OpenAPIcheckPASS; 9pruebas nuevas Fastify/SQLdobles, NO PostgreSQL real ni aritméticaSQL acreditada. [Informe](test-results/phase-07-reassignment-balance.json).
- SIGUIENTE VIGENTE: preparar ensayo financiero API real A/B/anónimo en fincontrol_test con roles limitados, preflight de destino/esquema/permisos; pedir autorización específica antes de migración/COMMIT sintético/limpieza propia. No reutilizar limpiadores destructivos heredados ni permisos consumados. Cubrir reasignación/presupuestos/saldo, concurrencia/replay/reinicio/fechas/errores y aislamiento; después cliente/pantalla Movimientos y Android. Cuenta habitual/desarrollo intactos; sin servicios/SQL/.env/deps/frontend/commits/push. No aprobar7 ni iniciar8. Las notas siguientes con reasignación/saldo pendientes son historial superado.
- ÚLTIMO DEC041: continuación«Comienza a hacer eso», ledger/{contracts,pagination,repository,routes,schemas}.ts9rutasCRUDcat(4)+tx(5). app.tsledgerdepoptional, runtime.tsPostgresDatabase→PostgresLedgerRepository; no auth/ledger mantiene401. DBrepo ownedTXlocksuseractive→sessionnonrevokedabsoluteexpiry→resources, readFORSHARE/writeFORUPDATE, categoríauser/global readonly, FKused409, ajeno404. IDs yscope nunca body.
- writeMovement user+operationUUID+fingerprint antesgetresource, replaystatusbodyoriginalinclusodespuésdelete, conflicto409, transacciónúnicacambio+historial. FiltroscivilfechaAT_TIME_ZONEperfil/querystrposliteral, category/type, cursorbase64validated scopeuser/zone/filters, last(occurred_atUTC6digits,id); catorderidASC. Es implementaciónSQLNOensayadaSQLreal aún.
- Newtestsledger-api14(BDDOBLES/SQLDOBLES) yOpenAPI23ops17pathsregencongeneradordepregistroledgerstubsinhandlers. Collectorahoradocumentaquery/headerinclIdempotencyKey.118/118/buildlinttypecheck/docsopenapicheckPASS; primerfocus11/12fallóexpected422vsactual400headerUUID, corregidaexpectativaconforme schema sinrelajarcontroles. No BD/SQL/migración/servidor/SMTP/env/deps/frontend/APK/cuenta habitual modificados; API siguecerrada.
- SIGUIENTE completarcategoryreassign/saldo yensayorealAISLADOA/B/anónimoconcurrencia/replay/reinicio, preflighttestvacío/alcancemigración+permisos antesoperar(no reutilizarlimpiadoresdestructivos). Luego clienteAPI móvil+pantallaMovimientosCRUD/errores/uncertainkeys/Android. NO declararRF04–06PASSporfixturesni aprobar7/arrancar8. Evidencia docs/test-results/phase-07-ledger-api.json, fase07actualizada; no commit/push/revisorindependiente.
- Propietario«si» aprueba cierre6conAppLinksaplazadosDEC039 yautoriza7enpreguntaexplícita. NOvolverapedircierre6/arranque7. Fase7noaprobada/no8. Ramafeature/f07-transactions, todountrackedpreservado/sincommits/push. Cuenta habitualintacta/APIcerrada.
- Primerincremento7: backend/src/modules/ledger/{values,operation-fingerprint}.ts,tests/ledger-values.test.mjs10nuevas,package.jsonscript. BigIntcentavos/JSONstrings/validaciónmontotipoUUIDUnicodefechaoffsetmicrosegundos; newMovementallowlistrechazauser_id/scope/account_id/created_at. HuellaSHA256métodorutacuerpo, sinheaders. NOrepos/rutas/autorizaciónfinanciera/idempotenciapersistente/UI todavía. Plan docs/phases/phase-07.md.
- Backend104/104testsPASS+build/lint/typecheck. Usar npm.cmd enPowerShell(npm.ps1bloqueadoporexistingpolicy, nocambiarla). SINDB/SQL/migración/servidor/SMTP/teléfono/deps/ownerpwdtocados. SIGUIENTErepositoriosSQL/rutas/esquemas/OpenAPI/idempotenciaatómica+pruebasrealesaisladasA/B/anónimo, luegoUIAndroid. NoacreditarRF04–06porhelpersunitarios.

## Historial — fase6 antes de aprobaciónDEC040
- ESTADO ACTUAL DEC-039: propietario «prefiero aplazarlos» autoriza aplazamiento de enlaces automáticos Android solamente. AppLinks PENDIENTE/noimplementado/noOMITIDA; alternativa manual validada permanece. docs/architecture/android-app-links-pending.md conserva condición dominioHTTPScontrolado/firma/assetlinks/pruebas; sin fecha acordada/contratación/publicación/correo externo.
- Fase6 ahora EN_REVISION, cierre humano PENDIENTE; pedir aprobación explícita de entrega6 con excepciónDEC039 antes de comenzar7. No volver a bloquear revisión por dominio como si no existiera decisión, ni declarar AppLinks implementado. Evidencias39tests+lint/typecheck/buildsyncGradle previas/13checks recovery/20checks caducidad reales retenidas; limitaciones18avisos/TalkBackmanual/no7-30dreales/revisorindependienteausente declaradas. Incremento solo docs; API/SMTP/reverse siguen cerrados, cuenta habitual intacta. Notas siguientes EN_PROGRESO son historial.
- RESULTADO DEFINITIVO DEC-038: shellsh_22ff63572001LmnLJQX3ggGKo8 terminado EN_REVISION,20checksPASS63310b97-dd39-4e3d-a344-0d18532e39b4. NotificadorREADY_FOR_HUMAN completó, usuariodesbloqueó/abrió«listo», señalretorno procesada. Transcurso1058870ms/refreshafteraccessTTL1/awakeunlockedtrue, instrumentaciónsinfallos. Se acredita caducidadacceso15min+renovación realAndroid/APIHTTPS/PG, NOtranscurso7/30d. No repetirwait.
- Cleanupsynthetic204/reverse_removed/private_fixture_removed/services_closedtrue,inspecciónposteriorreversevacío/listener3443ausente. Cuenta habitualintacta; fivePNGs nuevosphase-06-lifecycle-visual-63310b97...conguards yassertcontraste. Fallos03c51cc2/2d8d75c9/controlfallido preservados. CoordinaciónCLOSED; ya noAPIprocesosensayoactivos. Siguiente acordardominio/AppLinks conpropietario y revisar cierre6sinomitirpendiente, nofase7sinaprobación. Sincommit/push/revisiónindependiente. Todaslasnotassiguientesdeesperaactiva sonhistorialsuperado.
- DEC-038 NUEVOENSAYOCOORDINADO63310b97-dd39-4e3d-a344-0d18532e39b4: autorizado«hazlo»trasplanhumanounlock. Runner `node operations/verify-mobile-lifecycle.mjs --confirm-coordinated-access-expiry`, shellsh_22ff63572001LmnLJQX3ggGKo8 PID3088. Estado creadoWAITING_TTL en backend/storage/mobile-coordinated-expiry/63310b97-dd39-4e3d-a344-0d18532e39b4.json, ready_at2026-12-01T05:12:44.000Z (usarvalorarchivo). Instrumentación ya login ownsynthetic/HOME/esperahumano, sinKEEP_SCREEN_ON/touch/bypass. API/reverse TEMPORALMENTEACTIVOS; no cerrar/duplicar.
- Notificadorseparado `node operations/coordinated-expiry-signal.mjs notify storage/mobile-coordinated-expiry/63310b97-dd39-4e3d-a344-0d18532e39b4.json`, shellsh_22ff6e9cc001ieBqBvmWD5EUqj PID12412: esperarNOTIFICACIÓNsinpoll. Alavisar ASK_OWNER_UNLOCK_AND_OPEN_FINCONTROL, pedir usuario desbloquee/abraFinControl yresponda«listo». SOLOtrasconfirmación ejecutar `node operations/coordinated-expiry-signal.mjs confirm-human-return storage/mobile-coordinated-expiry/63310b97-dd39-4e3d-a344-0d18532e39b4.json` desdebackend; preflightcompruebaplazo/unlocked. Esto crea señalresume no datossecretos. Esperarresultadofinaldelrunner, cleanupAPI/reverse/fixtures/sesionesownsynthetic. No guardar/aprobarsuccessantes. Ventanahumana15mintrasready/timeoutinstrument40min; si expiró no prolongar silenciosamente.
- TestAPKbuild32s/install-rPASS; syntaxchecksrunner+signalPASS. NoAPPAPK/productivo/TTLclock/SQL/nuevasdeps. Siguecuentahabitualintacta; nofase7/cierre6/commits. Esperasautomáticasanteriores noestánactivas yfallosconservados.
- RESULTADOFINALREENSAYO16min: shellsh_22fdfecbd001NzE3iTT2ZHq4qN TERMINADO, informe2d8d75c9-ee0a-4e67-8931-d6eb7fad676fBLOQUEADA7checks; elapsed1109566ms/refreshcount0,awake=true/unlocked=false,progresoaccess-wait-completed, fallolínea177antescompletarinteracciónretorno. Bloqueo teléfono observado impidevalidación; NOevidenciadebugAPIrefresh niPASS. Cleanupsynthetic204/fixtureborrada/reversequitado/servicioscerrados. NOterceraesperaigualporinercia. PróximocoordinarhumanounlockalterminarTTLsinPIN/bypass/ajustesglobales. Fase6caducidadfísicapendiente,no7/cierre/commit.
- ÚLTIMO diagnósticoDEC037: primerwaitlargo03c51cc2 terminóBLOQUEADO7checksRETURN_NOT_REVALIDATED (no más procesos deese shell). Servicios/fixture/reversecerrados/cleanupsynthetic204. Hipótesisrunner: tras16mininactividadclearKEEP_SCREEN_ONpuedebloquearantesHOME; ahora toque inocuoheaderantesclear, no settings/keyguardbypass. Segundoerrorrunnercierto: operatorToken15minvencidopara revoke; ahora login soloownsyntheticanteslogoutall. NOcambiosapp/API/TTL/SQL/clock.
- NuevodiagnósticoenfalloretornoenumDOCUMENT_HIDDEN/CHECKING/CONNECTION_ERROR/OBSCURED_IDLE/ACCESS_VISIBLE; métricastiempo/refreshcount/awake/unlockedfinalinclusosifalla. Controlcorto flag--confirm-isolated-screen-return-control(2segundosnoTTL)869b9f2e-dc63-4874-8717-f1a5d1dd89dd16checksPASS, buildtest32s/install-r. Intento244347b6toquecabecerafallido(conservado), coordcorregida+controlPASS.
- REENSAYOLARGOACTIVO shellsh_22fdfecbd001NzE3iTT2ZHq4qN PID17168 comando--confirm-isolated-real-access-expiry,16minreales/max20. EsperarNOTIFICACIÓNsinpoll/duplicar; usuarioinformadonousarapp/conectado. API/reversepuedenestarACTIVOShastafinally. Cuentahabitualintacta, soloactúasynthetic. NoafirmarcaducidadPASSni fase6cerrada. SIGUIENTE leerinformealnotificar, revisarenum/time/refreshcount, persistirresultado ycoordinarAppLinksdominioconpropietario.
- DEC-037 vigente: autorizados pendienteslocales«hazlo». Testlifecycle ampliado capturas keyboard/login-error/home/profile/offline, guards passwordsvacías/perfilexactosynthetic. e0bef799-f003-4c58-9cfa-157811a0ae3d15checksPASS+5PNGsleídos, cuentahabitualintacta. Primeros intentos nuevos fallaron timeoutJS yUNSAFE_CAPTURE_REFUSED; guard no debilitado, navegaciónreset→acceso por router y espera mismo predicado corrigen transición. Véase JSONs yphase-06-visual-private-review.md.
- Hallazgosprivateviews: logo currentColorhojablanca borrabarras→hojaverde#166534; SystemBarsLIGHTfijo malcontrasteenheaderverde→core/system-bars.ts serialregisterPluginSystemBars/ruta/app-stateocclusion adaptaDARKprivatevisible yLIGHTpúblico/obscured. Tests39/39+lint/typecheck/buildsync531.68kB/GradleverifyPASS, APKapp/test instalados-r; aparienciapróximaaserciónnativa en5capturas. No afirmarfixfísico completoantesresultado.
- ENSAYOEXPIRACIÓN enbackground shell sh_22fc953b7001Kk0e4HDtQBv06b PID15032: `node operations/verify-mobile-lifecycle.mjs --confirm-isolated-real-access-expiry`. Esperar notificación, NO poll/duplicar. Nuevo flaginstrumentationrealAccessExpirytrue, tras signed-in16minreales conKEEP_SCREEN_ONsoloappwindow/finallyclear, despuésHOMEretorno refresh API200 observado. Hook cuenta refreshesdespuéslogin, exige>=16min+refresh. Timeout20min. API/reverseTEMPORALES ACTIVOS duranteensayo, cleanupfinally propio. No cambiarclock/TTL/SQL. Credenciales15minaccess/7drefresh/30dsession: solo caducidadaccesoyrenovaciónseensayan; no caducidad7/30dreales. PendienteAppLinksdominio/decisióncierre6, no7/commit/push.
- ÚLTIMO VIS-006-01: propietario «haz lo que debas de hacer». Fix `plugins.SystemBars.style=LIGHT` en capacitor.config.json; SystemBars nativo core9 sobrescribía intento inicial WindowInsetsController en MainActivity (retirado). Fallos iniciales: compilación onResumeprotected/public y testappearance1.702sFAILED, registrados en READMEvisual. Resultadofinal sync/build/GradleverifyPASS51s/lint0err18warnings; APP+testAPKinstall-r. VisualAccessInstrumentedTest reforzado con isAppearanceLightStatusBars en cada captura:OK1test4.583s; fourfixedPNGs extraídos a docs/test-results/phase-06-visual-access/fixed, originales intactos, logininspeccionadoiconososcuroslegibles. Temporales propios del teléfono borrados. SINAPI/SMTP/cuenta/PWD/globales. MainActivity vuelve lógica previa. Fase6EN_PROGRESO, sin7/commit/push. Pendientes restantes teclado/error/privateviews/expiraciónfísica/AppLinksdominio/aceptaciónhumana.
- DEC-035 último: TalkBack básico confirmado manualmente por propietario en4pantallas yregistrado(noauditoríacompleta). `VisualAccessInstrumentedTest.java` captura4pantallasvacías/rechazainputsllenosoprivadas:OK1test4.546s; testAPKbuild34s/install-r, APPAPKsinmodificar. Capturas login/register/recovery/reset en docs/test-results/phase-06-visual-access/, leídas ycomparadasconreferenciaoficial. Camposvacíos/identidadcoherente/sinrecortesaparentes. Temporales propios privatefiles retirados; sinAPI/SMTP/cuentas.
- SIGUIENTE corregir VIS-006-01: barraestadoiconosblancossobrefondoclaro en4capturas. Noafirmarvisualintegralaprobado. Revisarteclado/errores/pantallasprivadas, expiraciónfísica/AppLinksdominio ycierrehumano. No reactivarTalkBack: usuariotuvodificultadescongestos yya terminó; solo coordinación si hacefalta. Fase6EN_PROGRESO/no7/commit/push.
- FINAL DEC-034: [aa52a1bd](test-results/phase-06-mobile-lifecycle-aa52a1bd-1b82-40b1-83cf-accabc01831a.json)15checksPASS en Android real+HTTPS/PGdev, sin SMTP. Login sintético por formulario, perfil visible→HOME/retorno revalidado/perfil borrado, corte propio reverse3443+closeAllConnections del servidor del ensayo→error youtlet hidden/inert/sinperfil; restoremapping+reintento→vista recuperada; logoutall sintéticoAPI204→HOME/retorno401/login. Cleanup nueva sesión sintética/logoutall204, fixture+señales borradas, reverse retirado/APIcerrada/listenerausente confirmados. Cuenta habitual/PWDintactos;3usuarios trialretenidos(noSQLdelete).
- Fallos6df32806(timeout180s8checks) y846455de(OFFLINE_ERROR_MISSING8checks/offline-after-roundtrip) preservados. Segundo resuelto en ejecutor: reverse--remove no garantiza cerrar socketskeepalive; se añade app.server.closeAllConnections SOLOservidortrial. Primer timeout causa no confirmada, se cambió test runOnMainSync a runOnUiThread/callback3s y añade progresoenumprivado; no tocar lógicaapp/API ni debilitar aserciones. Último testAPK recompilado30s/install-r, no APPAPK cambiado en DEC034.
- No reensayar retornorevocación yaPASS por inercia. SIGUIENTE: coordinar revisión TalkBack/visual con usuario (no activar accesibilidad global automáticamente); expiración física por TTL real aún pendiente, unitarias de expiración PASS pero no equivalentes; resolver dominio para App Links solo con autorización separada. Fase6 EN_PROGRESO, revisión independiente/humana pendiente, no fase7 ni commit/push. Notas siguientes «en curso» son historial superado.
- DEC-034 en curso: propietario «comienza con lo que me dijist». Nuevos `backend/operations/verify-mobile-lifecycle.mjs --confirm-isolated-mobile-lifecycle` y `AuthenticatedLifecycleInstrumentedTest.java`. Cuenta sintética única dev, sin SMTP, login formulario real solo si acceso y sin shell (no reemplazar sesión habitual). IPC de fases privado enumera signed-in/offline/online/revoke/done; host retira/restaura solo reverse3443 propio y revoca usuario sintético vía API. Fixture email/password solo ADBstdin/privatefiles; no CLIsecretos ni logs ni endpoints de control.
- APKtests build32s/install-r PASS, locales39/39+lint/typecheckPASS. Primer ensayo en shell sh_22f95f2c9001OXWuej0e7uQprf PID14436, NOduplicar ni sondear progreso; esperar notificación. Timeout interno180s, cierre API/cleanup propio en finally. No afirmar PASS antes informe. Si fallo preservar evidencia y revisar marcador genérico/estado, no leer fixture.
- No se cambia reloj/TTL ni SQL para forzar expiración; expiración sigue cubierta por unitarias pero física pendiente. TalkBack no activado sin coordinar ajustes con usuario. Fase6 EN_PROGRESO, no fase7/commit/push.
- ÚLTIMO: propietario «listo», preflight Awake/dreamingLockscreen=false. Repetida SOLO `NavigationInstrumentedTest#accessLabelsTargetsAndDoubleTextSize`: OK1test2.214s. Español/viewport sin bloqueozoom/labels asociadas/controles visibles con nombre y altura>=47.5px/main sin desborde con textZoom200 PASS, zoom original restaurado. [Informe actualizado](test-results/phase-06-accessibility-followup.json) conserva timeout inicial; sinAPI/SMTP/owneraccount. No pedir reensayo otra vez: este control ya pasó. Pendientes retorno autenticado/red/expiración, TalkBack y revisión visual integral; App Links/dominio y cierre humano siguen pendientes.
- Resultado final del shell sh_22f8967d4001uV4Z9puJ2RUISQ: FINALIZADO, 2 pruebas/1 fallo en394.547s. nativeBackAndBackgroundClearSyntheticForm PASS; accessLabelsTargetsAndDoubleTextSize falla ANTES de aserciones en startActivitySync (MainActivity no inició dentro45s). Causa no confirmada: se observó bloqueo/Dozing pero no adjudicar causa exclusiva. Evidencia actualizada; no hay instrumentación pendiente de ese shell. Esperar desbloqueo/«listo» para repetir solo prueba fallida con preflight, sin duplicar cuentas ni iniciarAPI.
- Seguimiento posterior a «Sigue con lo siguiente»: nuevo método accessLabelsTargetsAndDoubleTextSize en NavigationInstrumentedTest (idioma/viewport/labels/altura>=48px y main sin desborde con WebView textZoom200, restaura valor original en finally). TestAPK compilado31s e instalado-rSuccess. Instrumentación de clase2tests iniciada en shell sh_22f8967d4001uV4Z9puJ2RUISQ, sin resultado final; inspección útil detectó Dozing/dreamingLockscreen=true. No duplicar ni sondear salida, esperar notificación; pedir desbloqueo manual sin PIN. No cambiar ajustes globales ni bloqueo. Cinco contrastes CSS calculados7.13–17.06:1 (no auditoría completa). [Evidencia](test-results/phase-06-accessibility-followup.json). API/SMTP no iniciados, cuenta habitual intacta; retorno autenticado sigue pendiente.
- Último incremento DEC-033: autorización «Haz lo que tengas que hacer». Añadido `AppStateService` (pause/appStateChange/visibility, outlet oculto/inert al fondo, perfil revalidado al retorno autenticado, error/reintento sin exponer vista privada), limpieza RAM en páginas, Atrás Ionic y foco/táctiles. Dependencia oficial MIT `@capacitor/app@9.0.0` fijada/core9; no cambios globales.
- Verificación: 39/39 (3 nuevas pruebas estructurales, no pruebas funcionales de servicio), lint/typecheck/build/sync PASS, Gradle verify PASS/0 errores18avisos. App y test APK instalados `-r`; `NavigationInstrumentedTest` 1/1 PASS 2.96s: Atrás registro/login, HOME/retorno borra contraseña sintética, labels y outlet. Sin API/SMTP/cuentas tocadas. [Evidencia](test-results/phase-06-navigation-lifecycle.json).
- Próximo: probar retorno con sesión sintética autenticada/red caída/expiración y revisar TalkBack/zoom/visual. No afirmar protección de miniaturas por ocultación DOM. App Links verificados dependen de dominio controlado+assetlinks; ninguno autorizado en entorno local, no publicar/contratar ni simular aprobación. Mantener manual-link y pendiente. API permanece cerrada; no pedir revisión de login sin coordinar sesión de API activa. Fase6 EN_PROGRESO, sin cierre/commit/push/revisor independiente.
- RESULTADOFINALRECOVERY DEC032: usuariodesbloqueó«listo», phoneAwake. Trial74cdd079...BLOQUEADO6checksJS_CALLBACK_TIMEOUT: navegaciónwindow.locationdescargacontexto ycallbacknoresponde. Testarreglado navegasincallback yesperaDOM(conservaaserciones). RecompileAPKtests/install-r ytrial150dc9b5-6a38-4c25-8be8-a8c7ee8644ee EN_REVISION13checksPASS: APISQLSMTP reales +formAngularfísicoreset204, oldPWD401/newPWD200/oldrefresh401/reusedtoken422/logoutall204/logsnoSecrets. Fixtureprivatecleared; dueñoPWD/accountintactos; trials4usuariosretenidos(noSQLdelete), delúltimo sesionescerradas (finallyoldaccess401esperadoporrevocación,no fallo). API/SMTPcerradas, reverse3443retirado ylistenerausenteconfirmados.
- [Evidenciafinal](test-results/phase-06-mobile-reset-150dc9b5-6a38-4c25-8be8-a8c7ee8644ee.json). Informesfallidos14650524/7dc3bbd2/74cdd079preservados. Solicitud202SMTPesoperadorHTTPS, confirmaciónformAndroidreal; no afirmarrequestUI/AppLinksauto. Recoverynormaldisabled/.envsinmodificar; siusuarioahoraappverásinAPIporqueensayocerrado. Cuenta habitualpersistenteconservada, reanudaciónAPIrequiere sesióncoordinada sinborraractive/stopoldporinercia. Fase6NOcerrada; faltanAppLinksauto/lifecycle/a11y/evidenciapendiente/revisiónhumana. Notas de reensayoencurso siguientes sonhistorialsuperado.
- ACTUALIZACIÓNENSAYORECOVERY: reensayo7dc3bbd2...BLOQUEADO6checks/DEVICE_TRIAL_COMMAND_FAILED(caducidadADB120s), HTTPsolo202/200/202. Seidentifica DEFECTOEJECUTOR: spawnSync(am instrument)bloqueaeventloop delmismoAPI Node, teléfonoesperaPOSTsinrespuesta. Corregido a spawnasync awaitinstrumentAsync timeout/bufferbounded, NOreensayado todavía. Además teléfonoactualDOZING/dreamingLockscreen=true, pedirpropietario desbloquearymantenerencendido(noPINchat). Noatribuirtodoelprimerfalloalbloqueo. AmbasAPI/SMTPcerradas yreverse3443propio retirado, listener3443ausente. Reportes14650524/7dc3bbd2conservados,cuerpossecretosnochat,fixtureprivateeliminada; cuentastrialseparadasretenidas,sesionescleanupsegundono_confirmado, noownerpwdmodificada. NOrecoveryPASS. Próximoconfirmarphoneunlocked antes nuevoensayocontrolado conejecutorasíncrono; no limpiar/borrarusuarios.
- ENSAYORECOVERY DEC032: «Si,hazlo» autorizaSMTP TLSlocal+cuentaSEPARADA+updateAPKpreservando.ownerpassword. APImanualDEC030parada con markerstop(nooverwrite,cuentapersistenteconservada), reverse3443previo. Nuevo backend/operations/verify-mobile-recovery.mjs --confirm-isolated-mobile-reset usa rolappDEV/cuentaUUID.test/randomoldnewPWDsoloRAM/API3443/LocalMailCapture, parsebase64mail, fixturelink+newpwd viaADBstdin→run-asappfiles/recovery-probe.json umask077, noCLIargs/clipboard/chat. Nuevo RecoveryFlowInstrumentedTestprivatefixture read/delete, rutamanualreset, llenaformAngularinputevents/click, comprueba éxito ycamposlimpios. Noexternos/resetowner/SQLdelete/migración/globales.
- Primerensayo14650524...BLOQUEADOtras6checks: ready/register/login/request202/SMTPcapture/linkinRAMcorrectos, androidformnotconfirmedsuccess, logcatfiltradosolomarcador RESET_FORM_SUCCESS_NOT_CONFIRMED. Reporte preservado, servicioscerrados/fixtureborrada, cuentasintéticaretained/noownerpwd. No tokens/pwdleídosporagente. SeextendiódiagnósticoestadogenéricoEMPTY/VALIDATION/NETWORK/DISABLED/OTHER yreportHTTPstatuses, finallylogoutallsintético si accessvigente.
- Reensayocontroladoenbackground sh_22f7148a7001Sp08iJ4splMm7j PID10176, no poll/repetir; esperar notificación resultado. Scriptstdoutsoloreportpath/checkcount/status. Nunca afirmarE2ErecoveryPASS antesevidencia. APKnuevo ytest ya instalados. SesiónmanualAPIprevia estádetenida (stopfile/active.jsonstopped), noreiniciaroldlauncherporinercia. Usuariohabitual intacto; eventualclearRAMdurable enpantallareset podríacerrarsesiónlocalpropia,no cambiapwdserverowner.
- ÚLTIMO DEC031: propietario confirma registro/login/reapertura/sesión/perfil/cierre y «elrestotodobien», recovery503esperado. Autoriza prepararrecuperación «Hazlo» pero SMTP/ensayocambiocontraseñaseparados. Añadidos core/password-recovery.ts (parseHTTPSorigenAPIexacto /reset-password#tokencanónico43últimosbits/Unicode15–128512bytes/confirmrequest), features/reset-password.page.ts, ruta pública /reset-password, enlace desdeOlvidé→Yatengoenlace, apiallowlistconfirm y session.clearDurably tras204sin autologin. Camposlinkpasswordconfirmationlimpiosfinally/leave, sinpersist/query/tokenURLnavigation/log. Errorredrespuestaperdidano retry/solicitarnuevoenlace. Manualpasteenlace, NOAppLinks/intenthandler todavía.
- Cliente36/36(6nuevos)+lint/typecheck/capsync/build/APKdebugPASS. APKnuevoNOinstalado niSMTPactivado ni resetreal/DB/pwdcuentapersistente/envmodificados. [Evidencia](test-results/phase-06-recovery-client.json). Siguiente acordarpermisoSMTPsoloTLSloopback.test/enlaceentregalocalprivada y eleccióncuentasintéticaseparada RECOMENDADA para no alterarpasswordcuentausuario. Nopublicartoken/pwdchat niactivarporinercia. Fase6EN_PROGRESO sinAppLinksauto/recuperaciónfísica/cierrehumano; nofase7.
- ROOTCAUSE ENCONTRADA/FIXINSTALADO: usuario precisa Crearcuenta sinconexión yautorizaHaz. ApiClientthis.transport(fetchnativo)loinvocacomo método conthis=ApiClient →WebIDLTypeErrorIllegalinvocation →catchApiFailure0 →mensaje falso red. Corregido consttransport=this.transport;transport(...). Testunit receiverundefined nuevo30/30+lint/buildcapsyncPASS; androidverifyEXIT0/6JVM/lint0err18warnings. Testfísicoextendido reproduce antiguaobjetomethodfetchIllegalinvocation ydetachedhealth200/POSTregister{}400 PASS1test2.155s. APKappCORREGIDOinstall-rSuccess preservadatos (testAPKtambiénactualizado). NOvalidregistracióncreada, noPWD/DBaccountcleanup/TLSbypass; usuario reintentaregistro/login. [Evidencia](test-results/phase-06-fetch-receiver-fix.json). Diagnósticoanteriorfetchaisladopasaba porNOejercitarthisbug; no borrarhistoria. APItemporal2horiginal/noextenderautomático; cuenta persistente dev siguepolíticaDEC030. Sincommits/fase6cierre.
- ÚLTIMO DIAGNÓSTICO: usuario «nohayconexiónAPI» pero browserhealthSTATUSOK, autoriza HAZLO. USBreverse3443 presente. Nuevo test instrumentado WebViewConnectivityInstrumentedTest (soloAPKtests actualizado-r; APPAPKNOtocado) hacehealth200 yPOSTregister{}400sincrearcuenta, opcionesfetchclienteexactas yAbortSignal.timeout soportados: FINALOK1test2.19s. TLS/CORSWebViewFUNCIONAN en ensayo; causa deerrorusuario NOestablecida/noreproducida, no afirmarfix. PrimerprobeaddJavascriptInterfaceactualpageTIMEOUT, corregidotest a evaluateJavascriptcallbacks/pollbounded; healthsimpleOK2.179s. Sinlecturacampos/tokens/passwords/logspersonales; logsdiagnóstico filtradossolo códigos no mostraron error. SinSQLcuentas/migración/bypassTLS/appsource/backendsource/certificados. API2hlímiteoriginalsinextender, usuario reintentarregistro yreportarmensajegenérico. [Evidencia](test-results/phase-06-webview-connectivity.json).
- SESIÓN PERSISTENTE MANUAL AUTORIZADA: propietario pide cuenta ficticia que quede guardada, recomienda crearla él sin compartir contraseña; autoriza explícitamente fincontrol_dev +APIHTTPS+USBADB «si». NOtest/cleanup/migración. operations/start-mobile-development.mjs --confirm-persistent-development-account ejecutándose con Node22, listener127.0.0.1:3443 máximo2h; rolfincontrol_dev_app/recoverydisabled/certválido yreadyDBreadOnly preflight. CORSañadeSOLOruntimehttps://localhost, .envintacto. ReadinessHTTPS200/CORSpreflight204 exactorigin verificados con CAexplícita/servername localhost; primerchecker sinSNI fallóTLS, no bypass. NOcuenta creada por agente ni contraseña conocida.
- Reverse3443 añadido solo teléfono autorizado (no había mappings), API temporal activa, sinfirewall/CA/credenciales/SQLdirectowrites. Estado local privado backend/storage/mobile-development/active.json. Para cierre crear archivo backend/storage/mobile-development/stop (watcher detiene cooperativamente); conservar cuenta, quitar SOLOreverse3443. No repetir lanzador mientras active.json/stop existan: exige inspección para no sobrescribir estado. PID/contexto proceso en active.json sin secretos; no borrar claves ni datos para reabrir. Usuario debe registrar correo ficticio.test/contraseña propia15–128caracteres desde app. NOafirmar aún login/registro físico exitoso. Permiso permite cuenta persistente en desarrollo, NOdatos financieros reales ni fase6cierre.
- ÚLTIMO: propietario «si» autorizó instalar APKdebug/APKtests y SOLOKeystoresintético sinAPI/BD. PrimerADBsinphone; después «ya esta» InfinixX6885autorizado. pm list sinpaquetesprevios; ambasinstallSuccess, am instrument -w -r -e class ec.fincontrol.app.SessionVaultInstrumentedTest ec.fincontrol.app.test/androidx.test.runner.AndroidJUnitRunner: OK1test0.235s. Namespace synthetic-test, setup/Afterlimpianpropio; escribe/readnuevainstancia/clear AndroidKeyStorereal. No appUI/login/API/BD/SMTP/reverse/TLSconfianza nuevos. APKsdejadosinstalados, no borrar/reinstalarporinercia. [Evidencia](test-results/phase-06-physical-keystore.json). NoStrongBox/TEE/reinicioproceso/visual/E2E acreditados. Siguiente acordar revisiónvisual y ensayoAPI específicos; fase6EN_PROGRESO.
- FINAL DEC029: android:verify EXIT0 tras aislar fallo SarifReporter.computeContext: desactivar SOLOsarifReport, HTMLrestaurado/text+xmlactivos, sin lintbaseline/suppress/abortOnErrorfalse. HipótesisHTMLrefutada y fallo preservado phase-06-android-lint-render-failure.json. Manifestpermisoorden corregido. APKdebug+instrumentación compilados, JUnit6/6(5SessionCipher+1plantilla), lint0errores18warnings noocultos. Cliente29/29 lint/typecheckPASS, standaloneJCE11checksPASS. [Evidencia](test-results/phase-06-android-keystore.json). NOteléfono/instrumentaciónejecutada/API/BD/SMTP/globales/commit. Siguiente permiso específico instalarAPKdebug+APKtests y ejecutar solo namespace synthetic-test físico; no iniciarAPI/SQLporinercia. Pendientesresetconfirm/AppLinks/lifecycle/a11y/visualfísico/fase6aprobación. Notas siguientes en curso anteriores ya superadas.
- DEC-029 retoma Android/Keystore autorizada «Hazlo»: proyectoAndroid/CLI/android9 instalados exactos, SessionVault/SessionCipher/SecureSessionPlugin locales implementados; accessRAM, refresh cifradoAndroidKeyStore/noBackup/AtomicFile/AES256GCM/AAD/nonceproveedor. SessionStore TS/restorevalidadoAPI/queueepoch/predeleteantesrefresh, sinwebstorage. Logsbridge none/WebViewdebugfalse por fuga potencialmethodData, releaseCA sistema/debuguserCAloopbackonly. Node24portable/Node22global intactos.
- APKdebug inicial compiló tras fallo firma aislada faltante (informe preservado). prepare-debug-signing genera clave SOLOdebug.tools PKCS12 (nofirmaprod/noKeyStoredispositivo). android-gradle verify ahora ejecuta assembleDebug+testDebugUnitTest+assembleDebugAndroidTest+lintDebug, cache/userhomes.tools, SDKautoDownloadfalse, wrapper/distribSHAfijados. Últimos cambios icono/splash/cola16 y testsJUnit necesitan resultado de esa ejecución. Cliente29/29+lint/typecheck recién correctos. No instalar teléfono/arrancarAPI/SQL/reverse sin permiso específico; Keystoreinstrumentation synthetic-test preparada NOejecutada.
- Notas siguientes de faltaAndroid/soloRAM son historial superado por implementaciónDEC029; fase6 NOcerrada, resetconfirm/AppLinks/lifecycle/E2E/visual siguen pendientes. Sin commits/revisorindependiente.
- DEC-027 registra respuesta explícita «Si aprobada» al cierre5 y posterior «Comienza la fase 6» fuera de Plan. No pedir otra vez cierre5; aprobación no autoriza instalaciones globales, SQL persistente, certificados, commits ni fase7.
- `frontend/` ahora contiene workspace Angular/CLI/build22.3.0, Ionic9.0.14, TS6.0.3/Zone0.15.1 y Capacitorcore9.0.0. Prototipo anterior intacto. Config público explícito `.env` opcional allowlist API_BASE_URL→src/public-config.generated.ts ignorado; falta `.env` no es permiso para leer backend. Primera instalación Angular21/TS5.9 detectó16avisosdev moderados (prod0); se actualizó a22 compatible sin forzar audit. Import antiguo Ionic/standalone falló y se corrigió a raíz exportada por9, sin desactivar lint.
- Cliente fetch HTTPS limitado, sin cookies/redirecciones/cache/reintentos, timeout y mensajes genéricos; MemorySession con refresh compartido/epoch antirrespuestas tardías/logout local aun offline. UI acceso/registro/solicitud reset/guard/perfil y cinco pestañas; finanzas futuras rotuladas sin cifras ficticias.
- LIMITACIÓN: sesión solo RAM, no persistencia nativa ni Keystore todavía; no afirmar fase6 terminada. Confirmación reset/AppLinks/ciclo vida Android/atrás/componentes/E2E/capturas físicas pendientes.
- DEC-028 RESUELVE BLOQUEO NODE: propietario «Hazlo» autoriza Node24portable SOLOmóvil, no global. Oficial Node24.23.0 Windowsx64 +npm11.21.3 en frontend/.tools/ ignorado, ZIP/manifiesto/node.exeSHA256 verificados. `node operations/prepare-mobile-node.mjs` (ya ejecutado, no sobrescribir), `node operations/mobile-node.mjs node|npm args` desdefrontend, rutaabs/cwdfijo/entornoPATHcacheprefixnotificador solohijo. Backend conserva Node22/npm10.9.9. Sin MSI/NVM/setx/registry/policybypass. Faltan CLI/androidpackage/proyectoAndroid/Keystore; continuar nativo sin volver a pedir Node24 ya autorizado.
- [Fase6/criterios/comandos](phases/phase-06.md), [evidencia local](test-results/phase-06-foundation.json). Rama no nacida `feature/f06-mobile`; sin staging/commits/remoto/revisor independiente ni SQL/API/SMTP/CA/trust/reverse nuevos.
- Verificado FINAL13/13frontend/lint/typecheck/build505.63kBinitial, audit0 y npmci340; backend94/94+build regresión. Primer ERESOLVE upgradingmajor resuelto npmupdate sinforce/legacypeers; importsIonic9 standaloneahora raíz, no subruta. `.env` frontend se creó soloorigenpúblico; index.template generaindexignored/CSPAPIorigensolo y criticalinlineCSSdisabled para no requerironloadinline. Root Angular22 Eager para no frenar router Ionic; estadoseñales. No runtimebrowser/Android/APIreal.
- Verificación DEC-028 Node24portable:17/17(13previas+4toolchain), lint/typecheck/buildPASS. Nuevos operations/mobile-{toolchain.json,toolchain.mjs,node.mjs}, prepare-mobile-node.mjs/tests/mobile-toolchain.test.mjs/.gitignore ydocs; sin deps/lock/UI/API/BD/CA/globales/Android nuevos. [Evidencia](test-results/phase-06-mobile-node.json), commitpropuesto chore(mobile): add isolated portable Node24 toolchain NOhecho. Integridad hashes publicados HTTPS, no afirmar firma independienteGPG/Authenticode. Instalaciónfallida conservaría marcador exclusivo, no borrado automático.

## Historial — fase5 EN_REVISION anterior a aprobación humana DEC-027
- DEC-026 (2026-11-30): propietario corrige «no era lo que queria... ya no vuelvas a hacer eso... solamente... pruebas visuales... aplicativo movil». SUPERA DEC-025 y preferenciaanterior: NOcrear/activar más paneles/PDF/backenddemos. Material conservado comohistorial, no tarea pendiente. Usuario fueraPlan «Completa» autoriza OpenAPI/finalización técnica5, NOcierre5/6/SQL/instalación/Git.
- Nuevos src/auth/schemas.ts/shared/api-schema.ts/shared/openapi.ts: esquemas request/response ymetadatos en rutas reales, colector onRoute excluyeHEAD/OPTIONS/wildcard/review; errorcomponentlocal/$ref. app devuelvegetOpenApi sin endpointniUI; faltadocumentación/operationIdduplicado falla. Salud+auth+perfil14operaciones/13rutas, Bearer solo privados,204vacío.
- operations/generate-openapi.mjs + scripts docs:openapi y docs:openapi:check registran app conauthstubdeconstructor (NOhandlers), sin BD/SMTP/socket/.env ni hashArgon2; genera docs/architecture/openapi.json reproducible. Tests/openapi.test.mjs8nuevas cubrenpaths/refseguridad/esquemas/secretfilter/no-store/204/reproducibilidad/contratosfaltantes. Serializadores Fastify reales allowlist de salud/perfil/sesiones/credenciales; inputs preservan semántica/códigos.
- Revisión detectó cuotaid ignorabapasswordcorta; service.login/reauth ahorarezervanantesisValidPassword, consumenfallossemánticos como política. Regresión5short+otraIPconpasswordválidada401.1testnuevo; final94/94 (85previas+8OpenAPI+1cuota), build/lint/typecheckPASS ycheckOpenAPIcorrecto. PrimerlintanyObject.fromEntries/TS2322response{} corregidos conregistros/unknownnarrowing, sinrelajarreglas.
- [Revisión decriterios](architecture/phase-05-review.md), [guíaOpenAPI](architecture/openapi.md), [resumen](test-results/phase-05-technical-delivery.json). No nuevapruebaSQLpersistente/SMTP/HTTPS/navegador;últimaSQLreal sigue f66eb6cc... ytestvacíoacreditadoentonces,no reconectadoahora. CódigoSQL/migración/env/CA/credenciales/depsintactos, sinlisteners/reverse.
- Fase5EN_REVISION: entrega backendlistapararevisiónhumana, NOAPROBADA. Pendienteshumanorevisión, UI/cliente/Keystore/resetAppLinks/Androidalhacerfase6, preferencias/exportación/borrado8/12,auditoría/UAT12/13. No presentarloscomopruebashechas ni cerrar5solopor «estábientodo». Sinrevisorindependiente.
- Próximo presentar cierre técnico y pedir aprobaciónexplícitafase5; iniciarfase6solo traspermiso separado. Rama feature/f05-auth sinstaging/commits/remoto/PR/GitHub. Commitpropuesto feat(auth): complete API schemas and phase05 technical delivery, NOhecho.

## Historial — revisión humana visual+imprimible preparada (descartada como flujo backend)
- DEC-025 (2026-11-30): usuario «Prepara» demo y pide deahoratodaspruebasmanuales formato físico conexplicaciones; aclaración «Visual y guía imprimible». Mantener esa preferencia: propósito→acción→resultadoesperado→observado→valoración/notas; NOautopasar/autoaprobar.
- Paquete `docs/reviews/README.md`; PDF `phase-05-guia-62f4d222-1f88-4048-952c-b851346d7372.pdf`7p, captura e informeEdge10checks mismoUUID. Abrir `backend/tests/manual-review/index.html` local permiteleer/imprimir, NOaccionesreales. CSS/cases.js/panel.js debenestarjuntoHTML. Referencia oficial leída; estiloverde/logo propio, herramientadeQA noappAngular/fase6.
- Conductor `backend/src/review/auth-review.ts`, solo lanzador `backend/operations/start-auth-review.mjs` loimporta (normalappNOregistra).11acciones APIinject reales alactivarse, contraseña/tokens/reset enmemoriaoperador, browsercapefímeraenfragmento→headerXReviewKey/origenexacto/timingsafeequal, CSPrestrictiva; resultadossanitize, no secretsbrowserstorage/DOM/PDF. Orden estricto/no reejecución/fallostop; humanmarksNOTserverapproval.
- Lanzador preparado `npm run review:auth`, NOejecutado. Requiere NUEVOpermiso SQLtestvacía/grants/COMMIT ficticio/sesiónhumana/retirada propiaalparenormal; guardsbase/marcador/roles/hashmigración/advisorylock/inventario/filaspropias/snapshot+locks. HTTPS127.0.0.1:3445 ySMTPTLSefímero, max25min conservaBDalcaducar/fallo. No leerDPAPI/certs para solo preview.
- BLOQUEOactivación: elegir navegador con CA válida. CAhistóricamenteinstaladaAndroid; NOasumirtrustWindows. NoañadirCAWindows/reverseADB3445/firewallimplícitos ni TLSbypass. Se puedeabrirPDF/htmlfilesinTLS. Siuserautorizaactivación, acordar PCcontrustprevioautorizado o AndroidconUSB/mapeo3445específico.
- Final85/85+build/lint/typecheckPASS.5tests nuevas (manual-review.test.mjs) conArgon2real/repositorio+SMTPdobles explícitos;10Edgefileoffline checks320/390/1000/sinaprobaciones/imprimir/notas. PDF7p/capturaleídosporagente. NOvalidaciónSQLnueva/nuevaauditoría/npmci ni pruebaAndroid; persistentrunner revisadoNOejecutado.
- No cambiosBD/env/CA/certs/dependencias/instalaciones ni listenersAPI/SMTP/reverse, soloEdgeperfiltemporalpropio. Rama feature/f05-auth, sinstaging/commits/remoto/PR/close5/fase6. Docsseguimiento/trace/decisionesactualizados, OpenAPI pendiente, humanoPENDIENTE. Commitpropuesto test(auth): prepare visual and printable owner review, NOhecho.

## Historial — fase5 con recuperación SMTP local probada
- DEC-024 (2026-11-30): usuario «hazlo» autoriza instalar/probar SMTP solo local; selecciona «Autorizar ensayo reset» paraSQLtest+SMTP/caducidad/usoúnico/concurrencia/revocación/limpieza propia. Tras fixturefallido, «Autorizar limpieza y ensayo» autoriza recuperación específica83a5153c y una nuevaejecución. Todos esos ensayos/limpieza completados y permisos consumados; NOrepetir por inercia.
- Nuevos backend/src/auth/local-mail.ts y recovery.ts, tests/auth-recovery.test.mjs/recovery-fixture.mjs, operations/verify-local-recovery.mjs/cleanup-failed-reset.mjs; ampliadosrepo/service/routes/config/runtime/app/log y verifierauth modo --confirm-test-reset-smtp-commit-cleanup/script test:db:reset.
- Dependencias exactassmtp-server3.21.7/nodemailer10.6.1 MIT-0/Node>=20 con tipos propios;3paquetes nuevos sin scripts/globales, npmci195 reproducido. Final80/80+build/lint/typecheck0/audit0. Sintaxisprivada/claves no impresas, no migración cambiada.
- CapturaSMTPTLS implícito loopback/puertoefímero/CAexplícita/nombrelocalhost/minTLS1.2, sinDNSinverso/relay/proxy/externos, remitente fijo y1destinatario.test.16KiB/20mensajes/4clientes/timeout3s, TTL15min/barrido30s, takeMessages operador SOLOenproceso, noHTTP/UI/archivos; cierrelimpiabuffers.
- Recoveryrequest3/idHMAC/h,10IP/h; respuesta202 anteslookupSMTP, no garantizaentrega. Cola local32+1nodurable, cierre descarta pendientes/esperaactiva ANTESpool.close; reinicio puedeperdersolicitudes. Workerlockuseractiva/invalidaanteriores/SHAtoken15min; falloSMTPinvalidatokensienBDposible, eventofijo recovery_delivery_failed sinError/PII. Confirmconsume+Argon2+revocacióntotalTX conlockusuario→token.
- Local-test opt-in enconfig, RECOVERY_MODEdisabled por defecto. .env real NOmodificado. OrigenHTTPSloopbackvalidado/reset-password#token, NO pantallaAngular/AppLinks/Android todavía. Clave/certservidor+CApúblicaexistentes leídos paraTLS, sinregenerar/modificarCA/confianza/env, no proveedorreal.
- [SMTP/HTTPS final](test-results/phase-05-local-recovery-c69f6bb2-979f-4796-9587-5b8b780f2060.json)6checks/BDdoble explícita, negativosCA/nombre/relay/tamaño/capacidad, puertoscerrados. Primerfallo22d5... preservado: errorTLSclienteindividual apagabaaceptaciónglobal, corregido verificandolistener,sinbypass.
- [SQL+SMTP final](test-results/phase-05-reset-database-f66eb6cc-0be8-4d3a-a23f-6c8d1e2e6006.json)13checks, rolapp real/Fastifyinject/SMTPTLSsocket: invalidación/caducidad/204+422 concurrente/hashpersistido/loginviejo-no-nuevo-sí/todassesionesA revocadas/noB, test vacío/SMTPcerrado. NO una sola pruebaHTTPS+BD+SMTP/Android, son evidencias separadas.
- FalloSQL83a5153c preservado: despuésdechecksresetcorrectos falló duración porquefixturecreado−1h/expires−1s. Inspecciónread-only2usuarios4hashesválidos/3ventanasacotadas1fixture. Cambiadofixture−16min/−1min conservando15min, sinmodificarpolítica. LimpiezaUUIDespecífica81694208... conemailsexactos/15tablas42índices/counts/seeds/owners/inventario+locks; autorizaciónhumanaregistrada, no rerun automático.
- Ajustefinalcierrewoker→pool cubierto enregresiónlocal80/80, sin nuevoensayopersistente. [Guía](database/phase-05-local-recovery.md), [resumen](test-results/phase-05-recovery.json); fallos yautoridades enlazados. No listenersAPI/SMTP/reverse persistentes.
- PENDIENTESfase5: OpenAPI generado, UI/resetAppLinks/authAndroid segúnfases5/6 y revisiónhumana/criteriosrestantes, sinrevisorindependiente. No cerrar5 ni iniciar6 implícitamente; commitpropuesto feat(auth): add local SMTP password recovery, NOhecho. Rama feature/f05-auth sinstaging/commits/remoto/PR/GitHub.

## Historial — fase5 con auth/sesiones/perfil; recuperación pendiente
- 2026-11-30 DEC-023: usuario «Hazlo» fueraPlan y selección «Autorizar ensayo de auth» para migración/COMMIT ficticio/concurrencia/limpieza propia SOLOfincontrol_test. Ensayo terminó correctamente y permiso consumado; no repetir por inercia.
- Implementados `backend/src/auth/{repository,service,limits,routes}.ts`; `app.ts` acepta AuthService opcional, `runtime.ts` crea singleton con PostgresAuthRepository cuando BD es PostgresDatabase. Sin auth inyectada (dobles antiguos) conserva barrera401. Runtime no se arrancó esta sesión.
- Endpoints registro/login/refresh/logout/logout-all/sesiones+revocar/reauthenticate y GET-PATCHme. Registro202 uniforme usuario/perfil/preferencias atómico, no loginauto; contraseñas/hash ficticio Argon2 misma cola. Access/refresh SHA256, expiraciones15min7d30d; dueño desde Bearer, no JSON.
- Repositorio parametrizado; locks usuario→sesión→refresh. Reutilización debe devolver undefined y COMMIT revocación ANTESde401 en servicio, nunca lanzar dentro TX. Login/reauth revalidan hash bajo lock para impedir sesión basada en contraseña ya cambiada.
- Cuotas registro5/IP/h/login30/IP/15min y5reservas identificador/15min, éxitos liberan reservas; HMAC efímero sin correo en claves,10000contadores max/failclosed503. Solo una instancia local, no distribuido. Perfil valida zona en Intl+pg_timezone_names.
- `tests/auth-api.test.mjs`15nuevas, `operations/verify-phase05-auth.mjs` y script test:db:auth. Final npmtest70/70+build/lint/typecheck0. Lint inicial requireawait handler503 corregido sin relajar reglas. No dependencias/lockfile/migración nuevos.
- [Ensayo SQL real](test-results/phase-05-auth-database-4c289ae8-31a1-475d-8a19-c0634f087b3c.json):10checks, roles limitados, A/B/anónimo, perfil/reauth, rotación/reutilización, refreshconcurrente200+401 con familia revocada, expiraciones reales, logout/cuota/hashes/logs. Fastifyinject, no socketHTTPS/Android. Guardias+lock+inventario/snapshot antesDROP propio; test vuelve vacío. Desarrollo/env/credenciales/CA no accedidos/modificados. DPAPItest solo se descifró en memoria para el ensayo autorizado.
- Tras SQL exitoso se añadieron rechazo emailcontroles/sustitutos y guardia expiración entre lock/emisión (sin500); verificados localmente70/70, NOrepetido ensayo persistente. No benchmark ni auditoría nueva de dependencias.
- PENDIENTE: SMTP local real (smtp-server/nodemailer diseñados, NOinstalados/autorizados aún), request/confirmreset/invalidación/usoúnico/concurrencia/revocacióntotal; AppLinks y authAndroid, OpenAPI generado y revisión humana. Recovery503 explícito, no202ficticio. Preferencias/export/borrado completos fases8/12.
- Próximo: justificar versiones/licencias/compatibilidad y pedir permiso específico para instalar/arrancar capturador SMTPloopback acotado sin relay/salidaexterna, .test, sin secretos en logs; acordar ensayoSQLreset específico. No cerrar5 ni empezar6.
- Rama feature/f05-auth, sinstaging/commits/remoto/PR/despliegue; no listenerAPI/SMTP/reverse iniciados. Commitpropuesto `feat(auth): implement transactional sessions and profile endpoints`, NOhecho. Roles secuenciales, no revisión independiente.

## Historial — fase5 iniciada, base criptográfica implementada
- DEC-021 «Cierra y comienza» propietario aprueba cierre4 e inicia5, fueraPlan; NO volver a pedir cierre4. Fases0–4APROBADAS. Reporte phase04delivery marca aprobación/quote. Rama feature/f05-auth desde unbornf04, sinstaging/commits/remoto/PR; anteriorespreservados.
- DEC-022 propietario «Autorizar Argon2 local» aprueba SOLO instalar @node-rs/argon22.2.2 MIT/nativoWindowsx64-msvc2.2.2, exacto --ignore-scripts enbackend; noSMTP/globales/SQLenestaentrega. Npmci192reproducido; tests55/55+build/lint/typecheckcorrectos, audit0 phase-05-audit.json.
- src/auth/passwords.ts Argon2id64MiB/t3/p1/salt16/digest32, 15–128codepoints/512bytes sintrim/normalizar; rechazalonesurrogates y PHCcostarbitrario. HashWorkQueue default2activas8espera porinstancia, debeintegrarse singleton, no rateauth completo. tokens.ts random32base64url43canónico/hashSHA256/parejaindependiente/expira15min7dminabsoluta30d. Reset15min/reauth5min constantes sin flujoimplementado.
- TS2748constenumambiental converbatimModuleSyntax resueltoconimporttype y valoresNAPI2/1(Argon2id/Version13)confirmadosportestsreales; no cambiarflag/algoritmo. Diagnóstico Node-pfallócomillasPowerShell, stdin confirmówin32x64. No fallostesttrascorrección.
- Microensayo phase-05-argon2-baseline.json 8hash/8verifydespuéswarmup: mediana218.65/271.89ms, max353.82/353.03, NO p95/API/BD. Resumen phase-05-foundation.json/plan docs/phases/phase-05.md. Sinsecretos/PHC/tokensenreportes.
- ACTUAL: módulos todavía NO importados porAPI; rutas deauth noactivas y barrera401 conserva comportamiento. SinBDconnections/migraciones/envmodificados, sinSMTP/APIstart/Android. Siguiente implementar repo transaccional+servicio/rutas/validación/limitadoresHMAC/noenumeración/perfil y luego SMTPloopbackreal autorizado; pruebasA/B/anónimoBDreal y concurrencia pendientes. Nuevos ensayos persistentes requieren tarea específica; NOrepetirbootstrap/A/B/C/ensayof04porinercia.
- Fase5EN_PROGRESO, primeraentregaEN_REVISION, nofase6/aprobación5/commit/push/PR/despliegue. Commitpropuesto feat(auth): add argon2 password and opaque token foundations, NOhecho.

## Historial — entrega fase4 antes del cierre DEC-021
- DEC-020: usuario «Termina la fase 4» y «Autorizar ensayo completo» autorizó migración/COMMIT sintético/backup-restauración/limpieza SOLOtest. Entrega técnica completa, no APROBADA; siguiente pedir revisión/aceptación humana, no fase5/commits.
- Nuevos src/shared/private-files.ts y operational-log.ts, runtime.ts; app/server/database integran logs allowlist/cierre idempotente. Servicio archivos interno UUID/ACL/wx5MiB/firma básica sin rutas; propietario debe derivarse de sesión futura. No auth/CRUDfinancieroHTTP/OCR activos.
- Operations/archive-support.mjs AES256GCM; verify-phase04-database.mjs guardias y test vacío/roles/marcadores/hash/advisorylock, COMMIT/CRUD/17restricciones/8negativos, backup custom18.7 cifrado+claveDPAPI, restoreCOMMIT/todasfilas+inventariofunciones-restricciones y limpieza autorizada propia. Reporte FINAL phase-04-database-validation-b9fdcf4e-2ab2-4fdb-bf01-ad00e380d84d.json completado. Primera ejecución264f22df... también correcta; guardias ampliadas en final. No rerun ante fallo ni cleanup en finally.
- Privados retenidos: backend/storage/phase04-validation-b9fdcf4e-2ab2-4fdb-bf01-ad00e380d84d/{synthetic-backup.fcbk,backup-key.dpapi}, también primer directorio UUID. ACL/gitignored, no leer/imprimir secretos. DPAPI depende de usuario/perfil; custodia/retención en docs/database/phase-04-validation.md, sin borrado automático ni recuperación portable certificada.
- Runtime FINAL phase-04-runtime-lifecycle-0df31d31-aabb-4135-8d55-cb7440ac25b4.json: HTTPS real loopbackefímero+devread-only/rechazosinCA/cierreconcurrenteuna vez/puertocerrado/startfailureCLIPEMsinsecreto. Fallobindreal usa dobleDBexplícito. No repetirAndroid, CA/env intactos. test vacío verificado phase-04-api-readonly-c280c96b-3878-4345-8142-16dbf7cf132d.json; dev15tablas/grants verificados phase-04-development-schema-e540efe6-11f1-47fa-bd28-5444ee176da6.json.
- npmtest FINAL47/47+build, lint/typecheck correctos. Fallo inicial45/46 SetAcl existenteSeSecurityPrivilege corregido verify-onlyACL alreabrir, sinrelax/elevación; regex inválida de verificador runtime corregida antes ejecución. No dependencias/SQL migración cambiados; sin CIremoto.
- No API/reverse activos tras ensayos. Antes de operar/repetir test persistente requiere tarea autorizada; no bootstrap/A/B/C de nuevo. Propietario único aprueba cierre; sin revisión independiente. Commit propuesto feat(f04): complete private storage logging and database recovery checks, NO realizado.
- Validaciónpúblicafinal123archivos235enlaces/JSON/MJS/whitespace/informes correcta, migraciónSHA y manifestlock iguales, privados presentes/ignorados y4ACLbackup-key-env verificadas sin contenido; sinlistener3443, staging/commits.

## Historial — Android revisado antes de DEC-020
- DEC-019: capturas en conversación muestran live data.status=ok y /v1/me UNAUTHENTICATED «Se requiere una sesión válida». Propietario confirmó ready=ok y sin advertencias/continuar-de-todos-modos. Informe phase-04-android-https-review-0323dd94-0bc9-4dd2-8a6f-82df6711fe7f.json. No HTTP status capturado en Android; 200/200/401 son evidencia del ensayo local previo. No archivos de captura agregados al repo (contienen barra de notificaciones); solo transcripción técnica mínima. Navegador nombre/versión no registrados.
- Usuario «Hazlo» autorizó registro/cierre fuera de Plan. API PID1268 detenida tras verificar Node commandline/fecha creación/listener127.0.0.1:3443. Guard inicial rechazó precisión submilisegundo de fecha; comparación Unixms y demás identidad confirmados antes de detener. Shell sh_21f1f8efe0017AmMURAmTC8i6s terminó1 por cierre intencional. NO API activa, listener3443 ausente.
- ADB reverse --remove tcp:3443 ejecutado y lista verificada sin mapeo3443; no --remove-all. PostgreSQL/otros servicios/env/claves intactos; CA instalada/copia pública conservadas. No desinstalar CA/borrar copia automáticamente; retirada futura acordada con propietario.
- Fase4 EN_PROGRESO. Restan pruebas reales de transacciones/CRUD/fallos en test aislado, backup/restauración/privilegios, archivos privados y logging seguro; no iniciar fase5 ni cerrar fase4 implícitamente. Suites previas36/36 no repetidas aquí; revisión humana independiente pendiente.

## Historial — API/reverse activos antes del cierre
- Usuario «Ya esta instalado» confirma instalación CA manual. API iniciada con npm start desde backend, shell background sh_21f1f8efe0017AmMURAmTC8i6s, timeout1800000ms; PID shell14784, listener Node1268 al verificar. Solo127.0.0.1:3443. Verificar identidad/proceso propio antes de cerrar, no detener servicios ajenos.
- ADB reverse --no-rebind tcp:3443 tcp:3443 configurado, antes lista vacía. Teléfono Infinix Android15 autorizado. HTTPS local real con CA explícita validada: live200/ready200 con PostgreSQLdev/privado401; informe phase-04-runtime-https-5f47eccb-10c8-4da4-823a-4d361fd7d141.json. No bypassTLS/Windows trust/firewall/SQLwrites.
- Siguiente usuario abre https://127.0.0.1:3443/v1/health/live en navegador teléfono y confirma respuesta sin advertencia; después ready y me, navegador/versión si disponible. NO afirmar Android probado por localhost. Al finalizar cerrar API propia y adb reverse --remove tcp:3443 solamente. Si proceso acaba por timeout antes, informar y coordinar nuevo arranque, no inventar resultado.

## Historial — copia pública antes de instalación
- DEC-019 D autorizada, teléfono ya conectado/autorizado tras «Ya esta»: Infinix Android15. CA vigente y fingerprint cotejado con preparación. Copiado solo ca.crt a /sdcard/Download/FinControl-CA-C0F3FE52.crt (ausente antes); SHA256 archivo remoto/local iguales. Informe phase-04-android-ca-copy-a28b20a5-0f46-4682-ad06-1ed432f54cfa.json, sin claves transferidas.
- Próximo pedir instalación manual desde ajustes Seguridad/Instalar certificado/Certificado CA (ruta exacta depende Infinix); seleccionar archivo público indicado. Desbloqueo/PIN solo local, advertencia CA esperable. Falta confirmación operador, no declarar instalación/HTTPS. No reverse ni API iniciados todavía. D ya autorizada, no pedir de nuevo.
- Retomar guía docs/database/phase-04-local-operations.md sección D: cotejar ca.crt con huella de informe preparación, copiar solo certificado público, instalación manual en ajustes Android, reverse3443 y API loopback temporal. No trust Windows/firewall ni bypassTLS. Al terminar retirar únicamente reverse3443/cerrar API. No inferir HTTPS Android correcto hasta evidencia real.

## Historial — C completado antes de D
- DEC-018: usuario «Hazlo» autorizó crear `.env` sin API/trust. Configurador ejecutado una vez: phase-04-development-config-cbf41f99-7643-4d3c-929c-18d29efe5846.json, runtime_env_created/private_file_acl_verified true, database_modified/listener_started/trust_installed false.
- ACL sin herencia y solo usuario actual; `.env` parseado en memoria con claves esperadas y loadConfig, certificado vigente/clave coincidente/Gitignore/login app/readiness en pool read-only correctos. Informe phase-04-runtime-config-verify-3baae32c-e01b-43fa-a76c-4cbe46319ecd.json. Sin imprimir credenciales ni modificar BD/test.
- `npm test` con build36/36 correctas; código/dependencias sin cambios, lint/typecheck previos. No repetir configure-development, SQL A, apply B ni ops:prepare. Siguiente pedir D (copiar solo ca.crt, confianza manual Android, reverse3443 y arranque temporal API local); no autorización todavía. Fase4 EN_PROGRESO, revisión humana pendiente, sin commits.

## Historial — paso B antes de C
- ESTADO VIGENTE DEC-017: usuario «Si» autorizó B (15tablas/permisosCOMMITsoloDEV). Ejecutado apply-development --confirm-persistent-development una vez EN_REVISION/completed, persistent_migration_completed/grants_committedtrue, test/adminfalse. Informe phase-04-development-apply-6b030a0c-38a2-4c72-b25e-a2379f89fa73.json. NO repetir A/B/ops:prepare.
- Verificación nueva `operations/verify-development-schema.mjs`/npmops:verify-development-schema, sesionesmigrador y poolapp read-only. Pool PostgresDatabase ahora acepta safety.readOnly opcional (defaultfalse, optionscontroladas). Informe phase-04-development-schema-88392ded-9384-450b-b011-9e603637fd55.json: 15tablasdueñomigrador/1versión/ACLCRUDpermitidas/TRUNCATE-REFERENCES-TRIGGERdenegadas/versionselect-insertdenegados/migratormembresíano,readySQLtrue+APIinject200/privado401. NoHTTPSniCRUDfinancieroprobado. .envpresente=false.
- Npmtest/build36/36, lint y typecheck correctos; nuevo testguardverificadorsololectura. C/D NOautorizadas. Siguiente pedirC (.envappACLprivado); sinarranqueAPI/trust/ADBreverse/teléfono/commits. Verificadorinicialops:verify-development exigebaseVACÍA y yaNOcorresponde; usarversión-schema despuésB.
- Validaciónfinal103archivospúblicos183enlaces/whitespace/JS/manifestlock/informes coherentes; privados/generadosexcluidossinleer,envruntimeausente,gitdiff/cachedcorrectos,sinstaging/commits.

## Historial — paso A y preparación antes de B
- DEC-016: paso A completado por operador (COMMIT/CREATE DATABASE/COMMIT) y verificado mediante `npm run ops:verify-development`; en ese momento B/C/D no autorizadas. No repetir SQL. Informe phase-04-development-verify-e9273efd-74a8-45ee-95c5-b31034f9c080.json: login real migrador y app, localhost/puerto/base/dueño/marcadores/roles limitados, app sin CREATE/TEMP/DDL público/membresía migrador, base entonces vacía. Sin conexión admin ni lectura de contraseñas guardadas.
- Nuevo `operations/verify-development.mjs`: lee solo DPAPI desarrollo en memoria, valida ámbito, fuerza default_transaction_read_only=on y comprueba transaction_read_only en ambas sesiones; únicamente SELECT, reportes públicos sin secretos. `npm test` con build35/35, prueba guardia de solo lectura añadida; sin dependencias nuevas.
- Verificaciónpúblicafinal100archivos173enlaces/whitespace/JS/manifestlock/informecorrectos,storageprivado/generadosexcluidossinlectura,envruntimeausente,gitdiff/cachedcorrectos,sinstaging/commits; lint/typechecksrcpreviosnoreejecutados(sinmodificarsrc).
- DEC-015: usuario «Prepara eso», SOLO preparación. Leer `docs/database/phase-04-local-operations.md` antes de cualquier operación. SQL persistente/configuración/.env/confianza/ADB requieren confirmaciones A/B/C/D; no autorización inferida.
- `npm run ops:prepare` YA EJECUTADO una vez: directorio privado `backend/storage/phase04-prepared/` existe con ACL solo usuario actual y Gitignored. NO repetir, regenerar/borrar, ni leer/imprimir su contenido en revisión pública. Archivos01roles/02database/03permissionsSQL con SCRAM, development.dpapi, CAkeyAES256CBC/passphraseDPAPI y server.key ACL; ca.crt único certificado público eventualmente copiable al teléfono.
- OpenSSL3.5.6 Git/usr/bin ya instalado, no dependencias/globales/PATH nuevos. CA365d nameConstraintscritical localhost/127/::1 y pathlen0; servidor30dSANlocalhostloopback/RSA3072/serverAuth/noCA. Huellas/fecha en reporte phase-04-preparation-c878566e-29cd-4f10-a510-38343f3801d7.json.
- `test:tls:local` ejecutado con socketHTTPSrealefímero loopback, CAexplícita/rejectUnauthorizedtrue, cadena no confiable y nombre inválido rechazados; live200/me401/ready503, BDdoble explícito. Cerrado listener. Informe phase-04-local-tls-4e21a1b8-1451-4857-b71a-c8c584eed18f.json; NO pruebaAndroid ni BD/TLSendtoend.
- `operations/apply-development.mjs` PREPARADOnoejecutado, exige --confirm-persistent-development, developmentDPAPI/roles/marcador/dueño/BDvacía/.envnoexistente/digestSQLexacto/advisorylockexterno antesguard. NodepgmigraterealCOMMIT y grantssegundaTX; parcialposible, flagsreportan, bloqueo retenidoyfinallyunlock. No test alterado ni down/drops/limpiezaautomática. Si parcial, no repetir.
- `operations/configure-development.mjs` PREPARADOnoejecutado, exige --confirm-local-environment, readySQLrealdev/certvigente/envnoexistente/Gitignore; abrearchivoWXrestringeACLANTESdeescribir porFD credencialsoloapp; no imprimessecretos ni iniciaAPI. .envsigueNOcreado.
- `operations.test.mjs`7pruebas nuevas, npmtestfinal34/34 +build/lint/typecheckcorrectos. Primer testfallóporcomentario"NoenvolverenBEGIN" confundidoconSQL, corregidoelimcomentariosyguardiaintacta. No paquetes nuevos ni operacionesdeBD/CAsistema/Android.
- Próximo vigente: pedir C, B completada DEC-017. No repetir3SQL/ops:prepare/apply-development. Desarrollo ya tiene esquema, `.env`/confianza todavía no; test/DPAPIanteriores intactos. Fase4EN_PROGRESO, sinfase5/commit/push/PR/despliegue.
- Validaciónfinal98archivospúblicos168enlaces/whitespace/JS/manifest-lock/reportescoherentes; storageprivado/node_modules/dist excluidos SINlectura, presencia/Gitignoreprivadosnuevosyantiguosverificados,envruntimeausente,gitdiff/cachedcorrectos,sinstaging/commits.

## Historial — primera entrega de API base
- Inicio explícito «Comienza la fase 4», DEC-014. Rama feature/f04-api-base, sin commit inicial/staging/remoto. Preservados prototipo y backend anterior.
- API `backend/src/{app,config,server}.ts`, `shared/{database,errors}.ts`; TypeScript estricto y lint tipado, scripts build/typecheck/lint/test/start. `.env.example` público; NO `.env` real creado/leído. Entrada exige TLS PEM y escucha127.0.0.1:3443, no servidor iniciado ni CA/firewall/ADB reverse configurados.
- Fastify5.12.8/cors11.4.3/helmet13.2.0/rate-limit11.3.0 locales MIT; TS6.0.3 Apache2, @typesNode22.20.7/pg8.23.1, ESLint10.16/typescript-eslint8.74.0 MIT. ÚltimoTS7 incompatiblepeer<6.1, deliberadamenteTS6. NoArgon2/SMTP/Angular/globales. --ignore-scripts, lockactualizado, npmci190paquetes reproducido, audit0avisosconocidos.
- Liveness200, readinesslocal200siBDmínimapreparada/503sino, sin detalles. CORS exacto/nostore/helmet/64KiB, requestIDservidor, sinlogpeticiones/PII. Barrera401para/v1/* fuerahealth, aunBearerinventado; authpública aúnnoimplementada, no CRUD. Rate60/minsolohealthoperativo, no cuotasauthfase5.
- `withTransaction` mismoPoolClient y liberación, destruyeclientealfallarrollback; testsunitarioscondobles explícitos. Faltan COMMITdurable/fallosreales/CRUD/archivo/loggingoperativo.
- Lint/typecheck/build correctos y npmtest27/27. Fallos iniciales preservados en phase04: TLS options tipadas HTTP corregidas a fábricaHTTPS,3asyncsinawaitcorregidos, rateLimit:true runtime inválido cambiado a{}, loggerfalse sin opciónobsoleta; no se eliminaron pruebas.
- `npm run test:db:base` de sololectura, descifra SOLO credencialeslimitadastestDPAPIexistente enmemoria, noimprime/regen/admin. Informe phase-04-api-readonly-6ccbd436-a0f7-4d71-9990-2c3e7f7b7c73.json: loginappreal/marcador/basevacía/health200ready503privado401/esquemaausenteantesdespués. Fastifyinject, NOHTTPSTCP/Android ni migraciones/escrituras.
- `.github/workflows/backend.yml` preparado Windows/actionSHAsconsultados/permisocontentsread, no ejecución/publicación remota. Sin DB/secretos CI.
- Próximo: acordar pasos operativos para crear fincontrol_dev/roles y migración/grants persistentes manteniendo desarrollo/test separados, backups/permisos y confianzaTLSantesoperar. NO repetirelbootstrapdepruebasyacreadas ni pedirpasswordadminchat, ni instalarCA/deshabilitarTLS/abrirfirewall implícitamente.
- Fase4EN_PROGRESO, entregatécnicaEN_REVISION, no cerrada. No fase5/Angular/commit/push/PR/despliegue. TeléfonoADBdevicealinspeccionar, sincapturas/transferencias.
- Validación final tras npmci190paquetes --ignore-scripts: lint/typecheck/build/npmtest27/27 repetidos salida0. Auditoría docs/test-results/phase-04-audit.json0conocidas. Verificación89archivospúblicos153enlaces/whitespace/JS/catálogos45-30-72/manifest-lock/reportes coherentes,privados/generadosexcluidossinleer,gitdiff/cachedcorrectos,envexamplepúblicoversionable.

## Historial — cierre de fase 3 antes de DEC-014
- DEC-013: tras ADB `device` y guía de apertura local, propietario declaró «Ya revise y esta todo bien» y respondió «Si, cierra» a la pregunta directa de cierre. Registrar aprobación humana sin volver a solicitar cierre de fase 3.
- Aceptación basada en revisión manual declarada; no recibidas capturas del teléfono ni resultados detallados de accesibilidad. No afirmar comparación física por agente, TalkBack, escalado, teclado o atrás nativo. Esos controles/capturas quedan pendientes para fases 6/13, sin marcarlos ejecutados.
- Documentos de cierre conciliados; prototipo sin cambios. Evidencia previa 447/20/17 y 13 capturas Edge preservada, no reejecutada para este cierre documental.
- Fase 4 PENDIENTE de autorización específica; no iniciarla automáticamente ni operar BD, instalar, hacer commit/push/PR o desplegar por este permiso.
- Rama docs/f03-ux-prototype, sin commits ni remoto, archivos previos preservados. No leer privados ni reejecutar bootstrap. Falta implementación API/Angular/Android; aprobación de diseño no es MVP funcional.

## Historial — entrega técnica de fase 3 antes de DEC-013
- DEC-012: propietario revisó primer prototipo positivamente («esta todo bien por ahora»), pidió «Completa la fase 3» y confirmó «Comienza» fuera de Plan. No inventar aprobación final ni repetir solicitud para trabajar variantes ya completadas.
- Secundarias en `frontend/prototype/secondary.js`: categorías/gestión/reasignación, perfil/consentimientos, reportes/CSV, privacidad/JSON/retención/borrado, recuperación/reset, IA/OCR desactivados y RF17–25 con wireframes. `validation.js` usa centavos BigInt para precisión/retiro, valida rango/contraseñas/ELIMINAR. Edición precarga movimiento elegido; tipos restringen categorías. Cancelar/Escape/subflujo con borrador pide descarte.
- Vistas secundarias con 4 estados+volver; 100% presupuesto y cero sin gasto rotulados como casos separados cuando procede. Todas las confirmaciones dicen sin guardado; no API ni persistencia ni funciones condicionales activas.
- Pruebas finales repetidas después de todas las correcciones: `node --test frontend/prototype/design.test.mjs` **20/20**; `node frontend/prototype/browser-check.mjs` **447/447** con `secondary-browser-check.mjs`, 13 capturas y reporte actualizado. Backend npm test **17/17**, sin DB. Fallo inicial change no-bubbling y fallos de Escape conservados como report-failure-UUID, sin retirar expectativas.
- Causa de Escape: el evento cancel de dialog puede ser no cancelable sin activación de usuario; preventDefault en cancel no impedía cerrar editor/limpiar borrador al abrir confirmación. Interceptar keydown Escape en editor sucio y en discard resuelve ambos casos. Primera pulsación solicita descarte; segunda cierra solo confirmación y conserva borrador. Verificado con Input.dispatchKeyEvent real en Edge. bringToFront/esperar frame por sí solos no bastaban; trazas de diagnóstico retiradas, no claves ni datos reales registrados.
- `build-review.mjs` genera `docs/design/mobile-review/fincontrol-review.html` autocontenido con CSP por hashes; no unsafe-inline/eval/red. Regenerar después de cualquier cambio de fuentes, prueba compara reproducción. Abrir en PC o copiar manualmente solo ese HTML al teléfono; no es APK ni modo offline. Guía `docs/design/mobile-review/README.md`.
- `adb get-state`: salida1/no devices, daemon existente iniciado. No transferencias ni capturas de teléfono. Próximo: propietario conecta/revisa archivo y comparte capturas solo del prototipo; no capturar pantalla personal sin aviso. Falta comparación física/TalkBack/escala/teclado/atrás y aceptación final, no fase4.
- Entregables EN_REVISION, fase EN_PROGRESO; sin revisión independiente/commits. Historial inicial siguiente no prevalece sobre métricas/pendientes anteriores.
- Retoma autorizada «Termina lo quedo pendiente»: documentación/métricas conciliadas y pruebas repetidas, sin cambiar implementación ni instalar paquetes. ADB otra vez salida 1/no devices; comprobación física y aprobación humana siguen pendientes. No volver a implementar variantes ya terminadas, cerrar fase ficticiamente ni pasar a fase 4.
- Validación final: 73 archivos públicos/138 enlaces, whitespace/sintaxis JS y catálogos 45 requisitos/30 historias/72 CP correctos; informe447/13capturas coherente, privados excluidos sin leer, git diff/cached check correctos. No lint/typecheck/build Angular ni staging/commit.

## Historial — primer prototipo de fase 3
- Propietario aprobó cierre de fase 2 con «Si» en respuesta directa; luego autorizó comenzar fase 3 con «Comienz». DEC-010/011, aprobación diferida por modo Plan ya conciliada en archivos; no volver a pedir cierre de fase 2.
- Rama `docs/f03-ux-prototype` creada desde rama sin commit docs/f02-architecture, conservando todos los archivos previos no rastreados; sin staging/commit/push/PR.
- Referencia oficial leída, sin modificar. `frontend/prototype/index.html` abre localmente sin servidor/instalación; prototipo desechable HTML/CSS/JS, NO app Angular/Capacitor. Stack e inicialización fase 6 sin cambios.
- Tokens y logo hoja/barras propios, cinco pestañas, búsqueda/tipo, ocultar saldo, formularios y confirmaciones simuladas, cuatro estados por pantalla con reintento. Datos ficticios, sin persistencia/red/IA/cámara/correos/autenticación.
- `node frontend/prototype/browser-check.mjs`: 70 comprobaciones iniciales reales Edge headless y 5 capturas; `docs/design/browser-evidence/`. Viewports 320/390/440 sin desborde; no Android físico. Perfil temporal propio conservado en Temp/opencode, no modifica perfil usual.
- Reensayo final 70/70 tras corregir test que leía foco antes del evento close asíncrono; informe fallido preservado `report-close-timing-failure.json`. `node --test frontend/prototype/design.test.mjs` 16/16 (13 pares contraste + 3 guardias). Backend npm test 17/17; sin tocar BD.
- `docs/design/phase-03-ux.md` documenta wireframes, trazabilidad, diferencias y accesibilidad parcial. `docs/phases/phase-03.md` mantiene EN_PROGRESO.
- Próximo: completar wireframes secundarios y variantes, comparar en teléfono físico y revisión humana. No cerrar fase 3 ni avanzar a 4 sin cumplir puerta/aprobación. No introducir instalaciones, firewall, HTTP inseguro, APK o servicios externos implícitamente para revisar el prototipo.
- Fase 2 conserva todos los límites/evidencias y credenciales DPAPI previas; no tocar BD ni reejecutar bootstrap.

## Historial — entrega fase 2 antes de aprobación DEC-010
- Propietario autorizó «Hazlo» para ejecutor/revisión tras comprobar base y roles. DEC-009 registra tarea, no aprobación del cierre ni inicio de fase 3.
- Instalados locales pg 8.23.1 y node-pg-migrate 9.0.0 con package.json/lockfile y --ignore-scripts. Npm ci reproducido. Solo herramientas de BD/pruebas, sin API/Angular/HTTP/IA/SMTP.
- Auditoría inicial 3 moderados por glob/minimatch; override node-pg-migrate→glob 14.0.6 (BlueOak-1.0.0, Node compatible), minimatch 11.0.9 resuelto. Compatibilidad de major comprobada vía loader normal/glob real. Auditoría final `phase-02-audit-4dc315f0-cc68-4d63-90fb-64b60c5b6309.json`: 0 avisos conocidos.
- Nuevos `backend/tests/{migration-runner,migration-runner-support,runner.test}.mjs`, `role-grants.sql`, fixture `fixtures/1795651200001_failure.sql`. Npm test 17/17. `npm run test:db:runner` desde backend ejecuta API real del migrador con SQL y resultados PostgreSQL, no fake/dryRun.
- Informe final `docs/test-results/phase-02-runner-99ae5b2b-5078-46ae-90ae-bd3a0bfb0cf3.json`: primera 1/segunda 0, tracking único, lock concurrente rechazado sin liberar lock ajeno, fallo división por cero revertido, 17 restricciones, ACL efectivas, aplicación autenticada, rollback exterior y locks libres.
- Wrapper de ensayo mapea límites transaccionales a savepoints dentro de ROLLBACK exterior: no COMMIT persistente ni CRUD de app; `application_crud_executed=false`. ACL evaluadas con catálogos dentro de transacción; persistencia/CRUD se implementan y prueban en fase 4. No falsear prueba ni simular SQL con superusuario.
- Revisión `docs/architecture/phase-02-review.md` explicita alcances/límites y aceptación heredada de fase 4. Fase 2 EN_REVISION: solo falta revisión/aprobación humana, no aprobación propia. Sin revisor independiente, certificado de seguridad ni UAT.
- Próximo: presentar resumen y pedir cierre de fase 2. No comenzar fase 3 sin autorización nueva ni commits/push/PR. Base test/roles/DPAPI siguen; esquema/datos/tabla de versiones no. No reejecutar bootstrap, crear desarrollo, pedir password admin o tocar configuración global.

## Historial — SQL real inicial 17/17
- Propietario confirmó tres pasos de pgAdmin y autorizó «Continua». Ejecutado `node backend/tests/provision-test-db.mjs --verify-pgadmin` con claves cifradas de roles de prueba, no contraseña administrativa. Marcas, base/propietario y roles limitados acreditados.
- Primer ensayo falló por fixture: alerta de usuario B repetía clave única del caso de A, disparando UNIQUE antes de comprobar FK. Informe `docs/test-results/phase-02-db-pgadmin-verify-c096fce4-1870-4bbb-9d7a-15764d35228c.json` preservado.
- Antes de reensayar se verificó rollback de conexión fallida con SELECT de solo lectura: esquema ausente/0 objetos, evidencia `phase-02-rollback-inspection-628c368f-1306-4eef-9dfe-fcca3dde9860.json`. Corregido fixture B a evento distinto threshold_80; no modificar esquema ni expectativas de propiedad. Regresión nueva en design.test.mjs.
- Segundo ensayo correcto: `docs/test-results/phase-02-db-pgadmin-verify-fa59f92d-249c-4fb1-8f25-5a653cb8319f.json`, stage completed/EN_REVISION, 17/17 restricciones, rollback_verified y aplicación autenticada/DDL denegado.
- `fincontrol_test` y roles/ACL sí existen; esquema/fixtures no permanecen. Credenciales DPAPI locales vigentes; no regenerar, reejecutar bootstrap o intentar admin otra vez. No leer/imprimir archivos privados.
- Pruebas de preparador 13/13 y node --check correcto. No confundir con API A/B/anónimo, grants CRUD persistentes, runner/versionado, backup/restore o Android.
- Fase 2 EN_PROGRESO: falta runner de migraciones con dependencias/destino autorizados, revisión de diseño/seguridad y aprobación humana. Sin fase 3, cambios de autenticación/firewall, instalaciones o commits. Desarrollo `fincontrol_dev` no creado.

## Historial — SQL local preparado para pgAdmin
- Usuario confirmó «Hazlo» después de ofrecer usar la sesión pgAdmin que ya tiene autenticada. Tarea DEC-008 autorizada; no volver a pedir clave administrativa, resetearla o leer claves guardadas.
- Ejecutado `node backend/tests/prepare-pgadmin-bootstrap.mjs`: solo generación local, sin conexión a PostgreSQL. `.env.test.dpapi` ahora existe con claves nuevas de roles cifradas; no es evidencia de creación de roles/base. No regenerar ni sobrescribir.
- Archivos privados ignorados: `backend/.env.pgadmin-01-roles.sql`, `backend/.env.pgadmin-02-database.sql`, `backend/.env.pgadmin-03-permissions.sql`. Contienen verificadores sensibles; nunca leer/imprimir su contenido en herramientas/chats/capturas. No subirlos a Git.
- Guía `docs/database/pgadmin-test-setup.md`: operador abre primer archivo desde Query Tool de postgres, Ctrl+O y F5, confirma COMMIT. Después guiar paso 2 (Auto commit activo, archivo separado CREATE DATABASE) y paso 3 (COMMIT ACL), siempre conexión a postgres.
- Base nace con ALLOW_CONNECTIONS=false hasta restricciones del paso 3. Guardias de roles/base existentes y marcadores únicos evitan reemplazos. SQL de roles usa verificadores SCRAM de claves aleatorias, sin contraseñas en claro; hashes son igualmente privados.
- Después de confirmar tres pasos, ejecutar `node backend/tests/provision-test-db.mjs --verify-pgadmin`. Modo preparado, NO ejecutado todavía: descifra claves nuevas con DPAPI del mismo usuario Windows, valida marcas de rol/base y dueño, exige base vacía, ensayo 17 comprobaciones/ROLLBACK y conexión app sin DDL. No usa sesión/contraseña pgAdmin.
- 12/12 comprobaciones correctas, incluido fixture de roundtrip real DPAPI; sintaxis JS verificada. No certificar SQL/roles/runner/API ni cerrar fase 2. Informe local `docs/test-results/phase-02-pgadmin-preparation.json` acredita archivos preparados, no DDL.
- Archivos nuevos fuente: `backend/tests/{pgadmin-bootstrap,prepare-pgadmin-bootstrap,windows-test-credentials}.mjs`; preparador original comparte ensayo para modo `--verify-pgadmin`. Sin dependencias/instalaciones/commits ni cambios de autenticación/firewall.

## Historial — reintento administrativo BLOQUEADO
- Propietario mostró consulta SELECT exitosa en pgAdmin (usuario/base postgres, PostgreSQL 18.7) y dijo «Listo, empienza» al salir de modo Plan. Permiso de preparación/ensayo DEC-008 ya concedido; no pedirlo de nuevo ni inferir cierre de fase 2.
- Preparador mejorado: `--retry-preflight` exige informe original de preflight concluido sin efectos, guarda nuevo informe con UUID y conserva el original. Configuración DPAPI ausente al inicio; guardias de colisión/base/roles intactas.
- Nuevo `backend/tests/test-db-support.mjs` y pruebas: preserva símbolos AltGr/Unicode/espacios en lector oculto y clasifica errores sin salida administrativa bruta. 9/9 correctas, Node --check correcto. No afirmar causa del primer fallo.
- Ventana local finalizó: `docs/test-results/phase-02-db-retry-f11718bf-eed8-435e-b6de-4dbfe2aa4f10.json` BLOQUEADA, stage preflight, categoría authentication_rejected; psql salida 2/proceso salida 1. Sin base/roles creados, credenciales DPAPI ni ensayo/ROLLBACK. Conservar este informe y el original.
- Servidor rechazó la autenticación recibida. PgAdmin puede usar contraseña guardada; SELECT exitoso no valida contraseña introducida al preparador. No afirmar que AltGr causó el rechazo ni que se conoce la contraseña.
- Próximo: pedir confirmación de que usuario recuerda clave PostgreSQL de postgres (nunca que la escriba en chat), u ofrecer preparar desde sesión pgAdmin ya abierta mediante pasos autorizados. Sin tercer intento automático ni lectura/reset de secretos. Fase 2 continúa EN_PROGRESO con ensayo BLOQUEADO; no fase 3.

## Historial de fase 2 anterior al reintento
- Continuación vigente DEC-008: «Ok, se ve todo bien, HAZLO» autoriza `fincontrol_test`, roles limitados y ensayo reversible. Permiso ya concedido, no pedirlo de nuevo.
- Preparador `backend/tests/provision-test-db.mjs` terminó en consola local: `stage=preflight`, psql salida 2 y proceso salida 1. Falló conexión administrativa antes de crear roles/base; no se guardó contraseña administrativa ni se generó configuración DPAPI.
- Informe `docs/test-results/phase-02-db.json` BLOQUEADA; contiene solo estados/diagnóstico seguro. Verificación posterior: PostgreSQL Running, pg_isready loopback positivo, `backend/.env.test.dpapi` ausente. Causa exacta del fallo no preservada; no afirmar contraseña incorrecta ni esquema probado.
- Siguiente: propietario verifica conexión local `postgres`/127.0.0.1/5432/base postgres y confirma nuevo intento. No repetir automáticamente, restablecer claves ni cambiar pg_hba.conf. Preservar informe de intento fallido; preparador rechaza sobrescribirlo. Permiso de base/roles ya otorgado, no pedirlo de nuevo.
- Validación nueva: Node --check correcto y 6/6 estáticas; intento psql administrativo no interactivo rechazado por falta de contraseña y posterior intento interactivo falló conexión. No sustituyen SQL real. El bloqueo por permiso de los puntos antiguos está resuelto, ejecución real aún pendiente.
- Propietario aprobó políticas y cierre fase 1 con «Si»; DEC-006 registra la aprobación diferida por modo Plan. Luego autorizó «dale comienza la fase 2» (DEC-007). No volver a pedir cierre fase 1 ni políticas ya aprobadas.
- Rama actual `docs/f02-architecture`, repositorio sin primer commit/staging/remoto; archivos nuevos anteriores preservados.
- Entregables: `docs/architecture/{overview,data-model,api-contract,security}.md`, `backend/migrations/1795651200000_core.sql`, `backend/tests/{schema-constraints.sql,design.test.mjs,README.md}`. Diseño EN_REVISION, SQL no aplicado, ninguna API/UI creada.
- Selección justificada con fuentes oficiales/npm: Fastify 5.12.8, pg 8.23.1, node-pg-migrate 9 estable; argon2/smtp-server/nodemailer seleccionados para sus fases, sin instalar. Tokens opacos, hashes por generación, sin RLS inicial, dinero en cadena exacta, occurred_at TIMESTAMPTZ, propiedad reforzada por FK compuesta.
- Validación estática Node: 5/5 finales; primer pase falló por inventario esperado de 16 tablas en lugar de 15; sustituido por comparación exacta de nombres del inventario real, sin eliminar pruebas.
- PostgreSQL servicio activo y loopback disponible, psql 18.7. Sin PGPASSFILE/pgpass estándar; contraseña administrativa solo en consola local del procedimiento autorizado, sin persistirla.
- Bloqueo vigente: permiso concedido en DEC-008, pero conexión administrativa falló. Confirmar acceso local antes de nuevo intento; secretos jamás en chat. No ejecutar SQL con superusuario simulando permisos.
- SQL de ensayo exige base exacta, rol sin privilegios elevados y esquema ausente; BEGIN/migración/fixtures/ROLLBACK y verificación sin DROP. Pendiente ejecutar, probar grants/runner y revisión humana/seguridad de fase 2; no fase 3.
- Revisión independiente no disponible; sin commits/push/PR/instalaciones/cambios de firewall ni gastos.
- Última validación 2026-11-27: 5/5 estáticas; revisión Node de 25 archivos/58 enlaces y catálogos 45 RF/RNF/RB, 30 HU/HT, 72 CP, 15 UC, 18 BL, sin errores de referencias/whitespace. SQL aún PENDIENTE y fase 2 no cerrada.

## Historial de fase 1 (prevalece retoma de fase 2)

## Retoma prioritaria — propuestas completas para revisión
- Solicitud «Haz todo» atendida dentro de fase 1 con `docs/requirements/policy-proposals.md`: DA03/DA05/DA06 y detalle de alertas DA04, más escenarios de prueba vinculados a CP existentes.
- Documento EN_REVISION; valores propuestos, no aprobados. Exportación JSON, borrado/retención con salvaguardas de restauración, sesiones/límites medibles, SMTP local y una alerta específica por presupuesto cero/mes.
- Se mantienen aprobadas DEC-004 y reglas base DEC-005. No pedir de nuevo aprobación de esas reglas; revisar juntos solo las propuestas nuevas y cierre de fase.
- Siguiente: presentar resumen de valores para aprobación o ajustes; después solicitar inicio de fase 2. No interpretar «Haz todo» como aceptar políticas todavía no vistas ni autorizar toda la app.
- Sin implementación, carpetas nuevas backend/frontend, dependencias, instalaciones, SQL, gastos, correo externo o commits. Validación solo documental; revisión independiente no disponible.

## Retoma prioritaria — reglas aprobadas el 2026-11-26
- DEC-005: «Hazlo» aprobó tres reglas propuestas: MVP sin selector de cuentas efectivo/banco/tarjeta (16A), saldo general; fecha/hora de movimiento editables para operaciones anteriores; sobreaporte de meta y presupuesto USD 0.00 para no gastar.
- Actualizados DERKAS, historias, casos de uso, backlog, aceptación, DECISIONS, STATUS, trazabilidad y phase-01. CP010/CP014/CP025/CP031 ampliados; permanecen 72 casos PENDIENTE, sin pruebas funcionales.
- Prevalece sobre menciones anteriores a DA01/DA02/DA04 pendientes: reglas base resueltas. Pendientes DA03/DA05/DA06, representación SQL/API/zona en fase 2 y propuesta/aprobación de alertas de presupuesto cero (sin división por cero).
- Fase 1 EN_REVISION; no hay aprobación de cierre ni permiso de fase 2. Sin implementación/BD/dependencias/commits. Revisar con propietario pendientes y cierre de fase, sin autoaprobar ni repetir solicitud de aprobación de las tres reglas ya aceptadas.

## Ajuste vigente de estructura — 2026-11-26
- Propietario autorizó documentar `backend/` y `frontend/` con `.env` por carpeta (DEC-004). `frontend/` sustituye a `mobile/`; sigue siendo Ionic/Angular/Capacitor para Android.
- Cada `.env` real será local e ignorado; `.env.example` sin secretos versionable. Credenciales solo en backend, URL de API/configuración pública en frontend. Angular necesita carga explícita, pendiente de fase 6.
- Actualizados DERKAS, AGENTS, DECISIONS, STATUS, trazabilidad y phase-01. No se crearon carpetas de implementación ni archivos de entorno.
- Validación documental y de exclusiones Git con rutas sintéticas; sin pruebas de aplicación por no existir código. Se conserva la rama `docs/f01-requirements` y todo trabajo previo sin seguimiento; sin staging/commits.
- Siguiente: revisar DA01–DA06 y aprobar fase 1 antes de fase 2. Este ajuste no aprueba ninguna transición de fase. Revisión humana de cambios pendiente; sin revisión independiente.

## Retoma vigente — fase 1
- Fecha: 2026-11-24. Propietario aprobó cierre de fase 0 e inicio de fase 1: «Apruebo el cierre de la fase 0; comienza la fase 1».
- Acceso autenticado pgAdmin/consulta reportados exitosos por propietario; no ejecutados por agente. Sin contraseñas recibidas.
- Rama actual `docs/f01-requirements`, sin commits/staging/remoto; archivos previos preservados. No intentar recuperar una rama de fase 0 como si tuviera commits.
- Preparados `docs/requirements/{user-stories,use-cases,backlog,acceptance-cases}.md` y matriz individual en requirements-status. Ver phase-01 para evidencia y pendientes.
- Historias/pruebas son definición, no implementación. MVP Android instalable con Ionic/Angular/Capacitor confirmado; no se cambia a web ni a Kotlin.
- DA01–DA06 pendientes de decisión; tareas afectadas no se implementan. Sin diseño técnico de fase 2, bases nuevas, dependencias, cambios globales ni permisos de publicación.
- Fase 1 EN_REVISION: validación de solo lectura con Node completada, 45 requisitos/30 historias/72 casos/15 UC/18 backlog, 28 enlaces en 15 Markdown, cero errores finales. Primer pase detectó tres filas duplicadas en tabla histórica; retiradas como tabla obsoleta sin perder requisitos.
- Todos los casos funcionales siguen PENDIENTE, sin app/API/build/E2E. No aprobar ni comenzar fase 2 sin propietario.
- Próxima conversación: revisar MVP/prioridades y DA01–DA06. DA01/DA02 requieren decisión sobre cuenta en MVP y fecha/hora; DA03–DA06 tienen fases propuestas pero no políticas/umbrales aprobados.
- Propuesta de commit `docs(f01): define stories backlog and acceptance criteria`, pendiente de permiso. No staging/commit/push/PR realizado.

## Historial (no confundir con estado vigente)

- Fecha: 2026-11-24.
- Solicitud atendida: cambiar documentación a Node.js + PostgreSQL local y avisar antes de comenzar.
- Decisión aprobada: DEC-001 en `docs/DECISIONS.md`; no equivale a aprobación de ninguna fase.
- Archivos: `DERKAS.md`, `AGENTS.md`, `docs/DECISIONS.md`, `docs/STATUS.md`, `docs/HANDOFF.md`, `docs/requirements-status.md`, `docs/phases/phase-00.md`.
- Inspección: carpeta con documentos y referencia visual, sin implementación ni seguimiento previo. Lectura completa de DERKAS y AGENTS.
- Comandos Git: `git status --short` y `git branch --show-current`; ambos fallaron por protección de propietario del repositorio superior `F:/Users/lv528/.git`. No añadir excepción global ni utilizar ese repositorio sin decisión explícita.
- Verificación: coherencia documental; no pruebas de código, integración o Android ejecutadas.
- Actualización Git autorizada: repositorio propio en `FinControl/.git`, Git 2.54.0.windows.1, `git init --initial-branch=main .` y `git switch -c docs/f00-git-setup`. Sin configuración global ni cambios al repositorio superior.
- Archivos adicionales: `.gitignore`, `docs/GIT.md`; DEC-002 y seguimiento de fase 0 actualizados.
- No realizado: elección de framework/ORM, instalación, commits, push, configuración del sistema/red/BD, implementación o despliegue.
- Fase 0 iniciada por solicitud explícita del propietario, sin autorización de publicación. README añadido para visualizar seguimiento; aplicación aún inexistente.
- Diagnóstico: Node v22.23.5, npm 10.9.9 (`npm.cmd`, ya que npm.ps1 está bloqueado), Java PATH 1.8.0_202; psql/adb no encontrados en PATH. Sin servicios postgres ni SDK/PostgreSQL en rutas habituales comprobadas; variables JAVA_HOME/ANDROID_HOME/ANDROID_SDK_ROOT ausentes. No se inspeccionaron credenciales ni se cambiaron políticas/configuración.
- Pendientes: confirmar herramientas en otras rutas y teléfono disponible, consultar compatibilidad oficial antes de fijar versiones, proponer instalaciones con permiso específico, planificar PostgreSQL local/HTTPS. Sin commit/publicación por ahora; `main` aún no tiene referencia.
- Restricciones: preservar identidad visual, RF01–25 y fases; sin Supabase, Docker, WSL ni MySQL; no exponer PostgreSQL; secretos solo en backend; datos sintéticos.

## Instalaciones autorizadas en curso
- Usuario sin cable USB por ahora; autoriza instalar herramientas faltantes.
- WinGet inició instaladores interactivos PostgreSQL 18.7-2 y Android Studio 2026.2.2.10 (JDK incluido); no hay confirmación de éxito todavía. Primer intento PostgreSQL expiró en descarga y se relanzó con 30 minutos.
- Esperar notificaciones de finalización, sin sondeo. Contraseña PostgreSQL solo en asistente local; no imprimir ni pedir credenciales en chat.
- Siguiente: verificar versiones, componentes SDK sin emuladores y loopback/autenticación BD antes de usarla. No tocar globalmente PATH/JAVA_HOME/políticas ni firewall sin plan y permiso específico.
- Guía nueva: `docs/SETUP.md`; no confundir Studio instalado con SDK listo o Android validado.
- Resultado PostgreSQL recibido: fallo WinGet de descarga EDB HTTP 403 (Forbidden), salida 1. No hubo instalación mediante ese intento. Alternativa: descarga manual desde página oficial, sin bypass de controles. Android Studio aún pendiente de notificación.

## Retoma posterior — herramientas instaladas, bloqueos reales
- Instalación posterior confirmada: PostgreSQL 18.7 activo; Android Studio `262.10968.63.0-AI`; API 36 y 37.0, Build-Tools 36.0.0, ADB 37.0.3 y Command-line Tools latest presentes. Los pendientes de instalación anteriores son historial.
- Autorización: «Hazlo, el telefono ya esta conectado a la laptop», referida a loopback PostgreSQL, verificación Java y USB. No hay autorización de nuevas instalaciones, commit ni cierre de fase.
- PostgreSQL sigue con `listen_addresses = '*'` y escucha en todas las interfaces. Se preparó un script temporal fuera del repositorio (`C:\Users\Hp\AppData\Local\Temp\opencode\fincontrol-postgres-loopback.ps1`) con comprobaciones, respaldo junto al archivo original y restauración ante fallo. Ejecución con UAC y `-NoProfile -File` terminó con código 1 sin resultado; no se conoce la causa. Verificación posterior: archivo sin cambiar, servicio disponible. No asumir respaldo creado ni reinicio exitoso.
- Corrección manual pendiente: abrir editor como administrador, cambiar únicamente `listen_addresses = '*'` por `listen_addresses = 'localhost'` en `C:\Program Files\PostgreSQL\18\data\postgresql.conf`, guardando copia privada en el mismo directorio antes del cambio; reiniciar `postgresql-x64-18` sin clientes activos y comprobar listeners solo 127.0.0.1/::1 y disponibilidad con pg_isready. No tocar autenticación, firewall ni políticas.
- Java PATH 8; JBR de Studio 25.0.4. Fuente Capacitor 8 prescribe Gradle 8.14.3; matriz Gradle soporta Java 25 desde 9.1. Proponer JDK 21 por proyecto, sin sustituir Java global ni instalar sin aprobación. Compilación no probada.
- Teléfono: `adb devices -l` sin dispositivos en dos comprobaciones. Pedir desbloquear, habilitar Opciones de desarrollador/Depuración USB y aceptar RSA; revisar cable de datos/controlador si no aparece. Sin lectura de datos ni instalación de APK.
- Sin implementación, bases nuevas, migraciones, commits o publicación. Fase 0 no cerrada. Revisión independiente no disponible.

## Continuación en curso
- «Hazlo y comienza» autoriza JDK 21 aislado y continuar las tareas propuestas de fase 0, no cierre ni salto de fase.
- USB resuelto: Infinix X6885 aparece autorizado (`device`) en ADB. No registrar serial ni leer datos privados.
- Dos trabajos de shell iniciados, esperar sus notificaciones sin sondeo ni duplicar:
  - Descarga oficial Temurin 21.0.13.1+2 ZIP, hash SHA-256 obtenido de API Adoptium, extracción solo tras coincidencia en `%USERPROFILE%\.jdks\fincontrol-temurin-21`; ejecutará java/javac -version al terminar.
  - Comandos administrativos mediante UAC para limitar PostgreSQL a localhost. Política efectiva Restricted conservada; no se usa Bypass ni cambio de política. Respaldo local privado, detención ante clientes activos, verificación de listeners y restauración ante fallo. Informe esperado fuera del repo: `C:\Users\Hp\AppData\Local\Temp\opencode\fincontrol-loopback-attempt2.txt`.
- Al recibir resultados, verificar estado real; no marcar instalado/seguro antes de evidencia. No ejecutar una compilación ficticia: no existe proyecto Android todavía. Java global 8 debe conservarse.

## Resultados recibidos y verificados
- Trabajo JDK completado: Temurin 21.0.13.1+2, ruta `C:\Users\Hp\.jdks\fincontrol-temurin-21\jdk-21.0.13.1+2`; SHA-256 del ZIP coincidió con metadatos oficiales. java y javac responden versión 21.0.13.1. Java PATH permanece 8.
- Prueba SDK con JAVA_HOME únicamente del proceso: sdkmanager --version responde Android CLI 1.1.16919734; herramienta avisa de transición a `android sdk`. No se necesita instalar más para esta comprobación.
- ADB: Android 15/API 35, teléfono autorizado; no hay app instalada por el agente ni E2E.
- Trabajo PostgreSQL terminado: elevación cancelada por usuario según Windows; comandos administrativos no se ejecutaron. No repetir sin confirmación. Comprobación posterior de sockets confirma wildcard, pg_isready acepta localmente.
- Bloqueo principal: corregir listen_addresses con aprobación UAC o edición manual administrativa. Sigue pendiente autenticar BD sin exponer contraseña, planificar bases/roles/backup/HTTPS en fases correspondientes. No avanzar a fase 1 sin cierre humano de fase 0.
- `git diff --check` sin salida, pero archivos todavía no rastreados quedan fuera de ese control. Documentación revisada por lectura; sin lint/build/tests de aplicación por ausencia de implementación.

## Reintento PostgreSQL completado
- Propietario autorizó repetir UAC («Hazlo»). Comandos administrativos completados con salida 0; informe temporal `fincontrol-loopback-attempt3.txt` confirma éxito y copia privada junto a postgresql.conf.
- Estado real verificado: listen_addresses localhost, servicio Running, listeners solo 127.0.0.1/::1 puerto 5432, pg_isready positivo por IPv4 e IPv6. Bloqueo loopback resuelto; no repetir ajustes wildcard.
- Se conservó el resto de la configuración; sin cambios de firewall/políticas/autenticación, SQL, bases nuevas o migraciones.
- Rama `docs/f00-git-setup`, solo archivos nuevos sin seguimiento; sin commits. JDK21 y ADB permanecen verificados según sección anterior. Fase 0 EN_PROGRESO; revisión/cierre humano y restantes preparativos pendientes, no iniciar fase 1 automáticamente.
