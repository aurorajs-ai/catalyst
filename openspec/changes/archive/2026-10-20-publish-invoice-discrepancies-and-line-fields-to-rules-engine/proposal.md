## Why

Step 2 marks a field as discrepant when its step 1 and step 2 values differ, but that mark only lives
in the `EXTRACTION_STEP_TWO_FIELDS_READ` trace: no rule can react to it, so the client cannot say
"a discrepancy in the locator sends the invoice to review" (PRD doc-12, decision 4). The locator is a
line custom field, and the business rules table registers header custom fields only. Backlog task
T-277; it depends on T-293, which taught the engine line fields (`isLine`) and the `IN` / `NOT_IN`
operators.

## What Changes

- The business rules table of the purchase invoice publishes one computed discrepancy field per
  field of the extraction field dictionary: `DISCREPANCY_<UPPER_SNAKE code>` for a FIXED header
  field (`DISCREPANCY_SUPPLIER_INVOICE_NUMBER`), `DISCREPANCY_LINE_<UPPER_SNAKE code>` for a FIXED
  line field (`DISCREPANCY_LINE_QUANTITY`), `DISCREPANCY_CF_<key>` and `DISCREPANCY_LINE_CF_<key>` for
  custom fields. Every discrepancy field is an `OPTIONS` field with two options, `true` (Yes) and
  `false` (No), and a rule reads `DISCREPANCY_<field> EQUALS true`. A header discrepancy is one
  boolean; a line discrepancy is a line field with one boolean per position of the invoice, so the
  condition holds when some line is discrepant. The list is built at boot from the dictionary's own
  sources, so a new dictionary field reaches the engine after a restart with no code change.
  A `BOOLEAN` value type and a per-rule stop flag are deferred to Backlog T-298 and T-299.
- Every line custom field (`TEXT`, `NUMBER`, `DATE`, `BOOLEAN`, `SELECT`) is published as a line field
  `LINE_CF_<key>`, one value per position, so a condition reads "some line …".
- **BREAKING (catalog codes, no production data)**: the header custom field codes move from
  `CF_<definitionId>` to `CF_<key>`. Custom field codes use the key verbatim, never normalised.
- A discrepancy counts only in the first business evaluation after a step 2 run (the one the step 2
  job's resume performs). Every later re-evaluation (manual save, manual transition
  `IN_REVIEW` → `EXTRACTED`) sees none (every discrepancy is `false`); a new step 2 run (reprocess) raises it again. Without a rule
  on it, a discrepancy changes nothing.
- The review screen of an invoice in `IN_REVIEW` shows «Aprobar y reprocesar»: it runs the existing
  manual transition `IN_REVIEW` → `EXTRACTED`, which re-runs the identification and counts as the
  review of every discrepancy.
- `automation` rules-engine field codes grow from 64 to 128 characters (YAML, regeneration and the
  generated migration).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `business-partner-portal-purchase-invoice-identification`: the business table's vocabulary gains
  line custom fields and discrepancy fields, custom field codes use the key, and a resumed pipeline
  hands the step 2 field reads to the business evaluation, the only one that sees discrepancies.
- `business-partner-portal-purchase-invoice-review`: the review screen offers «Aprobar y reprocesar»
  on an invoice in `IN_REVIEW`.
- `rules-engine`: a field code holds up to 128 characters.

## Business rules affected

- `BR-BPP-PURCHASE-INVOICE-HEADER-025` — deroga: its case 23 names the header custom field
  `CF_<definition id>` (now `CF_<key>`), its case 25 says a line custom field registers nothing (now
  `LINE_CF_<key>`, a line field), and its statement lists the business table's own fields without the
  discrepancy fields.
- `BR-BPP-PURCHASE-INVOICE-HEADER-031` — extiende: the resume after step 2 also carries the field reads
  of that step 2 run into the business evaluation (new sibling rule on the discrepancy lifetime).
- `BR-BPP-PURCHASE-INVOICE-HEADER-027` — mantiene: `isDiscrepant` of the trace entry is the fact, with
  its meaning unchanged (both values exist and differ).
- `BR-BPP-PURCHASE-INVOICE-HEADER-029` — mantiene: a missing required field still ends the pass in
  `IN_REVIEW` before the business table, so that pass evaluates no discrepancy.
- `BR-BPP-PURCHASE-INVOICE-HEADER-007` — mantiene: the manual entry into `EXTRACTED` repeats the steps
  with origin `RE_IDENTIFICATION`; «Aprobar y reprocesar» is that transition.
