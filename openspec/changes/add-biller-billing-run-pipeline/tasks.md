> **TDD is active for every hand-written task below.** Follow
> `superpowers:test-driven-development` (red → green → refactor): the failing test comes first, you
> see it fail, then the implementation. Runner: `pnpm --filter aurora-back test`. Scope it by FILE
> NAME — a jest pattern containing `biller` matches this worktree's own path and runs the whole
> backend suite. When a pattern is needed, run jest from `backend/` directly: `pnpm` swallows flags
> after `--`.
>
> **TDD does NOT apply to CLI-generated files** (those carrying `@aurora-catalyst-generated`). They are
> tested at the `.eta` template level, in Framework mode, never over regenerable output.

## 1. Schemas

- [ ] 1.1 Write `cliter/biller/billing-run.aurora.yaml` — period `char(6)`, cycle, the seven-value state enum, the counters (`customersTotal`, `customersOk`, `customersFailed`, `invoicesCreated`, all `readonly: true`), `launchedBy`, `parameters` (jsonb snapshot, `readonly: true`), the timestamps and `failureReason`; `hasAuditing: true`; `updateAndIncrement` NOT excluded (design D3). Verify with `npx ajv` or the project's schema validation that the file parses, and by eye that every description is ONE logical line naming no rule id, decision id or change name.
- [ ] 1.2 Write `cliter/biller/billing-run-stage.aurora.yaml` — `billingRunId` (many-to-one, `avoidConstraint: true`), the six-value stage enum, `jobsTotal`/`jobsCompleted`/`jobsFailed`/`jobsPending` (all `int`, `readonly: true`), `startedAt`/`finishedAt` (`dateTime`); `hasAuditing: false`; `updateAndIncrement` NOT excluded. Verify the generated index name `biller_billing_run_stage_billing_run_id` is under 63 characters.
- [ ] 1.3 Write `cliter/biller/billing-run-error.aurora.yaml` — `billingRunId`, stage enum, nullable `customerId`, `jobId`, `attempts`, `error` (`text`), `recordedAt`, nullable `retriedAt`, `isResolved`; `hasAuditing: false`. Verify it parses and that `customerId` is nullable, because sync and cycle jobs have no customer.
- [ ] 1.4 Write `cliter/biller/billing-period.aurora.yaml` — `period` `char(6)` `index: unique`, `currentBillingRunId`, nullable `billedAt` (`dateTime`); `hasAuditing: true`. Verify the unique index on `period` is declared, since it is also the concurrency control of design D7.
- [ ] 1.5 Write `cliter/biller/invoice.aurora.yaml` — `billingRunId`, `customerId`, `period`, `periodStart`/`periodEnd`/`issuedAt`/`dueDate` (`date`), `number` (`varchar(64)`, `index: unique`, `readonly: true`), `idempotencyKey` (`varchar(128)`, `index: unique`, `readonly: true`), `netTotal`/`taxTotal`/`grossTotal` (`decimal[12,2]`, `readonly: true`), `toRefund` (`boolean`, `readonly: true`), nullable `remittanceId`, and the `lines` navigation collection; `hasAuditing: true`. Verify both unique index names are under 63 characters.
- [ ] 1.6 Write `cliter/biller/invoice-line.aurora.yaml` — `invoiceId`, `concept`, nullable `deviceId`, `deviceCount` (`int`), `quantity`, `netAmount`/`taxRate`/`grossAmount`, `sort`; `hasAuditing: false`. Verify money is `decimal[12,2]` and the rate `decimal[5,4]`, never `float`.
- [ ] 1.7 Write `cliter/biller/remittance.aurora.yaml` — `billingRunId`, `period`, `status` enum `GENERATED`, `isPartial`, `invoiceCount` (`int`), `totalAmount`, `generatedAt`, and the `invoices` navigation collection; `hasAuditing: true`. Verify it parses.
- [ ] 1.8 Declare the three `additionalApis` on `billing-run.aurora.yaml` — `biller/billing-run/launch-billing-run`, `biller/billing-run/retry-billing-run-customer`, `biller/billing-run/cancel-billing-run`, all `resolverType: mutation`, `httpMethod: post`. Verify the paths match the `iam/role/inherit-permissions-role` shape exactly.
- [ ] 1.9 Update `cliter/biller/CONTEXT.md` — thirteen modules instead of six, the new modules' responsibilities, the design decisions D1–D17 summarised, and the "out of scope" list corrected (the billing engine is no longer future work; the calculation rules, the PDF, the SEPA file, the import and the panel screens are). Verify by reading it end to end that no sentence still describes the billing engine as not existing.

