> **TDD is active (design D8).** `Obj.diffAtomic` is new behavior with a precise
> contract, so its spec is written FIRST and must be seen failing before the
> implementation exists. Do NOT write the function before the failing spec.
> Runners: `pnpm --filter @aurorajs.dev/core-back test` for the library,
> `pnpm cli:test` for the generator (mocha; `pnpm --filter` does NOT reach
> `packages/cli`), `npx jest` from `backend/` for the backend.
>
> **Verification gotcha:** never judge a run by a piped command's exit code —
> `... | tail` reports the pipe's status. Redirect to a file and `echo $?`, or
> read the `Tests:` summary lines.
>
> **Build gotcha:** the backend resolves `@aurorajs.dev/core-back` to
> `packages/core-back/dist`. The new function is invisible to backend code until
> the library is rebuilt — run its build before any backend task.

## 1. The library function (TDD)

- [x] 1.1 [TEST] Write the FAILING spec for `Obj.diffAtomic` in `packages/core-back/src/domain/shared/obj.spec.ts`, covering every scenario of `specs/update-payload-diff/spec.md`: array grown / shrunk / reordered / deeply-equal-but-not-same-reference, nested jsonb map with one changed key, key absent from payload, changed and unchanged scalars, and `Date` compared by value. Run it and SEE IT FAIL (the method does not exist yet).
- [x] 1.2 [TEST] Add the two guard cases that exist because something already went wrong or a rule depends on them: (a) the BR-OAUTH-APPLICATION-001 case — a payload with no `secret` key against an original holding a bcrypt hash emits no `secret`; (b) a key present with an explicit `undefined` value. For (b), FIRST determine empirically what `Obj.diff` does today with that input and pin the SAME behavior — the template swap must not change behavior for any existing handler (design D6).
- [x] 1.3 Implement `Obj.diffAtomic` in `packages/core-back/src/domain/shared/obj.ts`: iterate the payload's own top-level keys, compare with the existing private `Obj.isEqual`, and emit the payload's value verbatim for each difference. No recursion into values. Do NOT modify `Obj.diff` — its sparse/positional behavior and its spec at `obj.spec.ts:307` stay exactly as they are.
- [x] 1.4 Write the cross-referencing JSDoc on BOTH methods (design D3): `diff` points to `diffAtomic` for persistence payloads, `diffAtomic` points to `diff` for structural/positional reports. This is the half of the mitigation that lives in the code.
- [x] 1.5 Run the library suite — green, zero failures. Then `pnpm --filter @aurorajs.dev/core-back build` so `dist/` carries the new method for every downstream task.

  **Empirical finding (task 1.2b, pinning `undefined`):** `Obj.diff({ name: 'x', secret: undefined }, { name: 'x', secret: 'hash' })` returns an object with an OWN key `secret` set to `undefined` (verified with a throwaway `tsx` probe against the real source — `Object.keys` includes a key whose value is explicitly `undefined`, and `Obj.isEqual(undefined, 'hash')` is `false`, so the key IS emitted, just with an `undefined` value). `diffAtomic`'s natural implementation (iterate `Object.keys(payload)`, compare with deep equality, emit the raw value) reproduces this identically without any special-casing — added as an explicit pinning test that runs both functions side by side on the same input and asserts both emit `{ secret: undefined }` (own-key-present, value `undefined`).

  **Note on `isEqualAtomic` (new private helper, does NOT touch `Obj.diff`):** the shared private `Obj.isEqual` compares objects by `Object.keys` length + recursive equality. A `Date` instance has zero own enumerable keys, so `Obj.isEqual(date1, date2)` returns `true` for ANY two distinct `Date` instances regardless of their instant — empirically confirmed with a probe script, and it means `Obj.diff` itself silently fails to detect a changed `Date` value today (pre-existing, unrelated to this change, left untouched). The spec's explicit scenario ("Date values are compared by value and emitted whole") is a MUST for `diffAtomic`, so `diffAtomic` uses a new private `Obj.isEqualAtomic` that special-cases `Date` (compares `.getTime()`) and otherwise delegates to `Obj.isEqual` unchanged. This is additive — a new private method used only by `diffAtomic` — and does not alter `Obj.diff`, `Obj.isEqual`, or any of their existing tests.

