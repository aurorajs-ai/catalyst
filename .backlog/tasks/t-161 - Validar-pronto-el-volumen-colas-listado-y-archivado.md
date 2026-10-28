---
id: T-161
title: 'Validar pronto el volumen: colas, listado y archivado'
status: In Progress
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-10-28 08:56'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-21
dependencies: []
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: chore
ordinal: 39001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (sección 7) avisa de que el alto volumen exige validar pronto colas, archivado y rendimiento del listado.
Evidencia: PRD IAG7 sección 7, riesgo de volumetría. IAG7 no ha dado todavía una cifra de facturas al mes.
Hecho cuando: una carga sintética con el volumen mensual acordado pasa por ingesta, extracción simulada y listado, y los tiempos quedan medidos.

Test command: pnpm --filter aurora-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La cifra de facturas al mes y el pico diario están acordados con IAG7 y escritos en esta tarea
- [ ] #2 El listado con ese volumen responde con filtros y paginación en un tiempo medido y aceptado
- [ ] #3 Las colas procesan el pico diario sin acumular retraso, con el OCR simulado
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
Volumen acordado con IAG7 (2026-10-20): unas 5000 facturas al mes, con un pico de 500 facturas al día.
<!-- SECTION:NOTES:END -->
