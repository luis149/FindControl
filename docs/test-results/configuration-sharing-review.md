# Configuración portable y publicación segura — DEC-066

- Fecha: 2026-12-02. Estado: **EN_REVISION**, aprobación humana pendiente.
- Autorización: propietario «Resuelve eso […] subir mi codigo a git […] que solamente lo descarguen y puedan usarlo».
- Alcance: corrección transversal de configuración/documentación y defensa antes de Git.
  Fase9 continúa EN_PROGRESO; no abre fase12/14, no autoriza publicación o despliegue.
- Responsable: agente principal, roles Seguridad/Backend/Mobile/DevOps/QA secuenciales;
  sin revisor independiente. RNF02/07/08/09; no certificación de seguridad integral.

## Hallazgos y correcciones

1. Frontend elegía loopback silenciosamente si no tenía `.env`/variable.
   Ahora `frontend/operations/public-config.mjs` exige ambos, conserva allowlist
   de una sola clave pública y rechaza secretos/orígenes inseguros.
2. Preparación de desarrollo exigía DPAPI histórico de test, inexistente en otro equipo.
   `backend/operations/prepare-local.mjs --fresh-installation` prepara solo archivos
   DEV nuevos con claves propias sin ese requisito. Conserva rechazo de carpeta/`.env`
   existentes, no conecta SQL ni instala CA. OpenSSL configurable por ruta absoluta
   `FINCONTROL_OPENSSL`, o instalación Git relativa a ProgramFiles, no perfil del autor.
   Modo antiguo sin flag mantiene su requisito de test.
3. Crear backend `.env` antes de migrar choca con el guardia de instalación inicial.
   `operations/init-env.mjs` crea **solo frontend/.env faltante**, sin sobrescribir.
   Backend lo crea su configurador existente tras verificar esquema/grants/ACL.
4. `.gitignore` ya excluía `.env`, claves, almacenamiento, build y firmas; se refuerza
   con DPAPI independiente de su nombre y fixtures `.local`.
   `operations/check-repository.mjs` revisa candidatos tracked/untracked noignorados,
   staging aunque el working tree esté saneado, rutas privadas, ciertos tokens,
   claves privadas y URLDBconpassword; salida limitada a códigos/rutas.
   También se incorpora al workflow backend preparado, sin publicar/ejecutar CI remoto.
5. `.gitattributes` fija SQL a LF para conservar hashes revisados al clonar en Windows;
   migración intacta SHA256 `6717aa31a4e21b92ffec81ca58815e7724b85c595b08e48d1da5dfecefc02f9b`.
6. `backend/operations/check-config.mjs`/`npm run config:check` validan configuración,
   vigencia/SANloopback y correspondencia certificado-clave, sin DB/listeners ni valores
   privados en errores. Pruebas nuevas verifican rechazo temprano de config incompleta;
   no se ejecutó contra claves reales ni se afirma integraciónTLS real por esta tarea.
7. `.env.example`, README raíz/backend/frontend y [guía de copia limpia](../CLONE-SETUP.md)
   distinguen variables públicas, credenciales, rutasTLS, Keystore y herramientas.
   No se inventa JWT_SECRET: las sesiones son tokens opacos. IA/OCR/push/SMTP externo
   y firma release continúan sin activar ni claves nuevas.

## Evidencia ejecutada

Entorno: Windows/PowerShell, Node22.23.5/npm10.9.9/backend; Node24.23.0 portable móvil.
`npm -v` invocó npm.ps1 y fue bloqueado; `npm.cmd -v` funcionó sin cambio de política.
Sin dependencias nuevas ni instalaciones, SQL o conexiones a servicios externos.

| Comando | Resultado |
|---|---|
| Raíz `node --test operations/repository.test.mjs` | **6/6 PASS**, 1317.3784ms; fixtures propios sin credenciales reales. |
| Raíz `node operations/check-repository.mjs` | **574 candidatos / 0 hallazgos**, revisión final con este informe. No prueba ausencia universal de secretos. |
| Backend `npm.cmd test` final | **230/230 PASS**, 22202.7974ms, build incluido. BD nueva no ejecutada. |
| Backend `npm.cmd run lint`, `npm.cmd run typecheck` | PASS; cambios posteriores solo operaciones/tests/docs, fuera del lintsrc. |
| Frontend `node operations/mobile-node.mjs npm test` | **105/105 PASS**, 1582.594ms. |
| Frontend `… npm run lint`, `… npm run typecheck`, `… npm run build` | PASS; build12.209s. |
| `node --check` inicializador/guardia/check-config/prepare-local | PASS. |
| `git diff --check` / `git diff --cached --stat` | Sin salida; staging vacío. Código/documentos untracked: no equivale a revisión completa por diff. |

Los tests raíz crean un Git sintético nuevo y detectan un secreto sintético en staging
aunque el archivo en disco ya esté limpio, más archivo `.env` agregado con `-f`.
También ejecutan el generador real en una carpeta nueva sin `.env`: falla sin generar;
tras inicializar plantilla, genera el origen ficticio explícito, no un fallback.
Fixtures borrados solo dentro de directorios exclusivos creados por esos tests.

## Límites / siguiente paso

- **Pendiente instalación completa de extremo a extremo en otra computadora**, incluyendo
  generación de archivos privados fresh/creación de bases/grants/migración/TLS/Android.
  No se ejecuta ni repite aquí provisionamiento existente para fingir esa evidencia.
- Inspector no examina todo el historial ni todos los binarios, ni reconoce cualquier secreto.
  En este repo no hay commits todavía; revisar staging/diff y privacidad de evidencias antes del primero.
  No leer/imprimir `.env` ignorados ni claves del propietario en esta revisión.
- Se conservan restricciones DBloopback/puerto/nombres/modosdevtest. Hosting remoto/producción
  requerirá diseño y aprobación separados, no quitar guardias para subirlo a un servidor.
- No cambiados `.env` reales, contraseñas, BD/cuenta habitual, confianzaTLS, firewall, firma,
  configuración global o dispositivo. Sin APK nuevo necesario por cambios de herramienta de build.
- Fase9 física/Excel pendientes como DEC-065; no solicitó teléfono, ADB ni instalaciones.
- Revisión humana solicitada; no aprobación de fase, commit/push/PR/despliegue.
  Propuesta futura de commit: `fix(config): make clone setup explicit and guard repository secrets`.
