---
id: T-429
title: ocrData del documento de proveedor de solo lectura en la API
status: In Progress
assignee: []
created_date: '2026-11-20T00:46:00Z'
updated_date: '2026-11-21T17:57:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-21
dependencies:
  - T-428
references:
  - https://github.com/avvale/aurora-catalyst/pull/749
priority: medium
type: enhancement
ordinal: 301001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Experimento T-351: sigue doc-14.

Problema: `supplier-document.ocrData` es la respuesta cruda del modelo y solo debe llegar por los adaptadores de extracción, pero la API la acepta como entrada en el create y en la primera escritura del update. Un administrador puede guardar un `ocrData` arbitrario que después leen el paso 2 y la revisión.

Evidencia: `supplier-document.module.yaml:214` declara `ocrData` sin `readOnly`; los inputs `BusinessPartnerPortalCreateSupplierDocumentInput` y `...UpdateSupplierDocumentByIdInput` lo exponen (`supplier-document.graphql:203, 236`); el update solo rechaza una segunda escritura (BR-BPP-SUPPLIER-DOCUMENT-005). Origen: revisión de seguridad del tope de `printedCount` (PR #749). `extractedData` ya resuelve lo mismo con `readOnly: true` (`purchase-invoice-header.module.yaml:419`).

Hecho cuando: `ocrData` lleva `readOnly: true` en el YAML, la API no lo acepta como entrada, el worker de extracción lo sigue escribiendo y una regla nueva sustituye a BR-BPP-SUPPLIER-DOCUMENT-005.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/supplier-document/

Files to touch:
- cliter/business-partner-portal/supplier-document.module.yaml
- backend/src/@api/business-partner-portal/supplier-document/
- backend/src/@app/business-partner-portal/supplier-document/
- frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/
- frontend/src/app/aurora.types.ts
- backend/src/@api/graphql.ts
- cliter/business-partner-portal/business-rules/supplier-document.md
- cliter/business-rules-index.json
- docs/business-rules/INDEX.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `ocrData` lleva `readOnly: true` en `supplier-document.module.yaml` y el módulo está regenerado con `catalyst generate`
- [ ] #2 Los inputs de create, update por id y update masivo del documento de proveedor no aceptan `ocrData` (REST y GraphQL)
- [ ] #3 El worker de extracción sigue guardando `ocrData`
- [ ] #4 El formulario de administración no envía `ocrData` al guardar
- [ ] #5 Regla nueva que sustituye a BR-BPP-SUPPLIER-DOCUMENT-005, con -005 derogada y citas @rule actualizadas
- [ ] #6 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #7 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
