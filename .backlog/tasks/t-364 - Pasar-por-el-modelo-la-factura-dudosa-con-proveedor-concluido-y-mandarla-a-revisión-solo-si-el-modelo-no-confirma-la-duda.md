---
id: T-364
title: >-
  Pasar por el modelo la factura dudosa con proveedor concluido y mandarla a
  revisión solo si el modelo no confirma la duda
status: In Progress
assignee: []
created_date: '2026-11-04T12:28:00Z'
updated_date: '2026-11-04T12:29:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
references:
  - T-341
  - T-362
  - T-363
priority: medium
type: enhancement
ordinal: 235001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una factura clasificada `DOUBTFUL` pasa a `IN_REVIEW` al terminar la extracción sin identificar al proveedor ni pasar por el modelo. El revisor la recibe sin proveedor y tiene que reprocesarla, aunque el OCR haya leído bien los datos y el paso 2 pudiera confirmarlos. La duda la decide la confianza mínima de `InvoiceId`, `InvoiceTotal` e `InvoiceDate`, no si el valor es correcto.

Evidencia: factura IAG7 `d8455f52-f32e-409a-aff3-069a3cfd1065` (2026-11-04 12:01). Confianzas: número 0,957, fecha 0,966, total 0,658; el total leído (261) es correcto y cuadra con las líneas (145 − 14,50 + 145 − 14,50) y con el desglose (237,27 + 23,73). El CIF B82597345 se leyó del texto (T-363), pero `businessPartnerId` queda nulo porque `extraction-completion.service.ts` mueve a `IN_REVIEW` antes del enrutado. El paso 2 ya relee los campos del diccionario con confianza baja (`decide-extraction-step-two.function.ts`) y guarda las discrepancias en `stepTwoDiscrepancies`.

Hecho cuando: una factura dudosa con proveedor concluido pasa por el paso 2 y solo termina en revisión por la duda si el modelo no confirma los campos que la causaron; sin proveedor concluido va a revisión sin modelo, como ahora.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.ts
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.ts
- backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.ts
- backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-decision.service.ts
- backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-decision.types.ts
- backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.ts
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-reprocess-changes.function.ts
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.ts
- cliter/business-partner-portal/business-rules/purchase-invoice-header.md
- cliter/business-partner-portal/business-rules/supplier-document.md
- cliter/business-partner-portal/processes.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Al terminar la extracción, una factura DOUBTFUL pasa por el enrutado: se identifica al proveedor (CIF del texto y desempate por nombre) antes de decidir nada
- [ ] #2 Con el proveedor sin concluir (SEVERAL, NOT_FOUND o TIN_MISMATCH), la factura dudosa pasa a IN_REVIEW con DOUBTFUL_DOCUMENT sin pasar por el modelo
- [ ] #3 Con el proveedor concluido (ASSIGNED_BY_CHANNEL, ASSIGNED_BY_TIN, ASSIGNED_BY_RULE o KEPT), la factura dudosa pasa a EXTENDING
- [ ] #4 El paso 2 de una factura dudosa pide siempre los campos que causaron la duda (los de confianza bajo doubtThreshold), aunque superen el umbral del paso 2
- [ ] #5 En PROCESSING, la duda se da por resuelta solo si el paso 2 leyó cada campo que la causó y ninguno está en stepTwoDiscrepancies; si no, la factura pasa a IN_REVIEW con DOUBTFUL_DOCUMENT
- [ ] #6 Una factura no dudosa sigue el flujo actual sin cambios
- [ ] #7 Tests: dudosa sin proveedor, dudosa con proveedor y modelo que confirma, dudosa con proveedor y discrepancia en un campo causante, y campo causante sobre el umbral del paso 2
- [ ] #8 BR-044, BR-046 y la regla de clasificación de supplier-document actualizadas, con @rule en el código que cambia
- [ ] #9 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
