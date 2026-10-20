---
id: T-300
title: Actualizar el andamiaje de un proyecto instalado con catalyst upgrade
status: In Progress
assignee: []
created_date: '2026-10-20 10:36'
updated_date: '2026-10-20 10:36'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-28
dependencies: []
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
- [ ] #1 `catalyst new` inicializa git, hace el commit de la plantilla en `aurora/scaffold` y crea `main` desde ella
- [ ] #2 `catalyst upgrade` genera la plantilla actual con la misma rutina de copia que `new`, sin ficheros generados (lockfile, codegen)
- [ ] #3 `catalyst upgrade` hace el commit de la plantilla en `aurora/scaffold` y la fusiona con `git merge` en la rama actual, parándose en los conflictos
- [ ] #4 Un fichero que el proyecto no tocó recibe la versión nueva; uno que el proyecto cambió conserva sus cambios
- [ ] #5 Los proyectos anteriores quedan fuera del alcance: su adaptación es manual
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
