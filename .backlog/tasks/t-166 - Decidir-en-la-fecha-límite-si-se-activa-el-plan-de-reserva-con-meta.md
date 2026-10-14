---
id: T-166
title: Decidir en la fecha límite si se activa el plan de reserva con meta
status: In Progress
assignee: []
created_date: '2026-09-18 21:12'
updated_date: '2026-10-14 07:12'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-23
dependencies:
  - T-125
  - T-126
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: chore
ordinal: 44001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: terminar los campos personalizados está en el camino crítico de IAG7. El propietario fijó el 2026-09-18 el plan de reserva: si no se llega a tiempo, el localizador y el código de reparto se guardan en la propiedad meta de cabecera y línea, que ya existe sin uso.
Evidencia: decisión del propietario del 2026-09-18; meta no es filtrable por el DSL de consultas ni tiene widget generado.
Hecho cuando: en la fecha límite el propietario decide, y si activa la reserva, las tareas afectadas tienen sus criterios cambiados.

Test command: pnpm --filter aurora-back test business-partner-portal
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La fecha límite está acordada con el propietario y escrita en esta tarea
- [ ] #2 En esa fecha el propietario decide con el estado real de la tarea de la capacidad
- [ ] #3 Si se activa la reserva: el manejador de IAG7 escribe en meta, la pantalla de edición edita sus claves, el motor de reglas las lee, y cada tarea afectada tiene sus criterios actualizados
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
