---
id: T-428
title: 'Paso 1: un depósito ya cobrado no se lee como línea de la factura'
status: In Progress
assignee: []
created_date: '2026-11-19T20:43:00Z'
updated_date: '2026-11-19T23:08:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:business-partner-portal
milestone: m-21
dependencies:
  - T-425
references:
  - /Users/carlos/Desktop/ocr-eval/bulk/results/t425-450349.json
priority: medium
type: bug
ordinal: 300001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el paso 1 lee un depósito o pago ya cobrado (p. ej. «Depósito Recibo» −1.632 con «TOTAL PAGOS 1.632») como una línea negativa de la factura. La suma de líneas no casa con base ni total, la conversión de líneas con IVA incluido no se activa y la factura va a revisión con TAX_ERROR por LINES_VS_SUBTOTAL. El prompt aplica BR-BPP-SUPPLIER-DOCUMENT-030 («an advance or deposit … deducted is one more entry of lines»), que no distingue un anticipo facturado y descontado de un pago cobrado.
Evidencia: factura 450349 (ASTORIA HOSTAL, 2026/000019, 2026/000021, 2026/000024): el depósito sale como línea en todas las lecturas guardadas. Banco v9 (results/repeat-450349): Sonnet lo mete como línea en 3/5 lecturas. Relectura step-one-v10 (2026-11-19, T-425, results/t425-450349.json): 46 líneas repetidas correctas + el depósito = 47 posiciones, suma 543,80 frente a subtotal 1.978 y total 2.175,80; sin el depósito la suma es 2.175,80 (líneas con IVA incluido).
Hecho cuando: un pago o depósito ya cobrado no es una línea de la factura y un anticipo ya facturado que la factura descuenta sigue siendo una línea negativa (BR-BPP-SUPPLIER-DOCUMENT-030); la factura 450349 releída guarda 46 posiciones.

Experimento T-351: sigue doc-14.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/anthropic/

Files to touch:
- backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts
- cliter/business-partner-portal/business-rules/supplier-document.md
- cliter/business-partner-portal/CONTEXT.md
- cliter/business-rules-index.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El prompt de sistema del paso 1 distingue un pago o depósito ya cobrado (no es línea) de un anticipo ya facturado que la factura descuenta (línea negativa, BR-BPP-SUPPLIER-DOCUMENT-030)
- [ ] #2 BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION sube de versión (BR-BPP-PURCHASE-INVOICE-HEADER-069)
- [ ] #3 Test de la petición que fallaría si se quitara la instrucción nueva
- [ ] #4 Regla de negocio nueva que extiende BR-BPP-SUPPLIER-DOCUMENT-030, con @rule en el código, y CONTEXT.md con la versión nueva
- [ ] #5 La factura 450349 releída con el paso 1 guarda 46 posiciones (23 City Tax + 23 desayunos) y ninguna línea de depósito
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
