---
id: T-442
title: >-
  Guardar la cuota del impuesto de línea en la extracción y descartar las filas
  del desglose sin porcentaje ni cuota
status: To Do
assignee: []
created_date: '2026-11-23T11:12:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:business-partner-portal
milestone: m-21
dependencies: []
priority: high
type: bug
ordinal: 316001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la extracción guarda el impuesto de cada línea solo con el porcentaje, sin cuota; el envío a BTP la convierte en 0 y manda `totalAmount` igual a `netAmount`. Además, una fila del cuadro de IVA sin porcentaje ni cuota («Non Hotel Sup −626,80») entra en el desglose como «Impuesto sin identificar» y también viaja a BTP.

Evidencia: factura 2026/000030 (Barceló, nº 4000079792, id 3aee94e1-d0ac-4980-93e8-1f9331c7645e). Sus 17 filas de `purchase_invoice_position_tax` tienen `amount` NULL. El paso 1 (`business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts`, `taxes: [{ percentage }]`) y el paso 2 (`writeLineTax` del writer) escriben sin cuota; solo guardar la revisión la calcula. El PDF imprime «Non Hotel Sup -626.80 -626.80» en el cuadro de IVA y esa fila no suma al total (3.859,20 + 2.838,00 = 6.697,20). PDF local: ~/Desktop/IAG7/facturas/10 - A84523505 - FACTURA CON LINEAS CON IVA Y DESPUESTOS.pdf

Hecho cuando: una factura recién extraída lleva la cuota en cada impuesto de línea y su desglose solo contiene filas de impuesto reales.

Experimento T-351: sigue doc-14.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/shared/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/
- backend/src/@app/business-partner-portal/shared/extraction-step-two/
- cliter/business-partner-portal/business-rules/supplier-document.md
- cliter/business-rules-index.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El paso 1 y el paso 2 de la extracción guardan en cada impuesto de línea con porcentaje su cuota: positionTotal × porcentaje / 100, redondeada a céntimos (también cuando el paso 2 cambia el porcentaje)
- [ ] #2 Una fila del cuadro de impuestos que el OCR lee sin porcentaje y sin cuota no se guarda en el desglose ni en extractedData.taxBreakdowns; ocrData la conserva
- [ ] #3 Reextraer la factura 4000079792 de Barceló da 17 impuestos de línea con cuota y un desglose de dos filas (10 % y 21 %), y su envío a BTP lleva en cada línea totalAmount = netAmount + cuota
- [ ] #4 Regla de negocio nueva que sustituye a BR-BPP-SUPPLIER-DOCUMENT-015 con los dos comportamientos, citada con @rule en el código que los implementa
- [ ] #5 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #6 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
