---
id: T-267
title: >-
  Aplicar el signo de la base a impuestos y retenciones y agrupar el selector de
  impuestos de la línea
status: Done
assignee: []
created_date: '2026-10-13 15:54'
updated_date: '2026-10-13 17:31'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-18
dependencies: []
priority: high
type: bug
ordinal: 137001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en la revisión de una factura de compra, una línea de abono (COMMISSION -13,18) con IVA 10 % queda TAX_UNMATCHED, porque la casación trata toda cuota negativa como retención (BR-BPP-PURCHASE-INVOICE-HEADER-010). La suma del total resta siempre el valor absoluto de una retención (BR-012), lo que falla con base negativa. Además, el selector de impuestos de la línea muestra 18 opciones planas y alfabéticas: las retenciones quedan ocultas tras el scroll.
Evidencia: factura 123 (Novotel, Int Agen Canarias) en desarrollo; candidatesOf y businessPartnerPortalPurchaseInvoiceTaxContribution en business-partner-portal-purchase-invoice-tax-rules.function.ts.
Hecho cuando: el signo lo pone la base (impuesto suma, retención resta), y el selector agrupa por grupo fiscal con el nombre del catálogo.
Cambio OpenSpec: openspec/changes/purchase-invoice-tax-sign-and-grouped-selector/

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/
- frontend/src/@aurora/components/multiple-search-select/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
- blueprint/business-partner-portal/business-rules/purchase-invoice-header.md
- openspec/changes/purchase-invoice-tax-sign-and-grouped-selector/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una fila cuya cuota leída tiene el signo contrario al de su base solo considera retenciones como candidatas; con el mismo signo, cuota cero o sin cuota, considera todos los candidatos.
- [x] #2 La línea de abono COMMISSION -13,18 con IVA 10 % y cuota -1,32 casa con el IVA 10 % del catálogo, sin TAX_UNMATCHED.
- [x] #3 En la suma del total, un impuesto aporta signo(base) x |cuota| y una retención aporta -signo(base) x |cuota|, en la validación y en la derivación de la revisión.
- [x] #4 El selector de impuestos de la línea agrupa las opciones por grupo fiscal del catálogo, con el nombre del grupo como cabecera.
- [x] #5 Cada opción del selector muestra solo el nombre del impuesto del catálogo, sin añadir el porcentaje.
- [x] #6 au-multiple-search-select sin grupos se comporta igual que hoy en sus demás usos.
- [x] #7 Las reglas BR-BPP-PURCHASE-INVOICE-HEADER-010 y -012 del catálogo reflejan el nuevo modelo de signo.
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
Evidencia de los criterios (rama task/T-267):
1. candidatesOf en business-partner-portal-purchase-invoice-tax-rules.function.ts:122-126; tests de la regla 1 en su .spec.ts (signo contrario, mismo signo, cuota cero o nula, base nula o cero).
2. Test «matches VAT on a credit line…» en tax-rules.function.spec.ts:482; comprobado en desarrollo con la factura 123: COMMISSION −13,18 muestra 10 % −1,32 sin aviso.
3. businessPartnerPortalPurchaseInvoiceTaxContribution(amount, base, tax) en tax-rules.function.ts:143-157, usada por la validación y por derive-purchase-invoice-review.function.ts; tests del abono (−106) y de la derivación (−6 / −106).
4. taxOptionsOf en purchase-invoice-review.derive.ts:482-500, relación taxGroup en el fetcher; selector agrupado comprobado en desarrollo (VAT, IGIC, Withholdings, Other).
5. taxOptionOf devuelve el nombre del catálogo sin porcentaje (derive.spec.ts).
6. Rama plana sin cambios en multiple-search-select.component.ts; test «Ungrouped options keep the flat list» y specs previas en verde.
7. BR-BPP-PURCHASE-INVOICE-HEADER-019 y -020 activas (sustituyen a 010 y 012); br:validate 0 errores, 0 avisos.
Puertas: conformidad 35/35 escenarios; judgment-day con dos jueces aprobado (0 hallazgos graves); backend 1336 tests, frontend 222, packager 318.

## Registro de ejecución

- **Modo:** supervisada — trabajada en sesión interactiva; el diseño (signo por la base, agrupación por grupo fiscal, etiqueta) lo decidió el desarrollador en explore
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: supervisor
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #446
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-13 17:31
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