## 2. Generation

- [ ] 2.1 Run `pnpm cli:build`, then generate the seven new backend modules one at a time with `node packages/cli/bin/run.js generate back module --name=biller/<module> --force`. Never use the `catalyst` binary on PATH — it is the published npm package and runs a different `dist`. Verify each run prints its emitted files and that `backend/src/@app/biller/<module>/` and `backend/src/@api/biller/<module>/` exist.
- [ ] 2.2 Regenerate the six pre-existing biller modules so the bounded-context seed, relations and module file take the new modules into account. Verify `backend/src/@api/biller/biller.module.ts` spreads the seven new barrels and `backend/src/@app/biller/biller.relations.ts` names the new relations.
- [ ] 2.3 Reconcile every `.origin` file ONE AT A TIME with `node packages/cli/bin/run.js origin diff <path>`, deciding hunk by hunk on relevance first. Never `origin accept` over a directory. Verify `origin list` is empty at the end and `git diff` contains no unrelated template drift.
- [ ] 2.4 Review the three bounded-context-scope files a regeneration rewrites with no `.origin` and no warning — `backend/src/@app/biller/biller.seed.ts`, the frontend navigation and the frontend icon aggregator. Verify with `git log -S '<added line>'` that no deleted entry was revived, and scan the seed's `permissions` array for duplicate names (a duplicate kills the boot with Postgres 21000).
- [ ] 2.5 Generate the frontend modules for the seven aggregates so their read surface exists and the sidebar entries appear. Verify `pnpm --filter aurora-front build` succeeds — `tsc --noEmit` compiles zero files here and is not evidence.

## 3. Database

- [ ] 3.1 Run `pnpm db:generate --name add-biller-billing-run-pipeline` and read the emitted `migration.sql`. Verify it creates the seven tables, that no index name repeats (`uniq -c` over the index names), and that every index name is under 63 characters.
- [ ] 3.2 Add the invoice-number sequence to that migration's schema source and regenerate, OR add it as a `tools` migration at `backend/src/database/migrations/<NNN>_create_biller_invoice_number_sequence.sql` with `-- @up` / `-- @down` sections. Whichever route, verify `pnpm db:check` reports no drift — a hand-edited `migration.sql` without a regenerated `snapshot.json` produces phantom rename hints for the whole team.
- [ ] 3.3 Apply the migration against the development database and verify the seven tables and the sequence exist. Note that worktrees share the development database and migrate-on-boot is on by default, so this applies before review by design.

## 4. Queues

- [ ] 4.1 Write the failing spec for the queue registry first: extend `backend/src/@app/queue-manager/queue-registry.providers.spec.ts` to assert the six billing queue names are present in `QUEUE_NAMES_TOKEN` and that each has a retention policy in `QUEUE_RETENTION_TOKEN`. Verify it FAILS before any implementation.
- [ ] 4.2 Write `backend/src/@config/bullmq/billing-queue.constants.ts` with the six kebab queue names and their retention policies, and `billing-queue.module.ts` registering all six with `registerQueueAsync` (attempts, exponential backoff, retention), following `sap-queue.module.ts`. Verify the module does NOT import `QueueManagerModule` — `forRoot` is global, so it must not need to.
- [ ] 4.3 Add the six names to `QUEUE_NAMES_TOKEN` and their retention to `QUEUE_RETENTION_TOKEN` in `queue-registry.providers.ts`, and import `BillingQueueModule` in `BillerModule`. Verify the spec from 4.1 now PASSES and that the six queues appear in the queue-manager panel after a boot.

## 5. Runtime parameters

- [ ] 5.1 Write the failing spec for the parameter reader: given a key-value port that returns a value for each of the five keys, it produces a complete parameter snapshot; given a null for any key, it throws naming that key. Verify it FAILS first. The `null`-means-missing behaviour is the point — a silent default here is a wrong invoice.
- [ ] 5.2 Add the five `biller.billing.*` entries to the `keyValues` array of the biller seed and wire `TOOLS_KEY_VALUE_SEEDER` into the bounded-context seeder with `conflictUpdateFields: ['key', 'type', 'description']` — never `value`. Verify by booting twice with an operator-set value in between that the second boot leaves that value untouched.
- [ ] 5.3 Implement the parameter reader against `TOOLS_KEY_VALUE_CONFIG`. Verify the spec from 5.1 passes.

## 6. The calculator seam

