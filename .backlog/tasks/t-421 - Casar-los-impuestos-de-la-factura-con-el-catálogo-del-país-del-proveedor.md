---
id: T-421
title: Casar los impuestos de la factura con el catálogo del país del proveedor
status: In Progress
assignee: []
created_date: '2026-11-18T09:44:00Z'
updated_date: '2026-11-18T09:55:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
priority: high
type: bug
ordinal: 293001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la validación fiscal de PROCESSING casa cada fila de impuesto con el catálogo fiscal_tax del país y del territorio de la SOCIEDAD. Una factura trae los impuestos del país del PROVEEDOR (o un 0 % intracomunitario o exento), así que una factura extranjera se casa con un impuesto de otro país y llega a SAP con un código de impuesto equivocado.

Evidencia: factura 2026/000012 (Malpensa Gestioni, Italia, id 9fcacacc-2553-4a58-ac3b-7424f1cfea61) a la sociedad española A84523505: su 10 % se casaría con el IVA español del 10 %. Código: business-partner-portal-purchase-invoice-tax-validation.service.ts:69 lee el catálogo por legalEntity.countryId y :119 el territorio por legalEntity.administrativeAreaLevel1Id. Regla actual: BR-BPP-PURCHASE-INVOICE-HEADER-077. El país y el territorio del proveedor están en su dirección de facturación del maestro (partner_address.country_id y administrative_area_level_1_id). Decisión del usuario (2026-11-18): el casado usa el país del proveedor; una fila sin casar sigue la opción sendWithUnmatchedTaxes.

Hecho cuando: cada fila se casa con el catálogo de compras activo del país y del territorio del proveedor asignado, y sendWithUnmatchedTaxes / sendWithAmbiguousTaxes de la sociedad siguen decidiendo las filas sin casar y ambiguas.

Experimento: vía directa con plan (doc-14).

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.ts
- cliter/business-partner-portal/business-rules/
- cliter/business-partner-portal/CONTEXT.md
- cliter/business-partner-portal/manual/
- cliter/business-rules-index.json
- docs/business-rules/
- packages/cli/src/templates/backend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada fila de impuesto sin taxId guardado, de línea o del desglose, se casa con el catálogo fiscal_tax de compras activo del país del proveedor asignado (su dirección de facturación del maestro), no con el de la sociedad; la factura Malpensa (proveedor italiano, sociedad española) casa su 10 % con el IVA italiano — documentado en una regla que sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-077
- [ ] #2 El territorio es el del proveedor (administrative_area_level_1 de su dirección de facturación): con territorio, los impuestos de ese territorio si hay alguno al porcentaje y si no los nacionales (un proveedor de Canarias casa con el IGIC); con administrative_area_level_1 a null, solo los nacionales — documentado en la misma regla
- [ ] #3 Una fila sin casar en el catálogo del país del proveedor (también un país sin impuestos dados de alta) deja TAX_UNMATCHED y pone TAX_ERROR salvo con sendWithUnmatchedTaxes de la sociedad; las ambiguas siguen sendWithAmbiguousTaxes — documentado en la misma regla
- [ ] #4 Sin proveedor asignado no se evalúan los impuestos: el control no corre, no casa ninguna fila y la factura no lleva TAX_ERROR (quita uno que dejara una ejecución anterior); el único fallo es el de proveedor no encontrado — documentado en la misma regla
- [ ] #5 La previsualización de la revisión casa con el mismo catálogo que PROCESSING (mismo país y territorio del proveedor)
- [ ] #6 La regla, CONTEXT.md y el manual dejan claro que sendWithUnmatchedTaxes está pensado para cuando los datos del proveedor no son precisos y falta lo que permite ubicarlo fiscalmente (dirección de facturación sin país o sin territorio), de modo que sus filas no casan con el catálogo
- [ ] #7 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #8 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo), incluido el fallo de impuesto sin casar o país sin impuestos y su solución (crear o corregir el impuesto en el país del proveedor y reprocesar) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
