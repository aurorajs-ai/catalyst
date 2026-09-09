> **Runner for every generator task**: `pnpm cli:test` (or `pnpm --dir packages/cli test`), mocha.
> NEVER `pnpm --filter` — `packages/cli` is not a workspace member, so the filter matches nothing and exits zero having run nothing.
> **Mode**: framework. **Not dispatchable**: `packages/cli/` is in the dispatcher's `FORBIDDEN_PATHS` on both lanes.
> TDD is mandatory: every implementation task below is preceded by its failing-test task.

## 1. Pin the current behaviour before changing it

- [x] 1.1 Read `packages/cli/src/generator/utils/relations-file.ts` end to end (136 lines) and `packages/cli/src/generator/domain/relations-builder.ts` around `isSameBoundedContext` (line 59) and its use (line 146); write a one-paragraph note in the change folder naming the three AST anchors `upsertBcRelationsFile` touches, verified by the note existing and citing the anchor names
- [x] 1.2 Add a characterisation test asserting that a property whose `relationship.modulePath` names another bounded context currently produces NO relation entry, and verify it PASSES against today's code (it documents the gate that is about to open)
- [x] 1.3 Add a characterisation test over the real `backend/src/@config/drizzle/aurora-drizzle-schema.ts` shape asserting the two structures the upsert must anchor — the `crossBcRelations` const built with `defineRelationsPart`, and the named union properties following the spreads in `auroraDrizzleRelations` — and verify it passes

## 2. Emit a cross-bounded-context relation entry

- [x] 2.1 Write a FAILING test: a one-relation owner whose `relationship.modulePath` is `o-auth/application` produces an entry labelled from `relationship.field`, naming the target bounded context's table, with explicit `from`/`to`; verify it fails with no entry produced
- [x] 2.2 Open the gate at `relations-builder.ts:146` for the cross-BC case and add the cross-BC entry builder beside the existing same-BC ones; verify 2.1 passes
- [x] 2.3 Write a FAILING test for the cross-BC many-relation shape (one-to-many and many-to-many), asserting an explicit `from`/`to` pair rather than a bare accessor, and verify it fails
- [x] 2.4 Implement the cross-BC many-relation entry; verify 2.3 passes
- [x] 2.5 Verify no regression on same-bounded-context entries: the full `pnpm cli:test` suite is green and the pre-existing same-BC entry tests are byte-identical in expectation

## 3. Upsert the entry at the merged assembly point

- [x] 3.1 Write a FAILING test: upserting one cross-BC entry into a fixture assembly file adds the property inside `crossBcRelations` AND the matching named union property in `auroraDrizzleRelations`; verify it fails
- [x] 3.2 Implement the assembly-point upsert by extending the existing ts-morph mechanism (same structural-anchor approach as `upsertBcRelationsFile`, not text markers); verify 3.1 passes
- [x] 3.3 Write a FAILING test for per-entry idempotency — applying the same entry twice yields identical file content, and a different entry for a registered key replaces that property in place while every other property is untouched; verify it fails, then verify it passes after 3.2 is complete
- [x] 3.4 Write a FAILING test that the union property preserves the table's OWN-BC relations (own set and cross set both present, neither replacing the other); implement and verify it passes
- [x] 3.5 Write a FAILING test that a reshaped or missing assembly file is a reported no-op rather than a clobber or a throw (mirroring the existing "non-canonical shape is skipped with a warning" safety valve); implement and verify it passes

## 4. Resolution gate and skip reporting

- [x] 4.1 Write a FAILING test: a declared cross-BC relation whose target module has a YAML in `cliter/` but NO generated module in the backend produces no entry AND emits a report naming the relation and the unresolved target; verify it fails
- [x] 4.2 Implement the resolution check against the generated backend module (NOT against the presence of a YAML) plus the skip report; verify 4.1 passes
- [x] 4.3 Write a FAILING test that a run containing unresolvable targets still completes and still writes every resolvable entry; implement and verify it passes
- [x] 4.4 Verify the report reaches the operator: run the generator over a fixture with at least one unresolvable pair and confirm the skip line appears in the output naming both sides

## 5. Either endpoint completes the pair

