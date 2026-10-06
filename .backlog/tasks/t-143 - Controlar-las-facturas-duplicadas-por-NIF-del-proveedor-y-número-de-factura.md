---
id: T-143
title: Controlar las facturas duplicadas por NIF del proveedor y número de factura
status: In Progress
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-10-06 20:06'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-16
dependencies:
  - T-142
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 21001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F7) detecta una factura ya recibida por NIF del proveedor más número de factura, la marca como duplicada, avisa y permite forzar su continuación.
Evidencia: PRD IAG7 F7 y estado Duplicada de la sección 3.
Hecho cuando: la segunda factura con el mismo NIF y número queda en Duplicada, se avisa a los contactos suscritos y un usuario con permiso puede forzarla.

Test command: pnpm --filter aurora-back test business-partner-portal/shared

Files to touch:
- backend/src/@app/business-partner-portal/shared/
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@api/business-partner-portal/purchase-invoice-header/
- cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La comprobación decide con un count sobre NIF y número, no con una lectura paginable
- [ ] #2 El número de factura se compara normalizado, con test de mayúsculas y espacios
- [ ] #3 La duplicada emite el aviso duplicidad
- [ ] #4 Forzar es una additionalApi declarada en el YAML, con permiso propio, y devuelve la factura al flujo
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