- [ ] 6.1 Write the failing contract spec for the calculator: a fully populated `BillerBillingInput` yields a `BillerInvoiceDraft` whose totals are strings and whose shape matches the declared type; and the function touches no repository (assert by constructing it with no dependencies at all). Verify it FAILS first.
- [ ] 6.2 Write `biller-billing-calculation.types.ts` in the module's `domain/` — the input, the snapshots, the draft, the line draft and the parameters, with every monetary value typed as `string`. Verify `pnpm --filter aurora-back build` compiles.
- [ ] 6.3 Implement `BillerCalculateInvoiceService.main()` returning the zero draft (empty lines, `'0.00'` totals, `toRefund: false`) and `null` for an input with no billable item. Verify the spec from 6.1 passes and that the class constructor takes no arguments — that is the machine-checkable form of "no database, no queues".

## 7. Workers

- [ ] 7.1 Write the failing spec for the sync worker's extracted method: a free period proceeds and moves the run to `IN_PROGRESS`; an already-billed period fails the run with the reason recorded and enqueues nothing. Verify it FAILS first, and call the method directly rather than through `TestingModule` (the `@Processor` decorator's import chain does not survive ts-jest).
- [ ] 7.2 Implement the sync worker. Verify its spec passes.
- [ ] 7.3 Write the failing spec for the cycle worker: it selects by keyset with an explicit limit and never issues an unbounded read, sets the customer stage's `jobsTotal` before fanning out, and enqueues one job per selected customer. Verify it FAILS first.
- [ ] 7.4 Implement the cycle worker. Verify its spec passes and that the read it issues carries a `limit` and orders by `rowId` ascending.
- [ ] 7.5 Write the failing spec for the customer worker: it gathers, calls the calculator, persists inside ONE transaction with the handle threaded as `repositoryOptions.transaction`, and throws for a customer whose simulated-failure switch is on. Assert the transaction by giving it a fake connection whose `transaction()` records what ran inside. Verify it FAILS first.
- [ ] 7.6 Implement the customer worker, including `BillerSimulatedFailureError`. Verify its spec passes and that a `null` draft writes no invoice while still counting the customer as processed.
- [ ] 7.7 Write the failing specs for the invoice, pdf and remittance workers: the invoice worker enqueues the pdf job and enqueues the single remittance job only when the stage's pending count reaches zero; the pdf worker closes its stage and produces nothing; the remittance worker collects only invoices with the refund flag clear, marks itself partial when the run had dead-lettered jobs, and stamps its reference onto each collected invoice. Verify they FAIL first.
- [ ] 7.8 Implement the three workers. Verify their specs pass and that a refund-flagged invoice is absent from the remittance.
- [ ] 7.9 Write the failing spec for the shared failed-hook behaviour: an attempt with retries remaining records nothing; an exhausted attempt (`attemptsMade >= opts.attempts`) writes one error row and increments the stage's failed count. Verify it FAILS first, then implement it. This is what makes a stage's failed count mean "dead-lettered".

## 8. Counters

- [ ] 8.1 Write the failing spec for the counter updates: a completion issues ONE atomic increment for `jobsCompleted` and `jobsPending`, and a dead-letter one for `jobsFailed` and `jobsPending` — asserted against the increment service, never against a read-then-write. Verify it FAILS first.
- [ ] 8.2 Implement the counter updates through the generated `UpdateAndIncrement` services, called OUTSIDE the customer transaction. Verify the spec passes and that no code path reads a counter before writing it.
- [ ] 8.3 Write and pass a spec for the run-level roll-up: the run reaches `COMPLETED` when every stage closes with zero failures and `COMPLETED_WITH_ERRORS` when any stage closed with a failure, and moves from the latter to the former when no unresolved error remains. Verify both directions.

## 9. Control plane

