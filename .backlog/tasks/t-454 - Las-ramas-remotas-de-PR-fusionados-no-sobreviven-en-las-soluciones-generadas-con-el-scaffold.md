---
id: T-454
title: >-
  Las ramas remotas de PR fusionados no sobreviven en las soluciones generadas
  con el scaffold
status: Done
assignee:
  - '@carlos'
created_date: '2026-11-26T19:38:55Z'
updated_date: '2026-11-26T22:31:17Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:harness
milestone: m-33
dependencies: []
references:
  - openspec/specs/worktree-prune/spec.md
  - openspec/changes/archive/2026-11-14-add-worktree-prune/proposal.md
  - https://github.com/syscover/tradichem-pp-aurora/pull/21
priority: medium
type: bug
ordinal: 328001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en una solución generada con el scaffold, la rama remota de un PR fusionado queda en origin para siempre. `pnpm worktree:prune` solo borra el worktree y la rama local.

Evidencia: T-399 dejó fuera las ramas remotas con la premisa «GitHub already deletes them on merge» (proposal.md:37). Es cierto en catalyst (deleteBranchOnMerge: true), pero falso en tradichem-pp-aurora (false): tras fusionar el PR #21, la rama fix/batch-progress-from-position sigue en origin y hay 3 ramas remotas fusionadas sin borrar.

Hecho cuando: en una solución generada, la rama remota de un PR fusionado no sobrevive al cierre del flujo del Worktree Gate. La decisión de enfoque (prune borra la remota, o el scaffold/la guía activa delete_branch_on_merge) se toma en /openspec-explore.

Test command: pnpm test:worktree

Files to touch:
- scripts/worktree/prune.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Se decide y documenta en la spec worktree-prune quién borra la rama remota de un PR fusionado, y se retira la premisa falsa
- [x] #2 En un repositorio con delete_branch_on_merge desactivado, tras fusionar un PR la rama remota no queda en origin al terminar el flujo
- [x] #3 Si el enfoque toca prune: un test de scripts/worktree/prune.test.ts falla si se quita el borrado de la rama remota
- [x] #4 Procesos y reglas de negocio de `harness` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #5 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Enfoque decidido en /openspec-explore: prune borra la rama remota (el scaffold no crea el repositorio en GitHub, así que no puede activar delete_branch_on_merge). Change archivado: openspec/changes/archive/2026-11-26-prune-merged-remote-branches.
- AC#1: openspec/specs/worktree-prune/spec.md, requisito «Remote branch of a merged pull request is deleted» (no depende del ajuste de GitHub); la premisa falsa solo vivía en la propuesta archivada de add-worktree-prune.
- AC#2: run() borra la remota con git push --force-with-lease=refs/heads/<b>:<prHead> origin --delete <b> tras ls-remote; medido contra un remoto real (measurements.md del change). Además, prune --yes termina con git pull --ff-only origin main en el checkout principal si está en main.
- AC#3: quitar la llamada deleteRemoteBranch hace fallar 3 tests, entre ellos «deletes the remote branch with the pull request head as the lease, between the worktree and the local branch». pnpm test:worktree: 41/41.
- AC#4: sin cambios — blueprint/harness no existe (sin processes.yaml ni reglas de negocio).
- AC#5: sin cambios — ninguna página de la documentación menciona worktree:prune.
- DoD#2: scripts/ está fuera de los espacios de Prettier a propósito; hr:lint-barrels sin infracciones nuevas en scripts/worktree.
- judgment-day (un juez): APPROVED, 1 SUGGESTION sin incidente (realIO sin test, por diseño D5).
- Pendiente manual: borrar la rama remota fix/batch-progress-from-position en syscover/tradichem-pp-aurora (sin rama local que prune pueda evaluar).

PR: https://github.com/aurorajs-ai/catalyst/pull/794

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #794
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-26T22:31:17Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
