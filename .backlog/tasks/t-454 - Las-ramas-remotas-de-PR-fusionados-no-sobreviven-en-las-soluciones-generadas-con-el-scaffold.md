---
id: T-454
title: >-
  Las ramas remotas de PR fusionados no sobreviven en las soluciones generadas
  con el scaffold
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-11-26T19:38:55Z'
updated_date: '2026-11-26T19:39:19Z'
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
- [ ] #1 Se decide y documenta en la spec worktree-prune quién borra la rama remota de un PR fusionado, y se retira la premisa falsa
- [ ] #2 En un repositorio con delete_branch_on_merge desactivado, tras fusionar un PR la rama remota no queda en origin al terminar el flujo
- [ ] #3 Si el enfoque toca prune: un test de scripts/worktree/prune.test.ts falla si se quita el borrado de la rama remota
- [ ] #4 Procesos y reglas de negocio de `harness` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #5 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
