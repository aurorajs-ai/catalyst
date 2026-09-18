---
id: T-140
title: Definir y añadir las acciones avanzadas y el encadenado de reglas
status: To Do
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-09-18 20:32'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-17
dependencies:
  - T-135
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: low
type: feature
ordinal: 18001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la Fase 2 del PRD IAG7 (F8+) reserva 16 h para acciones avanzadas y encadenado de reglas, sin detallar cuáles. El alcance se cierra con IAG7 tras el uso real de la Fase 1.
Evidencia: PRD IAG7 sección 4 y 5.3.
Hecho cuando: las acciones acordadas con IAG7 están inscritas en el registro sin cambios en el núcleo.

Test command: pnpm --filter aurora-back test -- business-partner-portal/shared
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La lista de acciones avanzadas está acordada con IAG7 y escrita en esta tarea antes de empezar
- [ ] #2 Cada acción nueva se añade por el registro y el núcleo del motor no cambia
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
