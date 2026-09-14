---
id: T-68
title: El cierre headless escribe el «Registro de ejecución» en la tarea
status: In Progress
assignee: []
created_date: '2026-09-13 20:06'
updated_date: '2026-09-14 08:23'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-7
dependencies:
  - T-67
documentation:
  - .backlog/docs/doc-6 - PRD-—-Agente-supervisor-aurora-supervisor.md
priority: high
type: feature
ordinal: 67000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en el cierre headless toda la información del registro ya existe (intentos, hallazgos del revisor, causa de Blocked, fallos de salud de LM Studio o cuota), pero nadie la escribe en la tarea; se pierde en los logs.

Evidencia: PRD doc-6 §6; `.backlog/.dispatch/T-10/intento-1..2` y `T-11/intento-1` contienen `run.log` y `stream.jsonl` sin resumen en la tarea.

Hecho cuando: el cierre del despachador añade el bloque «Registro de ejecución» a las notas de la tarea al pasarla a Done, con los campos rellenos desde los datos del intento.

Modo: headless. Fichero del despachador con tests propios y contrato ya definido por la pieza anterior.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/close.ts
- scripts/backlog/close.test.ts
- scripts/backlog/README.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Al pasar a Done, el cierre añade el bloque con los campos de la skill, rellenos desde los intentos (número de intentos, causa de Blocked si la hubo, hallazgos del revisor, fallos de entorno detectados por el health check o la cuota)
- [ ] #2 El bloque se escribe una sola vez por cierre; un segundo pase de mantenimiento no lo duplica
- [ ] #3 Un campo sin dato en los intentos se escribe como desconocido
- [ ] #4 close.test.ts cubre el bloque completo, la idempotencia y el campo desconocido; cada test falla si se rompe la lógica que cubre
- [ ] #5 README.md del despachador documenta el bloque en la sección del cierre
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
