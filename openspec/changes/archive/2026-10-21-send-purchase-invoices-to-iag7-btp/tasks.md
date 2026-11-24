TDD is active for every task that writes hand-written logic: write the failing test first, see it fail, then implement (`superpowers:test-driven-development`). Portal runner: `pnpm --filter aurora-back test business-partner-portal`. `iag7` runner: `pnpm --filter aurora-back test iag7`. Regenerated files (`@aurora-catalyst-generated`) are not unit-tested.

## 1. Trace event types (schema first)

- [x] 1.1 Add `SENT_TO_ERP` and `SEND_FAILED` to `eventType.enumOptions` in `blueprint/business-partner-portal/purchase-invoice-trace.aurora.yaml` and describe their detail shapes (design D8) in the `eventType` description, following `.claude/skills/catalyst-schema/SKILL.md`; verify the YAML loads with `catalyst generate` in the next task.
- [x] 1.2 Run `pnpm cli:build`, then `catalyst generate back module --name=business-partner-portal/purchase-invoice-trace --force`; reconcile every `.origin` one file at a time and per hunk (`.claude/skills/catalyst-cli/SKILL.md`, HR-CODEGEN-001), and revert `business-partner-portal.seed.ts`, the navigation and icons files unless a hunk belongs to this change; verify `BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.SENT_TO_ERP` and `.SEND_FAILED` exist in `backend/src/@api/graphql.ts` and `catalyst origin list backend/` is empty.

## 2. Port and empty adapter

- [x] 2.1 Create `@bridges/business-partner-portal/purchase-invoice-sending/ports/` with the port interface, token, snapshot payload DTO, acknowledgement DTO, the failure class with `kind`/`isRetryable`/`httpStatus`/`messages` (design D2, D3) and the barrels (HR-BARRELS-002); verify `pnpm --filter aurora-back build` compiles.
- [x] 2.2 Write the failing spec of the empty adapter: no I/O, returns a unique uuid acknowledgement per call; see it fail.
- [x] 2.3 Implement the empty adapter in `@app/business-partner-portal/shared/purchase-invoice-sending/` and its barrel; verify 2.2 passes.

## 3. Snapshot payload builder

