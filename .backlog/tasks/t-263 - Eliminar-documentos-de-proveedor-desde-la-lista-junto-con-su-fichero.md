---
id: T-263
title: Eliminar documentos de proveedor desde la lista junto con su fichero
status: In Progress
assignee: []
created_date: '2026-10-12 21:21'
updated_date: '2026-10-13 17:07'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-18
dependencies: []
references:
  - T-259
priority: medium
type: feature
ordinal: 133001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la lista de documentos de proveedor permite rechazar, pero no eliminar. El borrado existe en la API, pero la celda de acciones personalizada nunca lo ofreció. Además, el borrado actual hace un DELETE de la fila y deja el fichero huérfano en el almacenamiento.
Evidencia: supplier-document-list-actions-cell.component.ts solo muestra Editar, Validar, Rechazar y Recuperar (su historial no tiene rastro de onDelete); business-partner-portal-delete-supplier-document-by-id.service.ts no llama a STORAGE_ACCOUNT_FILE_MANAGER. Detectado al probar T-259 (2026-10-12).
Hecho cuando: un usuario con permiso de borrado elimina un documento desde la lista, con confirmación, y su fichero desaparece del almacenamiento.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/supplier-document/application/delete/

Files to touch:
- backend/src/@app/business-partner-portal/supplier-document/application/delete/
- frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-list-actions-cell.component.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-list.component.ts
- frontend/public/i18n/business-partner-portal/en.json
- frontend/public/i18n/business-partner-portal/es.json
- cliter/business-partner-portal/business-rules/supplier-document.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La lista muestra la acción Eliminar solo a quien tiene el permiso businessPartnerPortal.supplierDocument.delete
- [ ] #2 Eliminar pide confirmación antes de borrar y refresca la lista al terminar
- [ ] #3 El borrado elimina la fila y después el fichero del almacenamiento, en su lado privado (BR-BPP-SUPPLIER-DOCUMENT-004)
- [ ] #4 Si falla el borrado del fichero, el documento queda borrado y el fallo se registra en el log
- [ ] #5 Un documento sin fichero se elimina sin intentar borrar nada en el almacenamiento
- [ ] #6 Una regla de negocio del catálogo de supplier-document recoge el borrado con sus casos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
