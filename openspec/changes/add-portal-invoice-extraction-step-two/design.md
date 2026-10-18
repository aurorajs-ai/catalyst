## Context

See proposal.md (Why). The current state that shapes the approach:

- **The pipeline is one synchronous call.** The identification service runs resolve, then `identifySupplier()`, `main()`, verdict, duplicate check and tax validation in a single call (`shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:34-60`). The resolve outcome and `isSupplierAssociated` live only in memory and are the whole input of the verdict.
- **Resolve cannot be repeated without losing input.** It overwrites the read CIFs when it copies the masters (`...identification-resolve.service.ts:143-175`, `254-266`). A second resolve therefore returns `KEPT` and loses `SUPPLIER_TIN_MISMATCH` and `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY`.
- **Callers.** The completion service (`IDENTIFICATION`) calls the pipeline, and so do the transition handler, force-duplicate, the master released listener and the edition release branch (all `RE_IDENTIFICATION`). The plain edition save runs only the two rules tables (`...header-edition.service.ts:249-262`).
- **State moves.** The mover writes the state in its own transaction and calls the state-entered service after the commit (`...state-mover.service.ts:76-102`). State-entered only sends the review notice today, and its invoice type has no `id` (`...state-entered.service.ts:10-18`). The machine's `initialConfiguration` is seeded only when the machine does not exist (BR-AUTOMATION-STATE-MACHINE-005).
- **The snapshot.** `extractedData` holds the fixed columns with their confidence (`...map-invoice-ocr-result-to-purchase-invoice.function.ts:85-99`). The OCR extra fields exist only in memory (the completion input) and in the provider's raw `ocrData`.
- **The effective profile** already skips the supplier and legal-entity levels while the invoice does not name them (`shared/services/business-partner-portal-extraction-profile.service.ts`).
- **Queues** follow one pattern: constants plus `registerQueueAsync`, with attempts and backoff from `ConfigService`, in `@config/bullmq/`, and the Bull Board registry in `@app/queue-manager/queue-registry.providers.ts`. The producer pattern, with the jobId carrying an instant and enqueue after the commit, is in `...hold-release-producer.service.ts`.
- **The composition point** `@config/business-partner-portal/business-partner-portal.providers.ts` hand-wires the OCR port. The fail-closed secret pattern is `azure/shared/functions/...resolve-azure-document-intelligence-credentials.function.ts`.
- **Reusable material.** Commit `86f9803e1` (branch `task/T-271`, not merged) has an Anthropic client with structured output (`output_config.format`), a document block, Message Batches create/retrieve/results, the `ANTHROPIC_API_KEY` resolver, key-value keys and a step job with `moveToDelayed` + `DelayedError`. There it implemented the step 1 OCR port; here only those pieces are copied, adapted to a new step 2 port.

## Goals / Non-Goals

**Goals:**

- A step 2 that never blocks the request path. It runs in a retriable job, and its result is applied before the business rules.
- One pipeline order for every entry point. The required-fields check sits on every pass.
- Everything the job needs is rebuilt from persisted data, so a reprocess works after a restart.

**Non-Goals:**

- Publishing discrepancies or line custom fields to the rules engine (T-277).
- Validating answers against admitted values. They go to the model as guidance only (PRD decision 7 defers the validation).
- Any panel change: states and transitions surface through the machine.
- Removing or changing the step 1 OCR port.

## Decisions

### D1 — The first pass pauses at a recorded outcome and resumes from it (owner decision, Q1)

The identification service is split in two halves.

- **The first half** is resolve, then the identification rules, then the step 2 decision. When step 2 is needed on the first pass, one transaction writes the `EXTRACTION_STEP_TWO_REQUESTED` trace and moves `EXTRACTED` → `EXTENSION_IN_PROGRESS`. The trace detail holds the outcome, `isSupplierAssociated` and the reasons.
- **The second half** (`resume`) is the required check, business rules, verdict, duplicate check and tax validation. Every pass runs the first half and, unless it paused, the second half in the same call. The job runs only the second half: it reads the latest `EXTRACTION_STEP_TWO_REQUESTED` trace of the invoice and rebuilds the verdict input from it.

Alternatives rejected:

- **Re-run resolve after step 2.** It loses the mismatch and without-legal-entity input (see Context) and evaluates the identification table twice.
- **Put the outcome in the job payload.** A reprocess from `EXTENSION_FAILED` is enqueued by state-entered, which has no outcome, and note 5 asks for an id-only payload.

The mover gains an optional callback that runs inside its transaction. The trace and the move then commit together, the same way `invoiceChanges` already does for `isDuplicateForced`.

