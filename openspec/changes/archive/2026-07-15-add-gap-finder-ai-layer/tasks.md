<!--
TDD IS ACTIVE for this change (Complex tier, hand-written backend code). Follow
superpowers:test-driven-development (red → green → refactor): write the FAILING
test FIRST, see it fail, THEN the implementation. Test QUALITY is judged, not
just presence: each new test must fail if the logic it covers breaks (a
tautological test that asserts the mock is a finding).

Test runner (scope it, NEVER the whole suite):
  pnpm --filter aurora-back test -- <file under test>

NEVER call a live LLM in tests (design.md D10): unit tests use a fake LlmProvider;
SDK transports are tested with the SDK client mocked via DI useValue; the
SDK-isolation test mocks the SDK modules to throw.

Gates (fresh context, before commit/PR):
  - /security-review — FIRES: new secrets (ANTHROPIC/OPENAI keys), new network
    egress, budget/cost control. Run first, fix confirmed findings.
  - judgment-day — Complex-tier dual adversarial review; fix confirmed findings.
  - /business-rules:promote — POST-archive: crystallize BR-GAPFINDER-029 (mandatory
    accounting, on ai-usage) and BR-GAPFINDER-030 (curation never invents, on
    peer-group).

DEPS: @anthropic-ai/sdk, openai, zod are NEW. The worktree node_modules is a
SYMLINK to the primary checkout — see task 0 (orchestrator-run, before apply).
-->

## 0. Dependency install — ORCHESTRATOR task (before apply starts)

- [x] 0.1 **[ORCHESTRATOR, not the apply agent]** From the PRIMARY checkout root (`/Users/carlos/projects/aurora/aurora-catalyst`, NOT the worktree), add the backend deps: `pnpm --filter aurora-back add @anthropic-ai/sdk openai zod`. The worktree's `node_modules` symlinks the primary store, so installing here would diverge it (see CLAUDE.md worktree gate). Verify the three packages resolve from the worktree before the apply agent begins (`node -e "require.resolve('zod')"` from `backend/`).

## 1. Port, types, and error taxonomy (foundation, no logic to TDD)

- [x] 1.1 Create `backend/src/@app/gap-finder/ai/domain/ports/` with `llm-provider.port.ts` (interface `LlmProvider` + `GAP_FINDER_LLM_PROVIDER` Symbol, PRD §4.6 shape) and the request/response types (`LlmRequest`, `LlmResponse`, `LlmJsonResponse<T>`, `LlmMessage`, `LlmUsage`, `LlmCapabilities`) per design.md D1. Co-locate the token in the port file (sources convention).
- [x] 1.2 Create `ai/domain/ports/llm-transport.port.ts` (interface `LlmTransport` + `GAP_FINDER_LLM_TRANSPORT` Symbol + `ResolvedLlmRequest`) per design.md D1.
- [x] 1.3 Create `ai/domain/errors/` (typed, extend `Error` with context like sources errors): `LlmDownError`, `LlmRateLimitedError`, `LlmInvalidJsonError`, `BudgetExceededError`. Barrel `index.ts`.
- [x] 1.4 Create the `ai/domain/index.ts` core barrel re-exporting ONLY ports + errors + prompts + criticality — NEVER the `infrastructure/adapters/{anthropic,openai}` submodules (design.md D2 isolation invariant).

## 2. Criticality catalog + prompt module (in-code, D4/D6)

- [x] 2.1 Create `ai/domain/criticality/critical-tasks.ts`: `export const CRITICAL_TASKS = new Set<string>([])` (empty in v1; peer-curation is non-critical) + a small `isCriticalTask(task): boolean` helper. Unit-test that an unlisted task is non-critical.
- [x] 2.2 Create `ai/domain/prompts/peer-curation.prompt.ts`: the prompt template (system + user builder from target + candidates) and `export const PEER_CURATION_PROMPT_VERSION = 'peer-curation@<date>'`, plus the task key constant.

## 3. Cost calculator (TDD)

- [x] 3.1 [TEST] FAILING tests (red) for `ai/application/cost-calculator.service.ts`: resolves latest `ai_price` (provider, model, greatest `validFrom` ≤ calledAt); computes `tokens/1e6 × perMtok` over input/output/cached; **rounds to scale [12,6] before returning** (a value like `100/3`-derived must NOT exceed precision); **no matching price row → returns `null`, never 0**.
- [x] 3.2 [IMPL] Implement `cost-calculator.service.ts` using the generated `ai_price` read handler/repository (find/paginate). See green. Use the project's `roundToScale`/decimal helper before persist.

## 4. Budget check (TDD)

