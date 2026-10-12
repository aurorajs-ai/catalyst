---
id: T-264
title: Deducir en la extracción el porcentaje del impuesto cuando el OCR no lo lee
status: In Progress
assignee: []
created_date: '2026-10-12 21:39'
updated_date: '2026-10-12 22:02'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-18
dependencies:
  - T-259
references:
  - T-259
priority: medium
type: feature
ordinal: 134001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: Azure a veces devuelve en TaxDetails solo la cuota, sin porcentaje ni base, aunque el PDF los imprime. La factura llega con una fila «Impuesto sin identificar», sin impuestos en las líneas y con el aviso «El total calculado no coincide con el total leído». Al asignar el impuesto a mano, la cuota se calcula sobre un estado parcial.
Evidencia: factura 2026/000001 (NOVOTEL, revisión de T-259 del 2026-10-12): TaxDetails = [{ Amount: 23.73 }] sin Rate ni NetAmount; el PDF imprime «IVA 10% · Base Imp/Net Amt: 237.27EUR · Iva/Vat: 23.73 EUR»; subtotal 237,27 + cuota 23,73 = total 261,00.
Hecho cuando: con una sola fila de desglose sin porcentaje ni base, cuyas cifras leídas cuadran y cuyo porcentaje deducido casa con un único impuesto de compras del catálogo, la extracción completa la fila y los impuestos de las líneas y deja una traza; en cualquier otro caso no deduce nada.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/shared/purchase-invoice-extraction/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/
- cliter/business-partner-portal/purchase-invoice-trace.aurora.yaml
- cliter/business-partner-portal/business-rules/supplier-document.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Solo se deduce si el desglose leído tiene exactamente una fila y esa fila no trae porcentaje ni base
- [ ] #2 Solo se deduce si subtotal + cuota leídos cuadran con el total leído dentro de la tolerancia de la sociedad (o un céntimo sin sociedad)
- [ ] #3 Un impuesto de compras del catálogo (puerto BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER) casa si subtotal × porcentaje / 100, redondeado al céntimo, queda dentro de la tolerancia de la cuota leída, sin retenciones y con la selección territorial de la validación de impuestos; solo se deduce si casa exactamente uno, y el porcentaje deducido es el del catálogo (cambiado en la revisión: cuota / subtotal a 2 decimales no casaba en tickets de menos de 100 €)
- [ ] #4 Al deducir, la fila del desglose recibe base = subtotal leído y el porcentaje deducido; la cuota leída no cambia
- [ ] #5 Al deducir, si las líneas venían con el impuesto incluido (vía 2 de BR-BPP-SUPPLIER-DOCUMENT-015), cada línea sin porcentaje recibe un impuesto con el porcentaje deducido
- [ ] #6 Una deducción escribe en la misma transacción una traza nueva con el subtotal, la cuota, el total, la tolerancia y el porcentaje deducido
- [ ] #7 Los valores deducidos se escriben en las filas de la factura y en extractedData, como los importes convertidos de T-259; ocrData no cambia
- [ ] #8 Si falla cualquier condición no se deduce nada, no se escribe traza y la factura queda como hoy
- [ ] #9 La regla de negocio de la extracción recoge la deducción con sus casos, incluido el de una factura al 10 % y al 21 % leída en una sola fila (porcentaje 14,3 % sin impuesto en el catálogo: no se deduce)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
