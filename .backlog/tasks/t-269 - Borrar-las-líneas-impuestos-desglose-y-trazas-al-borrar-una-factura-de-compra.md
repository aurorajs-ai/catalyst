---
id: T-269
title: >-
  Borrar las líneas, impuestos, desglose y trazas al borrar una factura de
  compra
status: Done
assignee: []
created_date: '2026-10-13 21:41'
updated_date: '2026-10-13 22:42'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-18
dependencies: []
references:
  - T-268
priority: medium
type: bug
ordinal: 139001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Al borrar una factura de compra (API o acción DELETE del motor de reglas) se borran la cabecera, sus campos personalizados (FK ON DELETE CASCADE) y el documento de proveedor vinculado (T-268). Las tablas hijas quedan huérfanas en la base de datos:

- purchase-invoice-position (líneas): purchase_invoice_header_id sin FK (avoidConstraint: true en el YAML).
- purchase-invoice-position-tax (impuestos de cada línea): cuelga de la línea, sin FK.
- purchase-invoice-tax-breakdown (desglose de impuestos): sin FK.
- purchase-invoice-trace (trazas): sin FK.

Nada escucha businessPartnerPortal.purchaseInvoiceHeader.deleted y el servicio de borrado no toca estas tablas. Decisión del usuario: al borrar la factura se borra todo lo relacionado.

Los borrados de las hijas ocurren dentro de la misma transacción que el borrado de la cabecera (el handler de la API y la transacción del motor de reglas ya existen desde T-268).

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/

Files to touch:
- backend/src/@app/business-partner-portal/purchase-invoice-header/application/delete/
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts
- blueprint/business-partner-portal/business-rules/purchase-invoice-header.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Borrar una factura por la API borra sus líneas, los impuestos de esas líneas, su desglose de impuestos y sus trazas
- [x] #2 La acción DELETE del motor de reglas borra las mismas tablas hijas que la API
- [x] #3 Los borrados de las hijas y de la cabecera ocurren en una sola transacción: si uno falla, no se borra nada
- [x] #4 Las líneas, el desglose y las trazas de otras facturas no se tocan
- [x] #5 Una regla de negocio nueva en purchase-invoice-header.md recoge el borrado en cascada y el código la cita con @rule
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
Evidencia de los criterios (commit 70fe355c8):
- AC1: delete-purchase-invoice-header-by-id.service.ts borra impuestos de línea (in: ids de las líneas), líneas, desglose y trazas por purchaseInvoiceHeaderId; test 'deletes the lines, the taxes of those lines, the tax breakdown and the traces of THIS invoice, in the caller transaction'.
- AC2: la acción DELETE del motor de reglas llama al mismo servicio (rules-engine.registration.ts ~263); tras un DELETE con éxito no se escribe ninguna fila RULE_ACTION (rules-evaluation.service.ts:97; tests 'writes no trace for an invoice a DELETE removed…' y 'still records the trace when the DELETE failed').
- AC3: todos los borrados usan las repositoryOptions de la transacción del llamador; test 'propagates a failing dependent delete without deleting the invoice'.
- AC4: el spec comprueba los filtros exactos { purchaseInvoiceHeaderId: { eq } } y { purchaseInvoicePositionId: { in } }.
- AC5: BR-BPP-PURCHASE-INVOICE-HEADER-022 nueva y BR-016 caso 4 actualizada; @rule en el JSDoc de los dos servicios; br:validate 0 errores, 0 avisos.
- DoD: 26 ficheros / 397 tests en purchase-invoice-header/ y purchase-invoice-trace/; Prettier limpio; hr:lint-barrels sin violaciones blocking (los 3 avisos son imports hoja de supplier-document de T-268, intencionados por el ciclo).

## Registro de ejecución

- **Modo:** supervisada — la tarea lleva mode:supervised
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #449
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-13 22:42
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
