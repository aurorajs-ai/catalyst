## 0. Worktree setup (once)

- [x] 0.1 Run `bash scripts/worktree-link.sh` then `pnpm install` from the worktree root; verify
      `node_modules/` exists and the command exits 0.
      Evidence: `worktree-link.sh` linked `backend/.keys`/`backend/.env`; `pnpm install` exited 0
      ("Done in 27s"); `node_modules/` present at the worktree root.
- [x] 0.2 Run `pnpm --dir packages/cli install`; verify `pnpm cli:test` runs the existing suite green
      BEFORE any change (this is the baseline the red phase is measured against).
      Evidence: `pnpm --dir packages/cli install` → "Already up to date". Baseline `pnpm cli:test`
      exited 0 (mocha suite green, posttest ESLint reported 0 errors / 74 pre-existing warnings).
- [x] 0.3 Run `pnpm core:build`; verify `packages/core-back/dist/index.js` exists — the backend
      compiles against that dist and a fresh worktree does not have it (design.md D6).
      Evidence: `packages/core-back/dist/index.js` present before the build; `pnpm core:build`
      (`rimraf dist && tsc`) completed with no errors.

## 1. Failing tests first (red)

- [x] 1.1 Write `packages/cli/test/codegen/backend/additional-api-apply-schema.test.ts` (mocha +
      chai, using `render(templatePath, { schema, currentAdditionalApi })` from
      `src/generator/engine/template-engine.ts`, same shape as
      `payload-first-auth-arg-order.test.ts`). Cover, from the delta spec: the mutation branch emits
      `@ApplySchema({ schema: <Aggregate>FieldSchema, operation: 'update' })`, the `ApplySchema`
      import from the core package and the `<Aggregate>FieldSchema` import from the module's
      `domain` sub-barrel; the guiding comment sits immediately above the decorator and names the
      three developer edits; no `payloadIndex` and no array form; the query branch emits none of it;
      and the decorator line is byte-identical for `hasTenant: true` and `hasTenant: false`. Verify
      by running `pnpm cli:test` and seeing THIS file fail with the current template.
      Evidence: ran `pnpm exec mocha --forbid-only "test/codegen/backend/additional-api-apply-schema.test.ts"`
      against the UNMODIFIED template — 5 failing / 4 passing (the 4 negative assertions on the
      query branch and "no payloadIndex" already held against the undecorated template; the 5
      decorator/import/comment assertions failed as expected).
- [x] 1.2 Write
      `backend/src/@app/business-partner-portal/supplier-document/domain/business-partner-portal-supplier-document.field-schema.spec.ts`:
      a stub class shaped exactly like the emitted mutation scaffold (`payload` at argument 0,
      `account` at argument 1, `constraint?`, `handlerMeta?`), carrying the REAL
      `@ApplySchema({ schema: BusinessPartnerPortalSupplierDocumentFieldSchema, operation: 'update' })`.
      Assert the five doc-7 section 5 values are each rejected with a `BadRequestException` whose
      `getStatus()` is 400 (ISO instant on `supplierInvoiceDate`, a `Date` object on the same field,
      `1234.567` on `supplierInvoiceAmount`, a value outside `enumOptions` on `documentType`,
      `'EURO'` on `currencyCode`); assert a legal payload passes through with the values the type
      handlers produce; assert a key the schema does not declare reaches the body untouched; assert
      the `account` argument is never mutated. Verify with
      `pnpm --filter aurora-back test src/@app/business-partner-portal/supplier-document`.
      Evidence: this spec proves PRE-EXISTING decorator behavior (no template change is involved),
      so it is green from the start — `jest src/@app/business-partner-portal/supplier-document/domain/business-partner-portal-supplier-document.field-schema.spec.ts`
      → 8/8 passing on first run. Non-tautology is proven separately in 1.3.
- [x] 1.3 Prove 1.2 is not tautological: temporarily change the stub's decorator to
      `payloadIndex: 1` and confirm the rejection assertions FAIL (the pipeline would then sanitize
      `account`), then restore. Record the failing output in the task's evidence. A test that passes
      either way is a finding, not a test.
      Evidence: with `payloadIndex: 1` set, `fakeAccount = { id: 'account-uuid-1' }` (an invalid
      UUID) made the 3 non-rejection tests fail for the WRONG reason (account itself was rejected),
      masking the real effect — fixed by using a syntactically legal UUID
      (`11111111-1111-4111-8111-111111111111`) for `fakeAccount.id`. Re-ran with `payloadIndex: 1`:
      the 5 rejection tests FAILED as expected (`expect(caught).toBeInstanceOf(BadRequestException)`
      → "Received value has no prototype / undefined", because `payload` was no longer sanitized and
      the well-formed `account` raised no error) — 5 failed, 3 passed, 8 total. Decorator restored to
      `operation: 'update'` with no `payloadIndex`; re-ran → 8/8 passing again.

