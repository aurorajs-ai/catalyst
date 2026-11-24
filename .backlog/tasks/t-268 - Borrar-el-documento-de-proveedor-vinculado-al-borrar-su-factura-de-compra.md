---
id: T-268
title: Borrar el documento de proveedor vinculado al borrar su factura de compra
status: Done
assignee: []
created_date: '2026-10-13 19:51'
updated_date: '2026-10-13 20:37'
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
- blueprint/business-partner-portal/business-rules/purchase-invoice-header.md
- blueprint/business-partner-portal/business-rules/supplier-document.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Borrar una factura por la API borra también su documento de proveedor vinculado, en la misma transacción que la factura
- [x] #2 La acción DELETE del motor de reglas borra también el documento vinculado
- [x] #3 El fichero del documento se borra del almacenamiento, en su lado privado, solo cuando el borrado ya está confirmado: si la transacción se deshace, el documento y su fichero siguen existiendo
- [x] #4 Si falla el borrado del fichero, la factura y el documento quedan borrados y el fallo se registra en el log (BR-BPP-SUPPLIER-DOCUMENT-019)
- [x] #5 Una factura sin documento vinculado se borra igual que hoy
- [x] #6 Las reglas de negocio de purchase-invoice-header y supplier-document recogen el borrado en cascada con sus casos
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
Alcance ampliado en sesión (mismo agregado, ningún criterio cambia): purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts y ...-rules-evaluation.service.ts. Motivo: el criterio 3 exige borrar el fichero tras el commit, y en el motor de reglas eso solo se puede hacer como FORWARD_PDF: la acción devuelve un output dentro de la transacción y el servicio de evaluación ejecuta el efecto externo después del commit (catalyst-automation, «Constraint for new actions»).

Evidencia de los criterios (rutas bajo backend/src/@app/business-partner-portal/):
- #1 purchase-invoice-header/application/delete/...handler.ts: db.transaction con el tx en repositoryOptions; ...service.ts busca el documento por purchaseInvoiceHeaderId y borra su fila y la de la factura con el mismo handlerMeta. Test: 'deletes the rows inside one transaction and the file only after the commit'.
- #2 purchase-invoice-header/shared/services/...rules-engine.registration.ts: la acción DELETE llama al mismo servicio con las opciones del motor y devuelve deletedSupplierDocument.
- #3 handler: deleteStoredFile tras resolver la transacción; ...rules-evaluation.service.ts: borra los ficheros tras el commit, solo de DELETE terminadas bien; deleteStoredFile pasa la visibility guardada (privada). Tests de rollback que fallan si el borrado entra en la transacción (probado con mutación).
- #4 supplier-document/application/delete/...service.ts deleteStoredFile: captura y logger.error sin relanzar.
- #5 ...service.ts: sin documento vinculado devuelve undefined y no toca el almacenamiento. Tests en service, handler y evaluation.
- #6 BR-BPP-PURCHASE-INVOICE-HEADER-021 y BR-BPP-SUPPLIER-DOCUMENT-020; br:validate sin errores ni avisos.
DoD: tests acotados 219/219; prueba de arranque app.e2e en verde; Prettier limpio; hr:lint-barrels: 3 avisos HR-BARRELS-004 (informativa) aceptados porque el barrel cierra un ciclo medido (fallo de DI al arrancar); PR #448.

## Registro de ejecución

- **Modo:** supervisada — tarea mode:supervised trabajada en sesión interactiva
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day, code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #448
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-13 20:37
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
