---
id: T-266
title: >-
  Pulir la pantalla de edición de documentos de proveedor para los campos que
  gestiona el sistema
status: To Do
assignee: []
created_date: '2026-10-13 12:49'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-16
dependencies:
  - T-265
references:
  - T-265
priority: low
type: enhancement
ordinal: 136001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el formulario de edición del back office expone campos que solo gestiona el sistema. Un operador puede enlazar una factura a mano con purchaseInvoiceHeaderId y el documento no pasa a LINKED: sigue en la bandeja, editable y borrable (incumple BR-BPP-SUPPLIER-DOCUMENT-018). El borrado se bloquea por status === LINKED y no por tener factura, así que ese documento se puede borrar y la factura pierde su documento origen. La columna linkedAt de la bandeja queda siempre vacía tras T-265.

Evidencia: revisión /code-review medium de T-265 (hallazgos 2, 3, 6 y 7). supplier-document-form.component.ts:425 (purchaseInvoiceHeaderId) y :490 (linkedAt); business-partner-portal-delete-supplier-document-by-id.handler.ts:47; supplier-document.columns.ts:334. Sin incidente real todavía.

Hecho cuando: ningún camino manual deja un documento con factura fuera de LINKED, y la pantalla no ofrece campos ni columnas que solo gestiona el sistema.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/supplier-document/

Files to touch:
- backend/src/@app/business-partner-portal/supplier-document/application/update/business-partner-portal-update-supplier-document-by-id.handler.ts
- backend/src/@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.handler.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-form.component.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/supplier-document.columns.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Enlazar a mano una factura (purchaseInvoiceHeaderId) desde el back office no deja el documento fuera de LINKED: o el formulario no lo permite, o el enlace lo mueve a LINKED con linkedAt, según decida el responsable
- [ ] #2 Un documento con factura no se puede borrar, sea cual sea su estado
- [ ] #3 El formulario de edición no ofrece como editables linkedAt ni purchaseInvoiceHeaderId
- [ ] #4 La bandeja no muestra la columna linkedAt
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
