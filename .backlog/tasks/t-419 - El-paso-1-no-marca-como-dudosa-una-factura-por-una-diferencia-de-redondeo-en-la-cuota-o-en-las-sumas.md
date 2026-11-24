---
id: T-419
title: >-
  El paso 1 no marca como dudosa una factura por una diferencia de redondeo en
  la cuota o en las sumas
status: Done
assignee: []
created_date: '2026-11-17T21:54:00Z'
updated_date: '2026-11-17T23:33:00Z'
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
- blueprint/business-partner-portal/business-rules/
- blueprint/business-rules-index.json
- packages/cli/src/templates/backend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Con una cuota impresa que difiere de base × porcentaje solo por redondeo (factura Malpensa: 561,68 frente a 561,83), esa diferencia no es por sí sola un motivo de duda del paso 1
- [x] #2 Una diferencia que no es redondeo (una cuota o un total que no cuadran) sigue siendo un motivo de duda
- [x] #3 La versión del prompt del paso 1 sube (step-one-v8) y las lecturas nuevas la registran en extractedData.readings
- [x] #4 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #5 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #6 Unas líneas con IVA incluido que suman el total, con base + cuota = total, no son por sí solas un motivo de duda del paso 1
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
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

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios (rama task/T-419, commits 2643506b4 y 6555dd76a):
- AC #1: frase de redondeo en SYSTEM_PROMPT (build-step-one-request.function.ts:40); test 'tells the model a rounding difference in a tax or a sum is no reason for needsReview (BR-BPP-SUPPLIER-DOCUMENT-034)'; regla BR-BPP-SUPPLIER-DOCUMENT-034 caso 1 (Malpensa 561,68 frente a 561,83).
- AC #2: frase de needsReview conservada (function.ts:39) y «only comes from rounding» (function.ts:40); test 'still asks for needsReview when the printed figures do not reconcile (BR-BPP-SUPPLIER-DOCUMENT-034)' y la regex que exige «only»; -034 caso 4.
- AC #3: BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION = 'step-one-v8' (function.ts:22), registrada como promptVersion en anthropic-invoice-ocr.service.ts:70; test 'pins the prompt version recorded in every reading'; CONTEXT.md:209.
- AC #4: /processes:check — sin cambios (review-supplier-invoice no cambia de pasos; processes:validate y manual:compile en verde). /business-rules:check — actualizados BR-BPP-SUPPLIER-DOCUMENT-034 (nueva, extiende -033) y BR-BPP-SUPPLIER-DOCUMENT-032 (solo Implementa: «desde step-one-v7»).
- AC #5: manual de business-partner-portal — sin cambios («las cifras no cuadran o la lectura pide revisión» sigue siendo cierto; ningún capítulo describe la instrucción del modelo).
- AC #6: frase de IVA incluido en SYSTEM_PROMPT (function.ts:41); test 'tells the model tax-inclusive lines that add up to the total are no reason for needsReview (BR-BPP-SUPPLIER-DOCUMENT-034)'; -034 caso 3.
- DoD #1: pnpm --filter aurora-back test src/@app/business-partner-portal/anthropic/ — 9 ficheros, 203 tests en verde.
- DoD #2: Prettier --check en verde; hr:lint-barrels del hook de commit sin violaciones en los ficheros staged (las violaciones del lint completo son de ficheros de frontend fuera del diff).

Experimento T-351 (doc-14), judgment-day con un juez y veredicto doble:
- Ronda 1: 1 hallazgo grave verificado (WARNING real: -034 caso 2 y enunciado omitían el 0,01 fijo de TOTALS_MISMATCH), 1 WARNING teórico (conversión afirmada sin condición, resuelto en la regla) y 1 sugerencia (fijar «only» en el test). Conformidad: 1, 2, 3, 6 y doc-14 presentes.
- Ronda 2: 0 hallazgos; APPROVED.
- /code-review medium: 6 hallazgos; verificado 1 (el mismo texto de la regla); refutados: Malpensa sigue en revisión por TAX_AMOUNT_MISMATCH (conocido y aceptado por el propietario antes del plan), mover la duda al código (contradice el diseño B), tests sobre el texto del prompt (la unidad es el texto; el comportamiento lo mide el banco); sin límite superior del redondeo: medido con el banco.