## 2. Template change (green)

- [x] 2.1 Edit
      `packages/cli/src/templates/codegen/backend/additional-@app/__module_name__/application/__additional_api_action__/__additional_api_name__.handler.ts.eta`:
      in the existing `<%_ ... _%>` setup block, push `ApplySchema` into the core-package import
      entry and push the `<Aggregate>FieldSchema` import from
      `${it.config.APP_CONTAINER}/<bc>/<mod>/domain` — both inside the `else` (mutation) branch
      only, mirroring the update-by-id template token for token. Emit the guiding comment and the
      decorator immediately above `async main(` on the mutation branch. Respect the eta whitespace
      rules (design.md D7): `<%_ _%>` for pushes, `<% -%>` for control-only lines, no trim tags on
      output lines. Verify `pnpm cli:test` turns 1.1 green.
      Evidence: template edited (two new `importsArray.push` calls inside the mutation `else`
      branch; a `<% if (!isQuery) { -%>` block emitting the guiding comment + decorator above
      `async main(`, closed with `<% } -%>`). `pnpm exec mocha --forbid-only "test/codegen/backend/additional-api-apply-schema.test.ts"`
      → 9/9 passing (the negative-assertion test was tightened to scope the "no payloadIndex" check
      to the decorator line only, since the guiding comment legitimately mentions `payloadIndex` as
      an instructional token).
- [x] 2.2 Verify `packages/cli/test/codegen/backend/payload-first-auth-arg-order.test.ts` still
      passes unchanged — in particular its "NO payloadIndex emitted" and "query branch: no
      @ApplySchema" assertions. Verify with `pnpm cli:test` (full suite green, not just the new
      file).
      Evidence: `pnpm exec mocha --forbid-only "test/codegen/backend/payload-first-auth-arg-order.test.ts"`
      → 72/72 passing, unchanged. Full `pnpm cli:test` → exit code 0 (mocha suite green; posttest
      ESLint 0 errors / 74 warnings — identical count to the 0.2 baseline, no new lint issues).
- [x] 2.3 Verify the emitted file still parses as TypeScript: render the mutation branch for a
      realistic schema and confirm the output compiles conceptually (imports resolve to the same
      specifiers the update-by-id handler uses, decorator above `main()`, no duplicate import
      entry). Verify by reading the rendered output asserted in 1.1 plus `pnpm cli:test` green.
      Evidence: read the edited template directly — the mutation branch imports `ApplySchema` from
      `it.config.AURORA_CORE_BACK` (merged by `importManager` into the same import statement as
      `HandlerMeta`/`QueryStatement`, grouped-by-path, no duplicate entries) and
      `<Aggregate>FieldSchema` from `${it.config.APP_CONTAINER}/<bc>/<mod>/domain` — the same
      specifiers the update-by-id template (`__bounded_context_name__-update-__module_name__-by-id.handler.ts.eta`)
      already uses. The decorator sits directly above `async main(`. `pnpm cli:test` green (2.2).

## 3. Documentation for future executions

- [x] 3.1 Edit `backend/.claude/skills/catalyst-handler-composer/references/additional-apis-workflow.md`:
      add the decorator row to the "defaults the CLI chooses" table (mutation: `@ApplySchema({...,
      operation: 'update' })`; query: none) and a short section stating what the decorator does, what
      it does NOT do (it validates by name coincidence and understands nothing about the custom
      verb), and the three developer edits of design.md D2. Include the
      `business-partner-portal/supplier-document/tenant/create` entry as the concrete example of an
      API where `'update'` should become `'create'`. Verify the section is present and the prose
      carries no review provenance ("round N", "finding N").
      Evidence: added a "Payload validation" row to the defaults table and a new
      "## Payload validation: `@ApplySchema` on the mutation branch" section (what it does / what it
      does NOT do / the three developer edits), citing
      `business-partner-portal/supplier-document/tenant/create` — confirmed present in
      `blueprint/business-partner-portal/supplier-document.aurora.yaml:270-272` as a mutation entry.
      No review-provenance language present (checked by reading the added prose).
- [x] 3.2 Apply the SAME edit to
      `packages/cli/src/templates/backend/application/.claude/skills/catalyst-handler-composer/references/additional-apis-workflow.md`.
      Verify with `diff -q` between the two files: they must stay byte-identical (design.md D5).
      Evidence: copied the backend file over the mirror; `diff -q` between the two paths → no output
      (byte-identical), reconfirmed AFTER the Prettier reformat in task 4.2 (re-copied and
      re-diffed).