### D2 — Entering `EXTENSION_IN_PROGRESS` enqueues, from the state-entered service (owner note 2)

State-entered becomes the single place that reacts to that state. It runs after the commit, so the job can never see the invoice before the move. It covers three moves: the pipeline's move, the manual reprocess, and any rules-engine `MOVE_TO_STATE`. Its invoice type gains `id`. The producer uses jobId `${invoiceId}-${Date.now()}` (`:` is forbidden, and a retained completed job would otherwise swallow a reprocess).

A failed enqueue is traced as `EXTRACTION_HANDLER_ERROR` (step `EXTRACTION_STEP_TWO_ENQUEUE`) and moves the invoice to `EXTENSION_FAILED`. A log line alone would leave the invoice stuck in a state with no manual exit, which is invisible. The failed state makes it visible and offers reprocess.

The compensating move goes through the mover, which closes a cycle: mover → state-entered → producer → mover. Nest's documented mechanism resolves it: a static import plus `@Inject(forwardRef(() => X))` on each edge, with the parameter typed `WrapperType<X>` so `design:paramtypes` does not read a class before its module evaluated (native ESM's per-binding TDZ). A dynamic `import('@app/...')` was rejected: the Nest build rewrites path aliases only in import and export declarations, so in `dist/` the alias stays and the import throws `ERR_MODULE_NOT_FOUND`, leaving the invoice stuck. A spec compiles the three real classes to prove the DI resolves.

### D3 — Port, adapters and composition (criteria #1 and #7; HR-BRIDGES-002, HR-BARRELS-004)

- **The port** is an abstract class used as the DI token, in `@app/business-partner-portal/shared/extraction-step-two/`. It has `submit(request) → { status: 'completed', answer } | { status: 'pending', ref }` and `collect(ref)`, with provider-neutral request and answer types.
- **The empty adapter** lives beside the port and always returns `completed` with no values. It takes the same job path, so a project without step 2 gets the same states and traces with `NOT_FOUND` outcomes.
- **The Anthropic adapter** lives in `@app/business-partner-portal/anthropic/` (own barrel, `infrastructure/`, `shared/functions/`, `shared/types/`), the intra-BC submodule shape of `azure/`. It is imported only by `@config/business-partner-portal/`.
- **Wiring.** This repo wires the Anthropic adapter, because the m-15 client needs it. Its constructor calls the key resolver, so boot fails closed without `ANTHROPIC_API_KEY`.
- **SDK isolation.** The existing SDK-isolation spec gains an `@anthropic-ai/sdk` guard over the core barrels.

### D4 — Decision and requested fields (owner decision, Q6)

A pure function receives four inputs: the effective profile, the dictionary (fixed seed plus CUSTOM rows), `extractedData` and the threshold. It returns the requested fields and the reasons.

- The requested fields are the profile fields plus the low-confidence dictionary fields.
- A low-confidence field outside the profile is requested with its dictionary row: profile context null, `isRequired` false, no admitted values.
- A LINE code is requested for every position, and the per-position no-overwrite rule protects lines that were fine.
- The threshold key `businessPartnerPortal.extractionStepTwo.confidenceThreshold` (NUMBER) is seeded null. Null disables the low-confidence trigger, and a non-number or a value outside 0..1 fails visibly. The function never runs for an origin other than `IDENTIFICATION`.
- With no supplier (`NOT_FOUND`), the profile service already computes the global and legal-entity levels, so step 2 runs on those.

### D5 — Reconciliation, snapshot and trace (owner decisions, Q2, Q3 and Q4; note 1; BR-BPP-PURCHASE-INVOICE-HEADER-017)

A pure function receives the requested fields, the current values (columns, positions, header custom values through `readByKey` and line custom values per position), the snapshot and the answer. It returns the writes plus the `EXTRACTION_STEP_TWO_FIELDS_READ` entries, including the dropped line answers.