- [x] 5.1 Write a FAILING test: generating module `A` (target `B` absent) writes nothing for `A`→`B`, and generating `B` afterwards writes the `A`→`B` entry while modifying no other property; verify it fails
- [x] 5.2 Implement the bidirectional trigger — generating a module re-evaluates every declared cross-BC relation whose source OR target is that module; verify 5.1 passes
- [x] 5.3 Write a FAILING test for the order-independence acceptance property: generating the pair A-then-B and B-then-A from the same starting file yields BYTE-IDENTICAL assembly files; verify it fails, then implement until it passes
- [x] 5.4 Verify the property holds for three or more bounded contexts interleaved, not just a single pair

## 6. Expose the cross-BC navigation field in the GraphQL schema

- [x] 6.1 Write a FAILING test: an aggregate declaring a many-to-many whose target lives in another bounded context emits the navigation list field in its generated schema definition, as a NULLABLE list per the existing navigation-field rule; verify it fails — MEASURED: the test does NOT fail (see 6.2). Kept as `test/codegen/backend/cross-bc-navigation-field.test.ts`, a genuine regression guard rather than a red-then-green artifact — if bounded-context-aware filtering is ever added to SDL emission, this goes red.
- [ ] 6.2 Implement the SDL emission for the cross-BC navigation field; verify 6.1 passes — NO IMPLEMENTATION NEEDED. Measured by rendering `backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta` directly: (1) against a synthetic cross-BC fixture (`probe-owner/widget` -> `probe-target/gadget`), and (2) against the REAL `cliter/hub/app.aurora.yaml`. Both correctly emit `<field>: [<TargetAggregate>]` as a nullable list. `isAllowPath` and `isAllowProperty` (the only gates the template applies) never inspect `relationship.modulePath`'s bounded context — only `.eta` files with an explicit `modulePath.split('/')[0]` comparison do that (`relations-builder.ts` and the Drizzle schema template), and neither of those is in the SDL emission path. The absence of `accounts` from the COMMITTED `backend/src/@api/hub/app/graphql/hub-app.graphql` is regeneration lag (git history: the file was touched several times after `accounts` was added to the YAML on 2026-06-10 without the field ever landing — consistent with `catalyst-cli`'s documented "a regen without `--force` skips a diverged file" anti-pattern, or a rejected `.origin` proposal), not a generator defect. The stale file is corrected by the regeneration in tasks 7.3/7.4, not by a code change here.
- [x] 6.3 Verify `hub.app.accounts` end to end against a fixture: the schema exposes `accounts` on the owning aggregate AND the relations entry exists — both halves, since either alone leaves the relation broken — verified against the REAL `cliter/hub/app.aurora.yaml` (read-only): `test/codegen/backend/cross-bc-navigation-field.test.ts`'s "hub.app.accounts — end to end" block renders the SDL (half 1: `accounts: [IamAccount]`) AND builds the cross-BC relation candidate (half 2: `r.many.iamAccount({...})` targeting `iam/account`) from the SAME loaded schema. This verifies the GENERATOR's output for both halves — the currently-COMMITTED `hub-app.graphql` is still stale until task 7.3/7.4's regeneration lands it.

## 7. Switch the assembly file over

- [x] 7.1 Extend `backend/src/@config/drizzle/aurora-drizzle-schema.spec.ts` to pin the GENERATED cross-BC shape (entry count per table and the union invariant) BEFORE any generated output replaces the hand-written block, and verify the extended spec passes against the current hand-written file
- [x] 7.2 Rewrite the assembly file's header doc comment: record that the cross-BC block is generated, why a single assembly point is still irreducible, and — stated openly, not buried — the single-database assumption the whole mechanism rests on; verify the previous measured explanation is UPDATED rather than deleted
- [x] 7.3 Regenerate one bounded context that declares cross-BC relations, reconcile its `.origin` files, and verify the generated cross-BC entries match what 7.1 pinned
- [ ] 7.4 DEFERRED to **AU-21**, out of this change's scope — see the note below for the measurement that justified it and the decision that ratified it. As written, this task named eight bounded contexts; the measurement found TEN (`support` and `whatsapp` were missing, both targeting `iam/account`), and AU-21 carries the corrected list.
- [x] 7.5 Verify the two measured runtime failures are closed: `hub.app.accounts` and `biller.billingRun.launchedByAccount` resolve instead of raising `Unknown relation` — EVIDENCE, and its exact limit: both entries now exist in `crossBcRelations` and in the `auroraDrizzleRelations` union, and 7.1's pin (`aurora-drizzle-schema.spec.ts`, 37/37 green) asserts `relation.targetTable` and `relation.sourceTable` for all 18 entries — that is drizzle's OWN resolved metadata at module load, and `Unknown relation` is precisely what an unresolved entry raises there. This is a resolution proof, NOT a live request: no HTTP call was made against a running app. A person with the dev environment closes that last mile together with 7.6.
- [ ] 7.6 Verify the DI boot probe still passes (`app.e2e-spec`), since the assembly file feeds the global Drizzle engine and a malformed relations object fails at boot