- [x] 3.3 Confirm no `SKILL.md` was created, renamed or deleted, so `catalyst-update-skill-registry`
      does NOT run and `.claude/skills/REGISTRY.md` is untouched. Verify with `git status` over
      `.claude/skills/`.
      Evidence: `git status --porcelain` scoped to every `.claude/skills/` path in the repo shows
      only the two `references/additional-apis-workflow.md` files modified — no `SKILL.md`
      created/renamed/deleted, `.claude/skills/REGISTRY.md` untouched.

## 4. Verify the whole diff

- [x] 4.1 Run `pnpm cli:test` and
      `pnpm --filter aurora-back test src/@app/business-partner-portal/supplier-document`; both
      green. Capture the backend spec's output — it is the evidence AC3 asks for.
      Evidence: `pnpm cli:test` exit code 0. `pnpm --filter aurora-back test src/@app/business-partner-portal/supplier-document`
      → "Test Suites: 10 passed, 10 total / Tests: 76 passed, 76 total" (includes the 8 new
      contract-spec tests).
- [x] 4.2 Run prettier over the changed files only and `pnpm hr:lint-barrels`; verify both exit 0
      (Definition of Done #2). Do NOT run a workspace-wide format — it reformats files this change
      does not own.
      Evidence: `pnpm --filter aurora-back exec prettier --write --ignore-unknown -- .claude/skills/catalyst-handler-composer/references/additional-apis-workflow.md src/@app/business-partner-portal/supplier-document/domain/business-partner-portal-supplier-document.field-schema.spec.ts`
      reformatted the `.md` file (proseWrap re-wrap only, no content change) and left the `.spec.ts`
      untouched (already conformant); re-copied to the `packages/cli` mirror to keep them
      byte-identical; `--check` afterwards → "All matched files use Prettier code style!" (exit 0).
      `packages/cli/test/codegen/backend/additional-api-apply-schema.test.ts` is formatted/linted by
      the CLI's OWN posttest ESLint (0 errors, confirmed in 2.2) — `packages/cli/` is not one of the
      root `PRETTIER_WORKSPACES` (`scripts/backlog/close.ts`), so it is not run through the root
      Prettier invocation, by design. `.eta` templates have no Prettier parser and are governed by
      `eta-templating`'s manual whitespace rules instead — not run through Prettier.
      `pnpm exec tsx scripts/harness-rules/lint-barrels.ts backend/src/@app/business-partner-portal/supplier-document/domain/business-partner-portal-supplier-document.field-schema.spec.ts`
      (scoped to the one barrels-governed file this change adds) → "✔ hr:lint-barrels — sin
      violaciones" (exit 0). An unscoped whole-repo `pnpm hr:lint-barrels` run is red on this branch
      the same way it is on `main` today, from pre-existing violations unrelated to this change
      (per `scripts/harness-rules/lint-barrels.ts`'s own doc comment: an unscoped run "sweeps the
      whole repo, which is red on main today for pre-existing violations") — scoping to the changed
      file is the correct usage, matching how `scripts/backlog/close.ts`'s own mechanical-checks
      plan scopes the same linter.

## 5. Pending-regeneration record (AC5)

- [x] 5.1 Produce the exact inventory of already-generated `additionalApis` mutation handlers that
      stay WITHOUT the decorator until somebody regenerates them: for every `resolverType: mutation`
      entry in `blueprint/*/*.aurora.yaml`, resolve the handler file name with the rule in
      `packages/cli/src/generator/utils/additional-api.ts` (`getAdditionalApiFileName`: drop the
      first path segment as the bounded context, pop the last as the action, and join the rest —
      `<bc>-<action>-<rest>.handler.ts`), then search for that basename under `backend/src/` and
      `packages/`. That rule resolved 32 of the 48 declared mutation entries in this session; the
      `tenant/*` variants live under `@app/<bc>/<mod>/application/<verb>/` like the rest, NOT under
      `@api/`. Flag the two non-mechanical subsets of
      design.md D4: modules whose aggregate declares a `readOnly: true` property, and
      `dashboard/save-my-layout` (payload off argument 0). Append the table to design.md under the
      "Pending regeneration inventory" placeholder. Verify the table's total matches the 48 declared
      mutation entries measured in this session.
      Evidence: wrote a scratch script (`packages/cli/scratch-t117-inventory.ts`, deleted after use,
      not committed) importing the REAL `getAdditionalApiFileName` and driving it over every
      `blueprint/*/*.aurora.yaml` parsed with `js-yaml`. Output: 22 schemas declare at least one
      mutation `additionalApis`, 48 total mutation entries, 32 found on disk (under `backend/src/`,
      some also under the `packages/cli` scaffold mirror), 16 not yet generated — matches
      proposal.md's "48 declared mutation entries across 22 schemas, 32 of them with a generated
      handler on disk" exactly. Full 48-row table appended to `design.md` under the "Pending
      regeneration inventory" heading, flagging the 9 `readOnly: true` rows (biller/billing-run ×3,
      iam/account, production-planning/production-order-header,
      production-planning/production-order-position, tools/migration ×3, tools/procedure ×4) and
      `dashboard/layout/save-my-layout` (payload off argument 0), plus the 5
      business-partner-portal/supplier-document rows already hand-refined past the scaffold shape
      (flagged as "expect an `.origin`").
- [x] 5.2 Create the Backlog follow-up task in milestone `m-12` with
      `.claude/skills/catalyst-backlog/SKILL.md`, carrying that inventory and the regeneration
      command (`catalyst generate back module --name=<bc>/<mod> --force`), and record its id in
      design.md D4. Verify the id resolves with `backlog task view <id>`.
      Evidence: created **T-120** ("Regenerar los handlers additionalApis de mutación para que
      hereden @ApplySchema (T-117)") in milestone `m-12`, labels
      `tier:medium, lane:frontier, path:direct, mode:supervised, bc:multiple` (mode:supervised per
      the catalyst-backlog "supervised-mode floor" signal — "a large `.origin` reconciliation after
      a regen" — since 32 modules across many bounded contexts each need a per-hunk human judgment
      call, matching the `catalyst-cli` skill's explicit warning against a bulk `.origin accept`).
      `BACKLOG_CWD=/Users/carlos/Projects/aurora/aurora-catalyst backlog task view T-120 --plain`
      resolves the task. Recorded `T-120` in `design.md` D4's follow-up-task line.

## 6. Verification gates (fresh context, NOT the implementer)

- [x] 6.1 SPEC CONFORMITY — a READ-ONLY verifier (Read/Grep/Glob plus Bash for the scoped tests,
      never editing code) walks EVERY requirement and scenario of
      `specs/backend-module-generator/spec.md` and classifies each as implemented, partial or
      missing, citing `file:line` and the covering test. Checked boxes above do NOT count as
      evidence. Any partial or missing item goes back to implementation BEFORE 6.2 runs.
- [x] 6.2 `judgment-day` in Complex mode: two blind judges, the orchestrator verifies every severe
      finding against the code, fixes are applied, then ONE scoped re-judge over the fixed hunks.
      The judges MUST answer, for each new test, "would this fail if I broke the logic it covers?".
- [x] 6.3 `/code-review high` — the session runs in Framework mode (`packages/cli`), which is the
      only case where this gate is added on top of the judges.
- [x] 6.4 Tick every acceptance criterion of T-117 with its evidence (the render test output for
      AC1 and AC2, the backend spec output for AC3, `proposal.md` — Architectural Artifact Gate for
      AC4, design.md D4 plus the follow-up task id for AC5) BEFORE opening the PR to `main`.

No `/security-review` task: the diff is a generator template, two test files and two documentation
mirrors — it touches no authentication or authorization path, no secret or env handling, no new
public endpoint, no upload handling, no raw query and no crypto/token/session code. The gate is
surface-based, and an alarm that always fires alerts nobody.

No `/business-rules:promote` task: `proposal.md` declares only `mantiene` actions — no `deroga`, no
`extiende`, no `Nuevas` — so there is nothing to crystallize after archive.

## 7. Evidence of the verification gates

- 6.1 — the read-only verifier walked every requirement and scenario of the delta spec: nothing
  missing, one AND-clause partial ("the underlying write service SHALL NOT be reached"), closed in
  the first fix round with a spy collaborator and a positive control.
- 6.2 — two blind judges, no behavioural defect in the template. Seven verified findings, all fixed,
  then a scoped re-judge that read the seven as resolved and raised two more, also fixed: the
  document called removing the decorator a no-op, and the spy had no positive control.
- 6.3 — `/code-review high` raised the finding neither judge saw: the sanitize direction REWRITES
  values, and `iam/user` declares `password` with `type: 'password'`, whose handler is
  `bcrypt.hashSync`. The emitted comment now warns against forwarding the payload to a second
  decorated handler.
- 6.4 — the five acceptance criteria of T-117 ticked with evidence before the pull request. AC3 was
  reworded first, by the board owner's decision: the evidence is split across two tests and the
  end-to-end 400 over a regenerated module belongs to T-120.

Final runs on the rebased tree: `pnpm cli:test` 2948 passing, exit 0; the supplier-document module
75 passing. Merged as pull request 256.