- **Comparison.** Numbers compare numerically, dates as `YYYY-MM-DD` strings, and texts trimmed but case-sensitive (the same strictness as the rules engine `EQUALS`).
- **Discrepancy.** `isDiscrepant` is true only when both the extracted value and the step 2 value exist and differ. A gap step 2 filled is not a discrepancy, so T-277 does not send to review every invoice whose locator only step 2 found.
- **Unusable answers.** A value that cannot be converted to the field's type counts as `NOT_FOUND`, with its raw text in `stepTwoValue`. This covers a non-date for a date, and a custom value the definition's type rejects, checked against the definition before saving. One bad answer must not fail a whole save.
- **Fixed TEXT columns.** A fixed text is read with the rule of its column: the country with the step 1 rule (`businessPartnerPortalToCountryCode`, alpha-2 upper-cased or nothing), the currency as three letters upper-cased, and every fixed text must fit its column (`maxLength` of the field schemas). Step 1 cuts an over-long address text; step 2 does not guess, because a text the column cannot hold would fail the header update on every retry until `EXTENSION_FAILED`. The limits live in one table beside the fixed value types.
- **ENCRYPTED leaves no plaintext.** The value type `ENCRYPTED` (apart from `UNSUPPORTED`) is never written, and its trace entry has null `stepOneValue` and `stepTwoValue`; the confidence stays. The create-from-extraction service reads the active header definitions when the OCR found extra fields and passes the ENCRYPTED keys to the pure mapper, which leaves those extra fields out of `extractedData.extraFields`. The value store still receives them by key and encrypts them.
- **One transaction.** The column writes (through the generated update services, HR-PERSISTENCE-001), the custom values (`saveByKey` with the transaction), the snapshot update and the trace commit together.
- **The snapshot is updated (decided here).** BR-BPP-PURCHASE-INVOICE-HEADER-017 and the review spec already say a later pipeline step that corrects a field updates the snapshot together with that field. So every `REPLACED` fixed value and header custom entry goes to `extractedData` with confidence null. A step 2 value is not an OCR confidence, and BR-…-023 keeps `null` for values not read by the OCR. The step 1 value survives in the trace (`stepOneValue`, `stepOneConfidence`), as decision 3 of the PRD asks.
- **Extra fields in the snapshot.** The extraction writes `extractedData.extraFields` from the OCR result. A snapshot without it means no step 1 value for custom fields.

### D6 — Prompt and answer (criterion #3)

- **Request builder.** A pure builder produces the Messages request: the document as a `document` (PDF) or `image` block, read from storage with its media type; a system instruction; and per requested field its scope, code, dictionary context, profile context and admitted values. It adds the stored positions (`positionNumber`, description, quantity, unit price, total) as locators.
- **Answer schema.** The answer is constrained with `output_config.format`:
  - `header: [{ code, value | null }]`
  - `lines: [{ positionNumber, fields: [{ code, value | null }] }]`
- **Answer mapper.** The mapper narrows the answer with type guards (HR-ACL-001).
- **Unrecoverable answers.** A refusal or a `max_tokens` stop is a failure retrying cannot fix: it raises an `UnrecoverableError` subclass, and the invoice goes straight to `EXTENSION_FAILED`.
- **Model and keys.** The model (`businessPartnerPortal.extractionStepTwo.model`, seeded `claude-sonnet-5-5`) and batch mode (`businessPartnerPortal.extractionStepTwo.batchMode`, seeded `false`) are read on every submit. A missing model is unrecoverable.
- **Before writing the builder,** read the `claude-api` skill for the current parameter shapes.

### D7 — The job: retries, batch and failure (criteria #5 and #6)

- **Queue.** `business-partner-portal-extraction-step-two`, with attempts and backoff from `BPP_EXTRACTION_STEP_TWO_MAX_ATTEMPTS` (default 5) and `BPP_EXTRACTION_STEP_TWO_BACKOFF_MS` (default 2000). It has its own retention constants and is registered in Bull Board.
- **Each attempt** only acts while the invoice is still in `EXTENSION_IN_PROGRESS`. A person may have moved it meanwhile, as the extraction worker checks for its document. The attempt builds the request from persisted data, then submits or collects.
- **Pending batch.** The job stores the ref with `job.updateData` and defers itself with `moveToDelayed(now + 5 min, token)` + `DelayedError` (the T-271 shape), which records no failure. The ref is the job's own progress, not invoice context, so note 5 still holds. With a ref in the job data the pass collects FIRST and builds the context only once the result is completed: a pending poll every 5 minutes for up to 24 hours must not download the document and read the definitions each time.
- **A batch that ended badly.** `collect` throws for an `errored`, `expired` or `canceled` batch and for an answer the mapper rejects. The job drops the ref (`updateData({ invoiceId })`) before rethrowing, so the retry submits again; keeping it would collect the same ended batch on every attempt.
- **Success.** Reconcile, then move `EXTENSION_IN_PROGRESS` → `EXTRACTED` (automatic) with the writer running inside the mover's transaction (`inTransaction`): the step 2 writes and the move commit or roll back together. Written separately, a failed move after the write would let the retry rebuild its context from overwritten data (a second paid call and a wrong `FIELDS_READ`). Then `resume`.
- **A failed resume.** The data and the move are already committed, so a retry would skip the invoice (it is no longer in `EXTENSION_IN_PROGRESS`) and `onWorkerFailed` would record nothing, stranding it in `EXTRACTED` with no rules, verdict or trace. The job records `EXTRACTION_HANDLER_ERROR` (step `EXTRACTION_STEP_TWO_RESUME`) in the same transaction as the move to `IN_REVIEW` and completes. A person sees the invoice, and a reprocess from `IN_REVIEW` re-identifies without the model. If that compensation fails too it is logged: nothing a retry can fix.
- **Failure.** `onWorkerFailed` acts only when the attempts are exhausted or the error is unrecoverable. It writes `EXTRACTION_HANDLER_ERROR` with step `EXTRACTION_STEP_TWO` and moves to `EXTENSION_FAILED`. It logs instead of throwing, like the extraction worker.

