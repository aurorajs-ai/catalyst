---
id: T-267
title: >-
  Aplicar el signo de la base a impuestos y retenciones y agrupar el selector de
  impuestos de la línea
status: In Progress
assignee: []
created_date: '2026-10-13 15:54'
updated_date: '2026-10-13 16:05'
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
- cliter/business-partner-portal/business-rules/purchase-invoice-header.md
- openspec/changes/purchase-invoice-tax-sign-and-grouped-selector/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una fila cuya cuota leída tiene el signo contrario al de su base solo considera retenciones como candidatas; con el mismo signo, cuota cero o sin cuota, considera todos los candidatos.
- [ ] #2 La línea de abono COMMISSION -13,18 con IVA 10 % y cuota -1,32 casa con el IVA 10 % del catálogo, sin TAX_UNMATCHED.
- [ ] #3 En la suma del total, un impuesto aporta signo(base) x |cuota| y una retención aporta -signo(base) x |cuota|, en la validación y en la derivación de la revisión.
- [ ] #4 El selector de impuestos de la línea agrupa las opciones por grupo fiscal del catálogo, con el nombre del grupo como cabecera.
- [ ] #5 Cada opción del selector muestra solo el nombre del impuesto del catálogo, sin añadir el porcentaje.
- [ ] #6 au-multiple-search-select sin grupos se comporta igual que hoy en sus demás usos.
- [ ] #7 Las reglas BR-BPP-PURCHASE-INVOICE-HEADER-010 y -012 del catálogo reflejan el nuevo modelo de signo.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