- [x] 4.1 [TEST] FAILING tests (red) for `ai/application/budget-check.service.ts`: reads `gapFinder.ai.monthlyBudgetUsd` via `TOOLS_KEY_VALUE_CONFIG`; falls back to `AI_MONTHLY_BUDGET_USD` env when null; **fails open + warns when neither is configured**; month-to-date `SUM(costUsd)` over `ai_usage` in the current UTC month (deletedAt null); `mtd >= budget ⇒ exceeded`.
- [x] 4.2 [IMPL] Implement `budget-check.service.ts`: inject `@Inject(TOOLS_KEY_VALUE_CONFIG)` (from `@bridges/tools/key-value/ports`), `ConfigService`, and the `ai_usage` read handler for the MTD sum. See green.

## 5. Task-config resolution (TDD)

- [x] 5.1 [TEST] FAILING tests (red) for `ai/application/resolve-task-config.service.ts`: `ai_task_config` where `task` unique → `{provider, model, params, fallback}`; missing row → throws `LlmDownError('no config for task ...')`.
- [x] 5.2 [IMPL] Implement `resolve-task-config.service.ts` using the generated `ai_task_config` read handler. See green.

## 6. SDK transports (mocked SDK, NEVER live — TDD)

- [x] 6.1 [TEST] FAILING tests (red) for `ai/infrastructure/adapters/anthropic/anthropic-llm.transport.spec.ts`: SDK client mocked via DI `useValue` (`{ messages: { create: jest.fn() } }`); maps a fixture response to `{ text, usage, model, stopReason }`; maps a 429 to `LlmRateLimitedError`, a 5xx/network error to `LlmDownError`; reads `ANTHROPIC_API_KEY` inertly (absent key → construct OK, call throws `LlmDownError`).
- [x] 6.2 [IMPL] Implement `anthropic-llm.transport.ts` (imports `@anthropic-ai/sdk` — the ONLY place). Own barrel + `anthropic.providers.ts` (`AnthropicProviders: Provider[]` with `{ provide: GAP_FINDER_LLM_TRANSPORT, useExisting: AnthropicLlmTransport, multi: true }`). See green.
- [x] 6.3 [TEST+IMPL] Same for `ai/infrastructure/adapters/openai/openai-llm.transport.ts` (imports `openai`) + `openai.providers.ts`. Mock the OpenAI SDK client via DI `useValue`.

## 7. SDK isolation regression test (design.md D2)

- [x] 7.1 Create `ai/ai-sdk-isolation.spec.ts`: `jest.mock('@anthropic-ai/sdk', () => { throw ... })` and `jest.mock('openai', () => { throw ... })`, then assert `require('@app/gap-finder/ai')` (core barrel) does NOT throw. **Verify it actually fails** by temporarily adding an offending re-export, confirm throw, then revert.

## 8. Budget middleware — the mandatory LlmProvider (TDD)

- [x] 8.1 [TEST] FAILING tests (red) for `ai/application/budgeted-llm-provider.service.ts` with fake `LlmTransport`s (DI `useValue`) and fakes for the three services above: (a) resolves config, selects transport by `providerId`; (b) non-critical task at/over budget → `BudgetExceededError`, NO provider call, NO `ai_usage`; (c) critical task over budget → executes + records `ai_usage`; (d) success → validates JSON with zod schema + records `ai_usage`; (e) usage present but JSON invalid → records `ai_usage` THEN throws `LlmInvalidJsonError`; (f) primary `LlmDownError` + `fallback` present → retries once with fallback.
- [x] 8.2 [IMPL] Implement `budgeted-llm-provider.service.ts` (implements `LlmProvider`) orchestrating resolve → criticality → budget check → dispatch (+fallback) → zod validate → cost + persist `ai_usage` via `GapFinderCreateAiUsageHandler.main(fields, handlerMeta)`. Build the `Map<providerId, LlmTransport>` from the injected `GAP_FINDER_LLM_TRANSPORT` multi array. See green.
- [x] 8.3 Create `ai/application/index.ts` and `ai/index.ts` core barrels (NO adapter re-exports).

## 9. Key-value seeding (D5)

- [x] 9.1 Add `gapFinder.ai.monthlyBudgetUsd` (type NUMBER, `value: null`, fixed UUID, description) to the gap-finder seed input array and wire `TOOLS_KEY_VALUE_SEEDER.seedAll(...)` in the BC seeder (`conflictUpdateFields: ['key','type','description']` — NEVER `value`), calque of the V8 system-health seeding. If no gap-finder seeder exists yet, add one following `business-partner-portal.seeder.ts`.

## 10. peer-group schema change + regen (D9)