### D8 — Required-fields check on every pass (owner decision, Q5)

A service runs at the head of `resume`, so it covers every entry point and the job continuation, and runs nowhere else.

- It reads the profile's `isRequired` fields and the invoice's current values: columns, positions, and custom values through `readByKey`.
- A LINE field is missing when any position lacks it.
- If anything is missing, it writes the `REQUIRED_EXTRACTION_FIELDS_MISSING` trace, moves `EXTRACTED` → `IN_REVIEW` (an edge that exists), and `resume` returns.
- The plain edition save calls only the two rules tables, as today, so it never runs the check.

This changes the order of BR-BPP-PURCHASE-INVOICE-HEADER-024. The proposal derogates it and declares the successor; derogating beats an exception because the order is the rule's own statement. The check runs whenever a first pass did not pause, including when step 2 was not needed.

### D9 — States, transitions and the data migration (BR-AUTOMATION-STATE-MACHINE-003 and -005)

The two states and their five edges are added to `initialConfiguration`, with no roles, as the registration file's policy says. `EXTENSION_IN_PROGRESS` has sort 2 (ENTRY), and `EXTENSION_FAILED` is a REVIEW state that gets the generic review notice through state-entered.

A drizzle `pnpm db:generate --name add-purchase-invoice-extension-states --custom` migration inserts both states and the edges into an existing invoice machine. The inserts are idempotent (`WHERE NOT EXISTS` by code and by from/to/mode), and nothing is written if the machine does not exist yet, because the registration will seed it.

### D10 — Trace YAML and regen (HR-CODEGEN-001)

`purchase-invoice-trace.aurora.yaml` gains the three event types and their detail shapes in the descriptions. `purchase-invoice-header.aurora.yaml` gets its `extractedData` description extended with `extraFields`. Both modules are regenerated with `catalyst generate` and the `.origin` files reconciled. Enums are varchar with application validation, so there is no DDL. If `db:check` reports drift, it is generated, not hand-written.

### D11 — Rule citations

The code that implements the new behaviour cites the rules it touches today: BR-…-024 in the pipeline, BR-…-007 at the pause and resume, BR-…-017 and -023 in the snapshot writer, and BR-BPP-PARTNER-EXTRACTION-FIELD-001 where the profile is read. After `/business-rules:promote` assigns the successor and new ids, the same final task replaces the derogated -024 citations and adds the new ids.

### D12 — Test strategy

TDD with Vitest, scoped: `pnpm --filter aurora-back test src/@app/business-partner-portal/`, or `src/@config/` for the composition point and queue options.

- **Pure functions first,** with table tests and no Nest: decision, reconciliation, required check, request builder, answer mapper, API-key resolver.
- **Then services and worker with fakes:** the split pipeline, the state-entered enqueue, the job paths (direct, pending, success, exhausted, unrecoverable, state changed meanwhile) and the snapshot writer.
- **Each test must fail if its logic is broken.** For example, the no-overwrite test asserts the reviewer's value survives, and the resume test asserts `identifySupplier` is not called and the verdict gets the recorded mismatch.
- **Composition-point spec** binds Anthropic and fails without the key. The SDK-isolation spec shows it fails before its guard is trusted.
- **DI** is proven with the `AppModule` compile probe. The e2e suites boot the shared database, so the user launches them.
- **No TDD** for the regenerated trace and header files (`@aurora-catalyst-generated`).

### D13 — SELECT and MULTISELECT custom fields are read as option codes (owner decision, batch 3)

