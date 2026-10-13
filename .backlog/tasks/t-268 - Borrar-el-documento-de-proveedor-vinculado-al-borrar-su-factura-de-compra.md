---
id: T-268
title: Borrar el documento de proveedor vinculado al borrar su factura de compra
status: In Progress
assignee: []
created_date: '2026-10-13 19:51'
updated_date: '2026-10-13 19:56'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-18
dependencies: []
references:
  - T-263
priority: medium
type: bug
ordinal: 138001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: borrar una factura de compra solo borra su fila. Su documento de proveedor queda en LINKED, apuntando a una factura que ya no existe: no sale en la bandeja (BR-BPP-SUPPLIER-DOCUMENT-017), el handler de borrado rechaza un LINKED y su fichero sigue en el almacenamiento.
Evidencia: business-partner-portal-delete-purchase-invoice-header-by-id.service.ts:21 solo llama a repository.deleteById; purchase_invoice_header_id no tiene clave foránea; el evento purchaseInvoiceHeader.deleted no tiene listener. La acción DELETE del motor de reglas pasa por el mismo servicio (rules-engine.registration.ts:255), con la transacción del motor en repositoryOptions. Detectado al cerrar T-263 (2026-10-13).
Decisión del usuario: el documento se borra con su factura, porque la factura es su dueña desde el vínculo (BR-BPP-SUPPLIER-DOCUMENT-017).
Hecho cuando: borrar una factura, por la API o por el motor de reglas, borra también su documento vinculado y el fichero de ese documento.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/application/delete/

Files to touch:
- backend/src/@app/business-partner-portal/purchase-invoice-header/application/delete/
- backend/src/@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.service.ts
- cliter/business-partner-portal/business-rules/purchase-invoice-header.md
- cliter/business-partner-portal/business-rules/supplier-document.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Borrar una factura por la API borra también su documento de proveedor vinculado, en la misma transacción que la factura
- [ ] #2 La acción DELETE del motor de reglas borra también el documento vinculado
- [ ] #3 El fichero del documento se borra del almacenamiento, en su lado privado, solo cuando el borrado ya está confirmado: si la transacción se deshace, el documento y su fichero siguen existiendo
- [ ] #4 Si falla el borrado del fichero, la factura y el documento quedan borrados y el fallo se registra en el log (BR-BPP-SUPPLIER-DOCUMENT-019)
- [ ] #5 Una factura sin documento vinculado se borra igual que hoy
- [ ] #6 Las reglas de negocio de purchase-invoice-header y supplier-document recogen el borrado en cascada con sus casos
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
Alcance ampliado en sesión (mismo agregado, ningún criterio cambia): purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts y ...-rules-evaluation.service.ts. Motivo: el criterio 3 exige borrar el fichero tras el commit, y en el motor de reglas eso solo se puede hacer como FORWARD_PDF: la acción devuelve un output dentro de la transacción y el servicio de evaluación ejecuta el efecto externo después del commit (catalyst-automation, «Constraint for new actions»).
<!-- SECTION:NOTES:END -->