- `BR-BPP-PURCHASE-INVOICE-HEADER-028` — mantiene: reprocessing a failed step 2 runs a new step 2,
  whose resume raises the discrepancies again.
- `BR-BPP-EXTRACTION-FIELD-001` — mantiene: the dictionary is exactly the seeded FIXED fields plus the
  active header and line custom fields, which is why the engine can derive its list from those sources.
- `BR-BPP-EXTRACTION-FIELD-003` — mantiene: the FIXED rows are seeded once; the engine reads the seed
  constant, not the table.
- `BR-TOOLS-CUSTOM-FIELD-001` — mantiene: the key is immutable, so a code built from it is stable.
- `BR-AUTOMATION-RULES-ENGINE-018` — mantiene: a line condition holds when some position holds; an
  empty list never holds.
- `BR-AUTOMATION-RULES-ENGINE-020` — mantiene: the registrar never deletes, so the old `CF_<id>` rows
  stay in the catalog with their last metadata.
- `BR-AUTOMATION-RULES-ENGINE-005` — mantiene: a stored rule on an old `CF_<id>` code reports
  `FIELD_NOT_REGISTERED`.
- `BR-AUTOMATION-RULES-ENGINE-009` — mantiene: `MOVE_TO_STATE` to the state the invoice is already in
  writes nothing.
- `BR-AUTOMATION-STATE-MACHINE-003` — mantiene: the manual edge `IN_REVIEW` → `EXTRACTED` runs only for
  an account holding one of its roles.

### Nuevas

- en `business-partner-portal/purchase-invoice-header` — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-025: la identificación evalúa la tabla de identificación, después el paso 2 (solo en la primera pasada) y la comprobación de campos obligatorios, y después la tabla de negocio, que publica un campo por cada campo personalizado de cabecera (`CF_<clave>`) y de línea (`LINE_CF_<clave>`, «alguna línea…») y un campo de discrepancia Sí/No por cada campo del diccionario (una lista con un valor por línea para los campos de línea)
- en `business-partner-portal/purchase-invoice-header` — La discrepancia de un campo solo cuenta en la primera evaluación de negocio tras un paso 2; las re-evaluaciones posteriores (guardado manual, transición manual a `EXTRACTED`) no la ven y un paso 2 nuevo la vuelve a levantar (extiende BR-BPP-PURCHASE-INVOICE-HEADER-031)

## Harness rules applicable

- `HR-CODEGEN-001` — COMPLY: the 128-character code is declared in
  `blueprint/automation/rules-engine-field.aurora.yaml` and regenerated (back and front); every `.origin`
  is reconciled hunk by hunk, and the hand edits to generated BPP front files
  (`purchase-invoice-header.graphql.ts` fragment, detail component) stay inside their customization
  regions.
- `HR-PERSISTENCE-001` — COMPLY: no new write path; the registrar keeps its `Obj.diffAtomic` sync and
  the invoice keeps its generated update service.
- `HR-MODULES-001` — COMPLY: the new dictionary-fields service registers in the existing
  `@api/business-partner-portal/business-partner-portal.module.ts`; no new module.
- `HR-FLOWS-001` — COMPLY: no new endpoint or flow; the button uses the existing transition operation.
- `HR-BARRELS-002` — COMPLY: no `@bridges` contract changes; the engine and the custom-field store
  are consumed through their existing ports.
- `HR-BARRELS-005` — COMPLY: new imports of invoice services keep the leaf paths that the cycle note
  in `shared/purchase-invoice-extraction/index.ts` documents; the new pure functions go through the
  module's `shared/functions` barrel.
- `HR-BRIDGES-003` — COMPLY: the regenerated `rules-engine-field` field schema changes only a length;
  no relation or cross-BC adapter changes.
- `HR-ACL-001` — COMPLY: the step 2 reads travel typed from the worker to the evaluation; no
  `as unknown as` double cast.

## Impact

- Backend `business-partner-portal`: the business rules-engine registration and a new
  dictionary-fields service under `purchase-invoice-header/shared/services/`, one pure function under
  `purchase-invoice-header/shared/functions/`, the rules evaluation service, the identification
  service (`resume`) and the step 2 worker.
- Backend `automation`: `rules-engine-field` regenerated (code `varchar(128)`), one generated Drizzle
  migration.
- Frontend: `automation/rules-engine-field` regenerated; the purchase invoice review screen (button,
  data access, i18n `en`/`es`).
- Rules catalog: header custom field codes change; the dev database keeps orphan `CF_<id>` rows.
