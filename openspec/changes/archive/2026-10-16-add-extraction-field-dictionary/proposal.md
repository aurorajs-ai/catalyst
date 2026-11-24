## Why

Step 2 of the invoice extraction (T-276) asks a model to read specific fields, and the model needs to know what each field is and where it usually appears. Today the extraction sends only the `key` of each active custom field definition (`readExtraFieldNames` in `business-partner-portal-supplier-document-extraction.worker.ts`), with no context, and the fixed header and line fields have no context at all (PRD doc-12, decision 5).

## What Changes

- New aggregate `BusinessPartnerPortalExtractionField` in the business-partner-portal BC, declared in `blueprint/business-partner-portal/extraction-field.aurora.yaml` and generated for backend and frontend. Columns: `scope` (`HEADER` | `LINE`), `code`, `origin` (`FIXED` | `CUSTOM`), `context` (text, empty by default). `(scope, origin, code)` is unique.
- The `code` of a fixed field is its Aurora (persisted) name, the one written into the invoice and read by the rules engine: `supplierTin`, `positionTotal`, and so on. The `code` of a custom field is the `key` of its definition.
- A seeder inserts the fixed header and line fields with an empty context, in one transaction with literal ids, only when the dictionary has no `FIXED` row. Only fields that the mapping reads from the document are seeded; values that the pipeline computes or resolves (`discountAmount`, `paidAmount`, `legalEntityId`) are left out.
- A reconciliation makes the `CUSTOM` rows match the active custom field definitions of the header and line entity types (`listActiveDefinitions` on the existing `@bridges/tools/custom-field` reader port). It creates each missing row with an empty context and deletes each row whose definition is no longer active. It is idempotent.
- The reconciliation runs at application bootstrap and on each `tools.customFieldDefinition.*` and `tools.customFieldGroup.*` event. A group event is included because the group's `entityTypes` decides whether a definition applies to the header or the line.
- An administrator edits the context of a field from the admin panel, in the generated module of the dictionary.
- A portal service returns the context of a set of fields of one scope, for the step 2 prompt.

## Capabilities

### New Capabilities

- `business-partner-portal-extraction-field-dictionary`: the dictionary of extraction fields — its content (fixed and active custom fields of header and line), the fixed-field seed, the custom-field reconciliation and its triggers, the context editing from the panel, and the context lookup service.

### Modified Capabilities

None. The extraction pipeline does not read the dictionary in this change; step 2 (T-276) is its first consumer.

## Business rules affected

- `BR-BPP-SUPPLIER-DOCUMENT-014` — mantiene. The OCR keeps receiving the keys of the active header and line custom field definitions; the dictionary reads the same definitions and does not change that request.
- `BR-TOOLS-CUSTOM-FIELD-001` — mantiene. The dictionary uses the immutable `key` of a definition as the `code` of a custom field.
- `BR-TOOLS-CUSTOM-FIELD-004` — mantiene. A definition applies to the header or the line only through its group's `entityTypes`; the reconciliation reads the definitions through that rule.

### Nuevas

- BR-BPP-EXTRACTION-FIELD en `business-partner-portal/extraction-field` — El diccionario contiene los campos fijos sembrados y exactamente los campos personalizados activos de cabecera y línea
- en `business-partner-portal/extraction-field` — Un campo personalizado nuevo entra con el contexto vacío y uno que deja de estar activo sale del diccionario
- en `business-partner-portal/extraction-field` — Los campos fijos se siembran una sola vez, con el diccionario sin filas fijas

## Harness rules applicable

- `HR-CODEGEN-001` COMPLY — the module is generated from its YAML; any customization of generated files is edited in place and reconciled through `.origin`.
- `HR-MODULES-001` COMPLY — the seeder, the reconciliation and the listener live inside the dictionary module or the BC `shared/`, with no parallel shadow module.
- `HR-FLOWS-001` COMPLY — the reconciliation is one composite service that reuses the generated handlers of the dictionary.
- `HR-PERSISTENCE-001` COMPLY — updates go through the generated handlers, which compute the delta with `Obj.diffAtomic`.
- `HR-BRIDGES-001`, `HR-BRIDGES-002`, `HR-BRIDGES-003` COMPLY — the cross-BC read uses the existing `@bridges/tools/custom-field` reader port; the listener subscribes to `tools` event names through `EventEmitter2` and imports nothing from the `tools` BC.
- `HR-ACL-001` COMPLY — no `as unknown as` double cast.
- `HR-BARRELS-001`, `HR-BARRELS-002`, `HR-BARRELS-003`, `HR-BARRELS-004` COMPLY — imports go through module barrels.
- `HR-MODES-001` COMPLY — only the columns that this change and its declared consumers need.

## Impact

- `blueprint/business-partner-portal/`: new `extraction-field.aurora.yaml`; `CONTEXT.md` gains the module and a section on the dictionary.
- `backend/src/@app/business-partner-portal/extraction-field/`: generated module, plus the seeder, the reconciliation, the listener and the context lookup service.
- `backend/src/@api/business-partner-portal/`: generated GraphQL/REST surface and module wiring; new permissions in `business-partner-portal.seed.ts` (assignment to roles stays manual).
- Database: one new table and its Drizzle migration.
- `frontend/src/app/domains/admin/apps/business-partner-portal/`: generated list and detail of the dictionary, with i18n.
- Dependencies: the existing `TOOLS_CUSTOM_FIELD_DEFINITION_READER` port; events emitted by the `tools` BC. No new package.
- Downstream: T-275 (profiles) adds context on top of the dictionary; T-276 reads the context service; T-277 publishes one discrepancy field per dictionary field.
