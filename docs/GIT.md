# Flujo Git — FinControl

## Repositorio y ramas
- Repositorio local independiente dentro de `FinControl/.git`; no usar el repositorio superior.
- Propietario y aprobador: dueño del proyecto. No se presupone un colaborador ni revisión independiente.
- `main`: base estable prevista; no hacer commits directamente en ella.
- Rama actual inicial: `docs/f00-git-setup`.
- Sin commits, Git aún no materializa referencias de ramas: `main` fue elegida al inicializar, pero se creará como referencia después del primer commit y de la aprobación correspondiente. `git branch --list` puede estar vacío mientras tanto.
- Ramas posteriores por tarea: `feature/f07-transactions`, `fix/f05-token-refresh`, `docs/f01-requirements`.

## Ciclo de trabajo
1. Revisar `git status --short` y rama actual antes de trabajar.
2. Crear rama por tarea desde una base estable, sin poner en riesgo cambios locales.
3. Revisar diff y pruebas; agregar rutas explícitas, nunca secretos.
4. Solicitar autorización antes de commit, push, PR o merge. Usar Conventional Commits.
5. El propietario revisa y aprueba el paso a `main`; un PR es útil para trazabilidad incluso trabajando solo.

## Estado de publicación
- Sin remoto configurado, sin commits, push ni PR.
- Para publicar, el propietario debe crear/elegir el repositorio remoto, indicar su URL y autorizar conexión y publicación. La autenticación se configura localmente, nunca pegando tokens en chat.
- Verificar `.gitignore` antes del primer commit. No ignora migraciones SQL ni lockfiles.
- No modificar `safe.directory` global: el repositorio independiente evita el bloqueo de propietario detectado en el repositorio superior.
