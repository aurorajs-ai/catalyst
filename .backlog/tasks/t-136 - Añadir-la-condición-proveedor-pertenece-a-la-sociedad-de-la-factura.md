---
id: T-136
title: Añadir la condición proveedor pertenece a la sociedad de la factura
status: To Do
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-09-18 20:32'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-17
dependencies:
  - T-134
  - T-131
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 14001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la regla genérica de validación proveedor-sociedad del PRD IAG7 necesita una condición que el motor no trae: si el proveedor está asignado a la sociedad receptora.
Evidencia: PRD IAG7 F8 y sección 5.2, pieza de 4 h.
Hecho cuando: la condición está inscrita por el portal y una factura de un proveedor no asignado a su sociedad la cumple o no según la relación proveedor-sociedad.

Test command: pnpm --filter aurora-back test -- business-partner-portal/shared

Files to touch:
- backend/src/@app/business-partner-portal/shared/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La condición lee la relación proveedor-sociedad y tiene test con proveedor asignado y sin asignar
- [ ] #2 Una factura sin proveedor o sin sociedad identificados no cumple la condición y no produce error
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
