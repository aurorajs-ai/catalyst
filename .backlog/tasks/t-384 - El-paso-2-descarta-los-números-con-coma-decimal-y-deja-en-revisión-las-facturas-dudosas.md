---
id: T-384
title: >-
  El paso 2 descarta los números con coma decimal y deja en revisión las
  facturas dudosas
status: In Progress
assignee: []
created_date: '2026-11-11T08:51:00Z'
updated_date: '2026-11-11T08:53:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:business-partner-portal
milestone: m-16
dependencies: []
priority: high
type: bug
ordinal: 256001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el prompt del paso 2 pide copiar cada valor «exactly as printed» y no indica tipo ni formato. En una factura española el modelo responde importes con coma decimal ("109,67"). El conversor solo acepta /^-?\d+(\.\d+)?$/ y clasifica la respuesta como NOT_FOUND. En un documento dudoso, un campo de la duda con NOT_FOUND devuelve la factura a IN_REVIEW con DOUBTFUL_DOCUMENT, y cada reproceso repite el bucle.

Evidencia: medido 2026-11-11 en app.dev.example.com, factura 2026/000002 (RENTACAR, I00000000000001). Traza EXTRACTION_STEP_TWO_FIELDS_READ del 10/11 11:33 y del 11/11 08:40: totalAmount stepOneValue 109.67, stepTwoValue "109,67", outcome NOT_FOUND. Prompt: business-partner-portal-anthropic-build-step-two-request.function.ts:18. Conversor: business-partner-portal-extraction-step-two-field-values.function.ts:83.

Hecho cuando: el prompt indica a cada campo pedido su tipo y formato de respuesta (número con punto decimal y sin separador de miles; fecha YYYY-MM-DD), y una respuesta así se convierte sin NOT_FOUND.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.ts
- backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.types.ts
- backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada campo pedido al paso 2 lleva su tipo de valor (texto, número, fecha, booleano) en la petición
- [ ] #2 El prompt pide los números con punto decimal y sin separador de miles, y las fechas en formato YYYY-MM-DD
- [ ] #3 Un test del constructor de la petición falla si se quita la instrucción de formato de un campo numérico o de fecha
- [ ] #4 El conversor no cambia: el formato se corrige en la instrucción, no con un analizador de formatos regionales
- [ ] #5 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
