---
id: T-243
title: Exigir la sociedad al subir una factura desde el portal del proveedor
status: Done
assignee: []
created_date: '2026-10-06 09:42'
updated_date: '2026-10-20 15:51'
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
- [x] #1 Un proveedor asignado a una sola sociedad sube un documento sin indicarla y el servidor guarda esa sociedad en legalEntityId
- [x] #2 Un proveedor asignado a varias sociedades que no indica la sociedad recibe un error y no se guarda ningún documento
- [x] #3 Una sociedad indicada que no está asignada al proveedor en business-partner-legal-entity se rechaza
- [x] #4 Un proveedor sin ninguna sociedad asignada no puede subir documentos
- [x] #5 La subida del portal acepta legalEntityId opcional en GraphQL
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios (handler = business-partner-portal-upload-files-supplier-document-tenant.handler.ts, spec en el mismo directorio, describe 'legal entity of the upload'):
- #1 handler.ts:149-150 y :185; test 'stores the only legal entity of the supplier when none is indicated'.
- #2 handler.ts:151-155, antes de uploadFiles (:175) y receptionService.main (:180); test 'rejects and stores nothing when the supplier has several legal entities and none is indicated'.
- #3 handler.ts:142-147; test 'rejects and stores nothing when the indicated legal entity is not assigned to the supplier'.
- #4 handler.ts:134-138 (ForbiddenException); test 'rejects and stores nothing when the supplier has no legal entity assigned'.
- #5 business-partner-portal-supplier-document.graphql (legalEntityId: ID en el input del tenant), @api/graphql.ts y frontend/src/app/aurora.types.ts regenerados.
Verificación: pnpm --filter aurora-back test business-partner-portal/supplier-document = 23 ficheros, 238 tests en verde; Prettier y hr:lint-barrels limpios en el diff; br:validate 0 avisos; /security-review sin hallazgos; judgment-day con dos jueces (5/5 criterios presentes) y re-juicio aprobado.

PR: https://github.com/avvale/aurora-catalyst/pull/494

## Registro de ejecución

- **Modo:** supervisada — el propietario la trabajó en sesión con /task T-243
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: corrección de triaje, otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #494
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 15:31
---
Criterio 5 acotado a GraphQL (decisión del propietario, 2026-10-20). La subida del portal es solo GraphQL por diseño: el controlador REST responde NotImplementedException porque el fichero llega como escalar Upload de graphql-upload y no se añade Multer para no tener dos mecanismos de subida.
---

created: 2026-10-20 15:51
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
