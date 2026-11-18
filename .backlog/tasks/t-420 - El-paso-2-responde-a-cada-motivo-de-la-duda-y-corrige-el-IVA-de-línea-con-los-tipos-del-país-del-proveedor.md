---
id: T-420
title: >-
  El paso 2 responde a cada motivo de la duda y corrige el IVA de línea con los
  tipos del país del proveedor
status: To Do
assignee: []
created_date: '2026-11-18T09:07:00Z'
updated_date: '2026-11-18T09:44:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies:
  - T-421
priority: high
type: enhancement
ordinal: 292001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cuando las líneas no imprimen el tipo de IVA, el paso 1 lo asigna mal y la conversión a neto no cuadra; las líneas quedan en bruto con el IVA encima (IVA doble). El paso 1 marca la duda, pero el paso 2 solo cuadra base + cuota = total, no responde al motivo ni puede corregir el IVA de línea, y BR-BPP-PURCHASE-INVOICE-HEADER-070 envía a revisión toda factura dudosa aunque el paso 2 concilie.

Evidencia: factura 2026/000012 (Malpensa Gestioni, id 9fcacacc-2553-4a58-ac3b-7424f1cfea61), medida el 2026-11-18 con step-one-v8. Las 4 líneas «Cancellation Chg» de 87 € (base «Escluso art.15» 348,00) salen al 10 %; la conversión deja un resto de 31,77 € y aplica la vía 3 (BR-BPP-SUPPLIER-DOCUMENT-033, caso 27): las 162 líneas quedan en bruto. Motivo MODEL_NEEDS_REVIEW correcto; paso 2 con reconciled: true sin tocar las líneas. Además la factura no tiene proveedor asignado (no está en el maestro). El paso 2 no escribe purchase-invoice-position-tax y la conversión solo corre al crear la factura.

Hecho cuando: el paso 1 asigna el IVA de línea por la naturaleza del cargo, y el paso 2 responde motivo a motivo y corrige el IVA de línea solo con proveedor asignado y tipos del catálogo del país del proveedor que reproducen el resumen impreso; si no, revisión humana.

Experimento: vía directa con plan (doc-14). Tier Complex con orden explícita del usuario de no usar SDD.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/anthropic/shared/
- backend/src/@app/business-partner-portal/shared/extraction-step-two/
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts
- cliter/business-partner-portal/business-rules/
- cliter/business-partner-portal/CONTEXT.md
- cliter/business-partner-portal/manual/
- cliter/business-rules-index.json
- docs/business-rules/
- packages/cli/src/templates/backend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Paso 1: si el resumen imprime una base exenta o excluida y las líneas no imprimen el tipo, el modelo asigna el tipo de cada línea por la naturaleza del cargo (penalización, cancelación, no-show, tasa turística); con la factura Malpensa 2026/000012 las 4 cancelaciones salen sin porcentaje, la conversión aplica la vía 2a y el alojamiento queda en 79,09 € — documentado en una regla nueva que extiende BR-BPP-SUPPLIER-DOCUMENT-034
- [ ] #2 Las versiones de los prompts suben (paso 1 step-one-v9, paso 2 su versión siguiente) y las lecturas nuevas las registran en extractedData.readings (BR-BPP-PURCHASE-INVOICE-HEADER-069)
- [ ] #3 Paso 2: responde a cada motivo de la duda por separado, con evidencia del documento; un motivo sin respuesta deja la factura en IN_REVIEW con DOUBTFUL_DOCUMENT y ese motivo a la vista — documentado en una regla que sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-070
- [ ] #4 Paso 2: puede corregir el tipo de IVA de una línea; el código lo aplica solo si la factura tiene proveedor asignado, cada tipo existe en fiscal_tax (compras, activo) del país del proveedor, tras repetir la conversión a neto la base de cada tipo coincide con su fila del resumen impreso dentro de la tolerancia de la sociedad, y base + cuota = total; si falla una, no aplica nada y la factura va a revisión humana con el motivo — documentado en la misma regla
- [ ] #5 Un tipo que no existe en el catálogo del país del proveedor (por ejemplo 13,52 %) nunca se aplica
- [ ] #6 Sin proveedor asignado no hay corrección de IVA de línea ni resolución automática de la duda: la factura va a revisión
- [ ] #7 Con todos los motivos respondidos y todas las correcciones aplicadas, la duda queda resuelta (isDoubtResolved) y la factura sigue a EXTRACTED; una corrección humana previa se conserva (BR-BPP-PURCHASE-INVOICE-HEADER-071)
- [ ] #8 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #9 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo), incluidos los fallos y su solución: impuesto sin casar o país sin impuestos (TAX_UNMATCHED: crear o corregir el impuesto y reprocesar), proveedor no encontrado, duda sin resolver — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
