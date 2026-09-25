---
id: T-131
title: Crear la relación proveedor-sociedad del portal
status: In Progress
assignee: []
created_date: '2026-09-18 20:30'
updated_date: '2026-09-25 07:39'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-14
dependencies:
  - T-129
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 9001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F7, F8, F13) necesita saber qué proveedores están asignados a cada sociedad: lo usa la regla proveedor pertenece a la sociedad y el selector de proveedor de la pantalla de edición. No existe esa relación.
Evidencia: mapa de huecos del 2026-09-18, ningún pivote entre business-partner y legal-entity. PRD F11 y F13.
Hecho cuando: business-partner y legal-entity se relacionan n:m con pivote generada y la ficha de cada uno muestra la asignación.

Test command: pnpm --filter aurora-back test business-partner-portal/business-partner

Files to touch:
- cliter/business-partner-portal/business-partner.aurora.yaml
- cliter/business-partner-portal/legal-entity.aurora.yaml
- backend/src/@app/business-partner-portal/business-partner/
- backend/src/@app/business-partner-portal/legal-entity/
- backend/src/@api/business-partner-portal/business-partner/
- backend/src/@api/business-partner-portal/legal-entity/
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
- [ ] #1 La relación n:m sigue el canon m2m con pivote y valida con ajv
- [ ] #2 La regeneración de business-partner conserva el servicio de provisión IAM y sus dos tests e2e pasan
- [ ] #3 Los ficheros .origin están conciliados, la migración está generada y pnpm db:check pasa
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
