---
id: T-425
title: 'Paso 1: leer las líneas repetidas agrupadas con printedCount'
status: Done
assignee: []
created_date: '2026-11-19T19:28:00Z'
updated_date: '2026-11-19T22:19:00Z'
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
- blueprint/business-partner-portal/business-rules/supplier-document.md
- blueprint/business-partner-portal/CONTEXT.md
- blueprint/business-rules-index.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El esquema de respuesta del paso 1 tiene printedCount (entero) en cada línea y el prompt de sistema pide una entrada por línea distinta con su printedCount; un descuento, comisión, anticipo o depósito lleva printedCount 1
- [x] #2 BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION sube a step-one-v10 (BR-BPP-PURCHASE-INVOICE-HEADER-069)
- [x] #3 El mapeador expande cada línea en printedCount líneas iguales, de modo que el resto del flujo (posiciones, comprobación LINES_VS_SUBTOTAL, paso 2) no cambia; un printedCount ausente, nulo o menor que 1 cuenta como 1
- [x] #4 Tests del mapeador y de la petición que fallarían si se quitara la expansión o la regla del prompt
- [x] #5 Regla de negocio nueva en supplier-document.md con @rule en el código, y CONTEXT.md actualizado a step-one-v10
- [x] #6 La factura 450349 releída con el paso 1 guarda 46 posiciones de las líneas repetidas (23 City Tax + 23 desayunos); el depósito leído como línea queda en T-428
- [x] #7 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #8 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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

## Registro de ejecución

- **Modo:** supervisada — el propietario la trabajó en sesión con /task T-425
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #747
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-19T20:43:00Z

---

2026-11-19, decisión del propietario: el criterio #6 pasa a medir solo las 46 posiciones de las líneas repetidas. La relectura step-one-v10 de la factura 450349 da 23 City Tax + 23 desayunos correctos más «Depósito Recibo» −1.632 leído como línea (47 posiciones). El depósito es otro defecto, con incidentes medidos y otra regla (BR-BPP-SUPPLIER-DOCUMENT-030): se separa en T-428.

---

created: 2026-11-19T20:44:00Z

---

Evidencia de los criterios (rama task/T-425, commits 9816114e9 y 5fbdf519a):
#1 types/business-partner-portal-anthropic-step-one-answer.types.ts (printedCount integer requerido) y build-step-one-request.function.ts:37 (regla de líneas distintas; printedCount 1 para descuento, comisión, anticipo o depósito).
#2 build-step-one-request.function.ts:29 = step-one-v10; test 'pins the prompt version recorded in every reading'.
#3 map-step-one-answer.function.ts expandPrintedLines (ausente/nulo/<1 = 1; tope de 2.000 líneas expandidas). El lector del paso 2 (read-printed-invoice-figures.function.ts) expande ocrData igual, así que LINES_VS_SUBTOTAL y la corrección del IVA de línea no cambian (juez ronda 2: resuelto).
#4 Tests nuevos en los spec del mapeador, de la petición y del lector; el juez confirmó que cada uno falla si se quita la lógica.
#5 BR-BPP-SUPPLIER-DOCUMENT-036 en supplier-document.md; @rule en la constante de versión, el mapeador y el lector; CONTEXT.md:209 = step-one-v10.
#6 Relectura real (claude-haiku-5-5, step-one-v10, 2026-11-19, ~/Desktop/ocr-eval/bulk/results/t425-450349.json): 23 City Tax + 23 Standard Desayuno Grupo = 46 posiciones de líneas repetidas; el depósito leído como línea queda en T-428.
#7 Procesos sin cambios (review-supplier-invoice mantiene sus pasos); reglas: actualizados BR-BPP-SUPPLIER-DOCUMENT-036 (nueva); br:validate 0 errores, 0 avisos.
#8 Manual sin cambios (purchase-invoice-header.md: el usuario sigue viendo una línea por línea impresa).
DoD #1: pnpm --filter aurora-back test src/@app/business-partner-portal/anthropic/ → 242/242 (bpp completo 2597/2597). DoD #2: Prettier --check limpio; hr:lint-barrels sin violaciones (gancho del commit).

---

created: 2026-11-19T22:19:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
