---
id: T-259
title: Conciliar en la extracción los importes de línea con impuestos incluidos
status: In Progress
assignee: []
created_date: '2026-10-12 08:59'
updated_date: '2026-10-12 19:03'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-18
dependencies:
  - T-154
references:
  - T-154
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 129001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: hay facturas que imprimen los importes de línea con el impuesto incluido y el desglose de base e impuesto al pie. La extracción guarda esos importes brutos como netos, así que la suma de las líneas no cuadra con el subtotal leído y la revisión parte de cifras falsas.
Evidencia: factura 2026/000001 (NOVOTEL, 2026-10-12, revisión de T-154): las líneas suman 261,00 = total leído, mientras el subtotal leído es 237,27 y la cuota 23,73 (IVA 10 %).
Hecho cuando: la extracción prueba las dos lecturas (líneas netas o con impuesto incluido), elige la que cuadra con los totales leídos y guarda en cada celda el importe neto, dejando constancia en una traza.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/shared/purchase-invoice-extraction/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/
- cliter/business-partner-portal/purchase-invoice-trace.aurora.yaml
- cliter/business-partner-portal/business-rules/supplier-document.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Si la suma de las líneas cuadra con el subtotal leído, dentro de la tolerancia de la sociedad (o un céntimo sin sociedad), los importes de línea se guardan como se leyeron
- [ ] #2 Si la suma cuadra con el total leído y no con el subtotal, cada importe se pasa a neto: con el porcentaje de la línea si lo trae, y si no, proporcionalmente por subtotal/total con el resto del redondeo en la línea mayor, de modo que la suma sea exactamente el subtotal
- [ ] #3 Si no cuadra con ninguno, los importes se guardan como se leyeron y la revisión muestra los avisos
- [ ] #4 Los importes convertidos se escriben en positionTotal y en las posiciones de extractedData; ocrData no cambia
- [ ] #5 Una conversión escribe la traza LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED con los importes antes y después
- [ ] #6 La regla de negocio de la extracción recoge las tres vías con sus casos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
