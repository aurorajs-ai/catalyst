---
id: T-264
title: Deducir en la extracción el porcentaje del impuesto cuando el OCR no lo lee
status: Done
assignee: []
created_date: '2026-10-12 21:39'
updated_date: '2026-10-13 08:46'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-18
dependencies:
  - T-259
references:
  - T-259
priority: medium
type: feature
ordinal: 134001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: Azure a veces devuelve en TaxDetails solo la cuota, sin porcentaje ni base, aunque el PDF los imprime. La factura llega con una fila «Impuesto sin identificar», sin impuestos en las líneas y con el aviso «El total calculado no coincide con el total leído». Al asignar el impuesto a mano, la cuota se calcula sobre un estado parcial.
Evidencia: factura 2026/000001 (CORVELA, revisión de T-259 del 2026-10-12): TaxDetails = [{ Amount: 23.73 }] sin Rate ni NetAmount; el PDF imprime «IVA 10% · Base Imp/Net Amt: 237.27EUR · Iva/Vat: 23.73 EUR»; subtotal 237,27 + cuota 23,73 = total 261,00.
Hecho cuando: con una sola fila de desglose sin porcentaje ni base, cuyas cifras leídas cuadran y cuyo porcentaje deducido casa con un único impuesto de compras del catálogo, la extracción completa la fila y los impuestos de las líneas y deja una traza; en cualquier otro caso no deduce nada.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/shared/purchase-invoice-extraction/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/
- blueprint/business-partner-portal/purchase-invoice-trace.aurora.yaml
- blueprint/business-partner-portal/business-rules/supplier-document.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Solo se deduce si el desglose leído tiene exactamente una fila y esa fila no trae porcentaje ni base
- [x] #2 Solo se deduce si subtotal + cuota leídos cuadran con el total leído dentro de la tolerancia de la sociedad (o un céntimo sin sociedad)
- [x] #3 Un impuesto de compras del catálogo (puerto BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER) casa si subtotal × porcentaje / 100, redondeado al céntimo, queda dentro de la tolerancia de la cuota leída, sin retenciones y con la selección territorial de la validación de impuestos; solo se deduce si casa exactamente uno, y el porcentaje deducido es el del catálogo (cambiado en la revisión: cuota / subtotal a 2 decimales no casaba en tickets de menos de 100 €)
- [x] #4 Al deducir, la fila del desglose recibe base = subtotal leído y el porcentaje deducido; la cuota leída no cambia
- [x] #5 Al deducir, si las líneas venían con el impuesto incluido (vía 2 de BR-BPP-SUPPLIER-DOCUMENT-015), cada línea sin porcentaje recibe un impuesto con el porcentaje deducido
- [x] #6 Una deducción escribe en la misma transacción una traza nueva con el subtotal, la cuota, el total, la tolerancia y el porcentaje deducido
- [x] #7 Los valores deducidos se escriben en las filas de la factura y en extractedData, como los importes convertidos de T-259; ocrData no cambia
- [x] #8 Si falla cualquier condición no se deduce nada, no se escribe traza y la factura queda como hoy
- [x] #9 La regla de negocio de la extracción recoge la deducción con sus casos, incluido el de una factura al 10 % y al 21 % leída en una sola fila (porcentaje 14,3 % sin impuesto en el catálogo: no se deduce)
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
Evidencia de los criterios (rutas bajo backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/, commit 5d2b0d2c7):
- #1 deduce-breakdown-tax-rate.function.ts `businessPartnerPortalReadDeducibleBreakdown` (una fila, sin porcentaje ni base, con cuota); tests de forma en su spec.
- #2 misma función: suma subtotal + cuota contra el total con totalAmountTolerance, o 0,01 sin sociedad (servicio create-from-extraction).
- #3 `businessPartnerPortalDeduceBreakdownTaxRate`: casa por cuota con rowAmountTolerance, sin retenciones (WITHHOLDING_CATEGORIES) y con `businessPartnerPortalSelectTerritorialTaxes` extraída de candidatesOf; exactamente un candidato; porcentaje del catálogo. Catálogo leído por BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER solo si pasan #1 y #2. Tests: taxi 9,09/0,91 → 10; 12,34/2,59 → 21; 33,33/4,17 → 12,5 (no el cociente); Canarias 7 → IGIC; 15 % mezclado → nada; 3 % solo IGIC → nada; 4 céntimos fuera de la tolerancia de fila → nada.
- #4 map-invoice-ocr-result-to-purchase-invoice.function.ts: la fila recibe base = subtotal y el porcentaje; la cuota no cambia.
- #5 mismo mapper: solo con lectura TAX_INCLUSIVE, cada línea sin porcentaje recibe el deducido; test de precedencia (línea leída al 21 % con deducido 10 % → [21], [10]).
- #6 servicio: traza TAX_RATE_DEDUCED dentro de la transacción con subtotal, cuota, total, tolerancia y porcentaje; enum añadido en purchase-invoice-trace.aurora.yaml y sus generados.
- #7 el mapper escribe los mismos valores en filas y extractedData; test de servicio «writes the deduced values to extractedData, not to the OCR data».
- #8 cualquier condición fallida devuelve null: sin cambios, sin traza, catálogo sin leer cuando la forma no cuadra.
- #9 BR-BPP-SUPPLIER-DOCUMENT-016 en supplier-document.md, con el caso 10 % + 21 % en una sola fila (14,3 %, no se deduce).
Revisión: juez ciego + /code-review medium; 2 rondas de corrección (A–D y 1–4); re-juicio final APPROVED. Tests: 29 ficheros, 587 tests en shared/. br:validate 0/0; espejo regenerado sin deriva; test:packager 0 fallos.

PR: https://github.com/avvale/aurora-catalyst/pull/442

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #442
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-13 08:46
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
