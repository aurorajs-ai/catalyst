## 1. Red first — invert the generator's regression guard

Per design.md D7, this group runs BEFORE any template edit. Its failure is the proof that the
assertions added here are not vacuous. Runner for every task below:
`pnpm cli:test` (equivalently `pnpm --dir packages/cli test`; `pnpm --filter` does NOT reach
`packages/cli`, which is deliberately not a workspace member). Scope the loop to the touched file.

- [x] 1.1 In `packages/cli/test/codegen/frontend/date-wire-normalization.test.ts`, invert the four
      assertions that pin the wrapper — `seeds a 'dateTime' field through toWireDateTime` and
      `imports toWireDateTime but never toWireDate from @aurora`, in BOTH the
      `__module_name__-form.component.ts.eta` and `__module_name__-form-embed.component.ts.eta`
      describe blocks. Each must now assert the generic seed (`issuedAt: init?.issuedAt ?? null`) and
      that the rendered `@aurora` import carries NO wire-normalising symbol. Keep every positive
      witness the file already has (the `date` and `timestamp` seed lines, the `DatePicker` import in
      the `date-only` fixtures) so an empty render cannot satisfy the new assertions. Verify: run
      `pnpm cli:test` and SEE the inverted assertions FAIL against the untouched templates — record
      that this red step was observed before proceeding.