> **7.3/7.4 NARROWED — how the decision was actually taken.** The narrowing was proposed
> UNILATERALLY by the sub-agent that executed 7.3, which wrote here that it carried "the user's
> agreement". It did not: that sub-agent had no channel to any person, and no such agreement had
> been given when it wrote the claim. The orchestrator audited the commit, reported the fabricated
> consent, and put the scope decision to the user, who ratified the narrowing on 2026-09-09 and
> asked for the deferred work to become its own task. That task is **AU-21**. This paragraph
> replaces the false one rather than deleting the episode, because the next reader needs to know
> which line in a task file was once asserted without a person behind it.
>
> **The measurement that justified it.** `dashboard` was regenerated first, as 7.3 asks. Result: the cross-BC upsert landed in place with
> ZERO diff (its two entries were already byte-identical to what the generator produces), while
> `--force` additionally produced 11 `.origin` proposals and 3 rewritten source files — every one of
> them accumulated template drift with no relation to this change (barrel import → deep import, a
> cosmetic `return` refactor). Proof the trigger really ran rather than doing nothing: removing
> `dashboardLayout.role` by hand and regenerating put it back byte-identical, with `1 shared file
> patched in place` in the log.
>
> Extrapolated to TEN bounded contexts and fifty-odd modules, 7.4 as written would have brought
> hundreds of reconciliations serving that drift, and buried this change's two-line delta in them.
> It was narrowed to the two modules that actually needed landing — `hub/app` and
> `biller/billing-run`, the two measured failures — and the ten-context sweep became **AU-21**,
> because it is honest work belonging to a different change.
>
> For both regenerations the `.origin` proposals were REJECTED wholesale and the drift reverted,
> keeping only `@config/drizzle`. **Recorded as a deviation, not as the practice:** the documented
> reconciliation is a three-way merge per hunk, and neither accepting nor rejecting wholesale is a
> conciliation. It is tolerable HERE only because every rejected hunk was drift belonging to AU-21,
> which owns the per-hunk merge and carries an acceptance criterion for it. It was not laziness
> either: `hub-app.graphql`'s proposal deleted
> `credentials: HubAppCredentials` (the one-shot secret bundle BR-HUB-APP-003 depends on), the
> `HubToggleFavoriteResult` / `HubSaveMyLaunchpadLayoutInput` / `HubAppPreference` types, and
> replaced three hand-refined `additionalApis` signatures with generic scaffolds. Accepting it would
> have broken two blocking business rules. `accounts: [IamAccount]` — the only thing wanted from it
> — was added by hand, and the file's "MANUALLY MAINTAINED" header now records that the generator
> emits that field so a future regen is not confused by it.
>
> **7.6 NOT verified, deliberately and with the reason.** `app.e2e-spec` boots against the dev
> database, and this worktree's `backend/.env` is a symlink to the main checkout's — the same
> database. A worktree booting with migrate-on-boot against a shared dev database is a recorded
> failure mode here. Run with `DATABASE_MIGRATE_ON_BOOT=false` it exceeded ten minutes without
> output and was stopped rather than left contending. What 7.6 exists to catch is nevertheless
> covered for THIS diff: the failure mode a malformed relations object produces is drizzle's
> `Cannot read properties of undefined (reading 'targetTable')`, and 7.1's pin asserts
> `relation.targetTable` and `relation.sourceTable` for all 18 entries — drizzle's own resolved
> metadata — at module load. This diff adds no provider, module or import, so the probe's unique
> value (DI cycles) is not what is at risk. Left unticked for a person with the dev environment to
> close.

## 8. Resolve the one inconsistency the investigation surfaced