- **The value store keeps option ids.** A SELECT is stored in `valueOptionId` and a MULTISELECT in `valueOptionIds`, and `saveByKey` takes those ids and checks them against the definition's active options. The model never sees an id.
- **The request lists codes.** For such a field the request carries the codes of the definition's ACTIVE options (`listActiveOptions`): "answer with exactly one of these codes" for a SELECT, "a list of the codes that apply" for a MULTISELECT. The answer schema lets a value be a text, a list of texts or null.
- **SELECT.** An answer equal to an active option code is written as that option's id. Any other answer is `NOT_FOUND`, with the raw text in the trace.
- **MULTISELECT.** The answer keeps every code that matches an active option, once and in the answered order, and discards the rest. The discarded codes are recorded in `discardedValues` of the trace entry. With at least one valid code the valid set is the step 2 value. With none the field is `NOT_FOUND`.
- **Comparison is in code space.** The stored ids, the free text step 1 read (a MULTISELECT text is split on commas) and the answered codes all meet as codes, so `EQUAL` and the discrepancy compare a SELECT by code and a MULTISELECT as a set, ignoring order.
- **`NOT_FOUND` never writes,** for any type: the field keeps its current value, an empty one stays empty and a step 1 value is kept.
- **ENCRYPTED stays unsupported.** It is never written; the answer is `NOT_FOUND` and, as D5 states, no plaintext of it is traced. A custom field whose definition the caller does not give is `UNSUPPORTED` and keeps its raw text in the trace.

### D14 — The step 2 write is one transaction, and a rejected custom write sends the invoice to review (owner decision, batch 3)

- **The value store checks the resulting state.** On every `saveByKey` it validates all custom fields of the item: when ANOTHER definition marked required is still empty, it rejects the whole write. Step 1 only writes the values the OCR found, so an invoice can reach step 2 with an empty required definition.
- **One transaction.** The replaced columns, the custom values (`saveByKey` with the transaction), the snapshot, the `EXTRACTION_STEP_TWO_FIELDS_READ` trace and the move to `EXTRACTED` commit together or not at all, and the trace is written last. The writer takes the transaction of the mover's `inTransaction` callback instead of opening its own. A rejected custom write rolls the column replacements and the move back too, so nothing half-applied remains and no trace claims values that were not written.
- **Same treatment as step 1.** A 4xx rejection of the value store (a missing required value, a wrong type, an unknown key) is raised by the writer as a dedicated error. The job does NOT retry it and does NOT send the invoice to `EXTENSION_FAILED`: it records an `EXTRACTION_HANDLER_ERROR` trace with the step `EXTRACTION_STEP_TWO_CUSTOM_FIELD_VALUES` and the reason, moves the invoice to `IN_REVIEW`, and stops the pipeline (no required check, no business rules, no verdict). `EXTENSION_IN_PROGRESS` has no edge to `IN_REVIEW`, so the job moves through `EXTRACTED` by an automatic move, which triggers no identification, then to `IN_REVIEW`. The trace is written inside the transaction of the first move, so a failed move leaves no trace and the error surfaces: the invoice is still in `EXTENSION_IN_PROGRESS` and the retry handles it. A failure of the second move is only logged: the invoice is in `EXTRACTED`, which no retry handles, so rethrowing would lose the error without helping anyone.
- **Infrastructure errors stay retriable.** A database or network failure, or a 5xx, propagates untouched and the job retries it as designed.

## Risks / Trade-offs

- [Every developer and environment needs `ANTHROPIC_API_KEY` before booting this branch] → The owner adds it to the SOPS `.env` (and to each deployment's env) before merge; a separate task carries it.
- [Step 2 replaces a header field resolve already used (the CIF)] → Identification is decided before step 2 by the owner's order. A CIF the copy overwrote no longer equals the snapshot, so step 2 keeps it as `KEPT_HUMAN_CORRECTION`. This is accepted and visible in the trace.
- [The resume reads the latest REQUESTED trace; deleting traces would break it] → Traces are only deleted with the invoice (BR-…-022). A missing trace fails the resume visibly instead of re-resolving.
- [A batch can take up to 24 h, so the invoice waits in `EXTENSION_IN_PROGRESS`] → The batch mode is opt-in and off by default.
- [The documents go to an external API] → `/security-review` gate; the key is never logged, and the document is sent only to the configured Anthropic endpoint.

## Migration Plan

1. Add `ANTHROPIC_API_KEY` to the SOPS `.env` of every environment.
2. Deploy. Migrate-on-boot applies the custom migration (states and edges), the seeder creates the three key-value keys, and the registration adds nothing to an existing machine.
3. An administrator assigns roles to the two manual transitions (they are fail-closed until then) and, if desired, sets the threshold.

Rollback: wire the empty adapter in the composition point. Invoices go through the same states with no model call. The states can stay, because nothing enters them without the pipeline.
