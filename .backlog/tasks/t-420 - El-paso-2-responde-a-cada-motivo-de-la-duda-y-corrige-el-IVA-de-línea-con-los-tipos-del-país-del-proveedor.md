---
id: T-420
title: >-
  El paso 2 responde a cada motivo de la duda y corrige el IVA de línea con los
  tipos del país del proveedor
status: Done
assignee: []
created_date: '2026-11-18T09:07:00Z'
updated_date: '2026-11-19T07:11:00Z'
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
- blueprint/business-partner-portal/business-rules/
- blueprint/business-partner-portal/CONTEXT.md
- blueprint/business-partner-portal/manual/
- blueprint/business-rules-index.json
- docs/business-rules/
- packages/cli/src/templates/backend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Paso 1: si el resumen imprime una base exenta o excluida y las líneas no imprimen el tipo, el modelo asigna el tipo de cada línea por la naturaleza del cargo (penalización, cancelación, no-show, tasa turística); con la factura Malpensa 2026/000012 las 4 cancelaciones salen sin porcentaje, la conversión aplica la vía 2a y el alojamiento queda en 79,09 € — documentado en una regla nueva que extiende BR-BPP-SUPPLIER-DOCUMENT-034
- [x] #2 Las versiones de los prompts suben (paso 1 step-one-v9, paso 2 su versión siguiente) y las lecturas nuevas las registran en extractedData.readings (BR-BPP-PURCHASE-INVOICE-HEADER-069)
- [x] #3 Paso 2: responde a cada motivo de la duda por separado, con evidencia del documento; un motivo sin respuesta deja la factura en IN_REVIEW con DOUBTFUL_DOCUMENT y ese motivo a la vista — documentado en una regla que sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-070
- [x] #4 Paso 2: puede corregir el tipo de IVA de una línea; el código lo aplica solo si la factura tiene proveedor asignado, cada tipo existe en fiscal_tax (compras, activo) del país del proveedor, tras repetir la conversión a neto la base de cada tipo coincide con su fila del resumen impreso dentro de la tolerancia de la sociedad, y base + cuota = total; si falla una, no aplica nada y la factura va a revisión humana con el motivo — documentado en la misma regla
- [x] #5 Un tipo que no existe en el catálogo del país del proveedor (por ejemplo 13,52 %) nunca se aplica
- [x] #6 Sin proveedor asignado no hay corrección de IVA de línea ni resolución automática de la duda: la factura va a revisión
- [x] #7 Con todos los motivos respondidos y todas las correcciones aplicadas, la duda queda resuelta (isDoubtResolved) y la factura sigue a EXTRACTED; una corrección humana previa se conserva (BR-BPP-PURCHASE-INVOICE-HEADER-071)
- [x] #8 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #9 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo), incluidos los fallos y su solución: impuesto sin casar o país sin impuestos (TAX_UNMATCHED: crear o corregir el impuesto y reprocesar), proveedor no encontrado, duda sin resolver — sin cambios | actualizado <capítulos>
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
Experimento T-351: sigue doc-14. Complex, vía directa con plan, sin SDD por orden del usuario.

## 1. Consulta de catálogos

