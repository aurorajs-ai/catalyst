---
id: T-126
title: 'Ampliar la línea de factura con impuestos n:m y atributos genéricos'
status: To Do
assignee: []
created_date: '2026-09-18 16:18'
updated_date: '2026-09-18 21:55'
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
Hecho cuando: la línea se relaciona n:m con el catálogo de impuestos y ofrece un campo de atributos genéricos que el núcleo no interpreta.

Test command: pnpm --filter aurora-back test -- business-partner-portal/purchase-invoice-position

Files to touch:
- cliter/business-partner-portal/purchase-invoice-position.aurora.yaml
- backend/src/@app/business-partner-portal/purchase-invoice-position/
- backend/src/@api/business-partner-portal/purchase-invoice-position/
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
- [ ] #1 La relación n:m entre línea e impuesto sigue el canon m2m con pivote y valida con ajv
- [ ] #2 Se decide con el propietario el destino de taxPercent y taxAmount antes de regenerar
- [ ] #3 Los ficheros .origin de la regeneración están conciliados, la migración está generada y pnpm db:check pasa
- [ ] #4 La línea tiene la propiedad meta (jsonb, nullable) como plan de reserva de los campos no estándar; ningún código la lee ni la escribe, y ningún campo del núcleo nombra el localizador
- [ ] #5 Una línea puede marcarse como suplido: su importe queda fuera de la base imponible y suma al total
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
