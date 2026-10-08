---
id: T-171
title: Generar y conectar el módulo de direcciones del proveedor
status: In Progress
assignee: []
created_date: '2026-09-18 21:35'
updated_date: '2026-10-08 14:47'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-14
dependencies:
  - T-131
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 49001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la pantalla de edición de factura del PRD IAG7 (F10) muestra los datos de facturación del proveedor, y el envío a SAP los necesita a la vista para comprobarlos. partner-address tiene YAML pero no está generado ni conectado.
Evidencia: cliter/business-partner-portal/CONTEXT.md declara partner-address pendiente del contexto common, que ya existe; backend/src/@app/business-partner-portal/ no tiene carpeta partner-address.
Hecho cuando: el módulo está generado, conectado al proveedor y editable desde la ficha del proveedor, como cualquier dato del maestro.

Test command: pnpm --filter aurora-back test business-partner-portal/partner-address

Files to touch:
- cliter/business-partner-portal/partner-address.aurora.yaml
- cliter/business-partner-portal/business-partner.aurora.yaml
- cliter/business-partner-portal/CONTEXT.md
- backend/src/@app/business-partner-portal/partner-address/
- backend/src/@api/business-partner-portal/partner-address/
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
- [ ] #1 El YAML se revisa con la skill catalyst-schema antes de generar y sus relaciones con common resuelven
- [ ] #2 Las direcciones se crean y se editan desde la ficha del proveedor
- [ ] #3 La regeneración de business-partner conserva el servicio de provisión IAM y sus dos tests e2e pasan
- [ ] #4 CONTEXT.md deja de declarar partner-address como pendiente, la migración está generada y pnpm db:check pasa
- [ ] #5 La dirección de facturación es la de type BILLING, que el YAML ya declara; no se añade ningún campo nuevo para ello
- [ ] #6 partner-address gana externalId (nullable, indexado) para guardar el identificador de la dirección en SAP; una dirección creada a mano lo lleva vacío
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