- [x] 1.2 Rewrite the file's header docblock so it documents the contract it now guards: the three
      date-like types all seed generically, no normaliser is emitted for any of them, and the
      `date-only` fixtures remain for the picker import gate alone. Cite the measurement's conclusion
      (offset-bearing text, parsed by the picker and by the server's write handler) rather than
      restating the retired rationale. Verify: no occurrence of `toWireDate` survives in the
      DOCBLOCK (lines 1-38). The rest of the file keeps the name inside its absence assertions,
      because naming a symbol is the only way to assert that nothing emits it — task 1.1 mandates
      exactly those assertions, so a whole-file grep for the name can never come back empty.
- [x] 1.3 Delete the `imports toWireDateTime exactly when the model initializer calls it` test from
      `packages/cli/test/codegen/frontend/form-tab-emission-parity.test.ts` — the invariant it guards
      (import gate follows the model initializer, not the tab dimension) ceases to exist when no
      symbol has that shape. Delete the `auroraImportItemsOf` helper (line 136) with it — verified as
      its only caller (line 238), so leaving it behind leaves dead code with a long explanatory
      comment about a scan that nothing performs. Leave every other test and helper of the file
      untouched; task 1.5 then restores the one invariant this deletion also took away, on a witness
      that survives the retirement. Verify: `pnpm cli:test` shows the file's remaining tests passing and the
      deleted one gone from the reporter output, and `grep -n auroraImportItemsOf` over the file
      returns nothing.
- [x] 1.4 In `packages/cli/test/codegen/frontend/__fixtures__/blueprint/iam/tab-scoped-emission.aurora.yaml`,
      remove the `scheduledAt` property (lines 120-123) and the fixture-header bullet that described
      it (lines 31-33). It existed ONLY as the witness for the test deleted in 1.3; no surviving
      assertion reads it, and a fixture property no assertion exercises is a comment waiting to rot.
      Verify: `pnpm cli:test` still green, and the only remaining `toWireDate` matches under
      `packages/cli/test/` are the absence assertions of
      `codegen/frontend/date-wire-normalization.test.ts` — no fixture and no other test names it.
- [x] 1.5 Restore, in `packages/cli/test/codegen/frontend/form-tab-emission-parity.test.ts`, the
      invariant that 1.3's deletion took away with the symbol it witnessed: an UNTABBED property
      still enters the signal model initializer. `emittedFields` is built from
      `getFormGroupFieldsProperties`, which carries no tab dimension, while `emittedFormFields` is
      tab-scoped; narrowing the former to the latter drops `id` and every untabbed control from a
      tabbed form's model, and that was a measured CRITICAL defect once (T-108, note 2). Pin it on
      `supervisorId`, an untabbed property of the `iam/tab-scoped-emission` fixture that outlives any
      one helper, and restore the fixture-header bullet that names the model initializer as the
      second consumer living outside the tabbed body. Place the test inside the file's existing
      two-template loop, so both templates are covered — each declares its own `emittedFields`.
      Verify by injecting the defect, not by reading: point `emittedFields` at the tab-scoped set in
      one template, SEE the new assertion fail, then revert the template and confirm it is absent
      from `git status`. Then `pnpm cli:test` returns to 2939 passing — the pre-change baseline,
      2937 after 1.3's deletion plus 2 for this test running over both templates.

## 2. Retire the emission in the generator templates

Framework mode: these two `.eta` files are hand-written CLI source, NOT packager mirror output, and
they are what the drift gate must never see as drift. Per `eta-templating` Rule 4b, any comment inside
a JS block uses `/* */`, never `//`.

- [x] 2.1 In `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`,
      delete the `DATE_TIME` arm of the model-seed `if/else` chain (around line 497-498) so a
      `dateTime` property falls through to the generic `<name>: init?.<name> ?? <default>` line, and
      delete the conditional `auroraImports.push('toWireDateTime')` (around line 289). Verify: the
      1.1 assertions for `__module_name__-form.component.ts.eta` now pass under `pnpm cli:test`.
- [x] 2.2 Apply the identical two deletions to
      `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta`
      (the seed arm around line 472-473, the import push around line 280). Verify: the 1.1 assertions
      for the embed template now pass too — both templates must be green before this group closes,
      because a one-sided edit is the divergence risk design.md names.
- [x] 2.3 In both templates, replace the ten-line comment block that justified the wrapper (lines
      279-288 and 270-279 respectively) with a short `/* */` comment beside the surviving
      `DatePicker` / `DateTimePicker` import pushes, stating the measured fact: the driver's raw text
      for a `dateTime` carries an explicit offset, the picker and the server's `dateTime` write
      handler each parse it, so nothing is normalised on the way into the form model — and no
      normaliser is to be reintroduced for either `date` or `dateTime`. Per design.md D2 this WHY is
      what keeps the wrapper from coming back. Verify: `pnpm cli:test` green, and the rendered output
      of any fixture contains no `toWireDate` substring.

## 3. Retire the runtime helper from the frontend lib

- [x] 3.1 Delete `frontend/src/@aurora/lib/to-wire-date.ts` and
      `frontend/src/@aurora/lib/to-wire-date.spec.ts`. The file goes whole: `toWireDateTime` is its
      only export. Verify: both paths are absent from `git status` as deletions and present nowhere
      on disk.
- [x] 3.2 Remove the `export * from './to-wire-date';` line from `frontend/src/@aurora/lib/index.ts`,
      leaving the surrounding exports and the two trailing comments about `useAggregateShell`
      untouched. Verify: `grep -n to-wire-date frontend/src/@aurora/lib/index.ts` returns nothing, and
      no other line was reordered in the diff.

## 4. Align the 15 live generated form components

These carry the `@aurora-catalyst-generated` header and are edited by hand — case 1 of HR-CODEGEN-001,
and the reason group 2 lands in the same change. In each file: the seed becomes
`<name>: init?.<name> ?? null` and `toWireDateTime` leaves the `@aurora` import (deleting the import
statement only if no other symbol remains in it). No file gets any other change.

- [x] 4.1 `frontend/src/app/domains/admin/apps/reporting/report/features/report-form.component.ts`
      (`lastRunAt`) and
      `frontend/src/app/domains/admin/apps/o-auth/authorization-code/features/authorization-code-form.component.ts`
      (`expiresAt`). Verify per file: the seed line reads `init?.<field> ?? null` and the `@aurora`
      import no longer names the helper.
- [x] 4.2 `.../tools/procedure/features/procedure-form.component.ts` (`executedAt`, `checkedAt`) and
      `.../tools/migration/features/migration-form.component.ts` (`executedAt`). Verify as in 4.1.
- [x] 4.3 The four production-planning components — `production-order-header-form.component.ts`
      (`startDate`, `endDate`), `production-order-position-form.component.ts` (`startDate`,
      `endDate`), `production-order-position-form-embed.component.ts` (`startDate`, `endDate`) and
      `production-order-position-event-form.component.ts` (`startAt`, `endAt`). These are the live
      consequence of T-103 task 5c.3; per design.md D4 the code is realigned here while T-103's own
      documents stay untouched. Verify as in 4.1, and verify that no T-103 file under
      `openspec/changes/generate-date-type-as-real-date-column/` appears in `git status`.
- [x] 4.4 The two business-partner-portal components — `supplier-document-form.component.ts`
      (`sentForProcessingAt`, `processedAt`, `linkedAt`, `lastRetryAt`) and
      `payment-collection-mode-form.component.ts` (`lastUsedAt`). Verify as in 4.1.
- [x] 4.5 The five biller components — `transit-form.component.ts` (`occurredAt`),
      `service-form.component.ts` (`occurredAt`), `remittance-form.component.ts` (`generatedAt`),
      `billing-run-stage-form.component.ts` (`startedAt`, `finishedAt`) and
      `billing-run-error-form.component.ts` (`recordedAt`, `retriedAt`). Verify as in 4.1.
- [x] 4.6 Sweep the whole live tree: `grep -rn "toWireDateTime\|to-wire-date" frontend/src` returns
      nothing. Then run `pnpm front:build` — per design.md D1/D6 the compiler is the ONLY thing that
      proves no call site was missed, and no defensive guard substitutes for it. Also run
      `pnpm front:test` and confirm it is green with `to-wire-date.spec.ts` gone.

## 5. Documentation and spec truthfulness

- [x] 5.1 In `.claude/skills/catalyst-schema/types-reference.md`, change the `Form model seed` row of
      the `How a date value travels` table so the `dateTime` cell reads `init?.x ?? null`, matching
      the `date` and `timestamp` cells. Per design.md D8 this needs no registry regeneration and no
      `CLAUDE.md` footer pass — verify both claims hold by confirming no `SKILL.md` is in the diff and
      that the footer already lists `types-reference.md` under `skills/catalyst-schema`.
- [x] 5.2 In the same file, keep the `Read shape ≠ write shape for dateTime` consequence (it is now
      MORE load-bearing, not less) and extend it in one or two sentences with what the measurement
      established: the read value travels back verbatim when the user does not touch the control, and
      the server's `dateTime` write handler is what normalises it. Do not add a before/after
      narrative — the document states the present, per project convention. Verify: the table and the
      prose agree, and `grep -n toWireDate` over the file returns nothing.
- [x] 5.3 Apply the delta spec to `openspec/specs/frontend-module-generator/spec.md` — the requirement
      block at lines 1725-1797 is replaced by the renamed `Form model projects …` requirement, and the
      whole `The @aurora frontend lib exposes exactly one date wire normaliser` requirement block
      (lines 1847-1879, its prose plus its three scenarios, up to but excluding the
      `M2M include lives in DETAIL_CONFIG / LIST_CONFIG …` requirement at line 1881) is removed. Do this via `/opsx:archive` at the end of
      the change, NOT by hand — this task exists so the step is not forgotten, and it is the one task
      that closes after the verification gates. Verify: `openspec validate retire-to-wire-datetime-helper --strict`
      passes before archive, and afterwards `grep -rn toWireDate openspec/specs/` returns nothing.

## 6. Regenerate the packager mirror

The five twins under `packages/cli/src/templates/{frontend,monorepo}/` are packager OUTPUT and must
NEVER be hand-edited (HR-ARTIFACTS-001, case 2). Run the packager and commit what it writes.

- [x] 6.1 Run the three entry points that cover the affected paths, from the worktree root:
      `node scripts/packager/frontend/application.mjs` (covers
      `packages/cli/src/templates/frontend/application/src/@aurora/lib/{to-wire-date.ts,to-wire-date.spec.ts,index.ts}`),
      `node scripts/packager/frontend/o-auth.mjs` (covers
      `packages/cli/src/templates/frontend/packages/o-auth/src/app/domains/admin/apps/o-auth/authorization-code/features/authorization-code-form.component.ts`)
      and `node scripts/packager/monorepo.mjs` (covers
      `packages/cli/src/templates/monorepo/.claude/skills/catalyst-schema/types-reference.md`). Each
      attribution was verified against the script's own copy list. `node scripts/packager/publish.mjs`
      runs all of them in sequence and is what CI executes — use it instead if any doubt remains about
      coverage. Verify: the two `to-wire-date.*` twins are deleted, and the other three twins are
      modified, in `git status`.
- [x] 6.2 Confirm the drift gate would pass:
      `git status --porcelain -- packages/cli/src/templates/backend packages/cli/src/templates/frontend packages/cli/src/templates/monorepo`
      reports ONLY the intended counterparts from 6.1 and nothing else. Anything extra means the
      mirror was already stale before this change, or a hand edit slipped into mirror territory —
      investigate before committing rather than committing the surprise. Verify: the command's output
      matches the five expected paths exactly.
- [x] 6.3 Final sweep across the whole repository:
      `grep -rn "toWireDateTime\|to-wire-date" --exclude-dir=node_modules --exclude-dir=.git .`
      returns matches ONLY inside these six, and a match anywhere else is a missed call site:
      `.backlog/tasks/`, `openspec/changes/archive/` and
      `openspec/changes/generate-date-type-as-real-date-column/` — the three historical records that
      design.md D4 and the proposal's out-of-scope list deliberately leave alone; this change's own
      artifacts under `openspec/changes/retire-to-wire-datetime-helper/`, which must name what they
      retire; `openspec/specs/frontend-module-generator/spec.md`, until task 5.3 applies the delta at
      archive time; and the absence assertions of
      `packages/cli/test/codegen/frontend/date-wire-normalization.test.ts`. Verify: no LIVE source
      path under `frontend/src/` or `packages/cli/src/` appears in the output.

## 7. Verification gates (fresh context, NOT the implementer)

No security-review task: per design.md D9 the diff touches no authentication or authorization path,
no guard or `@Auth` wiring, no secret or SOPS/env configuration, no new public endpoint, no upload, no
raw query and no crypto, token or session handling. The gate is surface-based and the surface is
untouched.

- [x] 7.1 SPEC CONFORMITY. In FRESH context, with a READ-ONLY verifier (Read/Grep/Glob plus Bash for
      scoped tests; it never edits code), walk EVERY requirement and scenario in
      `openspec/changes/retire-to-wire-datetime-helper/specs/frontend-module-generator/spec.md` and
      classify each as implemented, partial or missing, citing evidence as `file:line` plus the
      covering test. Checked boxes in this file are self-reported and do NOT count as evidence. Any
      partial or missing requirement goes back to implementation BEFORE 7.2 runs — completeness first,
      then defect review.
      **Verdict: CONFORMANT.** Every requirement and scenario classified implemented, none partial or
      missing. The verifier also judged the inverted assertions and found 4 of the 13 `it`s to be
      genuine guards, the other 9 the positive witnesses that keep those 4 from passing on an empty
      render. It recorded one asymmetry as an observation rather than a finding: `DateTimePicker` had
      no positive import assertion. Task 7.3 turned that into a fix.
- [x] 7.2 `judgment-day`, two blind judges, in FRESH context over the change's full diff. The
      orchestrator VERIFIES every severe finding against the code before any fix, fixes the verified
      ones, then runs ONE scoped re-judge over the fixed hunks only. The judges MUST assess TEST
      QUALITY, not presence: for each assertion added in group 1, would it FAIL if the template still
      emitted the helper? A tautological assertion is a finding to fix. Per the golden rule on YAGNI,
      a finding with no incident behind it produces no code and no question.
      **JUDGMENT: APPROVED.** Round 1: four findings, all verified against the code by the
      orchestrator — four generated components left Prettier-dirty by the shortened import (clean at
      `HEAD^`, dirty after); the lost guard that an untabbed field reaches the model initializer,
      whose defect class has a measured CRITICAL precedent in T-108 note 2; three tasks ticked with
      verification clauses their own task 1.1 makes impossible; and a fixture header announcing two
      consumers while listing one. All four fixed in `8f5ed4320`, the restored guard proved red by
      pointing `emittedFields` at the tab-scoped set and watching the assertion fail. Scoped
      re-judge: four of four RESOLVED, and it confirmed the embed template's half by construction
      where the injection could not reach it. Two new documentation findings fixed in `aa1a16798`.
      One `(theoretical)` warning left as INFO with no code: the guard keys on `supervisorId` having
      no `widget.tab`, which no assertion pins — no incident behind it, so YAGNI governs.
- [x] 7.3 `/code-review high` over the same diff, in FRESH context, for the quality axis the judges do
      not carry (reuse, simplification, efficiency). Required because this change runs in Framework
      mode. Fix confirmed findings; record any deliberately declined one with its reason.
      **No correctness defect in the behaviour change.** It measured two links the design had only
      assumed: `@ApplySchema` is present in all FIVE generated write-handler templates (create,
      create-many, update, update-by-id, upsert), and no input DTO carries `IsISO8601` or
      `IsDateString`, either of which would reject the driver's space-and-`+00` shape. Three findings,
      all about the regression guard. Fixed in `538e12629`: the missing positive `DateTimePicker`
      import assertion, proved red by removing the `auroraImports.push` from both templates and
      watching both new assertions fail; and the REMOVED reason's pointer to a `MODIFIED` requirement
      the delta does not contain. Declined with reason: hardening the negative assertions against a
      wrapper under a different name. "No wrapper under any name" is not a writable assertion, and the
      retirement's real guard is the positive seed `include`, already judged non-vacuous.
- [x] 7.4 Confirm every acceptance criterion of Backlog task T-114 is ticked with its evidence, then
      run `pnpm cli:test`, `pnpm front:test` and `pnpm front:build` one final time from a clean tree
      and paste the three verdicts into the PR body. No claim of completion precedes these outputs.
      Measured on the clean tree at commit `50bdf34cf`: `pnpm cli:test` **2941 passing**, exit 0;
      `pnpm front:test` **1953 passed in 171 files**, exit 0; `pnpm front:build` bundle complete in
      15.0 s, exit 0. Acceptance criteria #1, #2, #4 and #5 of T-114 are ticked with their evidence
      in the task's notes. **#3 stays unticked deliberately**: it is the opposite branch of #2 — it
      asked that, IF the measurement found the helper necessary, its comment cite that measurement.
      The measurement found the opposite, so there is no helper and no comment to write. The two are
      mutually exclusive and #2 is the one satisfied.