Banco (~/Desktop/ocr-eval/bulk, 815 facturas, claude-haiku-5-5, mismo analizador sobre v7 y v8): MODEL_NEEDS_REVIEW 46 → 6; TOTALS_MISMATCH 6 → 5. De las 40 dudas que desaparecen, 29 son redondeo o IVA incluido y 1 conserva la duda del código. Las 9 restantes, clasificadas contra el PDF: 5 falsas alarmas, 1 justificada que sigue llegando a revisión por TOTAL_AMOUNT_MISMATCH y 3 sin relación con la aritmética. Ninguna duda justificada se pierde por las frases nuevas.
Hallazgo medido fuera de alcance: una factura con «Nº factura» impreso y vacío; v8 lo rellena con el número de reserva y ninguna comprobación lo detecta.
Copias del banco apuntadas al worktree: step-one.wt.bench-run.mts, analyze.wt.bench-run.mts (acepta NAME), vitest.wt.config.mts; salida v7 comparable en flags-haiku-v7.wt.csv.

PR #742 a main.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #742
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-17T22:04:00Z

---

Alcance ampliado por decisión del propietario (2026-11-17): la misma regla de needsReview del prompt (línea 36) también marca como dudosas las facturas con las líneas con IVA incluido, aunque base + cuota = total. Las dos causas cambian la misma frase y suben a step-one-v8, así que van en una sola tarea.

Medido con el banco de facturas (~/Desktop/ocr-eval/bulk, 815 facturas reales de IAG7, prompt step-one-v7 con claude-haiku-5-5): 46 lecturas con needsReview; 28 por líneas con IVA incluido (todo cuadra), 7 por redondeo, 3 con las dos causas: 32 de 46 son falsas alarmas que esta tarea debe quitar. Comprobación: volver a pasar el banco con step-one-v8 (`MODEL=claude-haiku-5-5 OUT=haiku-v8` con step-one.bench-run.mts, luego analyze.bench-run.mts) y ver que esas 32 desaparecen y que las dudas justificadas (documentos que no cuadran tal como están impresos) siguen.

Tarea devuelta a To Do a petición del propietario.

---

created: 2026-11-17T23:20:00Z

---

Evidencia del banco con step-one-v8 (2026-11-18; ~/Desktop/ocr-eval/bulk, 815 facturas reales de IAG7, claude-haiku-5-5, mismo analizador que en v7; sin coste nuevo para la comparación).

Resultado de v7 frente a v8:
- MODEL_NEEDS_REVIEW: 46 → 6. TOTALS_MISMATCH: 6 → 5.
- Lecturas sin ninguna marca (contra Sonnet v7): 761 → 800.
- Discrepancias de importes entre Haiku y Sonnet v7: 7 → 0.

Contraste con la clasificación manual de las 54 facturas marcadas en v7 (PDF abierto una a una):
- AC #1 y #6: desaparecen las falsas alarmas por redondeo y por líneas con IVA incluido.
- AC #2: siguen marcadas 5 de las 9 dudas justificadas (3 por MODEL_NEEDS_REVIEW y 2 por TOTALS_MISMATCH) y las 4 facturas que no son de proveedor.
- Las 4 dudas justificadas que v8 ya no marca tienen la cabecera correcta y una incoherencia interna de céntimos: Sercotel PARLPA10066145 (resumen 352,32 + 24,67 frente a la caja 352,33 + 24,66, las dos dan 376,99), Zenit 008-A26-010391 (bruto 8259,74 frente a base 8259,82), Zenit 017-A26-006610 (bruto 298,20 frente a base 298,23), Dos Infantas 000-A26-006248 (líneas y comisión no cuadran; resumen 55,64 + 5,56 = 61,20 correcto). Es el comportamiento que pide esta tarea.
- Un error de extracción se corrige: Hotel Project Tenerife 26107693. v7 sumaba el IGIC dos veces (114,97 + 7,53 = 122,50); v8 lee 107,44 + 7,53 = 114,97, que es correcto.

Riesgo no medido: una factura en la que Haiku y Sonnet se equivocan igual. No cambia con v8.

Nota: los ficheros del banco que cita el comentario anterior se llaman ahora step-one.main-run.mts y analyze.main-run.mts (prompt de main); las variantes .wt.bench-run.mts miden el worktree.

---

created: 2026-11-17T23:33:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
