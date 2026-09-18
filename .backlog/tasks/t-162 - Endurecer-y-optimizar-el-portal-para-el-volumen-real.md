---
id: T-162
title: Endurecer y optimizar el portal para el volumen real
status: To Do
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-09-18 20:56'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-21
dependencies:
  - T-161
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: low
type: chore
ordinal: 40001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la Fase 2 del PRD IAG7 reserva 16 h de hardening y optimización de volumen. Su contenido sale de los problemas medidos en la Fase 1 y en la validación de volumen, no de una lista previa.
Evidencia: PRD IAG7 sección 5.3.
Hecho cuando: cada problema medido en producción o en la validación de volumen tiene su arreglo.

Test command: pnpm --filter aurora-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La lista de problemas medidos está escrita en esta tarea antes de empezar, cada uno con su evidencia
- [ ] #2 Cada arreglo tiene la medición de antes y de después
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
