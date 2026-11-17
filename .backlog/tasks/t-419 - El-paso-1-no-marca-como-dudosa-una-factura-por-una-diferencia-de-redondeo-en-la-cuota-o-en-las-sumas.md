---
id: T-419
title: >-
  El paso 1 no marca como dudosa una factura por una diferencia de redondeo en
  la cuota o en las sumas
status: In Progress
assignee: []
created_date: '2026-11-17T21:54:00Z'
updated_date: '2026-11-17T21:58:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
priority: medium
type: bug
ordinal: 291001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el modelo del paso 1 marca como dudosa una factura por una diferencia de redondeo en la cuota, sin ninguna tolerancia. Una factura dudosa termina siempre en IN_REVIEW con DOUBTFUL_DOCUMENT (BR-BPP-PURCHASE-INVOICE-HEADER-070), aunque el paso 2 concilie la duda. La aritmética de la cuota y de las sumas ya la comprueba el código con las tolerancias de la sociedad (BR-BPP-PURCHASE-INVOICE-HEADER-011 y -074).

Evidencia: factura 2026/000010 (Malpensa Gestioni, id 759a1545-622a-46e9-be14-37c72920bbf7), medida el 2026-11-17. Motivo MODEL_NEEDS_REVIEW: «Tax row 10% shows taxable base 5618.32 and tax 561.68, but 10% of that base is 561.83». El hotel redondea cada línea a céntimos (cuota = bruto − neto por línea), lo que da 0,15 € frente a base × 10 %. El paso 2 dio reconciled: true. El prompt dice hoy «Set classification.needsReview to true when the printed figures do not reconcile (lines, discount, tax and total do not add up)» (business-partner-portal-anthropic-build-step-one-request.function.ts:36). Mismo patrón que T-417 (CIF del cliente).

Hecho cuando: una diferencia de redondeo en la cuota o en las sumas no es por sí sola un motivo de duda del paso 1, y una diferencia que no es redondeo lo sigue siendo.

Experimento T-351: sigue doc-14.

Cambiar el prompt obliga a subir BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION (BR-BPP-PURCHASE-INVOICE-HEADER-069).

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/anthropic/

Files to touch:
- backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts
- cliter/business-partner-portal/business-rules/
- cliter/business-rules-index.json
- packages/cli/src/templates/backend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Con una cuota impresa que difiere de base × porcentaje solo por redondeo (factura Malpensa: 561,68 frente a 561,83), esa diferencia no es por sí sola un motivo de duda del paso 1
- [ ] #2 Una diferencia que no es redondeo (una cuota o un total que no cuadran) sigue siendo un motivo de duda
- [ ] #3 La versión del prompt del paso 1 sube (step-one-v8) y las lecturas nuevas la registran en extractedData.readings
- [ ] #4 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #5 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