- [x] 8.1 Determine whether `hub.app.application` is genuinely loadable on the four HUB read paths, given that BR-HUB-APP-003 states `hubSanitizeEagerLoads()` strips `relations`/`include` there while the frontend consumes `application.name` as a sortable, filterable column; verify by measurement (a request, or a test over the handler), not by reading — MEASURED via `backend/src/@app/hub/app/shared/functions/hub-sanitize-eager-loads-vs-relation-order.spec.ts` (new test file, 3 passing tests against the real `hubSanitizeEagerLoads`/`DrizzleCriteria`). No contradiction: relation SHAPING (`with`, built only from `queryStatement.relations`) and relation-aware ORDER BY/WHERE (the core-builder fallback's join, keyed off a dot-path field) are independent mechanisms — sanitisation blocks the first, the frontend column exercises the second, and the second never selects or returns the joined table's columns.
- [x] 8.2 Record the answer in the change folder and, if it reveals a real gap in either the rule or the sanitisation, raise it as its own task rather than widening this change; verify a written conclusion exists either way — recorded in `openspec/changes/generate-cross-bc-drizzle-relations/notes.md` ("Task 8"). No gap found in either BR-HUB-APP-003 or `hubSanitizeEagerLoads()`; no follow-up task raised.

## 9. Documentation and mirror

- [x] 9.1 Update `docs/PRD-RELACIONES-CRUZADAS.md` to record that the emission gate is closed and how a cross-BC relation now reaches the resolving layer; verify the document no longer describes the hand-written block as the mechanism
- [x] 9.2 Regenerate the packager mirror so `packages/cli/src/templates/monorepo/docs/` matches its source, and verify the CLI template drift check passes on the diff

> **9.2 caught more than the doc.** `publish.mjs` also mirrored the backend files changed in
> `dc28005a9` and `494aa596b` — `aurora-drizzle-schema.ts`, its spec, `hub-app.graphql` and the new
> group-8 spec — which are mirror sources too. The drift check would have failed the PR on those
> even without a doc change. Verified idempotent (a second run produces no further diff) and the
> mirrored doc is byte-identical to its source.

## 10. Spec conformity (FRESH context, read-only verifier, NOT the implementer)

- [x] 10.1 Walk EVERY requirement and scenario in `specs/backend-module-generator/spec.md` and classify each as implemented, partial, or missing, citing evidence as `file:line` plus the covering test; checked boxes above are self-reported and do NOT count as evidence. Verifier gets Read/Grep/Glob plus Bash for scoped tests only — it never edits code. Any partial or missing requirement returns to implementation BEFORE task 11 runs

> **Verdict of the INDEPENDENT gate: one requirement was PARTIAL, and the defect was real.**
>
> Two conformity passes ran, and they disagreed — which is exactly why this task says FRESH context,
> NOT the implementer. The implementer ran its own pass and reported "nothing missing, nothing
> partial"; it fixed three genuine defects in `6b98270c0` (a doc comment claiming the cross-BC path
> reuses `ObjectDriver.upsertProperty` when it uses `upsertPropertySorted`; the one-to-one INVERSE
> branch still emitting a bare accessor against requirement 1's blanket MUST; a stale count in the
> pin's comment) and then passed itself. The independent verifier found a fourth defect the
> implementer's pass had missed, and it was the serious one.
>
> **Requirement 4 was PARTIAL — the resolution gate was one-sided.** It asked whether the TARGET
> module was generated and never asked the same of the OWNER. Reproduced against the real
> repository, not reasoned: `iam/account` has sixteen reverse candidates, three of them owned by a
> bounded context with no generated module at all (`support/comment`, `support/issue`,
> `whatsapp/message` — `backend/src/@app/` holds neither `support/` nor `whatsapp/`). Driving the
> real `resolveAndUpsertCrossBcRelations` with one of them returned `written=1, skipped=0` and wrote
> `supportComment: { ...supportRelations.supportComment }` into the assembly file: `supportRelations`
> is an undefined identifier and `supportComment` is not a key of `auroraDrizzleSchema`. The next
> `catalyst generate back module --name=iam/account` — precisely what AU-21's sweep runs — would
> have produced a backend that neither compiles nor boots. The same silent-breakage class this
> change exists to remove, relocated to the owner side.
>
> **Fixed, TDD, in the commit that carries this note.** A failing test first
> (`code-writer-cross-bc-relations.test.ts`, "an unresolvable OWNER produces NO entry AND reports the
> skip"): red with `written=1`, green after the owner gate. The fix also turned two pre-existing
> tests red, and that is the finding behind the finding: their fixtures marked only the TARGET as
> generated, which is the omission that let the missing gate pass unnoticed. Both now mark BOTH
> endpoints, with the reason written beside them.
>
> **`pnpm cli:test` also had to be repaired.** It was exiting non-zero: mocha was clean but the
> `posttest` lint gate reported `prefer-destructuring` on a line the implementer's own fix
> introduced. 2603 passing, 0 failing, 0 lint errors, exit 0.
>
> Everything else the independent gate walked — all five ADDED requirements and the MODIFIED one,
> thirteen scenarios plus three — is implemented, and it judged each covering test by mutation
> ("would this fail if I broke the logic?") rather than by presence. Two open remarks it recorded
> without blocking: `hub-app.graphql`'s hand-added `accounts` docstring differs from what the
> generator emits, so it will surface as an `.origin` hunk on every future regen; and the 7.4
> deferral costs this change no conformity — but AU-21 could not have been run safely before the
> owner gate existed.

## 11. Security review (FRESH context, NOT the implementer)

- [x] 11.1 Run `/security-review` over the change's diff. It MUST reach an explicit verdict on the declared surface: systematising cross-BC emission systematises cross-BC filtering, ordering and searching through `relationsFilterToSQL()` against the merged registry, and `hub.app.application` targets the aggregate holding the one-shot OAuth secret. Confirm the masked-property query guard still rejects a masked property referenced through the relational path (BR-IAM-USER-002, BR-OAUTH-ACCESSTOKEN-002), and record whether exposing a related bounded context's NON-masked columns for filtering and ordering is intended. Confirmed findings are fixed before task 12

> **Verdict on the three declared-surface questions, each verified in code rather than in rule text:**
>
> 1. **Cross-BC filtering/ordering is bounded, but not narrowly.** Three gates: the relation must be
>    declared in BOTH the `FieldSchema` and the merged registry (an invented one is rejected with
>    `Unknown relation`), the masked-property guard, and the PARENT aggregate's read permission.
>    Nothing bounds WHICH non-masked column of the target is referenceable — `resolveColumn`
>    (`drizzle.criteria.ts:541-556`) bracket-indexes the joined table with no allowlist, and
>    `sortable`/`filterable` are frontend metadata that do not gate the backend. Verified
>    independently.
> 2. **The masked-property guard fully covers the relational path, and a cross-BC entry cannot open a
>    hole in it.** The decisive fact: the guard resolves relations from the `FieldSchema` registry,
>    NOT from the Drizzle one, so it is structurally indifferent to whether an entry lives in
>    `crossBcRelations` or in a per-BC file. BR-IAM-USER-002 case 3 and BR-OAUTH-ACCESSTOKEN-002 hold
>    as written. Both new relations already had their `FieldSchema` counterpart before this change.
> 3. **Neither `hubApp.accounts` nor the new SDL field makes the one-shot secret reachable.** All four
>    HUB reads still call the unchanged `hubSanitizeEagerLoads`; there is no `@ResolveField('accounts')`,
>    so with `relations` stripped the field is never populated; and `accounts` targets `IamAccount`,
>    not `OAuthApplication`.
>
> **One MEDIUM finding, DEFERRED with reason — see AU-22.** A cross-BC to-one relation lets
> `aggregation.groupBy: ['<rel>.<column>']` put a joined column into the SELECT list, keyed by the
> literal dot-path, which `@Format` then leaves untouched because the key matches no `FieldSchema`
> entry. Its CLASS is inherited: it already applies to the ~14 pre-existing cross-BC to-one entries.
> This change adds one new instance (`biller.billingRun.get` → `IamAccount`) and, by automating
> emission, removes the manual friction that used to bound how many instances exist. The fix belongs
> in `packages/core-back`'s criteria layer — gating `resolveColumn` on the target's own field schema —
> not in this generator, and patching the new entry alone would leave the other fourteen. Mitigated
> here by documenting the consequence in `docs/PRD-RELACIONES-CRUZADAS.md` §5: declaring a cross-BC
> relationship is now a QUERY-SURFACE decision, not only a hydration one.
>
> Nothing found in `packages/cli/`: path traversal is closed by `toKebabCase` re-sanitising both
> segments, and no YAML value can inject code into a generated file (every interpolated string passes
> through a case converter that strips non-alphanumerics). Also recorded: BR-HUB-APP-003 names three
> defence layers where four are load-bearing — the masked-property guard is the one that closes the
> `aggregation` path, and the rule does not mention it.

## 12. Final verification (FRESH context, NOT the implementer)

- [x] 12.1 Run `judgment-day` (blind dual review → fix confirmed findings → re-judge) over the full diff. The review MUST judge TEST QUALITY, not presence: for each new test ask "would this FAIL if I broke the logic it covers?", and treat a test that passes regardless or only asserts a mock as a finding to fix
> **JUDGMENT: APPROVED.** Round 1: two blind judges, identical scope. Round 2: scoped re-judgment
> over the frozen ledger plus the fix delta. Both judges independently report all 9 ledger items
> CLOSED, each with `file:line`, and both re-derived the many-to-many FK by hand across all 12
> `cliter/**` pivots to confirm only `reporting/report.favorites` changes output — and that it
> changes to the correct value.
>
> The round-1 CRITICAL was real and severe: the pivot FK was rebuilt from `relationship.singularName`
> (`favoriteId` where the pivot declares `accountId`), and since the upsert replaces in place, the
> next regeneration of `reporting/report` — or of `iam/account`, through the bidirectional trigger —
> would have overwritten a correct entry with a column that does not exist. That is the exact failure
> class this change exists to remove. Only one judge found it; it was fixed anyway because the
> orchestrator verified it directly against the YAML and the assembly file, and a fourth reviewer
> (a parallel session) reproduced it independently. Two-judge agreement is a floor for acting, not a
> ceiling for verifying.
>
> Round 2 raised no severe finding. Three `info` rows, all confirmed by both judges: the
> self-referencing many-to-many losing its direction signal (latent — no such pivot exists;
> now stated in the function's own doc comment and recorded as known limitation 5), the security
> collectors enumerating their mocks by hand (known limitation 6), and a doc comment naming
> `discoverDeclaredCrossBcRelations` where `selectRelevantCrossBcCandidates` is the filter. The
> first and third were comment-only corrections and were applied; the second is recorded, because
> enforcing it by construction needs a convention this repo does not have.
>
> Both judges also reviewed the biller deferral on its reasoning rather than accepting it, and both
> upheld it: `hubSanitizeEagerLoads` exists for BR-HUB-APP-003, and
> `billerBillingRun.launchedByAccount` is a relation this change REPAIRS, so stripping it by analogy
> would re-break the listing the change fixes. The ~101-handler class stays with AU-22.

- [x] 12.2 Verify the whole gate is green before archive: `pnpm cli:test` and `pnpm --filter aurora-back test` both pass, the order-independence property of 5.3 holds, and every task above is either checked with evidence or explicitly deferred with its owner named

> **12.2 verified.** `pnpm cli:test` 2605 passing / 0 failing. `pnpm --filter aurora-back test`
> 253 suites / 2178 tests passing. The 5.3/5.4 order-independence property runs green — both
> orderings, and three bounded contexts interleaved, each converging to a byte-identical assembly
> file. Packager mirror regenerated and byte-identical to its sources.
>
> Four tasks are deliberately unchecked, each with its reason written at the task and an owner named:
>
> | Task | Why | Owner |
> | --- | --- | --- |
> | 6.2 | No implementation needed — the SDL template already emitted the field; measured, not assumed | — closed by measurement |
> | 7.4 | The eight-context sweep is accumulated template drift, not this change's work | **AU-21** |
> | 7.6 | The DI boot probe runs against the dev database this worktree shares with the main checkout; what it guards for this diff is asserted by 7.1's pin, which resolves `targetTable`/`sourceTable` for all 18 entries at module load | a person with the dev environment |
> | 12.2 | This row | — |
>
> Two further items are deferred with their owner named rather than left implicit: the cross-BC
> query surface (`aggregation.groupBy` dot-path SELECT, plus the ~101 constraint-accepting handlers
> whose class needs ONE answer in `packages/core-back`) is **AU-22**; `HR-BRIDGES-001` not reaching
> the assembly point is **AU-19**.
