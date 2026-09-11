---
id: T-35
title: 'Guard 1c no cubre los extras de lane:local (scripts/, .claude/, .git/)'
status: To Do
assignee: []
created_date: '2026-09-09 18:02'
updated_date: '2026-09-11 11:43'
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
- [ ] #1 Una tarea lane:local que declara un fichero bajo scripts/ o .git/ (fuera de SLOT_EXECUTED_PATHS) se bloquea en la cola, no en el cierre
- [ ] #2 Una tarea lane:frontier con el mismo fichero declarado no se ve afectada — scripts/ y .git/ son extras solo del lane local
- [ ] #3 El guard nuevo no se llama "guard 1d": ese nombre lo ocupa el guard de .claude/ que introdujo T-44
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
2026-09-11: DESCARTADA en la revision del bucle de tareas del harness. Hipotetica (Non-Goal explicito de T-31), sin incidente real, caso raro (lane:local solo admite tier:minor), medio resuelta por T-44 y con AC contradictorios con su comentario. Queda como riesgo aceptado en scripts/backlog/README.md.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-09-10 07:38
---
T-44 se come la parte de `.claude/` de esta tarea, y con otro alcance del que aquí se suponía.

T-44 midió que bajo `--permission-mode dontAsk` un Edit/Write sobre CUALQUIER ruta con un segmento `.claude/` se deniega, en AMBOS carriles y bajo toda forma de regla de permisos. Así que el guard que introduce bloquea `.claude/` sin mirar el lane, y ocupa el nombre «guard 1d».

Dos consecuencias para T-35:

1. El alcance se reduce a `scripts/` y `.git/` sobre `lane:local`. `.claude/` ya está cubierto, y no como extra del lane local.
2. El AC#2 original («una tarea lane:frontier con el mismo fichero declarado no se ve afectada») era falso para `.claude/` desde T-44. Los criterios quedan reescritos para decir el estado presente.

Referencia: `scripts/backlog/README.md`, la medición registrada junto a `CLAUDE_DIR_PATTERNS`.
---
<!-- COMMENTS:END -->
