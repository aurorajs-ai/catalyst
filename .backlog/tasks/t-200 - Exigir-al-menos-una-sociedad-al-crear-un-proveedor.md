---
id: T-200
title: Exigir al menos una sociedad al crear un proveedor
status: In Progress
assignee: []
created_date: '2026-09-25 11:45'
updated_date: '2026-09-25 11:46'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-14
dependencies: []
priority: medium
type: bug
ordinal: 75001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al crear un business-partner en el portal de proveedores no se pueden elegir sus sociedades; el campo legalEntities usa el widget grid-select-multiple-elements, que solo aparece en modo edición, y además es nullable.

Evidencia: cliter/business-partner-portal/business-partner.aurora.yaml:133 (widget grid-select-multiple-elements, nullable: true).

Hecho cuando: el formulario de alta y de edición muestra un selector múltiple de sociedades obligatorio y el backend rechaza un alta sin sociedades.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/business-partner-portal/business-partner/**/*.spec.ts --watch=false

Files to touch:
- cliter/business-partner-portal/business-partner.aurora.yaml
- cliter/business-partner-portal/business-partner.aurora.lock
- backend/src/@app/business-partner-portal/business-partner/
- backend/src/@api/business-partner-portal/business-partner/
- frontend/src/app/domains/admin/apps/business-partner-portal/business-partner/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El formulario de alta de un proveedor muestra un selector múltiple de sociedades
- [ ] #2 El formulario no permite guardar un proveedor sin al menos una sociedad
- [ ] #3 El backend rechaza la creación de un proveedor sin legalEntityIds
- [ ] #4 Las sociedades elegidas al crear quedan guardadas en la tabla pivote business_partner_portal_business_partner_legal_entity
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
