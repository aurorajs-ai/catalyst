---
id: T-148
title: >-
  Casar los impuestos leídos con el catálogo y validar la aritmética de la
  factura
status: Done
assignee: []
created_date: '2026-09-18 20:46'
updated_date: '2026-10-07 20:48'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies:
  - T-124
  - T-127
  - T-147
  - T-211
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 26001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F4) casa cada impuesto leído con el catálogo y valida las sumas. Una ambigüedad o un descuadre mandan la factura a revisión.
Evidencia: PRD IAG7 F4 y F6, reglas de signo: el IVA suma, las retenciones restan, los suplidos van fuera de la base. Diseño de las dos reglas acordado con el propietario el 2026-09-28 en la sesión de T-124.
Hecho cuando: una factura extraída queda con sus impuestos por línea y su desglose, o en revisión con todos sus motivos.

Regla 1, candidatos (por cada impuesto leído, en las líneas de T-126 y en el desglose de T-127):
candidatos = impuestos del catálogo con scope = PURCHASES, country = país de la sociedad receptora, isActive = true, percentage = porcentaje leído redondeado a 2 decimales, y, si la cabecera tiene posición fiscal, elegibles para esa posición en tax_fiscal_position.
- 1 candidato: la fila toma ese taxId.
- 0 candidatos: la fila queda sin casar (taxId vacío). Con legalEntity.sendWithUnmatchedTaxes = false, revisión con motivo TAX_UNMATCHED; con true, sigue el flujo y la trazabilidad lo registra.
- 2 o más candidatos: revisión con motivo TAX_AMBIGUOUS y los códigos de los candidatos. Un ambiguo nunca se envía, sea cual sea el flag.
Se usa el país de la sociedad, no el del proveedor, porque el impuesto soportado se declara en el país de quien recibe la factura.

Regla 2, cuota = base × porcentaje (por cada fila de impuesto, independiente del catálogo y del flag):
cuota esperada = redondear(base × porcentaje / 100, 2 decimales); si |cuota esperada − cuota leída| supera la tolerancia de redondeo configurable, revisión con motivo TAX_AMOUNT_MISMATCH. En la línea la base es su importe neto; en el desglose, la base de la fila.

Las reglas no se paran en el primer fallo: se ejecutan todas y la factura va a revisión con todos los motivos a la vez.

Test command: pnpm --filter aurora-back test business-partner-portal/shared

Files to touch:
- backend/src/@app/business-partner-portal/shared/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La regla de candidatos filtra por scope PURCHASES, país de la sociedad receptora, isActive, porcentaje leído y posición fiscal de la cabecera (si la tiene): 1 candidato casa, 0 deja la fila sin casar y aplica legalEntity.sendWithUnmatchedTaxes (false: revisión TAX_UNMATCHED; true: sigue y la trazabilidad lo registra), 2 o más van siempre a revisión TAX_AMBIGUOUS con los códigos de los candidatos
- [x] #2 Un impuesto leído sin casar queda en la factura con su porcentaje, su importe y su texto, y taxId vacío
- [x] #3 Los importes se redondean a la escala del campo antes de comparar y antes de persistir
- [x] #4 Las reglas se ejecutan todas y la factura va a revisión con todos los motivos a la vez
- [x] #5 El mismo validador es el que usa la pantalla de edición al guardar
- [x] #6 Tests con los casos: 21 % nacional casado; base 100, 0 % y cuota 21 (TAX_AMOUNT_MISMATCH); 0 % sin posición fiscal (TAX_AMBIGUOUS); 7 % sin candidato con el flag a false (TAX_UNMATCHED) y a true (sigue); base 33,33 al 21 % con cuota 7,00 (casa por redondeo); retención de IRPF; suplido; factura sin impuestos
- [x] #7 Cada fila de impuesto cumple cuota = redondear(base × porcentaje / 100, 2) dentro de legalEntity.rowAmountTolerance; si no, revisión TAX_AMOUNT_MISMATCH, aunque el impuesto no case
- [x] #8 Se valida suma de líneas igual a base, y base más IVA menos retenciones más suplidos igual a total, dentro de legalEntity.totalAmountTolerance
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
2026-09-28 (sesión de T-124): el tipo de operación pasa a llamarse posición fiscal (fiscal-position) y el catálogo sigue el modelo de FacturaDirecta (grupo, categoría funcional, un solo ámbito). El signo lo decide la categoría: WITHHOLDING y RENTAL_WITHHOLDING restan, PASS_THROUGH va fuera de la base. El comportamiento con impuestos sin casar se configura por sociedad (T-211). Pendiente del equipo de SAP: qué hace su SAP con un 0 %, con las retenciones (tipo + código) y con el recargo de equivalencia junto a un IVA.

