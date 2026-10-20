---
id: T-243
title: Exigir la sociedad al subir una factura desde el portal del proveedor
status: In Progress
assignee: []
created_date: '2026-10-06 09:42'
updated_date: '2026-10-20 15:31'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-16
dependencies: []
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 114001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la subida del portal crea el documento con legalEntityId null, y la sociedad solo sale del CIF del cliente que lee el OCR. Si el OCR no lo lee o no coincide, la factura queda sin sociedad y sin destinatarios de avisos.
Evidencia: business-partner-portal-upload-files-supplier-document-tenant.handler.ts:131-151 fija tenantId, businessPartnerId y PORTAL, pero no legalEntityId; CONTEXT.md:231-233. Decisión del propietario del 2026-10-06 en la sesión de T-142.
Hecho cuando: toda subida del portal guarda una sociedad del proveedor: la única que tiene, o la que elige si tiene varias.

Test command: pnpm --filter aurora-back test business-partner-portal/supplier-document

Files to touch:
- backend/src/@app/business-partner-portal/supplier-document/application/upload-files/
- backend/src/@api/business-partner-portal/supplier-document/
- backend/src/@api/graphql.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un proveedor asignado a una sola sociedad sube un documento sin indicarla y el servidor guarda esa sociedad en legalEntityId
- [ ] #2 Un proveedor asignado a varias sociedades que no indica la sociedad recibe un error y no se guarda ningún documento
- [ ] #3 Una sociedad indicada que no está asignada al proveedor en business-partner-legal-entity se rechaza
- [ ] #4 Un proveedor sin ninguna sociedad asignada no puede subir documentos
- [ ] #5 La subida del portal acepta legalEntityId opcional en GraphQL
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 15:31
---
Criterio 5 acotado a GraphQL (decisión del propietario, 2026-10-20). La subida del portal es solo GraphQL por diseño: el controlador REST responde NotImplementedException porque el fichero llega como escalar Upload de graphql-upload y no se añade Multer para no tener dos mecanismos de subida.
---
<!-- COMMENTS:END -->
