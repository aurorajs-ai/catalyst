---
id: T-128
title: Adaptar supplier-document como documento recibido en bruto
status: In Progress
assignee: []
created_date: '2026-09-18 16:18'
updated_date: '2026-09-22 08:55'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-13
dependencies:
  - T-129
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: enhancement
ordinal: 6001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: supplier-document es el documento en bruto del PRD IAG7, extraído del buzón o subido a mano, pero exige tenant y proveedor, que un PDF llegado por correo no tiene hasta su identificación. Tampoco registra el canal ni la sociedad receptora.
Evidencia: cliter/business-partner-portal/supplier-document.aurora.yaml, tenantId y businessPartnerId con nullable false; decisión del propietario del 2026-09-18 de reutilizarlo.
Hecho cuando: el documento admite entrada sin proveedor ni tenant, guarda canal y sociedad, y ocrData conserva la extracción original sin cambios posteriores.

Test command: pnpm --filter aurora-back test -- business-partner-portal/supplier-document

Files to touch:
- cliter/business-partner-portal/supplier-document.aurora.yaml
- cliter/business-partner-portal/business-rules/supplier-document.md
- cliter/business-partner-portal/CONTEXT.md
- backend/src/@app/business-partner-portal/supplier-document/
- backend/src/@api/business-partner-portal/supplier-document/
- backend/test/acceptance/business-partner-portal/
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
- [ ] #1 tenantId y businessPartnerId admiten null y un documento sin ellos se crea por el endpoint estándar
- [ ] #2 El documento tiene canal de entrada (correo, manual, portal) y relación many-to-one con legal-entity
- [ ] #3 Una segunda escritura de ocrData sobre un documento que ya lo tiene se rechaza, con test que falla si se quita la guarda
- [ ] #4 Los dos handlers upload-files llevan ApplySchema con BusinessPartnerPortalSupplierDocumentFieldSchema
- [ ] #5 /security-review ejecutado en contexto fresco y sus hallazgos confirmados corregidos
- [ ] #6 CONTEXT.md y las reglas BR-BPP-SUPPLIER-DOCUMENT describen el documento como documento recibido en bruto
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
El criterio sobre los endpoints -tenant pasó a T-175 como criterio 5 el 2026-09-21, por decisión del propietario: las lecturas -tenant son andamios que devuelven siempre una lista vacía, y un e2e sobre ellas no prueba nada. Los criterios restantes se renumeran.

Parada el 2026-09-21 en espera de T-129. El módulo legal-entity nunca se generó y la relación legalEntityId no compila sin él. Trabajo guardado en la rama task/T-128, commit temporal 657a4deb1: YAML editado, backend regenerado y 67 origin conciliados. Falta la guarda de ocrData, ApplySchema en upload-files, la migración, los tests, el frontend y la documentación. Al retomar, rebasar sobre main con T-129 fusionada y regenerar supplier-document.
<!-- SECTION:NOTES:END -->
