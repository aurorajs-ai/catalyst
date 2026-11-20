---
id: T-430
title: 'Paso 1: guardar el descuento o la comisión de cada línea en la posición'
status: In Progress
assignee: []
created_date: '2026-11-20T01:19:00Z'
updated_date: '2026-11-20T22:10:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-21
dependencies: []
references:
  - T-428
  - /Users/carlos/Downloads/117db088-6c39-4782-94b6-ba871b140057.pdf
priority: medium
type: feature
ordinal: 302001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cuando una factura aplica el descuento o la comisión en cada línea (columna propia por línea), el paso 1 guarda solo el importe neto de la posición y deja `discountPercent` y `discountAmount` a 0, como ordena el caso 4 de BR-BPP-SUPPLIER-DOCUMENT-030. El descuento de cada línea se pierde: la factura no dice cuánto se descontó ni dónde.
Evidencia: factura Fred. Olsen LIN-405152/26 (INTEGRAIAV, 135 billetes): columnas «Importe», «Base C.», «Desc./Comisión» y «Total» por billete; p. ej. 77,35 − 5,41 = 71,94. Subtotal impreso 8.993,09 − 1.315,98 de comisiones = 7.677,11 (total de la factura; IGIC 0 %). Caso distinto de T-428 (anticipo o depósito) y del descuento global (línea negativa, BR-030), que no cambian.
Decisiones abiertas para el propietario (por eso va supervisada): qué guarda cada campo de la posición con un descuento por línea (`unitPrice` y `subtotal` bruto o neto, `positionTotal` neto), y si `discountPercent` se calcula o queda vacío cuando la factura solo imprime el importe.
Hecho cuando: la comisión o el descuento de cada línea queda en `discountAmount` (y `discountPercent` según la decisión) de su posición, una regla nueva deroga el caso 4 de BR-030, y la relectura de LIN-405152/26 cuadra.

Experimento T-351: sigue doc-14.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts
- backend/src/@app/business-partner-portal/anthropic/shared/types/business-partner-portal-anthropic-step-one-answer.types.ts
- backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.ts
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts
- cliter/business-partner-portal/business-rules/supplier-document.md
- cliter/business-rules-index.json
- cliter/business-partner-portal/CONTEXT.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El paso 1 lee el descuento o la comisión impresos en cada línea y la posición lo guarda en discountAmount (y discountPercent según la decisión del propietario), con el significado de unitPrice, subtotal y positionTotal documentado en la regla nueva
- [ ] #2 Regla nueva que deroga el caso 4 de BR-BPP-SUPPLIER-DOCUMENT-030, con @rule en el código y CONTEXT.md actualizado; el descuento global (línea negativa) y el anticipo o depósito (BR-BPP-SUPPLIER-DOCUMENT-038) no cambian
- [ ] #3 BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION sube de versión (BR-BPP-PURCHASE-INVOICE-HEADER-069)
- [ ] #4 Tests de la petición y de los mapeadores que fallarían si se quitara la lectura del descuento por línea
- [ ] #5 Relectura de LIN-405152/26 con el paso 1: cada billete guarda su comisión; la suma de comisiones es 1.315,98 y las líneas cuadran con el total 7.677,11
- [ ] #6 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #7 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