- [x] 10.1 Add `curationReason` (varchar, `maxLength: 500`, nullable, description explaining it stores the LLM's textual reason for discarding/commenting a peer candidate) to `blueprint/gap-finder/peer-group.aurora.yaml`, positioned before the `createdAt`/`updatedAt`/`deletedAt` block (catalyst-schema field order).
- [x] 10.2 Run `catalyst generate` for the peer-group module (backend). **Regen gotchas (memory `catalyst generate gotchas`)**: regen without `--force` is a silent no-op; the `.origin` of the seed can be destructive (collapse permissions) — **audit EVERY `.origin` produced** and reconcile, keeping hand-authored customizations. Confirm the generated `peer-group` create/update DTOs and schema now carry `curationReason`.
- [x] 10.3 Verify the generated `GapFinderUpdatePeerGroupHandler` accepts `curationReason` (the curation service will call `.main({ id, isActive, curationReason }, handlerMeta)`).

## 11. Peer-curation pilot service (TDD)

- [x] 11.1 [TEST] FAILING tests (red) for `ai/application/peer-curation.service.ts` with a fake `LlmProvider`: `keep=false` → update peer_group `isActive=false` + `curationReason`; `keep=true` → `curationReason` only; **a ticker not in the candidate set is ignored** (no create/update); LLM throws (`LlmDownError`/`BudgetExceededError`/`LlmInvalidJsonError`) → degrades (peers untouched, warn logged, no re-throw). Zod schema (`z.array({ ticker, keep, reason.min(1) })`).
- [x] 11.2 [IMPL] Implement `peer-curation.service.ts`: inject `GAP_FINDER_LLM_PROVIDER`, the peer-group read + update handlers; build the request (task key + `PEER_CURATION_PROMPT_VERSION` + `studyRunId`); call `completeJson`; apply results (discard/comment, ignore invented). Catch typed errors → degrade. See green.

## 12. Pipeline wiring — PEERS step + degradation (TDD)

- [x] 12.1 [TEST] FAILING tests (red) extending `launch-study.handler.spec.ts`: `runPipeline` transitions through `currentStep: PEERS` between ingestion and CALCULATION and calls the curation service; a curation degradation (fake service swallows/logs) still reaches DONE; SENTIMENT/AI_ANALYSIS still never written (BR-018 preserved for them).
- [x] 12.2 [IMPL] In `launch-study.handler.ts`, between the `ingestTicker` call (l.165) and the CALCULATION transition (l.167): set `currentStep: PEERS`, load the company's active peer_group candidates, call `peerCurationService.curate(...)` (its own try/catch degrades internally). Do NOT let curation failure transition the run to FAILED. See green.

## 13. Module registration

- [x] 13.1 In `backend/src/@api/gap-finder/gap-finder.module.ts`, in the MANUALLY-MAINTAINED block: spread `...AnthropicProviders`, `...OpenAiProviders`, and the `ai/` application services + the `{ provide: GAP_FINDER_LLM_PROVIDER, useClass: BudgetedLlmProviderService }` binding into `providers` (calque `...FmpProviders`). Register the new spreads in the "re-apply after regen" header comment.

## 14. Acceptance e2e (fake LLM, D10)

- [x] 14.1 Create `backend/test/acceptance/gap-finder/ai-peer-curation.e2e-spec.ts`: bind `GAP_FINDER_LLM_PROVIDER` to a fake in the TestingModule; run a study; assert `peer_group.curationReason` written + `isActive=false` on discards + invented ticker ignored; assert the degradation path (fake throws) leaves peers uncurated and the run still reaches DONE. Location per `backend/test/acceptance/gap-finder/` convention.

## 15. Verification (Complex-tier gates, fresh context)

- [x] 15.1 Run scoped tests green: `pnpm --filter aurora-back test -- <ai specs + launch-study spec + e2e>`.
- [x] 15.2 Build the backend to confirm no type/compile errors (do not trust the editor LSP on a large add).
- [x] 15.3 Run `/security-review` in fresh context (FIRES — new secrets, egress, budget). Fix confirmed findings BEFORE judgment-day. (Orchestrator-run gate.)
- [x] 15.4 Run `judgment-day` (dual adversarial review) in fresh context; fix confirmed findings. Review MUST judge test quality (would each test fail if its logic broke? no tautological/mock-asserting tests). (Orchestrator-run gate.)
- [x] 15.5 POST-archive: `/business-rules:promote` to crystallize BR-GAPFINDER-029 (ai-usage) and BR-GAPFINDER-030 (peer-group), and clarify BR-GAPFINDER-018 case 4 (PEERS now written). (Not part of the implementation pass.)