2026-09-28 (sesión de T-124): el impuesto tiene un territorio opcional (administrativeAreaLevel1Id en fiscal/tax: IGIC en Canarias ES-CN, IPSI en Ceuta ES-CE y Melilla ES-ML, IVA regional en Madeira PT-MA y Azores PT-AC). La regla de candidatos filtra por territorio antes que por país: si hay impuestos para la región de la sociedad receptora (legalEntity.administrativeAreaLevel1Id), se usan esos; si no, los del país sin región. Dentro del IGIC, el tipo cero (0 %, STANDARD_VAT) y el exento (0 %, EXEMPT_VAT) siguen siendo ambiguos por porcentaje: los desempataría el texto legal de la factura (label). Es el mismo caso que la compra intracomunitaria de bienes frente a servicios. Las facturas de proveedores de Canarias, Ceuta y Melilla a sociedades peninsulares son extracomunitarias a efectos de IVA.

2026-10-07 (sesión interactiva, rama task/T-148). Evidencia por criterio:
- #1 candidatos: `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts` (`candidatesOf`): scope PURCHASES + país + isActive en el adaptador `backend/src/@bridges/fiscal/tax/adapters/fiscal-purchase-tax-reader.adapter.ts`; porcentaje, territorio y posición fiscal en el núcleo. 1 casa, 0 aplica sendWithUnmatchedTaxes (TAX_UNMATCHED o traza con detail.sent=true), 2+ TAX_AMBIGUOUS con los códigos. Paso nuevo de la identificación tras duplicate.
- #2 sin casar: el servicio solo escribe taxId; porcentaje, importe y texto quedan intactos.
- #3 redondeo: `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-round-amount.function.ts`, usado al comparar y en el mapper de la extracción.
- #4 todos los motivos: el núcleo no corta en el primer fallo; test «collects every reason at once».
- #5 reutilizable: función pura exportada sin E/S (`businessPartnerPortalValidatePurchaseInvoiceTaxes`); la pantalla de T-154 la llamará al guardar.
- #6 tests: los ocho casos del criterio en `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/*.spec.ts` (333 tests verdes en business-partner-portal/shared).
- #7 cuota por fila: regla 2 con rowAmountTolerance, compara magnitudes, también en filas sin casar.
- #8 totales: líneas (positionTotal) = subtotal y subtotal + desglose = total con totalAmountTolerance; sin desglose usa el taxAmount de la cabecera.
Decisiones del propietario en la sesión: retención casada resta siempre |cuota|, el resto suma la cuota leída con su signo; impuestos indirectos por región primero y retenciones nacionales siempre candidatas; cuota negativa deja solo retenciones; un taxId ya guardado se respeta al repetir la identificación. Reglas BR-BPP-PURCHASE-INVOICE-HEADER-010..012.
Verificación: judgment-day (1 juez + 2 re-juicios) APROBADO; /code-review medium con hallazgos verificados y corregidos.

## Registro de ejecución

- **Modo:** supervisada — el propietario nombró la tarea en una sesión interactiva (/task T-148)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #415
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-07 20:48
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Validador de impuestos de la factura extraída como paso de la identificación: casa cada impuesto leído con el catálogo fiscal (región, retenciones nacionales, posición fiscal, desempate por signo), valida cuota por fila y totales, y manda a revisión con todos los motivos. BR-BPP-PURCHASE-INVOICE-HEADER-010..012. PR #415.
<!-- SECTION:FINAL_SUMMARY:END -->
