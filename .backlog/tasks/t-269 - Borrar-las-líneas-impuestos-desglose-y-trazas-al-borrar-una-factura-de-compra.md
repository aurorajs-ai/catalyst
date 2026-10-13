---
id: T-269
title: >-
  Borrar las líneas, impuestos, desglose y trazas al borrar una factura de
  compra
status: In Progress
assignee: []
created_date: '2026-10-13 21:41'
updated_date: '2026-10-13 21:51'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-18
dependencies: []
references:
  - T-268
priority: medium
type: bug
ordinal: 139001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Al borrar una factura de compra (API o acción DELETE del motor de reglas) se borran la cabecera, sus campos personalizados (FK ON DELETE CASCADE) y el documento de proveedor vinculado (T-268). Las tablas hijas quedan huérfanas en la base de datos:

- purchase-invoice-position (líneas): purchase_invoice_header_id sin FK (avoidConstraint: true en el YAML).
- purchase-invoice-position-tax (impuestos de cada línea): cuelga de la línea, sin FK.
- purchase-invoice-tax-breakdown (desglose de impuestos): sin FK.
- purchase-invoice-trace (trazas): sin FK.

Nada escucha businessPartnerPortal.purchaseInvoiceHeader.deleted y el servicio de borrado no toca estas tablas. Decisión del usuario: al borrar la factura se borra todo lo relacionado.

Los borrados de las hijas ocurren dentro de la misma transacción que el borrado de la cabecera (el handler de la API y la transacción del motor de reglas ya existen desde T-268).

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/

Files to touch:
- backend/src/@app/business-partner-portal/purchase-invoice-header/application/delete/
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts
- cliter/business-partner-portal/business-rules/purchase-invoice-header.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Borrar una factura por la API borra sus líneas, los impuestos de esas líneas, su desglose de impuestos y sus trazas
- [ ] #2 La acción DELETE del motor de reglas borra las mismas tablas hijas que la API
- [ ] #3 Los borrados de las hijas y de la cabecera ocurren en una sola transacción: si uno falla, no se borra nada
- [ ] #4 Las líneas, el desglose y las trazas de otras facturas no se tocan
- [ ] #5 Una regla de negocio nueva en purchase-invoice-header.md recoge el borrado en cascada y el código la cita con @rule
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
