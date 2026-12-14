# Tasks

TDD is active for every hand-written piece: write the failing test, see it fail, then implement
(`superpowers:test-driven-development`). Runners: core-back `pnpm --filter @aurorajs.dev/core-back test`;
backend `pnpm --filter aurora-back test -- <file>` scoped to the files under test; backend e2e with
`vitest.config.e2e.ts` scoped to `test/acceptance/request-context/`.

## 1. Facade in core-back

- [x] 1.1 Write failing specs in `packages/core-back/src/domain/request-context/` for `run` and the four reads (spec "The context holds…"): values of the seed, `tenants` frozen copy, `null` actor allowed, two concurrent `run`s across `await` stay isolated; run the core-back runner and see them fail
- [x] 1.2 Write failing specs for `RequestContextNotOpenError`: every read and `setIdentity` outside a context throw; `setIdentity` inside a context overwrites actor, impersonator and tenants; see them fail
- [x] 1.3 Implement `RequestContext` (D1, D2) with `REQUEST_CONTEXT_ACTOR_KIND` as a const map, no `isOpen()`; export it and its errors and types from the domain barrel; verify 1.1–1.2 pass
- [x] 1.4 Write failing specs for the envelope (D5): `toJobData` snapshots the open context under `__requestContext` and throws outside one; `toScheduledJobData` ignores the current context and writes the system actor, `tenants: []`, `correlationId: null`; `runFromJob` opens the envelope's context, generates a fresh id for `null` (two calls → two ids), and throws `RequestContextEnvelopeMissingError` for a missing or malformed envelope without calling `fn`; see them fail
- [x] 1.5 Implement the three envelope members with a type guard (no `as unknown as`, HR-ACL-001); verify 1.4 passes
- [x] 1.6 Write failing specs for `@WithSystemContext(id)` (D6): the wrapped method reads `{ kind: system, id }`, `tenants: []`, a new correlation id per call, works with no context open, and a metadata key defined on the method before or after the decorator is still readable from the final method (both orders); see them fail
- [x] 1.7 Implement `@WithSystemContext`, copying the original function's own metadata keys; verify 1.6 passes and the full core-back suite is green
- [x] 1.8 Write `packages/core-back/src/domain/request-context/README.md` (D11): what the context holds and does NOT hold (transaction, business data), the throw rule, the meaning of `tenants: []` for a system actor, and recipes for worker, producer, job scheduler, cron, listener (inheritance, `async: true` included) and gateway; verify every API name in it exists in the barrel

## 2. HTTP entry and the guard

- [x] 2.1 Write a failing unit spec for `requestContextMiddleware` in `backend/src/@aurora/modules/request-context/` (D3): a valid header is adopted and echoed; absent, repeated (array), 129-char and CR/LF/space values each produce a UUID that is echoed instead; `next` runs inside a context with `actor: null`; see it fail
- [x] 2.2 Implement the middleware and `RequestContextModule` (`configure(consumer)` on every route) with module barrel `index.ts`; verify 2.1 passes
- [x] 2.3 Write failing guard specs in `authentication-jwt.guard.spec.ts` (D4), each opening a context: `none` mode writes `{ anonymous, 'anonymous' }` with `[]` tenants; a JWT success writes `{ account, id }`, `impersonatedBy` and `dTenants`; a 401 writes nothing; and a spec for `authenticatedAccountToRequestIdentity`; update existing guard specs that now need an open context; see the new ones fail
- [x] 2.4 Implement `authenticatedAccountToRequestIdentity` and the two `setIdentity` calls; import `RequestContextModule` in `CoreModule.forRoot` (HR-MODGRAPH-001 keeps it out of `AuthenticationModule`); verify 2.3 passes
- [x] 2.5 Write the e2e suite `backend/test/acceptance/request-context/request-context.e2e-spec.ts` with `AppModule`: REST and GraphQL responses echo a valid `x-correlation-id` and replace an invalid one; a test-only `@Auth` REST controller declared in the suite returns the context read in its handler (actor, tenants, correlation id); verify it passes
- [x] 2.6 Run the two e2e files that do not import `AppModule` (`acceptance/tools/custom-field-permissions.e2e-spec.ts`, `acceptance/storage-account/storage-account-file-manager-rest.e2e-spec.ts`); verify they pass, adding the request-context module to a suite only if it exercises the guard without `AuthenticationModule`

