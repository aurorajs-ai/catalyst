---
id: T-130
title: Crear los contactos de sociedad con suscripción a avisos
status: In Progress
assignee: []
created_date: '2026-09-18 20:30'
updated_date: '2026-09-25 07:40'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-14
dependencies:
  - T-129
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F13) avisa por correo a los contactos de cada sociedad según el tipo de aviso al que se suscriben. partner-contact pertenece al proveedor, no a la sociedad, y no tiene suscripciones.
Evidencia: mapa de huecos del 2026-09-18; cliter/business-partner-portal/partner-contact.aurora.yaml cuelga de business-partner. PRD F13.
Hecho cuando: cada sociedad tiene N contactos y cada contacto declara a qué tipos de aviso se suscribe, dentro del catálogo cerrado del PRD.

Test command: pnpm --filter aurora-back test business-partner-portal/legal-entity-contact

Files to touch:
- cliter/business-partner-portal/legal-entity-contact.aurora.yaml
- cliter/business-partner-portal/legal-entity.aurora.yaml
- backend/src/@app/business-partner-portal/legal-entity-contact/
- backend/src/@api/business-partner-portal/legal-entity-contact/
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
- [ ] #1 El contacto tiene relación many-to-one con legal-entity, nombre, correo y flag de activo
- [ ] #2 Los tipos de aviso son los seis del PRD: duplicidad, bloqueada sin proveedor, en revisión, error de envío a SAP, retención liberada, configuración de sociedad incompleta
- [ ] #3 Una suscripción con un tipo de aviso fuera del catálogo se rechaza, con test que lo prueba
- [ ] #4 catalyst generate emite backend y frontend sin ficheros .origin pendientes, y pnpm db:check pasa
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
