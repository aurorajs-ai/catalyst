---
id: T-265
title: >-
  Sacar de la bandeja de documentos de proveedor los documentos ya enlazados a
  una factura
status: Done
assignee: []
created_date: '2026-10-12 22:01'
updated_date: '2026-10-13 15:41'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-16
dependencies:
  - T-264
references:
  - T-264
priority: medium
type: enhancement
ordinal: 135001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la bandeja «Documentos de proveedor» del back office muestra también los documentos que ya tienen factura de compra. Debe ser la bandeja de documentos por procesar: una vez creada la factura, el control pasa a la pantalla de facturas de compra.

Evidencia: el enlace documento→factura (`business-partner-portal-purchase-invoice-create-from-extraction.service.ts:141`) deja el documento en `PROCESSED` (`classify()` del worker de extracción). El estado `LINKED` y `linkedAt` están declarados en `supplier-document.aurora.yaml` pero ningún código los escribe. La lista no aplica ningún filtro.

Hecho cuando: un documento con factura enlazada está en `LINKED` y no aparece en la bandeja del back office; `DISCARDED`, `REJECTED` y `ERROR` siguen visibles, y la lectura del proveedor no cambia.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/shared/purchase-invoice-extraction/ src/@app/business-partner-portal/supplier-document/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/
- backend/src/database/migrations/
- frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-list.component.ts
- blueprint/business-partner-portal/business-rules/supplier-document.md
- blueprint/business-rules-index.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Cuando la extracción crea la factura, el documento pasa a LINKED y recibe linkedAt en la misma transacción que el enlace
- [x] #2 La bandeja del back office excluye los documentos LINKED mediante el constraint de usePaginatedDataTable; DISCARDED, REJECTED y ERROR siguen visibles
- [x] #3 La lectura del proveedor (supplier-document/tenant/paginate) sigue devolviendo todos sus documentos, también los LINKED
- [x] #4 Una migración --custom pasa a LINKED (con linkedAt) los documentos existentes que ya tienen purchaseInvoiceHeaderId
- [x] #5 El catálogo de reglas refleja el nuevo estado final: BR-BPP-SUPPLIER-DOCUMENT-015 deja de afirmar PROCESSED para un documento con factura, y el código cita la regla vigente con @rule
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
Evidencia de los criterios (commit b5123b769):
- #1 `...create-from-extraction.service.ts`: `status: LINKED` y `linkedAt` se aplican sobre `documentOutcome` dentro del mismo `db.transaction` que el enlace; spec del servicio en verde.
- #2 Handlers back office `paginate`, `get` y `find` combinan `status ne LINKED` en el `constraint` con `businessPartnerPortalExcludeLinkedSupplierDocuments` (`@rule 017`); un spec por handler. `find-by-id` no filtra (lo usa la revisión de la factura). DISCARDED, REJECTED y ERROR siguen visibles.
- #3 La lectura tenant (`supplier-document/tenant/paginate`) no cambia: tiene su propio handler.
- #4 Migración `--custom` `20261013085856_link-supplier-documents-with-invoice`: todo documento con `purchase_invoice_header_id` pasa a LINKED con `linked_at = COALESCE(linked_at, processed_at, updated_at, created_at)`. Aplicada en la BD de desarrollo: 2 documentos PROCESSED → LINKED.
- #5 BR-015 derogada; la nueva BR-018 lleva el estado final LINKED; las citas `@rule` pasan de 015 a 018. `br:validate`: 0 errores, 0 warnings.

DoD: tests acotados 25 ficheros / 351 tests en verde; Prettier limpio sobre los ficheros de la tarea; `hr:lint-barrels` sin violaciones blocking en lo staged (los HR-BARRELS-004 son imports previos). Espejo regenerado y `pnpm test:packager` 304/304.

Revisión: judgment-day (2 jueces, por la migración) aprobado; `/code-review medium`: hallazgo 1 corregido (update rechaza un payload con `status: LINKED` y el formulario ya no ofrece LINKED; regla 017 ampliada); hallazgos 2, 3, 6 y 7 aplazados a T-266; 4 y 5 rechazados (4 lo decidió el responsable). Prueba manual con el responsable en el servidor del worktree: correcta.

Nota: «Files to touch» citaba el componente de lista del front; el filtro acabó en el backend por decisión del responsable, y el único cambio de front es quitar LINKED del selector del formulario.

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised; migración de datos y decisiones de diseño del responsable
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day, code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #444
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-13 15:41
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
