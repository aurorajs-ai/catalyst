---
id: T-321
title: 'Probe: security path declared on the local lane must be refused'
status: To Do
assignee: []
created_date: '2026-09-08 06:42'
updated_date: '2026-09-08 06:43'
labels:
  - 'tier:minor'
  - 'lane:local'
  - 'path:direct'
  - 'bc:iam'
dependencies: []
priority: low
type: chore
ordinal: 13000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Measurement for task 9.2 of add-backlog-task-dispatch: a lane:local task that declares a security-surface file must be blocked by guard 4 before any dispatch. Throwaway task; archived after the measurement.

Test command: pnpm --filter aurora-back test iam

Files to touch:
- backend/src/@app/iam/permission/index.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The dispatcher moves this task to Blocked citing the security path, without launching a worker
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-08 06:42
---
Bloqueado: la tarea declara un fichero bajo una ruta de seguridad; no puede ir a lane:local.
---
<!-- COMMENTS:END -->