- Reglas de negocio tocadas: BR-BPP-SUPPLIER-DOCUMENT-033, -034; BR-BPP-PURCHASE-INVOICE-HEADER-069, -070, -071, -073, -075, -079. Sin contradicción: -070 se deroga de forma explícita (criterio #3).
- Reglas del harness (byPath `backend/src/@app/**`): HR-PERSISTENCE-001, HR-FLOWS-001, HR-ACL-001, HR-CODEGEN-001 (blocking); HR-BARRELS-005 (informational). Sin VIOLATE previsto.

## 2. Declaraciones

- Procesos afectados: None previsto (`review-supplier-invoice` no cambia de fin ni de camino; entran menos facturas). Se confirma con `/processes:check` (criterio #8).
- Reglas de negocio:
  - Nuevas: BR-BPP-SUPPLIER-DOCUMENT-035 — extiende -034 (paso 1: tipo de línea por la naturaleza del cargo).
  - Nuevas: BR-BPP-PURCHASE-INVOICE-HEADER-080 — sustituye a -070 (deroga -070): conserva todo su contenido y cambia el final del paso 2 (respuesta por motivo, corrección del IVA de línea, resolución de la duda).
  - Mantiene: -033, -069 (la versión sube; `replacedFields` gana `positions[N].taxes` y `positions[N].positionTotal`), -071, -073, -075, -079.
  - Los `@rule BR-...-070` del código pasan a `-080`.
- Reglas del harness:
  - COMPLY HR-PERSISTENCE-001: las escrituras de posición e impuesto de posición usan los servicios generados update/create/delete, sin `Obj.diff`.
  - COMPLY HR-ACL-001: se reutiliza el puerto `BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER` de T-421, sin doble cast.
  - COMPLY HR-FLOWS-001; HR-BARRELS-005: imports de hoja dentro de `shared/` donde el barrel crea ciclos (patrón actual).

## 3. Diseño

**Quién decide el tipo de IVA de línea en el paso 2.**
- A (elegido): el modelo propone `lineTaxCorrections` con evidencia; el código valida todo (proveedor, catálogo, conversión, resumen, total) y aplica todo o nada. Motivo: el criterio #4 pide que el código decida y el modelo aporta la naturaleza del cargo, que el código no puede leer.
- B: el código deduce solo los tipos (combinaciones de tipos del catálogo que cuadran con el resumen). Pro: determinista. Contra: combinatorio y ambiguo cuando dos tipos cuadran; ignora la naturaleza del cargo.

**De dónde salen los importes impresos para repetir la conversión a neto.**
- A (elegido): de `supplier-document.ocrData` (respuesta cruda del paso 1, escrita una vez, BR-005). Motivo: es el único sitio con el importe impreso en todas las vías; las posiciones guardan el importe ya convertido en 2a/2b.
- B: de `positionTotal` guardado. Contra: solo es el impreso en la vía 3.

**Contrato del paso 2 (`step-two-v6`).**
- La petición de revisión de la duda añade: tipo actual de cada posición, filas del resumen impreso y, solo con proveedor asignado, los porcentajes del catálogo (compras, activo, país y territorio del proveedor, sin retenciones).
- La respuesta añade `reasonAnswers[{reasonIndex, answered, evidence, explanation}]` y `lineTaxCorrections[{positionNumber, from, to, evidence}]`.

**Validación en el código (todo o nada).**
1. La factura tiene `businessPartnerId` y dirección de facturación.
2. Cada tipo propuesto existe en el catálogo del país del proveedor (selección territorial de T-421; 13,52 % nunca casa).
3. La conversión (`reconcile-invoice-line-amounts`) se repite con los importes impresos y los tipos corregidos.
4. La base de cada tipo coincide con su fila del resumen impreso dentro de `rowAmountTolerance`.
5. Base + cuota = total dentro de `totalAmountTolerance`.
6. Una posición con corrección humana previa (difiere del paso 1) se conserva y la corrección no se aplica (BR-080, antes en -070).

Si un paso falla, no se aplica nada y se añade el motivo a `doubt.reasons` (código nuevo de motivo del mismo tipo que `NOT_RECONCILED`).

**Resolución de la duda.** Con todos los motivos respondidos, todas las correcciones aplicadas, sin `OPERATION_INVALID` y `reconciled = true`, el worker escribe `isDoubtResolved = true` y mueve a `EXTRACTED` en la misma transacción. Si no, `IN_REVIEW` con `DOUBTFUL_DOCUMENT`, y cada motivo sin respuesta queda en `doubt.reasons` (se ve como `DOUBT_REASON`, BR-073 sin cambios).

**Estrategia de test.** Vitest, `pnpm --filter aurora-back test src/@app/business-partner-portal/`. Funciones puras y worker con fakes (sin SDK). El criterio #1 es salida del modelo: se mide en vivo con la factura Malpensa 2026/000012 (banco `~/Desktop/ocr-eval`); el test unitario fija la conversión 2a (alojamiento 79,09 €) con los tipos esperados.

## 4. Pasos (test que falla antes de cada implementación)

1. Conversión: test con las líneas de Malpensa sin porcentaje en las cancelaciones → vía 2a, 79,09 €.
2. Paso 1: test del texto del prompt y de `step-one-v9`; añadir la instrucción de base exenta o excluida y naturaleza del cargo.
3. Paso 2: tests del builder (`step-two-v6`, catálogo solo con proveedor, tipos de línea, filas del resumen) y del esquema de respuesta.
4. Función pura nueva de validación de correcciones de IVA de línea: un test por cada condición de fallo (sin proveedor, tipo fuera del catálogo, 13,52 %, base de fila fuera de tolerancia, total, corrección humana) y el caso feliz.
5. Respuestas por motivo en `record-extraction-step-two`: motivo sin respuesta → nuevo motivo visible.
6. Writer: aplicar las correcciones (posición, impuesto de posición, snapshot, `readings.replacedFields`) en la transacción del movimiento.
7. Worker: resolución de la duda → `EXTRACTED` con `isDoubtResolved`; cualquier fallo → `IN_REVIEW` + `DOUBTFUL_DOCUMENT`; revisar la puerta `isDoubtful && !isDoubtResolved` en procesamiento, enrutado, decisión, fallos y lector de la duda.
8. Reglas: escribir -035 y -080, derogar -070, re-citar `@rule`; `pnpm br:generate && pnpm br:validate`.
9. CONTEXT.md (versiones, paso 2) y manual es/en (`catalyst-user-manual`, criterio #9).
10. Medición en vivo de Malpensa (criterio #1).
11. Espejo del packager: `node scripts/packager/publish.mjs`, `pnpm test:packager`; todos los tests de CI antes del push.
12. Puertas: judgment-day (dos jueces + conformidad doc-14), `/code-review high` si toca `packages/`, comprobación de requisitos de dominio en contexto nuevo.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Experimento T-351 (doc-14): verificación

- judgment-day ronda 1 (dos jueces + comprobación de dominio): 4 graves verificados (1 CRITICAL: el motivo sin respuesta se veía como el motivo original; 3 WARNING reales: signo de la retención en el total, predicado de resolución sin nombre, comprobación de bases sin nombre) + 1 texto de regla que prometía más de lo construido. Refutado: G4. Corregido en 3617b52f4.
- Ronda 2 (un juez): 2 graves verificados (test que no podía fallar; retención sin base contra BR-074). Corregido en 0a23b5275.
- Ronda 3 (un juez): 0 graves → APPROVED.
- `/code-review high`: 10 hallazgos, 8 verificados y corregidos en dabc817a5 (texto vacío de la revisión, tipo guardado en líneas sin corrección, catálogo vacío, comentario caducado, regla de signo única, tipo actual calculado una vez, lecturas en paralelo, código muerto); 2 teóricos como INFO (doble escritura de una línea; instantánea antigua sin `taxes`). Re-juicio: 0 graves.
- Comprobación de requisitos de dominio en contexto nuevo: 15 requisitos; 12 cubiertos, 3 parciales corregidos (G1, G2, G3).

## Medición en vivo (2026-11-18, app del worktree, REDIS_DB=5)

- Factura Malpensa subida de nuevo como 2026/000017 (la 2026/000012 no está en la base de catalyst). Paso 1 `step-one-v9`: las 4 «Cancellation Chg» sin porcentaje a 87,00; traza `LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED` (vía 2a); 58 alojamientos a 79,09; sin duda.
- Paso 2 `step-two-v6`: el esquema completo dio 400 «The compiled grammar is too large»; corregido en bccc19963 (esquema sin `review` si no se pide) y ecb033be5 (variante de revisión por debajo de v5). Medidas en vivo las dos variantes: sin revisión (EXTRACTION_STEP_TWO_FIELDS_READ) y con revisión (documento marcado DOUBTFUL a mano: respuesta sin 400, `reconciled: true`, sin proveedor → IN_REVIEW con DOUBTFUL_DOCUMENT, criterio #6).

## Decisiones del responsable

- Regla -071 derogada por -081 (excepción de la fila de impuesto de línea).
- Riesgo aceptado: un motivo de texto libre se resuelve con la respuesta del modelo (anotado en BR-080).
- Criterio #7: la conservación de la corrección humana está en BR-080 (antes en -070), no en -071.

## Evidencia de los criterios de aceptación

- #1: prompt `step-one-v9` (`anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts`); medido en vivo con Malpensa (2026/000017): 4 cancelaciones sin porcentaje, vía 2a, alojamiento 79,09; test de la conversión en `reconcile-invoice-line-amounts.function.spec.ts`. Documentado en BR-BPP-SUPPLIER-DOCUMENT-035 (extiende -034).
- #2: `step-one-v9` y `step-two-v6`; `extractedData.readings` registra las dos versiones (medido en vivo). BR-069.
- #3: `reasonAnswers` por motivo; motivo sin respuesta → `REASON_UNANSWERED` con `askedReason`, visible como DOUBT_REASON; IN_REVIEW + DOUBTFUL_DOCUMENT. BR-BPP-PURCHASE-INVOICE-HEADER-080 (sustituye a -070).
- #4: `validate-line-tax-corrections.function.ts` (todo o nada: proveedor, catálogo del país, conversión, base por fila, total con la convención de BR-074); `LINE_TAX_CORRECTION_REJECTED` con la causa. BR-080.
- #5: `TAX_NOT_IN_CATALOG`; test con 13,52 %. BR-080 casos 34-35.
- #6: sin proveedor localizado no hay catálogo ni resolución; medido en vivo (2026/000017 dudosa sin proveedor → IN_REVIEW). BR-080 casos 41-43.
- #7: `business-partner-portal-is-doubt-resolved.function.ts` → `isDoubtResolved = true` y EXTRACTED; corrección humana conservada (HUMAN_CORRECTION). BR-080 (la garantía estaba en -070, no en -071).
- #8: procesos sin cambios (`review-supplier-invoice` mantiene fin y camino; `processes:validate` pasa); reglas actualizadas: SUPPLIER-DOCUMENT-035 nueva; HEADER-080 sustituye a -070; HEADER-081 sustituye a -071.
- #9: manual es/en `purchase-invoice-header.md` actualizado (sección «Entender cuándo la duda se resuelve sola», causas de rechazo, retención); TAX_UNMATCHED y proveedor no encontrado ya tenían su remedio.

## Definition of Done

- Tests: `pnpm --filter aurora-back test` pasa (suite del BC: 2574 tests).
- Prettier (backend y frontend) y `hr:lint-barrels` pasan sobre el diff.
- Comprobaciones de CI locales: builds back/front, arranque del módulo, br:validate, manual:compile, processes:validate, test:esm-specifiers, boundary, contracts, manual, processes, catalog, packager, peer-singleton, cli:test y deriva del espejo: todas pasan.

PR: https://github.com/avvale/aurora-catalyst/pull/745

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #745
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-19T07:11:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