- [ ] 9.1 Write the failing spec for the launch handler: a free period creates the run and the period-registry row in one transaction and enqueues the sync job; a period with a row and `billedAt` null is refused as in progress; a period with `billedAt` set is refused as already billed with a different message; a missing parameter fails the launch naming the key. Verify it FAILS first.
- [ ] 9.2 Implement the launch handler in the CLI-scaffolded file, including the parameter snapshot onto the run. Verify the spec passes and that the two refusals carry distinct messages.
- [ ] 9.3 Write the failing spec for the retry handler: it enqueues exactly one customer job carrying the SAME run id, marks the error retried, and adjusts the customer stage's counters; it refuses a run that is not `COMPLETED_WITH_ERRORS`. Verify it FAILS first, then implement it.
- [ ] 9.4 Write the failing spec for the idempotency guard: a second customer job for the same run, customer and period creates no second invoice, consumes no number, and completes without failing. Assert against the unique-key violation being caught, not against a pre-read. Verify it FAILS first, then implement it.
- [ ] 9.5 Write the failing spec for the invoice-number assignment: the suffix comes from the BILLED period and not from the current date, the number is unique, and a payload carrying it is rejected. Verify it FAILS first, then implement the sequence read plus composition inside the customer transaction.
- [ ] 9.6 Write the failing spec for the cancel handler: it deletes lines, then invoices, then the remittance, clears `billedAt` on the charges the run consumed, sets the run `CANCELLED`, removes the period-registry row, and rolls the whole thing back on any failure. Verify it FAILS first, then implement it.

## 10. Integration

- [ ] 10.1 Boot the backend and verify it starts clean — no `paramtype undefined`, no barrel cycle, no duplicate-permission `21000`, and the six queues visible in the queue-manager panel.
- [ ] 10.2 Run the full end-to-end demonstration by hand against the pilot dataset: launch a month, watch the six stages close, confirm one invoice per billable customer with a number and zero totals, confirm the customer with nothing to bill has no invoice but is counted as processed, confirm a remittance row exists. Record the run id and the counters observed.
- [ ] 10.3 Turn on one customer's simulated-failure switch, relaunch a fresh month, and verify the run ends `COMPLETED_WITH_ERRORS`, the error row names that customer with its job id and attempts, the remittance is flagged partial, and the other customers are invoiced.
- [ ] 10.4 Turn the switch off, retry that customer, and verify a single job runs with the SAME run id, the error is marked resolved, the invoice joins the existing remittance, and the run moves to `COMPLETED`.
- [ ] 10.5 Delete the month and verify no invoice, line or remittance of that run remains, the consumed charges are pending again, the run reads `CANCELLED` and is still in the history, and a fresh launch of the same month is accepted and produces the same result.
- [ ] 10.6 Run `pnpm --filter aurora-back build` and `pnpm --filter aurora-front build` and verify both succeed.
- [ ] 10.7 Run the backend suite (`pnpm --filter aurora-back test`) and verify it is green, with no test skipped to make it so.

## 11. Verification gates

- [ ] 11.1 SPEC CONFORMITY — run in FRESH context, NOT by the implementer, with a READ-ONLY verifier (Read/Grep/Glob plus Bash for scoped tests). Walk EVERY requirement and scenario of `specs/biller-billing-run/spec.md` and `specs/biller-master-data/spec.md` and classify each as implemented, partial or missing, citing `file:line` and the covering test. Checked boxes in this file are self-reported and are NOT evidence. Any partial or missing requirement goes back to implementation before the next gate runs.
- [ ] 11.2 SECURITY REVIEW — run `/security-review` over the change's diff in FRESH context, NOT by the implementer. The surface IS touched: three new public endpoints, one launching a batch that writes fiscal documents and one physically deleting them. Verify each is `@Auth`-guarded by its own permission, that the deletion cannot be reached with a bounded or grouped query that widens its scope, and that no invoice or counter is client-writable. Fix confirmed findings before 11.3.
- [ ] 11.3 FINAL VERIFICATION — `judgment-day` (blind dual review → fix → re-judge), run by the ORCHESTRATOR in FRESH context, NOT by the implementer. The review must judge TEST QUALITY, not just presence: for every new test ask "would this fail if I broke the logic it covers?". A test that passes regardless, or that asserts its own mock, is a finding to fix.

## 12. Closing

- [ ] 12.1 Regenerate the packager mirror LAST, after every task above including any fix applied during a gate: `node scripts/packager/publish.mjs`. Verify `git status` shows the mirror in sync and that the CLI template drift check would pass — a gate fix that touches `backend/**`, `frontend/**`, `docs/**`, `.claude/**` or a generated index re-dirties the mirror, so this task re-runs if anything after it changes.
- [ ] 12.2 Open the PR to `main` and verify the CI gates pass — they run on pull requests only, so a green `main` proves nothing.
- [ ] 12.3 After `/opsx:archive`, run `/business-rules:promote` to crystallise the eleven declared rules and the extension of BR-BILLER-005 into the catalog. Verify `pnpm br:generate && pnpm br:validate` passes, fill the bodies the promote report flags as needing human input, and re-run `node scripts/packager/publish.mjs` because the promote changes `cliter/business-rules-index.json`, which the mirror carries.
