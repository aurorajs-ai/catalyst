---
id: T-419
title: >-
  El paso 1 no marca como dudosa una factura por una diferencia de redondeo en
  la cuota o en las sumas
status: In Progress
assignee: []
created_date: '2026-11-17T21:54:00Z'
updated_date: '2026-11-17T22:09:00Z'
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
- [ ] #6 Unas líneas con IVA incluido que suman el total, con base + cuota = total, no son por sí solas un motivo de duda del paso 1
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Experimento T-351 (doc-14): vía directa con plan.

1. Consulta de catálogos
- Reglas de negocio: BR-BPP-SUPPLIER-DOCUMENT-033 (activa; sustituye a -027) define la duda MODEL_NEEDS_REVIEW, TOTALS_MISMATCH (|base + cuota − total| > 0,01) y la conversión de líneas con IVA incluido (vía 2). BR-BPP-PURCHASE-INVOICE-HEADER-011 (cuota de fila, rowAmountTolerance 0,02) y -074 (sumas, totalAmountTolerance 0,10) comprueban la aritmética en la validación. -069 obliga a subir la versión. BR-BPP-SUPPLIER-DOCUMENT-032 es el precedente (T-417). Sin contradicciones.
- Reglas del harness: ninguna entrada de byPath cubre el fichero del prompt.

2. Declaraciones
- Procesos: None (review-supplier-invoice no cambia de pasos).
- Reglas de negocio: Nuevas: BR-BPP-SUPPLIER-DOCUMENT-034 (extiende -033): el prompt de sistema del paso 1 dice que una diferencia de redondeo en la cuota o en las sumas, y unas líneas con IVA incluido que suman el total con base + cuota = total, no son por sí solas motivo de needsReview; una diferencia que no es redondeo sigue siéndolo. Versión step-one-v8. Mantiene: -033, -011, -074, -069, -032.
- Reglas del harness: None.

3. Diseño
- A) Quitar la aritmética del needsReview del modelo (el código ya la comprueba). Contra: el código del paso 1 no mira una cuota de fila que no cuadra (solo base + cuota frente a total), así que esa duda justificada se pierde y se incumple el criterio #2.
- B) Mantener la frase actual y añadir dos excepciones explícitas: redondeo a céntimos (por línea o por importe, aunque se acumule en muchas líneas) e IVA incluido en las líneas con base + cuota = total, las dos porque el código lo comprueba o lo convierte. Elegida: cumple #1, #2 y #6 y es el mismo patrón de -032.
- Sitio: el prompt de sistema (la regla no depende de datos de la petición, a diferencia de -032). Cambia el prefijo cacheable una sola vez.
- Test: spec del builder con expresiones regulares sobre el prompt de sistema y la versión fijada. Runner: pnpm --filter aurora-back test src/@app/business-partner-portal/anthropic/.

4. Pasos (TDD)
1. Tests en rojo: el prompt de sistema excluye el redondeo, excluye las líneas con IVA incluido que cuadran, conserva la frase de needsReview para lo que no cuadra; versión step-one-v8.
2. Cambio del prompt y de la versión; JSDoc con @rule BR-BPP-SUPPLIER-DOCUMENT-034. Tests en verde.
3. Regla -034 con catalyst-business-rules-guard; pnpm br:generate y br:validate.
4. Espejo del packager (node scripts/packager/publish.mjs) y Prettier.
5. /processes:check, /business-rules:check y revisión del manual.
6. judgment-day (un juez, veredicto doble) y /code-review medium.
7. Banco: MODEL=claude-haiku-5-5 OUT=haiku-v8 con step-one.bench-run.mts y analyze.bench-run.mts en ~/Desktop/ocr-eval; las 32 falsas alarmas desaparecen y las dudas justificadas siguen.
8. Criterios marcados con evidencia y PR a main.
<!-- SECTION:PLAN:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-17T22:04:00Z

---

Alcance ampliado por decisión del propietario (2026-11-17): la misma regla de needsReview del prompt (línea 36) también marca como dudosas las facturas con las líneas con IVA incluido, aunque base + cuota = total. Las dos causas cambian la misma frase y suben a step-one-v8, así que van en una sola tarea.

Medido con el banco de facturas (~/Desktop/ocr-eval/bulk, 815 facturas reales de IAG7, prompt step-one-v7 con claude-haiku-5-5): 46 lecturas con needsReview; 28 por líneas con IVA incluido (todo cuadra), 7 por redondeo, 3 con las dos causas: 32 de 46 son falsas alarmas que esta tarea debe quitar. Comprobación: volver a pasar el banco con step-one-v8 (`MODEL=claude-haiku-5-5 OUT=haiku-v8` con step-one.bench-run.mts, luego analyze.bench-run.mts) y ver que esas 32 desaparecen y que las dudas justificadas (documentos que no cuadran tal como están impresos) siguen.

Tarea devuelta a To Do a petición del propietario.

---
<!-- COMMENTS:END -->
