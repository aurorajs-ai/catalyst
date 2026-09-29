---
id: T-126
title: Ampliar la línea de factura con sus impuestos leídos y atributos genéricos
status: In Progress
assignee: []
created_date: '2026-09-18 16:18'
updated_date: '2026-09-29 20:27'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-13
dependencies:
  - T-124
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: enhancement
ordinal: 4001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una línea de factura del PRD IAG7 lleva varios impuestos (IVA, retención, otros) y atributos propios de cada cliente. Hoy la línea solo tiene taxPercent y taxAmount planos.
Evidencia: cliter/business-partner-portal/purchase-invoice-position.aurora.yaml, 19 propiedades, sin relación con ningún catálogo. PRD sección 2, F5 y F6.
Decisión del propietario (2026-09-28, sesión de T-124): la factura es un documento histórico y debe guardar lo que dice el papel aunque el impuesto no case con el catálogo. Un pivote del canon m2m solo guarda dos IDs y no puede representar un impuesto leído sin casar, así que la línea lleva una tabla hija de impuestos con datos propios y una FK opcional al catálogo. El SAP de IAG7 deduce el indicador de impuesto con la sociedad y el porcentaje, por eso el porcentaje tiene que estar en la factura.
Hecho cuando: cada línea tiene sus impuestos leídos en una tabla hija (porcentaje, importe, texto impreso y FK opcional al catálogo de impuestos) y ofrece un campo de atributos genéricos que el núcleo no interpreta.

Test command: pnpm --filter aurora-back test business-partner-portal/purchase-invoice-position

Files to touch:
- cliter/business-partner-portal/purchase-invoice-position.aurora.yaml
- cliter/business-partner-portal/purchase-invoice-position-tax.aurora.yaml
- backend/src/@app/business-partner-portal/purchase-invoice-position/
- backend/src/@api/business-partner-portal/purchase-invoice-position/
- backend/src/@app/business-partner-portal/purchase-invoice-position-tax/
- backend/src/@api/business-partner-portal/purchase-invoice-position-tax/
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
- [ ] #1 La línea tiene una tabla hija de impuestos (no un pivote del canon m2m) con percentage, amount, label (texto que imprime la factura) y taxId: many-to-one a business-partner-portal/tax que puede quedar vacío cuando el impuesto leído no casa con el catálogo
- [x] #2 Se decide con el propietario el destino de taxPercent y taxAmount antes de regenerar
- [ ] #3 Los ficheros .origin de la regeneración están conciliados, la migración está generada y pnpm db:check pasa
- [ ] #4 La línea tiene la propiedad meta (jsonb, nullable) como plan de reserva de los campos no estándar; ningún código la lee ni la escribe, y ningún campo del núcleo nombra el localizador
- [ ] #5 Un suplido se representa como un impuesto de la línea de categoría PASS_THROUGH, sin un flag aparte en la línea: su importe queda fuera de la base imponible y suma al total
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
2026-09-28: T-124 adopta el modelo de impuestos de FacturaDirecta (grupo en el maestro tax-group, categoría funcional, un solo ámbito compras o ventas, código de SAP en externalId) y renombra operation-type a fiscal-position. El suplido es la categoría PASS_THROUGH del catálogo, por eso el antiguo criterio «una línea puede marcarse como suplido» se reescribe.

2026-09-29: el propietario decide quitar taxPercent y taxAmount de la línea. La tabla hija de impuestos es la única fuente: guarda label, percentage y amount tal cual los lee la factura, y taxId (FK a fiscal/tax) queda vacío si el impuesto no casa, igual que paymentMethodLabel/paymentMethodId en la cabecera. El catálogo vive en fiscal/tax desde T-124, no en business-partner-portal/tax.
<!-- SECTION:NOTES:END -->
