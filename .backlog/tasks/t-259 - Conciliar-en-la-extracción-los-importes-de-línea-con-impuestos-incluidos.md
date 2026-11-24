---
id: T-259
title: Conciliar en la extracción los importes de línea con impuestos incluidos
status: Done
assignee: []
created_date: '2026-10-12 08:59'
updated_date: '2026-10-12 21:41'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-18
dependencies:
  - T-154
references:
  - T-154
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 129001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: hay facturas que imprimen los importes de línea con el impuesto incluido y el desglose de base e impuesto al pie. La extracción guarda esos importes brutos como netos, así que la suma de las líneas no cuadra con el subtotal leído y la revisión parte de cifras falsas.
Evidencia: factura 2026/000001 (NOVOTEL, 2026-10-12, revisión de T-154): las líneas suman 261,00 = total leído, mientras el subtotal leído es 237,27 y la cuota 23,73 (IVA 10 %).
Hecho cuando: la extracción prueba las dos lecturas (líneas netas o con impuesto incluido), elige la que cuadra con los totales leídos y guarda en cada celda el importe neto, dejando constancia en una traza.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/shared/purchase-invoice-extraction/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/
- blueprint/business-partner-portal/purchase-invoice-trace.aurora.yaml
- blueprint/business-partner-portal/business-rules/supplier-document.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Si la suma de las líneas cuadra con el subtotal leído, dentro de la tolerancia de la sociedad (o un céntimo sin sociedad), los importes de línea se guardan como se leyeron
- [x] #2 Si la suma cuadra con el total leído y no con el subtotal, cada importe se pasa a neto: con el porcentaje de la línea si lo trae, y si no, proporcionalmente por subtotal/total con el resto del redondeo en la línea mayor, de modo que la suma sea exactamente el subtotal
- [x] #3 Si no cuadra con ninguno, los importes se guardan como se leyeron y la revisión muestra los avisos
- [x] #4 Los importes convertidos se escriben en positionTotal y en las posiciones de extractedData; ocrData no cambia
- [x] #5 Una conversión escribe la traza LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED con los importes antes y después
- [x] #6 La regla de negocio de la extracción recoge las tres vías con sus casos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Evidencia de los criterios

- #1: `business-partner-portal-reconcile-invoice-line-amounts.function.ts:58` (vía AS_READ); tolerancia de la sociedad o 0,01 en `business-partner-portal-purchase-invoice-create-from-extraction.service.ts:79-81`; tests 'keeps the amounts as read' y 'compares the sums with the total tolerance of the legal entity of the document'.
- #2: reconciliador, conversión con el porcentaje de la línea o proporcional, resto en la línea mayor; tests NOVOTEL (261,00 → 237,27) con y sin porcentaje, resto positivo, negativo y mixto. Un resto mayor que la tolerancia más medio céntimo por línea no es redondeo y sigue la vía 3 (casos 20 y 21 de la regla).
- #3: vía UNMATCHED sin código nuevo; el aviso `TOTAL_AMOUNT_MISMATCH` (`LINES_VS_SUBTOTAL`) ya lo emite la validación de T-148.
- #4: el mapeador escribe el importe conciliado en `positionTotal` y en `extractedData.positions`; test 'does not touch the OCR result it maps'; `ocrData` pasa sin cambios.
- #5: traza `LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED` en la misma transacción, con antes/después por posición; test 'stores the net amounts and writes the conversion trace in the same transaction'.
- #6: BR-BPP-SUPPLIER-DOCUMENT-015 (sustituye a 013) con 21 casos; `br:validate` 0 errores, 0 warnings.
- DoD #1: `pnpm --filter aurora-back test src/@app/business-partner-portal/shared/purchase-invoice-extraction/` → 4 ficheros, 83 tests en verde.
- DoD #2: Prettier limpio en el diff (salvo `@api/graphql.ts`, que ya falla en main); `hr:lint-barrels` sin violaciones nuevas (326 frente a 328 con los imports profundos); sonda `test/app.e2e-spec.ts` en verde, sin ciclo de barrels.
- Revisión: judgment-day (1 juez, 3 rondas) + /code-review medium.

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised de la tarea
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #441
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-12 21:41
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
