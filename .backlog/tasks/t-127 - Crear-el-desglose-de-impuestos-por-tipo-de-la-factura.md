---
id: T-127
title: Crear el desglose de impuestos por tipo de la factura
status: To Do
assignee: []
created_date: '2026-09-18 16:18'
updated_date: '2026-09-18 16:18'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-13
dependencies:
  - T-124
  - T-125
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 5001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F6 y F10) muestra y envía a SAP una tabla de impuestos por tipo, con base imponible y cuota. La cabecera solo guarda un total de impuestos.
Evidencia: mapa de huecos del 2026-09-18, ningún módulo modela el desglose; purchase-invoice-header solo tiene taxAmount.
Hecho cuando: existe un módulo hijo de la cabecera con una fila por impuesto, su base y su cuota.

Test command: pnpm --filter aurora-back test -- business-partner-portal/purchase-invoice-tax-breakdown

Files to touch:
- cliter/business-partner-portal/purchase-invoice-tax-breakdown.aurora.yaml
- cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
- backend/src/@app/business-partner-portal/purchase-invoice-tax-breakdown/
- backend/src/@api/business-partner-portal/purchase-invoice-tax-breakdown/
- backend/src/@app/business-partner-portal/business-partner-portal.relations.ts
- backend/src/@app/business-partner-portal/business-partner-portal.seed.ts
- backend/src/@app/business-partner-portal/index.ts
- backend/src/@api/business-partner-portal/business-partner-portal.module.ts
- backend/src/@api/business-partner-portal/business-partner-portal.seeder.ts
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El módulo tiene relación many-to-one con la cabecera y con el catálogo de impuestos, más base imponible y cuota
- [ ] #2 La cabecera declara la relación one-to-many hacia el desglose
- [ ] #3 catalyst generate emite backend y frontend sin ficheros .origin pendientes, y pnpm db:check pasa
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
