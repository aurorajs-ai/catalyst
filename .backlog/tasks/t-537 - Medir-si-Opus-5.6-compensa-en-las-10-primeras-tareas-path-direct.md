---
id: T-537
title: Medir si Opus 5.6 compensa en las 10 primeras tareas path:direct
status: To Do
assignee: []
created_date: '2026-12-28T11:14:01Z'
labels:
  - tier:medium
  - path:direct
  - mode:supervised
  - bc:harness
dependencies:
  - T-536
references:
  - T-536
priority: medium
type: task
ordinal: 409001
workflow_history:
  - at: '2026-12-28T11:14:02Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: las tareas `path:direct` pasan de Sonnet a Opus 5.6 y no se sabe si el gasto extra se compensa con menos intentos y menos bloqueos.
Evidencia: con Sonnet, 70 intentos de tareas `path:direct` costaron 3,63 $ de media, según la estimación de Claude Code (`.backlog/.dispatch/*/intento-*`). T-536 cambia el modelo.
Hecho cuando: hay una comparación de las 10 primeras tareas `path:direct` ejecutadas con Opus 5.6 con las anteriores, y el propietario ha decidido si se mantiene.

Se usan los registros que ya escribe cada intento; no hace falta ningún programa nuevo.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/dispatcher.json
- scripts/backlog/README.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Comparados, con la misma forma de contar, los intentos por tarea, los bloqueos y el coste por tarea de las 10 primeras tareas path:direct con Opus 5.6 y de las anteriores con Sonnet
- [ ] #2 El coste se separa entre el worker y sus subagentes
- [ ] #3 La decisión del propietario queda escrita en la tarea; si cambia el modelo, se cambia en dispatcher.json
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
