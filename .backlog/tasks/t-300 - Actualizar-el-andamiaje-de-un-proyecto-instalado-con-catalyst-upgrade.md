---
id: T-300
title: Actualizar el andamiaje de un proyecto instalado con catalyst upgrade
status: Done
assignee: []
created_date: '2026-10-20 10:36'
updated_date: '2026-10-20 12:25'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-28
dependencies: []
references:
  - 'https://github.com/avvale/aurora-catalyst/pull/488'
priority: medium
type: feature
ordinal: 171001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: lo que genera `catalyst new` (raíz del monorepo, `@aurora`, configuración, cableado) no tiene vía de actualización; un proyecto instalado se queda con la plantilla del día en que nació.
Evidencia: `tradichem-pp-aurora` salió de `b801c9dd3` (medido, 2026-10-20) y no hay comando que le lleve los cambios posteriores; `catalyst new` ni siquiera hace `git init`.
Hecho cuando: `catalyst new` deja la plantilla en la rama `aurora/scaffold` y `catalyst upgrade` fusiona la plantilla actual con `git merge`, conservando el cableado y los módulos propios.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/commands/upgrade/
- packages/cli/src/commands/new/index.ts
- packages/cli/src/generator/handlers/
- openspec/changes/add-catalyst-upgrade-command/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 `catalyst new` inicializa git, hace el commit de la plantilla en `aurora/scaffold` y crea `main` desde ella
- [x] #2 `catalyst upgrade` genera la plantilla actual con la misma rutina de copia que `new`, sin ficheros generados (lockfile, codegen)
- [x] #3 `catalyst upgrade` hace el commit de la plantilla en `aurora/scaffold` y la fusiona con `git merge` en la rama actual, parándose en los conflictos
- [x] #4 Un fichero que el proyecto no tocó recibe la versión nueva; uno que el proyecto cambió conserva sus cambios
- [x] #5 Los proyectos anteriores quedan fuera del alcance: su adaptación es manual
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios (rama task/T-300):
- CA1: bootstrapScaffoldRepository (monorepo.handler.ts) se llama tras renderScaffold y antes de pnpm install; test bootstrap-scaffold-repository.test.ts; prueba real con catalyst new demo: aurora/scaffold y main en el mismo commit.
- CA2: renderScaffold compartida por new y upgrade, solo copia; test render-scaffold.test.ts; en la prueba real lockfile, .env y graphql.ts fuera del commit.
- CA3: commitScaffold (plumbing) + mergeScaffold (git merge --no-edit); conflictos con salida 1 y lista de rutas; tests upgrade.handler.test.ts y test/commands/upgrade/index.test.ts.
- CA4: tests de fichero intacto sustituido, cableado conservado y fichero eliminado borrado; prueba real: cableado propio conservado y @aurora igual a la plantilla.
- CA5: proposal.md y docs sin procedimiento para proyectos anteriores.
Verificación: conformidad con la spec, judgment-day (2 jueces + re-juicio, APPROVED) y /code-review high; pnpm cli:test 4831 en verde; test:packager 345/345; espejo sin cambios.

## Registro de ejecución

- **Modo:** supervisada — artefacto arquitectónico nuevo (comando y rama de plantilla) diseñado en sesión
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #488
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 12:25
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
