---
id: T-35
title: 'Guard 1c no cubre los extras de lane:local (scripts/, .claude/, .git/)'
status: To Do
assignee: []
created_date: '2026-09-09 18:02'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-31
priority: low
type: enhancement
ordinal: 41000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El guard 1c (`checkDeclaredSlotExecutedPath`, T-31) solo bloquea en la cola contra la lista DURA compartida (`SLOT_EXECUTED_PATHS`). Una tarea `lane:local` que declara un fichero que solo los tres extras de `LOCAL_FORBIDDEN_PATHS` prohíben (`scripts/`, `.claude/`, `.git/` — no cubiertos por la lista dura) pasa el guard sin bloquear y solo se descubre en el cierre (design.md de split-dispatcher-forbidden-paths, decisión 6, Non-Goals). El emparejamiento lo hace poco frecuente — el lane local solo admite `tier:minor` — pero sigue siendo un worker gastado en el peor caso, la misma clase de defecto que T-31 cerró para la lista dura compartida.

Ampliar el guard (o uno nuevo, guard 1d) para cubrir también los tres extras de `lane:local` cuando la tarea declara ese lane.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/guards.ts
- scripts/backlog/guards.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una tarea lane:local que declara un fichero bajo scripts/, .claude/ o .git/ (fuera de SLOT_EXECUTED_PATHS) se bloquea en la cola, no en el cierre
- [ ] #2 Una tarea lane:frontier con el mismo fichero declarado no se ve afectada — los extras son solo del lane local
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
