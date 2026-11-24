## Why

Backlog task **T-275**. Each supplier puts its special invoice fields in a different place, and step 2 of the extraction (T-276) must know which fields to look for on each invoice. Maintaining that configuration supplier by supplier does not scale, so the PRD `.backlog/docs/doc-12 - PRD-—-Extracción-de-facturas-en-dos-pasos-portal-de-proveedores.md` (decisions 6 and 7) asks for a global template, a template per legal entity and a profile per supplier, combined at read time. Today no extraction configuration exists at any level; the field dictionary from T-274 is the only building block.

## What Changes

- Three new aggregates in the business-partner-portal BC, each declared in its own YAML under `blueprint/business-partner-portal/` and generated for backend and frontend:
  - `extraction-template-field` (`BusinessPartnerPortalExtractionTemplateField`): the global template, one row per dictionary field, no parent.
  - `legal-entity-extraction-field` (`BusinessPartnerPortalLegalEntityExtractionField`): the template of a legal entity (`legalEntityId`, required).
  - `partner-extraction-field` (`BusinessPartnerPortalPartnerExtractionField`): the profile of a supplier (`businessPartnerId`, required).
- Every row carries `extractionFieldId` (the dictionary field, required), `isRequired` (yes/no), `context` (own text, nullable) and `admittedValues` (list of strings, nullable). Each level holds at most one row per dictionary field: unique on `extractionFieldId` for the global level, on (owner, `extractionFieldId`) for the other two.
- A backend service computes the **effective profile** of an invoice from its id, at read time and without copying rows. For each dictionary field the most concrete row wins entirely: supplier row, then the row of the invoice's legal entity, then the global row. `isRequired`, `context` and `admittedValues` all come from that single row. The dictionary context is returned separately, next to the profile context. A NULL `businessPartnerId` or `legalEntityId` on the invoice simply removes that level.
- A change to a template reaches every supplier that has no own row for that field, because nothing is copied.
- The admin panel manages the global template as its own list module, the legal-entity rows as a grid in the legal-entity detail, and the supplier rows as a grid in the business-partner detail. When the administrator adds a row at a more concrete level, the form is prefilled with the effective value of the level above as a guide; nothing links the new row to its source.
- The custom-field reconciliation of the dictionary deletes the profile rows of all three levels for a dictionary field in the same transaction, before it deletes the dictionary row.
- **Change against the PRD.** PRD decision 6 and the original T-275 acceptance criterion #2 said that the context "se suma" across dictionary, global, legal entity and supplier. The owner replaced that rule: the profile context is NOT concatenated across levels; the most concrete row wins whole, and the dictionary context travels separately because it describes what the field is, not where it is.

Out of scope: sending an invoice to review when a required field is missing after step 2 (T-276), and validating extracted values against `admittedValues` (PRD decision 7 defers it). This change only returns `isRequired` and `admittedValues` in the effective profile.

## Capabilities

### New Capabilities

- `business-partner-portal-extraction-profiles`: the three levels of extraction configuration (global template, legal-entity template, supplier profile), their uniqueness, the effective-profile computation of an invoice, and their management from the admin panel with the prefill guide.

### Modified Capabilities

- `business-partner-portal-extraction-field-dictionary`: when a custom field leaves the dictionary, its rows in the templates and profiles are deleted first, in the same transaction.

## Business rules affected

- `BR-BPP-EXTRACTION-FIELD-001` — mantiene. Templates and profiles reference dictionary fields; the dictionary content does not change.
- `BR-BPP-EXTRACTION-FIELD-002` — extiende. The reconciliation still deletes the `CUSTOM` row of a definition that is no longer active; the new sibling rule adds that its template and profile rows are deleted before it, in the same transaction.
- `BR-BPP-PURCHASE-INVOICE-HEADER-004` — mantiene. The effective profile reads the supplier and legal entity that the resolver step assigned; it does not change how they are assigned.

### Nuevas

- en `business-partner-portal/extraction-field` — Al salir un campo personalizado del diccionario se borran antes, en la misma transacción, sus filas de la plantilla global, de las plantillas de sociedad y de los perfiles de proveedor
- BR-BPP-PARTNER-EXTRACTION-FIELD en `business-partner-portal/partner-extraction-field` — El perfil efectivo de una factura se calcula al leer: por cada campo manda entera la fila más concreta (proveedor, sociedad de la factura, global), sin sumar contextos, y el contexto del diccionario se devuelve aparte
- en `business-partner-portal/partner-extraction-field` — Cada nivel tiene como mucho una fila por campo del diccionario, y una fila nueva se precarga con el valor efectivo del nivel superior sin quedar enlazada a él

## Harness rules applicable

- `HR-CODEGEN-001` COMPLY — the three modules and the parent grids are generated from YAML; customizations of generated files are edited in place and reconciled through `.origin`.
- `HR-MODULES-001` COMPLY — the effective-profile service lives in the BC `shared/services/` and is registered in the customizations region of the generated `business-partner-portal.module.ts`; no parallel module.
- `HR-FLOWS-001` COMPLY — the effective profile is one service that reuses the generated get/find handlers; no transport duplicates its logic.
- `HR-PERSISTENCE-001` COMPLY — writes go through the generated handlers, which compute the delta with `Obj.diffAtomic` (the `admittedValues` array is an atomic column).
- `HR-ACL-001` COMPLY — no `as unknown as` double cast; types come from `@api/graphql`.
- `HR-BARRELS-002`, `HR-BARRELS-004` COMPLY — imports go through module barrels; `@bridges` is not touched.

## Impact

- `blueprint/business-partner-portal/`: three new YAML files; `legal-entity.aurora.yaml` and `business-partner.aurora.yaml` gain a one-to-many `extractionFields` grid; `extraction-field.aurora.yaml` gets a `front.displayField` template so a field is distinguishable by scope and origin in the pickers; `CONTEXT.md` gains a section on the profiles.
- `backend/src/@app/business-partner-portal/`: three generated modules; the effective-profile service and its pure merge in `shared/services/`; the reconciliation of `extraction-field` gains three delete calls.
- `backend/src/@api/business-partner-portal/`: generated GraphQL/REST surface, module wiring, new permissions in `business-partner-portal.seed.ts` (assignment to roles stays manual).
- Database: three new tables and one Drizzle migration.
- `frontend/src/app/domains/admin/apps/business-partner-portal/`: one list module with a sidebar entry, two embedded grids in the legal-entity and business-partner details, hand-written prefill and admitted-values input in the forms, i18n.
- Dependencies: none new. Downstream: T-276 consumes the effective-profile service.
