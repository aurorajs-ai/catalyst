---
id: T-425
title: 'Paso 1: leer las líneas repetidas agrupadas con printedCount'
status: In Progress
assignee: []
created_date: '2026-11-19T19:28:00Z'
updated_date: '2026-11-19T20:29:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:business-partner-portal
milestone: m-21
dependencies: []
references:
  - /Users/carlos/Desktop/ocr-eval/bulk/group.main-run.mts
priority: medium
type: enhancement
ordinal: 297001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el paso 1 (Haiku) se salta o duplica líneas cuando una factura imprime muchas líneas idénticas (estancias de grupo de hotel: habitación, almuerzo y cena por persona y noche). La factura va a revisión con `TAX_ERROR` por `LINES_VS_SUBTOTAL` y hay que corregirla a mano.
Evidencia: banco `~/Desktop/ocr-eval/bulk` (2026-11-19). En las 31 facturas con 20+ líneas y una repetida 5+ veces, la suma de líneas cuadra en 16/31 con v9 y en 29/31 si el modelo devuelve cada línea distinta una vez con `printedCount` (Sonnet: 22/31 → 31/31). En las 815: 793 → 809, cabecera igual salvo 2 números de factura, mismos tokens. La cuenta del modelo coincidió con la capa de texto del PDF en 219/219 líneas: no hace falta librería. Caso origen: factura 450349 (2026/000024). Resultados: `results/p31-*` y `results/all-{base,group}-haiku`.
Hecho cuando: el paso 1 pide líneas distintas con `printedCount` y el mapeador guarda una posición por cada línea impresa.

Experimento T-351: sigue doc-14.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/anthropic/

Files to touch:
- backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts
- backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.ts
- backend/src/@app/business-partner-portal/anthropic/shared/types/business-partner-portal-anthropic-step-one-answer.types.ts
- cliter/business-partner-portal/business-rules/supplier-document.md
- cliter/business-partner-portal/CONTEXT.md
- cliter/business-rules-index.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El esquema de respuesta del paso 1 tiene printedCount (entero) en cada línea y el prompt de sistema pide una entrada por línea distinta con su printedCount; un descuento, comisión, anticipo o depósito lleva printedCount 1
- [ ] #2 BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION sube a step-one-v10 (BR-BPP-PURCHASE-INVOICE-HEADER-069)
- [ ] #3 El mapeador expande cada línea en printedCount líneas iguales, de modo que el resto del flujo (posiciones, comprobación LINES_VS_SUBTOTAL, paso 2) no cambia; un printedCount ausente, nulo o menor que 1 cuenta como 1
- [ ] #4 Tests del mapeador y de la petición que fallarían si se quitara la expansión o la regla del prompt
- [ ] #5 Regla de negocio nueva en supplier-document.md con @rule en el código, y CONTEXT.md actualizado a step-one-v10
- [ ] #6 La factura 450349 releída con el paso 1 guarda 46 posiciones (23 City Tax + 23 desayunos)
- [ ] #7 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #8 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
1. Catálogos consultados
- Reglas de negocio (bpp/supplier-document): BR-BPP-SUPPLIER-DOCUMENT-030 (descuento/anticipo = línea negativa), -034, -035 (prompt del paso 1), BR-BPP-PURCHASE-INVOICE-HEADER-069 (versión del prompt). Ninguna enuncia «una entrada por línea impresa»: sin contradicción.
- Reglas del harness (byPath backend/src/@app/**): HR-ACL-001 (la respuesta cruza la frontera de confianza: type guards, sin cast), HR-BARRELS-*. Sin VIOLATE.

2. Declaraciones
- Procesos afectados: None (el paso 1 sigue devolviendo una línea por línea impresa al resto del flujo).
- Reglas de negocio: mantiene 030, 034, 035, HEADER-069; Nueva BR-BPP-SUPPLIER-DOCUMENT-036 (líneas distintas con printedCount y expansión en el mapeador; step-one-v10).
- Reglas del harness: HR-ACL-001 COMPLY (printedCount se lee con type guard); HR-BARRELS-* COMPLY (sin ficheros nuevos).

3. Diseño
- A (elegida): el modelo devuelve cada línea distinta una vez con printedCount; el mapeador la expande en printedCount copias. Medido en banco: suma cuadra Haiku 29/31 vs 16/31 (v9); 809/815 vs 793/815; mismos tokens; la cuenta coincide con la capa de texto 219/219.
- B (descartada): relectura con aviso por grupo cuando la suma no cuadra: Sonnet arregla 8/15, Haiku 3/15 y empeora 6, 2-3x tokens; además es red de seguridad (regla de oro 2).
- C (descartada): leer la capa de texto del PDF con una librería: no aporta (0/219 diferencias) y 3/815 PDF no la tienen.
- Esquema: printedCount {type: integer} requerido en cada línea (no es unión: no cuenta para el límite de 16). Mapeador: ausente, nulo o < 1 cuenta como 1; un valor no entero o no numérico es mismatch (frontera de confianza, como readNumber). rawResponse guarda la respuesta agrupada tal cual.
- Test: Vitest, pnpm --filter aurora-back test src/@app/business-partner-portal/anthropic/

4. Pasos (TDD)
4.1 Test rojo del mapeador: printedCount 3 → 3 líneas iguales; ausente/null/0/-2 → 1; 2.5 o "3" → error. Implementar la expansión con flatMap.
4.2 Test rojo de la petición: el esquema tiene printedCount integer requerido; el prompt pide una entrada por línea distinta con printedCount y printedCount 1 para descuento, comisión, anticipo o depósito; versión step-one-v10. Implementar prompt, esquema y versión.
4.3 Regla BR-BPP-SUPPLIER-DOCUMENT-036 en supplier-document.md, índice regenerado, @rule en el código, CONTEXT.md a step-one-v10.
4.4 Relectura real de la factura 450349 con el paso 1: 46 posiciones.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Experimento T-351 (doc-14) — judgment-day, hallazgos graves verificados por el orquestador:
- Ronda 1 (1 juez): 1 CRITICAL verificado (ocrData guardaba la respuesta agrupada y el lector del paso 2 rechazaba la corrección del IVA de línea con NO_PRINTED_FIGURES; arreglo A elegido por el propietario: el lector expande printedCount, ocrData sigue crudo) + 1 WARNING real (espejo del packager sin regenerar). 1 WARNING teórico (sin tope de printedCount) → INFO, sin acción (YAGNI).
- Ronda 2 (1 juez, delta del arreglo + registro): 0 graves; registro resuelto; 1 SUGGESTION (sin test que una lector y validador) → INFO.
- AC #7: procesos sin cambios (review-supplier-invoice mantiene sus pasos); reglas: nueva BR-BPP-SUPPLIER-DOCUMENT-036, br:validate 0/0.
- AC #8: manual sin cambios (purchase-invoice-header.md: el usuario sigue viendo una línea por línea impresa).

- Ronda 3 (1 juez, commit 5fbdf519a: tope de 2.000 líneas expandidas en el mapeador del paso 1, pedido por la revisión de seguridad automática y aprobado por el propietario; máximo medido en 815 facturas: 171): 0 hallazgos. /code-review medium: 5 hallazgos sin código (sin incidente medido; el de deducciones idénticas medido: 0 pérdidas en 48 facturas).
<!-- SECTION:NOTES:END -->