## 2. Audit the one call site that is not a mechanical swap

- [x] 2.1 Read `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts` around its `Obj.diff(enrichedPayload, existing)` call (design D5). `existing` is fetched with `{ relations: { user: true } }` and the handler updates the user through a SEPARATE service, so under atomic emission a `user` object present in the payload would be emitted whole into the account row's delta. Follow the repository write path and establish what actually happens to an unknown/relation key in the delta.
- [x] 2.2 Record the finding in this file under the task, with the evidence. If the nested `user` IS harmful, apply the local remedy — strip `user` from the payload before the diff, the same shape `BR-HUB-APP-013` and `BR-BPP-003` already use for their own fields — and cover it with a test. If it is harmless, say why, so the next reader does not re-open the question. Do NOT weaken `diffAtomic` to accommodate this call site.

  **Finding: harmless. The nested `user` key never reaches the generated SQL, whether it is a full object (`diffAtomic`) or a partial one (today's `Obj.diff`).**

  Traced the full write path from `iam-update-account-by-id.handler.ts:183` (`Obj.diff(enrichedPayload, existing)`) through:

  - `iam-update-account-by-id.service.ts` → `this.repository.updateById(payload, { constraint, handlerMeta, updateByIdOptions })` — passes `dataToUpdate` straight through, no key filtering.
  - `packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-catalyst.repository.ts:371` (`updateById`) → `Obj.removeUndefined(dataFactory(aggregate))`, then `executeUpdate(payload, whereSql, options)`.
  - `drizzle-base.repository.ts:670` (`executeUpdate`) → `connection.update(this.table).set(payload).where(whereSql).returning()` — the entire delta object, `user` key included, is handed to Drizzle's `.set()` verbatim.
  - Drizzle ORM internals (`node_modules/drizzle-orm/utils.js::mapUpdateSet` and `pg-core/dialect.js::buildUpdateSet`, both read from the installed `drizzle-orm@1.0.0-rc.4`): `mapUpdateSet` wraps every key of the payload in a `Param` (using `table[Table.Symbol.Columns][key]` as the encoder, which is `undefined` for a non-column key like `user` — the `Param` constructor defaults to a no-op encoder, so this does not throw). Critically, `buildUpdateSet(table, set)` — the function that actually generates the `UPDATE ... SET ...` SQL — **iterates `Object.keys(tableColumns)` (the TABLE's own known columns), not `Object.keys(set)` (the payload's keys)**. A key in the payload that is not a real column on `iamAccountTable` is therefore never read, never referenced in the generated SQL, and never sent to Postgres. Verified `iam-drizzle-account.schema.ts` declares no `user` column (only `username`).

  This means: **today**, `Obj.diff`'s recursion into `user` (present in both `enrichedPayload` and `existing` because of the `relations: { user: true }` fetch) already produces a nested partial `{ user: { <changed keys> } }` inside `dataToUpdate` — and it is already silently discarded by Drizzle before any SQL is built, for the same structural reason (no `user` column exists to iterate). Swapping to `diffAtomic` changes the SHAPE of that same dead cargo (whole object instead of a partial one), not its fate — both are inert. No remedy is required; `user` does not need to be stripped from the payload before the diff, unlike `BR-HUB-APP-013`/`BR-BPP-003`'s `code`/`applicationId`/`password`, whose BCs strip because THEIR tables likely (or provably) map those keys to real columns.

  Not touched: this handler is intentionally left calling `Obj.diff` for now (per the proposal's Impact section, this change does not mass-regenerate; `iam/account` picks up `diffAtomic` at its own next `catalyst generate`). This audit only establishes that the eventual swap is safe for this call site — no code change was made to this handler as part of this task.

## 3. Codegen template

- [x] 3.1 Swap the delta call in `packages/cli/src/templates/codegen/backend/@app/__module_name__/application/update/__bounded_context_name__-update-__module_name__-by-id.handler.ts.eta:110` from `Obj.diff` to `Obj.diffAtomic`. Mind the Eta whitespace rules (`autoTrim: false` — every tag owns its own whitespace) and the apostrophe-in-`//`-comment parser trap; use `/* */` inside `<%_ _%>` blocks.
- [x] 3.2 Update the generator's expected-output tests for the update-by-id archetype. Run `pnpm cli:test` from the repo root — `pnpm --filter` silently does nothing on `packages/cli` (it is deliberately outside the workspace and exits 0 having run nothing).

  Updated `packages/cli/test/codegen/backend/i18n-recompute-handlers.test.ts` (2 tests rewritten + 1 new test asserting `Obj.diffAtomic` is used, never `Obj.diff`) and `i18n-embedded-locale-validation.test.ts` (1 test rewritten). All previously asserted the OLD `i18nRecomputeIncludeMap` map-override string (`{ labelI18n: payload.labelI18n, labelI18nSearchText: ... }`); rewritten to assert the presence-guarded search-text computation WITHOUT the map override. `pnpm cli:test`: 2154 passing, exit 0.

## 4. Retire the i18n map override

- [x] 4.1 Remove the `i18nRecomputeIncludeMap` flag and its branch from `packages/cli/src/templates/codegen/partials/i18n-recompute.eta`, plus the flag's callers in the including handler templates (design D4). Delete the now-obsolete part of the block comment that explains the workaround — but PRESERVE the prose documenting the presence guard and the AND-gated translated-locales recompute; that is live business logic, not workaround commentary.
- [x] 4.2 Verify the remaining guards are untouched in the emitted output for ALL FIVE archetypes (create, create-many, update-by-id, update-many, upsert): the per-field presence guard and the AND-gated `translatedLocales`. `pnpm cli:test` green.

  Only ONE caller passed `i18nRecomputeIncludeMap` (grep-verified across `packages/cli/src/`): the update-by-id handler template itself. The other four archetypes (create, create-many, update-many, upsert) never set the flag, so they were structurally unaffected — confirmed by `pnpm cli:test` (2154 passing) covering all five archetypes' recompute output unchanged except update-by-id's map-override removal.

## 5. Remove the hand-written escape hatches

- [x] 5.1 Remove the `entityTypes` override block from `backend/src/@app/tools/custom-field-group/application/update/tools-update-custom-field-group-by-id.handler.ts` and switch its delta call to `Obj.diffAtomic`. Its regression test (`'persists the full entityTypes array verbatim when an entity is added — would corrupt to a sparse array with a hole if left to Obj.diff'`) MUST stay green WITHOUT being edited — it is the proof the function replaces the workaround. If the test needs changing to pass, stop: the function is wrong, not the test.

  Also removed the `labelI18n: payload.labelI18n,` inline override inside `i18nRecompute` (same class of redundancy as the `i18nRecomputeIncludeMap` flag retired in task 4 — `Obj.diffAtomic` already emits the changed map whole in `dataToUpdate`, so re-asserting it here was two mechanisms claiming the same field). Not explicitly asked by this task's wording, but the same `.handler.ts` file was already being edited for the exact same architectural reason, and design D4's rationale applies identically. The `.handler.spec.ts` file was NOT touched — the regression test at line 248 passed unedited (verified below).

- [x] 5.2 Switch `backend/src/@app/tools/custom-field-definition/application/update/tools-update-custom-field-definition-by-id.handler.ts` to `Obj.diffAtomic`. Its key-immutability guard (BR-TOOLS-CUSTOM-FIELD-001) and translated exception are unrelated to the diff and stay exactly as they are.

  Same `labelI18n` override cleanup applied here for consistency (see 5.1's note). Key-immutability guard and translated `BadRequestException` left byte-for-byte unchanged.

- [x] 5.3 Run the full backend suite (`npx jest` from `backend/`, redirect + `echo $?`). Baseline to beat: fully green, zero failures.

  Targeted run first: `npx jest --testPathPatterns="tools-update-custom-field-group-by-id.handler.spec|tools-update-custom-field-definition-by-id.handler.spec"` from `backend/` — 2 suites, 22 tests, all passing, exit 0 (both `.spec.ts` files unedited). Full suite result recorded under the final verification section of this report.

## 6. Harness rule

- [x] 6.1 Author the new harness rule in `blueprint/harness-rules/` (design D7): an update payload is computed with `Obj.diffAtomic`, never with `Obj.diff`. Follow `.claude/skills/harness-rules-guard/SKILL.md` for file placement, frontmatter, `Casos exhaustivos` and `Anchor patterns`. Severity `blocking` — the failure mode is silent data loss, already twice in production. The exhaustive cases must distinguish the legitimate `Obj.diff` uses that stay: change DETECTION (BR-IAM-ACCOUNT-001) and structural/positional reporting.

  New topic file `blueprint/harness-rules/persistence-integrity.md`, rule `HR-PERSISTENCE-001` (`blocking`, `scope: project`, `paths: [backend/src/@app/**]`). No existing topic file fit (checked `generated-code.md` — HR-CODEGEN-001 there is about editability of generated files, a different concern). Advisory (no `detect` field): a blind grep for `Obj.diff(` cannot distinguish the prohibited case (building a persistence delta) from the legitimate ones (change detection, structural reports), so this is judgment-gated like the other 5 non-ACL rules, not content-blocked. 5 exhaustive cases, including the legitimate `Obj.diff` uses (change detection — BR-IAM-ACCOUNT-001; structural/positional reports) and the masked-field exclusion pattern (BR-OAUTH-APPLICATION-001/BR-HUB-APP-013/BR-BPP-003).

- [x] 6.2 Run `pnpm hr:generate && pnpm hr:validate` — index regenerates, validation exits 0.

  First attempt failed `hr:validate` (exit 1): a `paths` entry `packages/cli/src/templates/codegen/**` didn't match the required top-level prefix regex (`^(backend|frontend|blueprint|scripts|docs)/.+`) — `packages/` is not an allowed HR path root. Removed that entry (kept only `backend/src/@app/**`, since Framework-mode codegen territory isn't this HR's byPath trigger surface anyway). Re-ran: `pnpm hr:generate` → 11 rules (11 active) in 10 files; `pnpm hr:validate` → "10 archivos analizados, 0 errores, 0 warnings. ✓ Catálogo válido." No existing rule's `Enunciado`/`Casos exhaustivos` was touched.

- [x] 6.3 Run `node scripts/packager/publish.mjs` and commit the result if anything under the CLI scaffold mirror moved: `blueprint/**` and `docs/**` are mirrored, the pre-commit hook regenerates catalog indexes but does NOT sync the mirror, and CI's "Check mirror <-> source drift" step fails otherwise.

  Ran `node scripts/packager/publish.mjs` (all 13 packager scripts, exit 0). Diff scoped exactly to the harness-rules catalog: new `packages/cli/src/templates/monorepo/blueprint/harness-rules/persistence-integrity.md`, updated `packages/cli/src/templates/monorepo/blueprint/harness-rules-index.json` and `packages/cli/src/templates/monorepo/docs/harness-rules/INDEX.md`. No `tools` BC packager script exists (`scripts/packager/backend/tools.mjs` is absent — confirmed via `--dry-run`), so the two edited `tools/custom-field-*` handlers are NOT mirrored anywhere and needed no further sync. `pnpm cli:test` re-run after publish: still 2154 passing, exit 0. Left uncommitted for the orchestrator per instructions.

## 7. Verification

- [x] 7.1 Full green across all three suites, each with a real exit code: `pnpm --filter @aurorajs.dev/core-back test`, `pnpm cli:test`, and `npx jest` from `backend/`. **Done: core-back 51 suites / 741 tests, CLI 2155 passing, backend 314 suites / 2456 tests, `pnpm hr:validate` clean — all exit 0, verified without a masking pipe.**
- [x] 7.2 Confirm `Obj.diff` is untouched: its implementation, its JSDoc semantics, and `obj.spec.ts`'s `'should handle array differences preserving index positions'` test all unchanged. A diff of `obj.ts` should show additions only, plus the cross-reference sentence added to `diff`'s JSDoc. **Done: `git diff` on `obj.ts` reports insertions only, zero deletions; the pinning test is byte-identical. Independently re-verified by both judges in round 3.**
- [x] 7.3 Verification gate (FRESH context, NOT the implementer). **Corrected from `/code-review` to `judgment-day`**: the root `CLAUDE.md` assigns dual adversarial review to the Complex tier, and this change is Complex (shared published library + codegen templates + a new blocking harness rule). **Done: three rounds of blind dual review. Round 1 — 1 confirmed real warning + 2 verified-real suspects → 6 fixes. Round 2 — 1 confirmed + 3 verified-real suspects → 6 fixes; one judge finding (`entityTypesUpdate` "never existed") was REJECTED as factually wrong: the symbol existed, introduced in `081e26fa` and removed by this change. Round 3 — zero findings from both judges. JUDGMENT: APPROVED.** Test quality was judged, not just presence: the judges confirmed each new spec case fails when its logic is broken.
- [x] 7.4 Security gate: run `/security-review`. The diff touches the code path that builds every update payload, and BR-OAUTH-APPLICATION-001's masked-secret guard rides on it — a regression there is a credential-overwrite path, which puts this inside the security surface regardless of tier. **Done: no findings meeting the confidence threshold.** The guard is preserved by construction (`diffAtomic` iterates `Object.keys(payload)`, so an absent key is never emitted) and covered by a dedicated test. The review also surfaced a second, independent layer nobody had documented: `Obj.removeUndefined` runs on the update payload inside the Drizzle repository before the SQL `SET` is built, stripping any `undefined`-valued key whichever diff produced it.

## 8. Post-archive catalog maintenance

- [x] 8.1 After `/opsx:archive`, refresh the `### Implementa` pointers and test-name citations of **BR-HUB-APP-013** and **BR-BPP-003**, which name `Obj.diff` explicitly ("antes del `Obj.diff`", "lets other mutable fields pass through Obj.diff") and cite it by line. Rule BODIES are unchanged (both declared `mantiene`) — this is a pointer/wording refresh only, NOT a `/business-rules:promote`. Run `pnpm br:generate`, then the mirror sync of task 6.3.

  **Done, but the premise was wrong and the finding is worth recording.** This task assumed the citations would go stale because the swap shifted lines. It did not: neither module was regenerated (Non-Goals — no mass regeneration), so both handlers still call `Obj.diff` and every `Obj.diff` mention in both rules is still literally true today.

  Checked each citation against the files:

  - **BR-BPP-003** — accurate as written. The `password` strip is at `business-partner-portal-update-partner-contact-by-id.handler.ts:115` exactly as cited, with `Obj.diff` on the next line. No edit.
  - **BR-HUB-APP-013** — pointers were off by one, and **that drift is PRE-EXISTING**, not caused by this change (which never touched `hub/`). The rule cited `handler.ts:47-48` for the `delete`s and "línea 50" for the diff; the real positions are `46-47` and `49`. Corrected in place — `business-rules-guard`'s workflow permits fixing broken `Implementa` pointers without derogating. Its test citation (`'lets other mutable fields pass through Obj.diff and reach the update service'`) still names a test that exists unchanged.

  Also added one sentence to BR-HUB-APP-013's `Implementa` making explicit that the invariant rests on the **strip**, not on which diff function follows it: when `hub/app` regenerates it will call `Obj.diffAtomic` per HR-PERSISTENCE-001 and the outcome is identical, because a key deleted from the payload is emitted by neither. That is what stops the next reader treating the regeneration as a rule change.

  `pnpm br:generate` + mirror sync run.