## 3. Listeners and the voice gateway

- [x] 3.1 Write a backend spec with a real `EventEmitter2` (`backend/src/@aurora/modules/request-context/request-context-event-inheritance.spec.ts`) proving a listener reads the emitter's context both with a synchronous listener and with `async: true` (D7); verify it passes (it pins existing runtime behavior, so it may pass on first run — break it by emitting outside the context to see it fail)
- [x] 3.2 Write failing specs in `tools-assistant-voice.gateway.spec.ts` (D8): a `voice:phrase` step reads the reasserted account as actor, `impersonatedBy` `null`, its tenants, and two turns on one socket read different correlation ids; `voice:cancel-speech` is unchanged; see them fail
- [x] 3.3 Open the context inside the private `run(client, step)` after the reassert, reusing `authenticatedAccountToRequestIdentity`, keeping `@rule BR-TOOLS-ASSISTANT-USAGE-010` on the method; verify 3.2 passes and the existing gateway specs stay green

## 4. Scheduled methods

- [x] 4.1 For each of the six scheduled methods, write a failing spec (in the method's existing spec file, or a new one beside it) that calls the method with no context open and asserts a dependency observed `RequestContext.actor` equal to its declared system actor: `o-auth.token-retention`, `tools.assistant-conversation-retention`, `northwind.stock-sync`, `sap-integration.event-mesh-poll`, `business-partner-portal.purchase-invoice-timeout` (`@rule BR-BPP-PURCHASE-INVOICE-HEADER-055` stays cited), `business-partner-portal.mailbox-ingestion`; see them fail
- [x] 4.2 Apply `@WithSystemContext('<id>')` to the six methods; verify 4.1 passes

## 5. BullMQ producers, job schedulers and workers

- [x] 5.1 Trace every caller of the 8 `queue.add` producers to its entry point (request, worker, listener, cron) and record the result in the PR description; a caller with no context is a blocker to raise, not a fallback to add
- [x] 5.2 Write failing specs, one per producer, opening a context and asserting the enqueued data carries `__requestContext` with that context's correlation id and actor: `sap-ingest-handler.ts`, `…supplier-document-reception.service.ts` (`@rule BR-BPP-SUPPLIER-DOCUMENT-009`), `…purchase-invoice-processing-producer.service.ts` (`@rule BR-BPP-PURCHASE-INVOICE-HEADER-053`), `…purchase-invoice-send-producer.service.ts` (`@rule BR-BPP-PURCHASE-INVOICE-HEADER-050`), `…mailbox-ingestion.scheduler.ts`, `…extraction-step-two-producer.service.ts`, `…purchase-invoice-archive-producer.service.ts`, `…purchase-invoice-header-hold-release-producer.service.ts`; update existing producer specs to open a context; see the new ones fail
- [x] 5.3 Wrap the data of the 8 `queue.add` calls in `RequestContext.toJobData`, keeping any existing `@rule` citation on the touched method; verify 5.2 passes
- [x] 5.4 Write failing specs for the 2 job schedulers asserting the upserted template data is `toScheduledJobData(…, 'sap-integration.sap-pull')` and `…, 'queue-manager.load-sweep')`, also when `reconcile` runs inside a request context with an account actor; see them fail
- [x] 5.5 Apply `toScheduledJobData` in `sap-pull.scheduler.ts` and `queue-manager-load-sweep.scheduler.ts`; verify 5.4 passes
- [x] 5.6 Write failing specs, one per worker, asserting a job without envelope rejects with `RequestContextEnvelopeMissingError` and its service is not called, and a job with envelope runs its logic inside that context: the 7 bpp workers, `sap-pull-worker.ts`, `sap-sync-worker.ts` (`@rule BR-SAP-EVENT-LOG-001` stays cited), `queue-manager-load-sweep.worker.ts`; see them fail
- [x] 5.7 Wrap each worker's `process(job)` body in `RequestContext.runFromJob(job.data, …)`; leave the `@OnWorkerEvent('failed')` hooks untouched (D10); verify 5.6 passes and `pnpm --filter aurora-back test` is green

## 6. Skill, registry and release plumbing

- [x] 6.1 Edit `backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md` per the `catalyst-nestjs-primitives` delta: two catalyst-authored rows (middleware, `@WithSystemContext`) pointing at the README, and remove the "no custom … middleware exist" claim; verify every cited path resolves
- [x] 6.2 Run the `catalyst-update-skill-registry` skill and verify `.claude/skills/REGISTRY.md` reflects the edit
- [x] 6.3 Bump `packages/core-back/package.json` to `6.1.0` and raise the core-back floor in `scripts/packager/backend/application.mjs` to `6.1.0` with its per-feature comment; verify the floor test of `pnpm test:packager` passes
- [x] 6.4 Regenerate the CLI template mirror with `node scripts/packager/publish.mjs` and verify `pnpm test:packager` passes. Measured at planning time: no `.eta` template under `packages/cli/src/templates` emits a worker, producer, job scheduler, cron or gateway; the files that change there are packager mirrors of the touched sources (`backend/application/src/@aurora/modules/authentication/…/authentication-jwt.guard.ts`, `backend/packages/identity/…/token-retention.service.ts`, `backend/packages/tools/…/tools-assistant-conversation-retention.service.ts`, `backend/packages/tools/…/tools-assistant-voice.gateway.ts`, `backend/packages/sap-integration/…/{sap-ingest-handler,sap-pull.scheduler,sap-event-mesh.scheduler,sap-pull-worker,sap-sync-worker}.ts`, `backend/packages/queue-manager/…/{queue-manager-load-sweep.scheduler,queue-manager-load-sweep.worker}.ts`) plus the new `@aurora/modules/request-context/` files; confirm the list against the regenerated diff
- [x] 6.5 Run Prettier and the barrels lint on the diff and verify both pass

## 7. Integration verification

- [ ] 7.1 Run the full core-back suite, the full backend unit suite and the `request-context` e2e suite; verify all green
- [x] 7.2 Acceptance criterion #5: run `/processes:check` and `/business-rules:check` over the branch for `framework`; record "sin cambios" or the updated ids in the Backlog task T-458
- [x] 7.3 SPEC CONFORMITY — in FRESH context, a read-only verifier (Read/Grep/Glob, Bash only for scoped tests) walks every requirement and scenario of `specs/request-context/spec.md` and `specs/catalyst-nestjs-primitives/spec.md` and classifies each as implemented, partial or missing with file:line and the covering test; checked boxes here are not evidence; any partial or missing item returns to implementation before 7.4
- [x] 7.4 SECURITY REVIEW — in FRESH context, run `/security-review` over the change's diff (the middleware reads a client header and echoes it; the guard is authentication surface); fix confirmed findings before 7.5
- [x] 7.5 FINAL verification — in FRESH context, `judgment-day` with two blind judges, orchestrator verifies every severe finding, fix, one scoped re-judge; add `/code-review high` because the diff touches `packages/`; each judge also checks every new test would fail if the logic it covers broke

## Workflow follow-up

- Acceptance criterion #6: after archive, document the change with the `catalyst-docs-from-spec` skill of the docs project and record the docs PR number (or "sin cambios") in T-458.
- Publish `@aurorajs.dev/core-back` 6.1.0 before any scaffolded project upgrades.
- Before deploying the backend, drain every BullMQ queue of `waiting` and `delayed` jobs (design, Migration Plan).
- No `/business-rules:promote`: the proposal declares only `mantiene`.
