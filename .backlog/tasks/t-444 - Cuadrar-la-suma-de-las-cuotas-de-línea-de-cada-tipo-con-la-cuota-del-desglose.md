---
id: T-444
title: Cuadrar la suma de las cuotas de línea de cada tipo con la cuota del desglose
status: In Progress
assignee: []
created_date: '2026-11-23T12:52:00Z'
updated_date: '2026-11-23T15:46:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:business-partner-portal
milestone: m-21
dependencies:
  - T-442
priority: medium
type: enhancement
ordinal: 318001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la cuota de cada impuesto de línea se calcula y se redondea línea a línea (extracción, paso 2 y derivación de la revisión), y la cuota del desglose se calcula sobre la base de cada tipo. La suma de las cuotas de línea de un tipo puede diferir en céntimos de la cuota del desglose de ese tipo.

Evidencia: factura 2026/000031 (Barceló, nº 4000079792, id 77c5e7e0-5e40-4bfa-a7e6-a790b91caed8), extraída con T-442: 10 % suma 350,85 frente a 350,84 del desglose; 21 % suma 492,56 frente a 492,55. Guardar la revisión recalcula línea a línea (business-partner-portal-derive-purchase-invoice-review.function.ts:287, BR-BPP-PURCHASE-INVOICE-HEADER-018), así que cuadrar solo la extracción no basta. Cuatro decimales no lo resuelven: la diferencia viene de redondear cada línea, no de la precisión.

Hecho cuando: en una factura extraída y en una revisión guardada, la suma de las cuotas de línea de cada tipo es exactamente la cuota del desglose de ese tipo.

Experimento T-351: sigue doc-14.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/
- backend/src/@app/business-partner-portal/shared/extraction-step-two/
- backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/
- cliter/business-partner-portal/business-rules/supplier-document.md
- cliter/business-partner-portal/business-rules/purchase-invoice-header.md
- cliter/business-rules-index.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La cuota de cada tipo del desglose se reparte entre las líneas de ese tipo en proporción a su importe, a céntimos, con el resto del redondeo en la línea de mayor importe (la primera si hay empate), de modo que la suma es exactamente la cuota del desglose
- [ ] #2 El reparto se aplica en el paso 1 y en el paso 2 de la extracción y al derivar la revisión (previsualización y guardado); una línea con un porcentaje que no tiene fila en el desglose sigue con positionTotal × porcentaje / 100
- [ ] #3 Reextraer la factura 4000079792 de Barceló da, por tipo, una suma de cuotas de línea igual al desglose (350,84 al 10 % y 492,55 al 21 %), y guardar su revisión no la cambia
- [ ] #4 Regla de negocio nueva que extiende BR-BPP-SUPPLIER-DOCUMENT-042 y BR-BPP-PURCHASE-INVOICE-HEADER-018 con el reparto, citada con @rule en el código que lo implementa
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
