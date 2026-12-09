Backlog task: T-276 (PRD doc-12, decisions 2, 3, 6 and 8)

## Why

The step 1 OCR misreads the fields each supplier prints its own way, such as the IAG7 line locator and agency code, and it knows nothing about the supplier. Once the supplier is identified, an optional second step must look for exactly those fields with their context. It must reconcile its answer with step 1, mark discrepancies, and send to review an invoice whose required fields are still empty. All of this is product capability configured with data, not client code.

## What Changes

- New step 2 port of the portal with two adapters. The Anthropic adapter (`@app/business-partner-portal/anthropic/`) uses structured output and an optional Message Batches mode switched by a key-value key. The empty adapter answers nothing, so step 1 values stay as they are. The composition point `@config/business-partner-portal/` wires the Anthropic adapter. That adapter reads `ANTHROPIC_API_KEY` from the SOPS-encrypted `.env`, fail-closed: without it, boot fails.
- The identification pipeline becomes: resolve → supplier-identification rules → **step 2 decision** → **required-fields check** → business rules → verdict → duplicate check → tax validation.
- **Step 2 decision.** It applies only on the first pass (origin `IDENTIFICATION`). Step 2 is needed when the effective profile has at least one field, or when a dictionary field holding a value has a step 1 confidence below `businessPartnerPortal.extractionStepTwo.confidenceThreshold`. A null threshold turns off the low-confidence trigger. When step 2 is needed, the pipeline pauses. One transaction moves the invoice `EXTRACTED` → `EXTENSION_IN_PROGRESS` (ENTRY category) and records an `EXTRACTION_STEP_TWO_REQUESTED` trace. That trace holds the resolve outcome, `isSupplierAssociated` and the reasons for step 2. Re-identification never calls the model.
- **The job.** Entering `EXTENSION_IN_PROGRESS` enqueues a job on a new BullMQ queue. It is enqueued after the commit, from the state-entered service, and carries only the invoice id. On each attempt the job builds the prompt from persisted data: the original document, `extractedData`, the current header and lines, and the effective profile. For each requested field the prompt carries the dictionary context, the profile context and the admitted values. In batch mode the job defers itself with `moveToDelayed` + `DelayedError`, records no failure, and collects the result on later passes.
- **Reconciliation.** In the fields it reads, a step 2 value replaces the current value only while that value still equals what the pipeline extracted. A different value was written by a person and is kept. Custom-field values go through the value store. Line fields are answered per `positionNumber`. Step 2 never creates or deletes lines, and an answer for an unknown position is dropped and traced. The snapshot `extractedData` takes each replaced value with a null confidence. One `EXTRACTION_STEP_TWO_FIELDS_READ` trace per run records, for every requested field: the step 1 value and confidence, the step 2 value, an outcome (`REPLACED`, `KEPT_HUMAN_CORRECTION`, `NOT_FOUND` or `EQUAL`) and `isDiscrepant`. A model answer without the field is not a failure. After writing, the job moves the invoice back to `EXTRACTED` and resumes the pipeline from the recorded outcome, without a second resolve or a second identification evaluation.
- **Failure.** A model failure is retried with exponential backoff configured by environment variables. When the attempts run out, the invoice moves to `EXTENSION_FAILED` (REVIEW category, so the `INVOICE_IN_REVIEW` notice goes out). It has two exclusive manual exits. Reprocess (`EXTENSION_FAILED` → `EXTENSION_IN_PROGRESS`) repeats only step 2. Correct by hand and return to `EXTRACTED` re-identifies.
- **Required fields** (criterion #8). This check runs on every pass of the pipeline, after the identification rules (and step 2), before the business rules. It reads the `isRequired` fields of the effective profile against the invoice's current values. If any is missing, the invoice moves to `IN_REVIEW` with a `REQUIRED_EXTRACTION_FIELDS_MISSING` trace and the pipeline stops. The plain manual save does not run it.
- `extractedData` gains `extraFields` (`name`, `value`, `confidence` of each OCR extra field), written by the extraction with the invoice.
- The trace gains three event types: `EXTRACTION_STEP_TWO_REQUESTED`, `EXTRACTION_STEP_TWO_FIELDS_READ` and `REQUIRED_EXTRACTION_FIELDS_MISSING`. This is a YAML change and a regen; there is no new column.
- The two states and their five transitions go into the state machine's initial configuration. Existing databases, whose machine already exists, receive them through a custom data migration.
- New key-value keys, seeded at boot: model, batch mode and confidence threshold.

## Capabilities

### New Capabilities

- `business-partner-portal-purchase-invoice-extraction-step-two`: the step 2 port and its two adapters, the hand-wired composition, the fail-closed API key, the decision, the prompt, the job with backoff and batch mode, the reconciliation and its trace, the two states, the exhausted-attempts outcome and the reprocess.

### Modified Capabilities

- `business-partner-portal-purchase-invoice-identification`: the pipeline order gains the step 2 pause and resume and the required-fields check between the two rules tables. The first pass may pause and resume without repeating resolve or the identification table.
- `business-partner-portal-purchase-invoice-review`: the `extractedData` snapshot also carries the OCR extra fields with their confidence.

## Business rules affected

- BR-BPP-PURCHASE-INVOICE-HEADER-024 — deroga: a step now runs between the identification table and the business table. That step is the step 2 pause on the first pass plus the required-fields check on every pass, and the check can end the pipeline before the business rules.
- BR-BPP-PURCHASE-INVOICE-HEADER-007 — extiende: the first pass (origin `IDENTIFICATION`) may pause in `EXTENSION_IN_PROGRESS`. It resumes from the recorded outcome without repeating resolve or the identification table. Reprocessing repeats only step 2, and the other entry points never call the model.
- BR-BPP-PURCHASE-INVOICE-HEADER-023 — extiende: the snapshot also stores the OCR extra fields with their confidence, and a value step 2 replaced carries a null confidence.
- BR-BPP-PURCHASE-INVOICE-HEADER-017 — mantiene: step 2 is the intermediate pipeline step that updates the snapshot together with the field it corrects; review still never writes it.
- BR-BPP-PURCHASE-INVOICE-HEADER-014 — mantiene: the verdict acts only on `EXTRACTED`, so nothing acts while step 2 runs, and it still treats a rule-associated supplier as resolved.
- BR-BPP-PURCHASE-INVOICE-HEADER-015 — mantiene: the extraction completion is unchanged and still hands a clean `EXTRACTED` invoice to identification.
- BR-BPP-PURCHASE-INVOICE-HEADER-022 — mantiene: deleting an invoice deletes its traces, the new step 2 traces included.
- BR-BPP-PARTNER-EXTRACTION-FIELD-001 — mantiene: step 2 and the required check read the effective profile as computed at read time.
- BR-BPP-EXTRACTION-FIELD-001 — mantiene: the dictionary decides which fields can be requested.
- BR-BPP-SUPPLIER-DOCUMENT-005 — mantiene: `ocrData` stays write-once; step 2 never touches it.
- BR-BPP-SUPPLIER-DOCUMENT-007 — mantiene: the extraction job keeps its own retries; step 2 has its own queue.
- BR-AUTOMATION-STATE-MACHINE-003 — mantiene: the two new manual transitions need authorized roles.
- BR-AUTOMATION-STATE-MACHINE-005 — mantiene: the initial configuration is seeded only when the machine is created, hence the custom data migration.

### Nuevas

- en `business-partner-portal/purchase-invoice-header` — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-024: la identificación evalúa la tabla de identificación, después el paso 2 (solo en la primera pasada) y la comprobación de campos obligatorios, y después la tabla de negocio
- en `business-partner-portal/purchase-invoice-header` — El paso 2 corre solo en la primera pasada y al reprocesar, cuando el perfil efectivo tiene algún campo o un campo del diccionario con dato tiene una confianza bajo el umbral
- en `business-partner-portal/purchase-invoice-header` — El paso 2 solo sustituye un valor que sigue igual al extraído, marca como discrepante el campo cuyos dos valores difieren, y una respuesta sin el dato no es un fallo
- en `business-partner-portal/purchase-invoice-header` — Agotar los intentos del paso 2 lleva la factura a «Extensión fallida», con dos salidas manuales excluyentes: reprocesar solo el paso 2, o corregir y volver a `EXTRACTED`
- en `business-partner-portal/purchase-invoice-header` — En cada pasada de la identificación, un campo obligatorio del perfil efectivo sin valor manda la factura a `IN_REVIEW` antes de las reglas de negocio
- en `business-partner-portal/purchase-invoice-header` — La instantánea `extractedData` guarda los campos extra del OCR con su confianza (extiende BR-BPP-PURCHASE-INVOICE-HEADER-023)
- en `business-partner-portal/purchase-invoice-header` — La primera pasada se pausa en «Extensión en curso» y se reanuda desde el resultado guardado sin repetir el resolver ni la tabla de identificación (extiende BR-BPP-PURCHASE-INVOICE-HEADER-007)

## Harness rules applicable

- HR-MODULES-001 — COMPLY: the worker, producer and services register in the existing `@api/business-partner-portal/business-partner-portal.module.ts`; no new module.
- HR-FLOWS-001 — COMPLY: no protocol endpoint is added; reprocessing is a state-machine transition through the existing transition operation.
- HR-CODEGEN-001 — COMPLY: the trace and header YAML changes are regenerated with `catalyst generate`, and `.origin` files are reconciled.
- HR-BARRELS-002 — COMPLY: no `@bridges` contract changes; the custom-field store and key-value are consumed through their existing ports.
- HR-BARRELS-004 — COMPLY: the Anthropic submodule is reached through its own barrel, only from the composition point. Invoice services keep the leaf-path imports the `shared/purchase-invoice-extraction/index.ts` cycle note documents.
- HR-PERSISTENCE-001 — COMPLY: header writes go through the generated update service, which computes the delta with `Obj.diffAtomic`.
- HR-ACL-001 — COMPLY: the model answer, the job payload and the trace detail are narrowed with type guards, never with `as unknown as`.
- HR-BRIDGES-002 — COMPLY: the Anthropic adapter lives intra-BC at `@app/business-partner-portal/anthropic/` and implements the portal's own port; no cross-`@app` import.

## Impact

- Code: `@app/business-partner-portal/shared/` (new `extraction-step-two/` port, empty adapter, decision, prompt context, reconciliation, worker, producer, required-fields check; identification pipeline split into pause and resume), `@app/business-partner-portal/anthropic/` (new adapter, request builder, answer mapper, API-key resolver, adapted from commit `86f9803e1`), `purchase-invoice-header/shared/services/` (state machine registration, state-entered, state mover), `shared/purchase-invoice-extraction/` (snapshot `extraFields`), `@config/business-partner-portal/business-partner-portal.providers.ts`, `@config/bullmq/`, `@app/queue-manager/queue-registry.providers.ts`, `@api/business-partner-portal/` (module wiring, key-value keys, seed).
- Schema: `blueprint/business-partner-portal/purchase-invoice-trace.aurora.yaml` (three event types plus the detail description) and `purchase-invoice-header.aurora.yaml` (`extractedData` description). Both are regenerated, with no new column.
- Data: a drizzle `--custom` migration that adds the two states, their five transitions and no roles to an existing invoice machine.
- Configuration: `ANTHROPIC_API_KEY` in the SOPS `.env` (an owner action before merge, because boot fails without it); `BPP_EXTRACTION_STEP_TWO_MAX_ATTEMPTS` and `BPP_EXTRACTION_STEP_TWO_BACKOFF_MS`; three key-value keys.
- External: calls to the Anthropic Messages API (and Message Batches) with the invoice document.
- Frontend: none. Both states appear through the state machine, and reprocess is a manual transition the panel already lists.
- Dependents: T-277 reads `EXTRACTION_STEP_TWO_FIELDS_READ` to publish the discrepancy fields.
