---
id: T-265
title: >-
  Sacar de la bandeja de documentos de proveedor los documentos ya enlazados a
  una factura
status: In Progress
assignee: []
created_date: '2026-10-12 22:01'
updated_date: '2026-10-13 08:56'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-16
dependencies:
  - T-264
references:
  - T-264
priority: medium
type: enhancement
ordinal: 135001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la bandeja «Documentos de proveedor» del back office muestra también los documentos que ya tienen factura de compra. Debe ser la bandeja de documentos por procesar: una vez creada la factura, el control pasa a la pantalla de facturas de compra.

Evidencia: el enlace documento→factura (`business-partner-portal-purchase-invoice-create-from-extraction.service.ts:141`) deja el documento en `PROCESSED` (`classify()` del worker de extracción). El estado `LINKED` y `linkedAt` están declarados en `supplier-document.aurora.yaml` pero ningún código los escribe. La lista no aplica ningún filtro.

Hecho cuando: un documento con factura enlazada está en `LINKED` y no aparece en la bandeja del back office; `DISCARDED`, `REJECTED` y `ERROR` siguen visibles, y la lectura del proveedor no cambia.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/shared/purchase-invoice-extraction/ src/@app/business-partner-portal/supplier-document/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/
- backend/src/database/migrations/
- frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-list.component.ts
- cliter/business-partner-portal/business-rules/supplier-document.md
- cliter/business-rules-index.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cuando la extracción crea la factura, el documento pasa a LINKED y recibe linkedAt en la misma transacción que el enlace
- [ ] #2 La bandeja del back office excluye los documentos LINKED mediante el constraint de usePaginatedDataTable; DISCARDED, REJECTED y ERROR siguen visibles
- [ ] #3 La lectura del proveedor (supplier-document/tenant/paginate) sigue devolviendo todos sus documentos, también los LINKED
- [ ] #4 Una migración --custom pasa a LINKED (con linkedAt) los documentos existentes que ya tienen purchaseInvoiceHeaderId
- [ ] #5 El catálogo de reglas refleja el nuevo estado final: BR-BPP-SUPPLIER-DOCUMENT-015 deja de afirmar PROCESSED para un documento con factura, y el código cita la regla vigente con @rule
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