- [x] 3.1 Write the failing specs of the payload builder: header, supplier and legal-entity references, positions with taxes and custom values, breakdown rows; `isWithholding` true for catalog categories `WITHHOLDING`/`RENTAL_WITHHOLDING`, false for other categories; an unmatched row is a withholding exactly when its amount has the sign opposite to its base; missing `supplierInvoiceNumber` or `invoiceDate` throws a non-retryable `REJECTED` failure; see them fail.
- [x] 3.2 Implement the payload builder service (reads header, positions, line taxes, line custom values through the custom-field value store, breakdowns, legal entity, business partner, and the purchase-tax catalog by the legal entity's country), citing `@rule BR-BPP-PURCHASE-INVOICE-HEADER-006`, `-019` and `-020` in its JSDoc; verify 3.1 passes.

## 4. Queue, producer and worker

- [x] 4.1 Add `BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE` with completed/failed retention to `@config/bullmq/business-partner-portal-queue.constants.ts`, its options factory (`BPP_PURCHASE_INVOICE_SEND_MAX_ATTEMPTS` default 5, `BPP_PURCHASE_INVOICE_SEND_BACKOFF_MS` default 2000, exponential) and `registerQueueAsync` in `business-partner-portal-queue.module.ts`, and the registry entry in `@app/queue-manager/queue-registry.providers.ts`; verify the existing queue-module spec (or a new case in it) asserts the options and the registry lists the queue.
- [x] 4.2 Write the failing producer specs: job id `send-<invoiceId>` on every call; a completed or failed job with that id is removed before adding; a waiting/active job is left alone; a failed `add` writes `SEND_FAILED` (kind `ENQUEUE`) and moves the invoice to `SEND_ERROR` without throwing; see them fail.
- [x] 4.3 Implement the producer (leaf imports and `forwardRef` to the mover, as the step 2 producer), citing `@rule BR-BPP-PURCHASE-INVOICE-HEADER-031`; verify 4.2 passes.
- [x] 4.4 Write the failing worker specs: skip without calling the port when the stored state category is not `READY_TO_SEND`; confirmed send moves to `SENT_TO_SAP` with `externalId` and the `SENT_TO_ERP` trace written through `inTransaction`, then emits `businessPartnerPortal.purchaseInvoiceHeader.sentToErp` with `{ invoiceId, legalEntityId, externalId }`; a non-retryable failure is rethrown as `UnrecoverableError`; `onWorkerFailed` moves to `SEND_ERROR` with the `SEND_FAILED` trace only when exhausted or unrecoverable and only while still ready, and logs instead of throwing on a write failure; no event on any failure; see them fail.
- [x] 4.5 Write the failing idempotency spec (AC #9): two enqueues of the same invoice before the job runs and a second run of a job after the invoice reached `SENT_TO_SAP` call the port exactly once and leave `externalId` and the trace unchanged on the second run; see it fail.
- [x] 4.6 Implement the worker and the exported sent-event name and payload type in `@app/business-partner-portal/shared/purchase-invoice-sending/`; verify 4.4 and 4.5 pass.

## 5. State-entered trigger and module wiring

- [x] 5.1 Write the failing `state-entered` specs: entering any state of category `READY_TO_SEND` enqueues the send; entering `SEND_ERROR` sends `SAP_SEND_ERROR` to the legal entity (none without legal entity); review and other categories keep their behavior; see them fail.
- [x] 5.2 Implement both branches in `…-purchase-invoice-header-state-entered.service.ts`, keeping `@rule BR-BPP-PURCHASE-INVOICE-HEADER-031` and `-028`; verify 5.1 and the existing state-entered and state-cycle specs pass.
- [x] 5.3 Register the payload builder, producer, worker and empty adapter in `@api/business-partner-portal/business-partner-portal.module.ts` (hand-maintained providers) and bind the send token to the empty adapter in `@config/business-partner-portal/business-partner-portal.providers.ts`, with the swap recipe in its comment; extend `business-partner-portal.providers.spec.ts` to assert the binding and that importing the composition point does not load `@app/iag7`; verify the scoped portal suite passes.

## 6. `iag7` BTP adapter

- [x] 6.1 Write the failing specs of `iag7ResolveBtpConfig`: each of the four `IAG7_BTP_*` variables missing or blank fails with a message naming every missing variable and containing no configured value; all present returns them; see them fail.
- [x] 6.2 Implement `@app/iag7/btp/shared/functions/` (configuration), `shared/types/` (`InvoiceDTO`, `InvoicePositionDTO`, tax DTOs, `StandardResponse`) and the `IAG7_LOCATOR_CUSTOM_FIELD_KEY = 'locator'` constant, with both barrels; verify 6.1 passes.
- [x] 6.3 Write the failing BTP client specs with a mocked `fetch`: one token request per send (Basic header, form body `grant_type=client_credentials&response_type=token`), bearer JSON call with an array body, timeout per request, and the classification table of design D3 (network, timeout, token non-2xx, 401, 5xx → `TRANSPORT`; `E` message, empty `content`, other 4xx, unparseable body → `REJECTED`; `null`/`[]`/non-error messages → success); no secret or token in any thrown message; see them fail.
- [x] 6.4 Implement the client in `@app/iag7/btp/infrastructure/`; verify 6.3 passes.
- [x] 6.5 Write the failing adapter specs from doc-13 probes as fixtures: basic invoice (01), VAT plus surcharge (04), withholding `-15` (05), credit note with `H`, absolute amounts and `referenceInvoice` (06); consolidated supplier data; empty `supplierNumber`/`companyCode`/`assignment`/`referenceInvoice`; `pax` empty; no `taxCode` and none of the omitted fields; date `YYYY-MM-DDT00:00:00.000Z`; client errors translated to the port failure; see them fail.
- [x] 6.6 Implement `@bridges/iag7/purchase-invoice-sending/adapters/iag7-purchase-invoice-sender.adapter.ts` with its `adapters/` sub-barrel, and the ready binding array an installation spreads in its composition point; verify 6.5 passes and `pnpm --filter aurora-back test iag7` is green.

## 7. Documentation and static checks

- [x] 7.1 Update `blueprint/business-partner-portal/CONTEXT.md`: the sending flow (category trigger, retries, `SEND_ERROR` and manual retry, sent event), the meaning of `externalId` (the adapter's acknowledgement id; for IAG7 the BTP id, which two forced duplicates may share), and that a client-configured ready state needs automatic edges to `SENT_TO_SAP` and `SEND_ERROR`; verify the text matches the delta spec.
- [x] 7.2 Document `BPP_PURCHASE_INVOICE_SEND_MAX_ATTEMPTS`, `BPP_PURCHASE_INVOICE_SEND_BACKOFF_MS` and, for installations binding the BTP adapter, the four `IAG7_BTP_*` variables in the backend environment template the project keeps, with no values; verify the names match the code.
- [x] 7.3 Run `pnpm back:lint`, `pnpm hr:lint-barrels`, `pnpm --filter aurora-back format` on the diff and `pnpm --filter aurora-back build`; verify all exit 0 with no boundaries error. Measured 2026-10-21: build exit 0; Prettier clean on the diff; oxlint on the changed directories 0 errors (2 `no-base-to-string` warnings); both whole-repo linters exit non-zero only on findings in files this change does not touch (`partner-address` tenant handlers, `iam` specs, two frontend files), plus `[generado]` HR-BARRELS-005 leaf imports in `business-partner-portal.module.ts` that follow the existing step-two pattern.
- [x] 7.4 Run `pnpm --filter aurora-back test business-partner-portal` and `pnpm --filter aurora-back test iag7`; verify both are green. Ask the user to launch the `AppModule` compile probe (`backend/test/app.e2e-spec.ts`) to prove DI wiring.

## 8. Verification gates (fresh context, not the implementer)

- [x] 8.1 SPEC CONFORMITY: a read-only verifier (Read/Grep/Glob plus Bash for scoped tests) walks every requirement and scenario of `specs/business-partner-portal-purchase-invoice-sending/spec.md` and the eleven acceptance criteria of T-159, classifying each as implemented, partial or missing with file:line and the covering test; ticked boxes are not evidence. Any partial or missing item returns to implementation before 8.2.
- [x] 8.2 SECURITY REVIEW (AC #11): run `/security-review` over the change's diff in fresh context (secrets in env, token handling, outbound HTTP, logging of failures); fix every confirmed finding and re-run the scoped tests.
- [x] 8.3 FINAL VERIFICATION (Complex): `judgment-day` with two blind judges over the diff, orchestrator verification of every severe finding, fixes, one scoped re-judge; each new test is judged for whether it fails when its logic breaks.
- [x] 8.4 Tick every acceptance criterion of T-159 with its evidence before opening the PR to `main`.

## 9. After archive

- [x] 9.1 After `/opsx:archive`, run `/business-rules:promote` to crystallize the three new `business-partner-portal/purchase-invoice-header` rules declared in the proposal, fill their bodies, and add their `@rule` citations to the producer, worker and state-entered service; verify `pnpm br:generate && pnpm br:validate` exits 0.
