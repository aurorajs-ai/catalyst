---
id: T-399
title: Limpiar worktrees y ramas locales ya mergeados con pnpm worktree:prune
status: Done
assignee: []
created_date: '2026-11-14T16:34:00Z'
updated_date: '2026-11-14T17:36:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:harness
dependencies: []
priority: medium
type: chore
ordinal: 271001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Ningún proceso borra los worktrees interactivos de .claude/worktrees/ ni las ramas locales cuyo PR ya está mergeado. Medido el 2026-11-14: cuatro restos (T-398 #706, docs-user-manual-stage-3 #707, docs-medium-triage-technical-docs #708, feat/bpp-supplier-external-id-reference #649). El reconciliador no puede borrar una rama activa en un worktree, y git branch --merged no sirve con squash merge. El script llega también a los proyectos generados (decisión del usuario: opción A).

Cambio OpenSpec: openspec/changes/add-worktree-prune/

Test command: pnpm test:worktree

Files to touch:
- scripts/worktree/
- scripts/packager/monorepo.mjs
- package.json
- CLAUDE.md
- .github/workflows/tooling-tests.yml
- packages/cli/src/templates/monorepo/
- openspec/changes/add-worktree-prune/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 pnpm worktree:prune lista sin borrar nada; con --yes borra solo los worktrees y ramas locales con PR MERGED cuyo HEAD coincide con el commit de la PR
- [x] #2 Nunca borra: ranuras dispatch-*, worktrees con cambios sin commitear, commits posteriores al merge, el worktree de la sesión actual; los casos dudosos se listan con su motivo
- [x] #3 La Worktree Gate del CLAUDE.md raíz indica ejecutar pnpm worktree:prune cuando el usuario confirma el merge, y borrar solo tras su confirmación
- [x] #4 Espejo del packager regenerado
- [x] #5 Procesos y reglas de negocio de harness revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
Evidencia: pnpm test:worktree 31/31, pnpm test:packager 513/513; dry run lista #706/#707/#708/#649 como remove y T-351 (#611) como keep, git worktree list sin cambios; CLAUDE.md Worktree Gate (On completion); espejo regenerado (scripts/worktree/** en monorepo.mjs). Conformidad: todos los requisitos implementados. Juez: 1 defecto verificado (worktree prunable abortaba la ejecución) corregido con TDD; baseRefName y --no-optional-locks descartados por teóricos. Procesos y reglas de harness: sin cambios (el BC harness no tiene processes.yaml ni business-rules).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #710
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-14T17:36:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
