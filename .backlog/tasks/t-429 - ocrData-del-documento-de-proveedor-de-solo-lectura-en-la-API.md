---
id: T-429
title: ocrData del documento de proveedor de solo lectura en la API
status: In Progress
assignee: []
created_date: '2026-11-20T00:46:00Z'
updated_date: '2026-11-21T18:03:00Z'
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

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Experimento T-351: vía directa con plan (doc-14).

1. Catálogos
- Reglas de negocio: BR-BPP-SUPPLIER-DOCUMENT-005 (escritura única de `ocrData` en el handler de update por id) queda sustituida. Las demás que nombran `ocrData` (supplier-document.md: -0xx que dicen «ocrData no cambia», p. ej. líneas 429, 480, 776, 807; purchase-invoice-header.md) se mantienen: describen al pipeline, que sigue escribiendo por los servicios. Solo cambia su referencia a -005 si el texto la necesita para seguir siendo cierto.
- Reglas del harness por `byPath`: HR-CODEGEN-001 (generados editables, .origin reconcilia), HR-PERSISTENCE-001 (delta con Obj.diffAtomic), HR-FLOWS-001, HR-BARRELS-*, HR-MODES-001 (informativa). Ningún VIOLATE previsto.

2. Declaraciones
- Procesos afectados: None previsto (`processes.yaml` de business-partner-portal no nombra `ocrData`); se confirma con `/processes:check`.
- Reglas de negocio: deroga BR-BPP-SUPPLIER-DOCUMENT-005; Nuevas: BR-BPP-SUPPLIER-DOCUMENT-040 (id provisional: comprobar origin/main antes del PR) — «`ocrData` es de solo lectura en la API: ningún create, update por id ni update masivo de la API lo acepta (400 del field-schema); solo el pipeline de extracción lo escribe, por los servicios de aplicación, y solo cuando estaba a null».
- Reglas del harness: COMPLY HR-CODEGEN-001 (regen + reconciliación de .origin), COMPLY HR-PERSISTENCE-001 (el handler sigue con Obj.diffAtomic), resto None.

3. Diseño
- Medido en el código: los handlers de escritura generados llevan `@ApplySchema` y `sanitize-record.function.ts:143` (core-back) rechaza con 400 toda clave `readOnly` presente en el payload, en REST y GraphQL. Los servicios no llevan el decorador, así que el worker de extracción y `BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionService` siguen escribiendo `ocrData` por `BusinessPartnerPortalUpdateSupplierDocumentByIdService`.
- Enfoque único: `readOnly: true` en el YAML + `catalyst generate`. Se descartó tocar el generador (el hueco REST supuesto no existe) y mantener la región BR-005 del handler (queda inalcanzable: el decorador rechaza la clave antes).
- La comprobación del worker «si ya hay `ocrData`, no extraer» (worker.ts:122) se mantiene y pasa a citar la regla nueva.
- Test: Vitest, `pnpm --filter aurora-back test src/@app/business-partner-portal/supplier-document/`.

4. Pasos (TDD)
1. Test rojo: el handler de update por id y el de create rechazan con BadRequestException un payload con `ocrData` (el field-schema aún no lo marca readOnly).
2. YAML `readOnly: true` en `ocrData` (descripción: quitar «write-once… the update-by-id handler rejects…», decir readOnly y que solo lo escribe el pipeline) → `catalyst generate` del módulo → reconciliar .origin (back, front, `graphql.ts`, `aurora.types.ts`). Test verde.
3. Quitar la región BR-005 del handler de update y su spec; adaptar el spec del worker (describe «write-once ocrData») a la regla nueva.
4. Test: el worker sigue persistiendo `ocrData` por el servicio (el spec existente debe seguir verde).
5. Frontend: comprobar que el formulario de administración no envía `ocrData` (el input generado ya no lo tiene; un envío daría 400).
6. Regla nueva + derogación de -005 con `catalyst-business-rules-guard`; citas `@rule`; CONTEXT.md:730; índices (`cliter/business-rules-index.json`, `docs/business-rules/INDEX.md`).
7. `/processes:check`, `/business-rules:check`, manual con `catalyst-user-manual`.
<!-- SECTION:PLAN:END -->
