> **TDD IS ACTIVE for this change.** Every phase below that writes hand-written code is sequenced
> red → green → refactor per `superpowers:test-driven-development`: the failing test is written FIRST and
> SEEN FAILING, and only then the implementation. A task that writes implementation before its paired
> test task is done wrong, even if the end state passes.
>
> Runners — core package: `pnpm --filter core-back test`. CLI: `pnpm cli:test` from the repo root
> (`packages/cli` is deliberately NOT a pnpm workspace member, so `pnpm --filter` over it matches nothing
> and exits 0 having run nothing; run `pnpm --dir packages/cli install` once per worktree first). Backend
> acceptance: the backend's own acceptance runner over `backend/test/acceptance/`.
>
> **The only TDD exemption** is CLI-generated output (`@aurora-catalyst-generated` header): never write a
> test over a file the next `catalyst generate` overwrites. Test the `.eta` template instead — that is
> what phase 6 does, and it is why phase 7 carries no test tasks of its own.
>
> Acceptance criteria of Backlog task T-65 are mapped at the end of each phase heading as `→ AC n`.

## 1. Guardrails before any code

- [x] 1.1 Confirm the worktree is on `task/T-65`, run `bash scripts/worktree-link.sh` from the worktree
      root, then `pnpm install`, then `pnpm --dir packages/cli install`; verify by running
      `pnpm --filter core-back test` and `pnpm cli:test` once to capture a GREEN baseline — any
      pre-existing failure must be known before the first change, or it will be misread as a regression
      later.
- [x] 1.2 Record the exhaustive list of templates carrying the defect: grep
      `packages/cli/src/templates/codegen/backend/@api/` for `@api/iam/shared` and `IamAccountResponse`
      and save the file list (expected: 32 files, 16 controllers + 16 resolvers). Verify the count matches
      before editing anything; a different count means the defect moved and the plan needs re-measuring.
- [x] 1.3 Read `blueprint/business-partner-portal/business-rules/partner-contact.md` and list the exact test
      names BR-BPP-003 and BR-BPP-004 cite as their verification, plus their file paths. Verify by running
      those suites now and confirming they pass — this is the baseline phase 7 must return to.

## 2. `TenantConstraint` — red → green → refactor (→ AC 1)

- [x] 2.1 **RED** — Write `packages/core-back/src/domain/decorators/tenant-constraint.decorator.spec.ts`
      with the failing cases BEFORE any implementation, and SEE them fail with
      `pnpm --filter core-back test`. The suite MUST assert the STATEMENT handed to the wrapped method,
      never that a mock was called:
      (a) scalar column with an empty caller constraint → the constraint argument becomes
      `{ where: { <prop>: { in: <dTenants> } } }`;
      (b) scalar column with a caller `where` → the result is `{ where: { and: [<caller>, <tenant>] } }`
      and the caller's `where` is one operand, not the whole thing;
      (c) **the disjunction case** — caller sends `where: { or: [{A},{B},{C}] }`; the result MUST place the
      whole disjunction inside the AND, and MUST NOT distribute the tenant predicate into the first operand
      only. This is the exact legacy `_.merge` bug (design D3) and this test is the one that must exist;
      (d) multi-valued column → `{ <prop>: { overlap: <dTenants> } }`;
      (e) the caller's `relations` / `order` / `limit` / `offset` survive unchanged;
      (f) the object the caller passed in is NOT mutated (assert identity and contents of the original);
      (g) no account at the declared `accountIndex` → throws, and the wrapped method is NEVER invoked;
      (h) account present with an EMPTY `dTenants` → the emitted predicate matches nothing (fail closed),
      and the wrapped method is not invoked unscoped;
      (i) non-default indices (`accountIndex: 1, constraintIndex: 3` — the `sum`/`max`/`min` shape) are
      honored.
- [x] 2.2 **GREEN** — Implement `tenant-constraint.decorator.ts` per design D2/D3/D4/D5: structural
      `{ dTenants: string[] }` account, explicit `accountIndex` / `constraintIndex` / `targetProperty` /
      `isArray` options with the defaults from D5's table, bare DSL keys from
      `packages/core-back/src/domain/persistence/query-dsl/operator.ts`, and a NEWLY BUILT constraint object
      assigned into the slot. Verify every case of 2.1 goes green with `pnpm --filter core-back test`.
- [x] 2.3 **REFACTOR** — Extract anything shared with `TenantPolicy` (account resolution from an index, the
      structural account type) only if phase 3 actually needs it; verify the suite still passes. Do NOT
      pre-extract: a helper with one caller is indirection, not design.
- [x] 2.4 Verify the mutation-sensitivity of the suite by hand: temporarily change the implementation to
      `_.merge` into the caller's constraint, confirm case (c) FAILS, then revert. A test that passes with
      the bug reinstated is TDD theater and must be fixed before moving on.
- [x] 2.5 **RED → GREEN** — the nullable tenant column branch (item B, corrects D4's false "no
      `hasTenant` aggregate has a nullable column" claim — `blueprint/message/{inbox,message}.aurora.yaml`
      both declare `tenantIds` with `nullable: true`). Add failing cases to
      `tenant-constraint.decorator.spec.ts`: scalar nullable → `{ or: [{isNull:true},{in:dTenants}] }`;
      multi-valued nullable → `{ or: [{isNull:true},{overlap:dTenants}] }`; non-nullable columns keep the
      bare predicate (regression guard); the nullable branch composes under the outer AND, disjunction
      included. SEE them fail, then add the `nullable` option (default `false`) to `TenantConstraint` and
      implement the branch matching `ReportTenantScoper.buildPredicate`'s semantics (NULL = visible to all
      tenants). Verify green with `pnpm --filter core-back test`.

## 3. `TenantPolicy` — red → green → refactor (→ AC 1)

- [x] 3.1 **RED** — Write `packages/core-back/src/domain/decorators/tenant-policy.decorator.spec.ts` and
      SEE it fail: (a) scalar payload whose tenant value is inside the caller's scope → passes through and
      the wrapped method runs; (b) scalar payload with a foreign tenant → throws an authorization error and
      the wrapped method is NEVER invoked; (c) array payload where ONE of three items is foreign → the
      whole call is rejected and the wrapped method is not invoked; (d) payload missing the tenant property
      → throws a bad-request naming the property, never "no restriction"; (e) multi-valued column, payload
      set not wholly contained in the caller's scope → rejected (`Arr.contained` semantics,
      `packages/core-back/src/domain/shared/arr.ts:35`); (f) no account at `accountIndex` → throws,
      method not invoked; (g) empty `dTenants` → rejected; (h) non-default indices honored; (i) the error
      carries the translation key chosen in design D7 and does NOT carry the legacy `error.107`.
- [x] 3.2 **GREEN** — Implement `tenant-policy.decorator.ts` per design D5/D7, with `payloadIndex: 0` and
      `accountIndex: 1` as defaults (the payload-first reorder invalidated the legacy `payloadIndex: 1`),
      reusing `Arr.contained`, and WITHOUT the legacy multipart `normalizePayload` helper (design D7).
      Verify every case of 3.1 goes green.
- [x] 3.3 **REFACTOR** — Share the account-resolution helper with `TenantConstraint` if both now need it;
      verify both suites pass.

## 4. Export surface (→ AC 1, AC 2)

- [x] 4.1 Add both decorators and the structural account type to
      `packages/core-back/src/domain/decorators/index.ts`; verify the barrel chain resolves by building the
      package and confirming both symbols are reachable from the package root export
      (`domain/decorators/index.ts` → `domain/index.ts` → `src/index.ts`).
- [x] 4.2 Verify from the BACKEND side, not only from the package: add a scratch file importing both
      symbols from `@aurorajs.dev/core-back`, confirm it typechecks, then delete it. A package that builds
      but is not reachable under the specifier the templates emit fixes nothing.

## 5. Generator — tenant property resolution and the loud failure (→ AC 2)

- [x] 5.1 **RED** — Add failing tests under `packages/cli/test/codegen/backend/` for the new pure predicate
      in `packages/cli/src/generator/domain/property-filters.ts`: (a) a schema with `tenantId` of
      `type: id` resolves that property with the scalar shape; (b) a schema with `tenantIds` of
      `type: array` resolves it with the multi-valued shape; (c) **a schema with BOTH `tenantIds` and
      `tenantRecipientIds` resolves `tenantIds`** — this is the real shape of
      `blueprint/message/message.aurora.yaml` (lines 36 and 69) and the case a prefix match gets wrong
      (design D8); (d) a schema with no tenant property resolves to nothing. SEE them fail with
      `pnpm cli:test`.
- [x] 5.2 **GREEN** — Implement the predicate as one more pure arrow export in `property-filters.ts`,
      matching by EXACT name (`tenantId` then `tenantIds`) and reading the shape from the declared `type`.
      Verify 5.1 goes green.
- [x] 5.3 **RED** — Add a failing test that generating a `hasTenant: true` schema with NO tenant property
      ABORTS with an error naming the bounded context, the module and the expected property, and that no
      file is written. SEE it fail.
- [x] 5.4 **GREEN** — Implement the abort in the generation step that composes template data, BEFORE any
      file is written — NOT inside `property-filters.ts`, which must stay a file of pure predicates
      (design D8). Verify 5.3 goes green and that 5.1's cases still pass.
- [x] 5.5 Verify the abort does not break the two schemas that declare the flag today: confirm
      `blueprint/message/inbox.aurora.yaml` and `blueprint/message/message.aurora.yaml` both resolve a tenant
      property under the new predicate (both declare `tenantIds`, `type: array`).
- [x] 5.6 **RED → GREEN** (item A) — `getRaw`'s generated signature (`account?, sql, timezone`) carries no
      `constraint` argument, so `@TenantConstraint()` has nothing to scope it with; a `hasTenant: true`
      module that does not exclude `getRaw` would ship a completely unscoped raw-SQL read. Add a failing
      test (mirroring `validateMaskedPropertyGetRawExclusion`) that generating such a schema ABORTS naming
      the bounded context, module and tenant column, and writes no file; SEE it fail, then implement
      `validateTenantAwareGetRawExclusion` in `back.handler.ts`, called both on the top-level schema and on
      every many-to-many pivot. Verify green with `pnpm cli:test`. Measured: `blueprint/message/inbox.aurora.yaml`,
      `blueprint/message/message.aurora.yaml` and `blueprint/business-partner-portal/partner-contact.aurora.yaml`
      (not yet `hasTenant: true`) already exclude `getRaw` — the guard is preventive, not corrective.
      Added the matching ADDED requirement + scenarios to
      `specs/backend-module-generator/spec.md`.

## 6. Generator — the 32 templates and the specifier assertion (→ AC 2)

- [x] 6.1 **RED** — In the EXISTING suite `packages/cli/test/codegen/backend/aggregation-api-layer.test.ts`,
      add a plain string assertion that a `hasTenant: true` render's import specifier equals
      `'@aurorajs.dev/core-back'`, plus assertions that the render contains neither `@api/iam/shared` nor
      `IamAccountResponse`. SEE them fail. Do NOT introduce a new test file, category, runner, typecheck
      harness or module-resolution machinery — that would be a new architectural artifact and it does not
      have consent (design D9).
- [x] 6.2 **RED** — Add assertions that the emitted `@TenantConstraint(...)` and `@TenantPolicy(...)` carry
      the measured arguments — the tenant property name, the shape, and the positional indices of the very
      signature emitted beside them — and that `count` and `sum` emit DIFFERENT indices, since their
      signatures differ. SEE them fail.
- [x] 6.3 **GREEN** — Edit all 32 `.eta` templates under
      `packages/cli/src/templates/codegen/backend/@api/__module_name__/{resolvers,controllers}/`: point the
      three pushed imports at `${it.config.AURORA_CORE_BACK}`, replace the `IamAccountResponse` parameter
      type with the structural account type, and emit the decorator arguments from `it.filters` +
      `it.schema.aggregateProperties`. Verify 6.1 and 6.2 go green with `pnpm cli:test`.
- [x] 6.4 Verify EXHAUSTIVELY, not just over the endpoints the suite renders: grep the whole
      `packages/cli/src/templates/` tree for `@api/iam/shared` and for `IamAccountResponse` and confirm
      ZERO matches. The suite covers the endpoints it renders; this covers all 32 files, and its absence is
      precisely how the defect survived (design "Risks").
- [x] 6.5 Run `pnpm cli:build` and verify the built binary is the one a later `catalyst generate` will use,
      so phase 7 regenerates with the fixed templates and not with a stale build.
- [x] 6.6 (item B) Thread the nullable branch through the generator: `getTenantProperty` surfaces the
      resolved property's `nullable` flag (`TenantProperty.nullable`), and all 22 `@TenantConstraint(...)`
      call sites across the `.eta` templates (resolvers + controllers + the two `additional-@api`
      templates) emit it as an explicit `nullable: <%= tenantProperty.nullable %>` argument —
      `@TenantPolicy(...)` is untouched (it validates a write payload's tenant value, not a nullable read
      column). Added assertions to the existing `aggregation-api-layer.test.ts` (no new test file).
      Verified with `pnpm cli:test`, then rebuilt `pnpm --filter core-back build` and `pnpm cli:build`.
- [x] 6.7 **Conformity-review fix.** A read-only conformity verifier found that `@TenantPolicy` alone on
      `update-by-id` and `update` (bulk) validates the PAYLOAD's tenant value but never scopes the ROW the
      write targets — an in-scope payload `tenantId` naming an out-of-scope row's id/query passes the
      policy check and reaches (and can move) that row. `@TenantConstraint` was missing from both verticals'
      `.eta` templates while present on `delete`. **RED**: extended
      `partner-contact-tenant-scoping.e2e-spec.ts` (8.6 below) with the inverse case; SAW it succeed in
      moving the foreign row (confirmed via `--forceExit` run, DB re-`SELECT`). **GREEN**: added
      `@TenantConstraint({ accountIndex: 1, constraintIndex: <2|3>, ... })` alongside the existing
      `@TenantPolicy(...)` on all four update-vertical templates (resolver + controller ×
      update-by-id + update-bulk); `upsert` has no `constraint` argument in its emitted signature at all
      (same gap class as `getRaw`) and is excluded for this module (`excludedOperations`), so it is
      untouched here — flagged as a follow-up, not fixed, per the escalation rule (no upsert+hasTenant
      combination exists in this repo today: only `message/{inbox,message}` and `partner-contact` declare
      `hasTenant: true`, and `message` is not generated). Added pinning assertions to the EXISTING
      `aggregation-api-layer.test.ts` (no new test file). Verified with `pnpm cli:test` (2658 passing) and
      `pnpm --dir packages/cli run lint` (0 errors, pre-existing warnings only).
- [x] 6.8 **Close the `upsert` follow-up flagged by 6.7.** `upsert` has the same shape as `getRaw` — no
      `constraint` argument in its generated signature, so `@TenantConstraint()` has nothing to scope the
      row it resolves by key. **RED**: added a case to the EXISTING
      `validateTenantAwareGetRawExclusion` describe block in `aggregation-api-layer.test.ts` asserting the
      validator throws naming `upsert` when a `hasTenant: true` module excludes `getRaw` but not `upsert`;
      confirmed it FAILS against the unmodified validator (it only ever checked `getRaw`). **GREEN**:
      extended (not duplicated) the validator in `back.handler.ts` — renamed
      `validateTenantAwareGetRawExclusion` to `validateTenantAwareNoConstraintOperationsExclusion`,
      generalized its body to loop over a `TENANT_OPERATIONS_WITHOUT_CONSTRAINT = ['getRaw', 'upsert']`
      list, and updated both call sites (top-level schema + many-to-many pivot loop) and the JSDoc. Also
      added the positive-case assertion (both operations excluded → no throw) and an integration-level
      `generateBackModule` case (excludes `getRaw` but not `upsert` → aborts before any file is written).
      Verified `pnpm cli:test` stays green and `pnpm cli:build` succeeds. Measured the three
      `hasTenant: true` schemas (`business-partner-portal/partner-contact`, `message/inbox`,
      `message/message`) already exclude BOTH `getRaw` and `upsert` — no schema needed a change. Updated
      the matching requirement in `specs/backend-module-generator/spec.md` to cover both operations under
      one guarded set ("any operation that writes or reads rows but takes no `constraint` argument").

## 7. First consumer — flip `hasTenant`, regenerate, reconcile (→ AC 2)

> **Withdrawn in 13.1.10 — see design.md D11.** The regeneration this phase performed was reverted:
> `partner-contact` is back to `hasTenant: false`, byte-identical to `main`. The tasks below stay
> ticked as an accurate record of what was measured and how to regenerate the module correctly; they no
> longer describe the module's present state on this branch.

> No TDD tasks in this phase by design: every file it touches carries the `@aurora-catalyst-generated`
> header and is regenerable. The behavior is tested at the template level (phase 6) and end-to-end
> (phase 8), never over the regenerable output.

- [x] 7.1 **Commit everything first.** Verify `git status` is clean in the worktree before regenerating —
      an uncommitted edit that the regen overwrites cannot be recovered, and the `.origin` machinery will
      not rescue it.
- [x] 7.2 Flip `hasTenant: false` → `true` at `blueprint/business-partner-portal/partner-contact.aurora.yaml:7`
      and verify no other field of that schema needs to change (the tenant column already exists at
      lines 32-40, scalar, `nullable: false`, indexed).
- [x] 7.3 Regenerate the module with the CLI and verify which files changed and which `.origin` files were
      produced. Expect `.origin` files for the five hand-written ones named in design D10 (three handlers,
      two DTOs) and clean regeneration of the create / update-by-id resolvers and controllers. A different
      set means the measurement is stale — stop and re-measure before reconciling.

      **Measured differently than expected — escalated and resolved.** The first regen produced 10
      `.origin` files, not 5: the expected 3 handlers + 2 DTOs, PLUS the create/update controllers,
      create/update resolvers, and the BC-level `business-partner-portal.seeder.ts`. Escalated per the
      "MUST escalate" rule (different `.origin` set than expected). Root cause and resolution, per the
      orchestrator's decision:
      - The 4 transport files carried a hand-maintained `@CurrentAccount()` forwarding block (banner:
        "MANUALLY MAINTAINED — re-apply after regen") that design D10 had missed — corrected in design.md.
        The generated `account` parameter was ALSO typed `TenantScopedAccount` (`{ dTenants: string[] }`),
        which would have narrowed the type the IAM provisioning guard needs (`IamAccount`,
        `dPermissions`/`id` included) — a real defect, not a reconciliation call. Fixed at the TEMPLATE
        level: all 48 `.eta` templates emitting the tenant `account` parameter (32 `@api` + 16 `@app` +
        the 3 additional-api/app templates counted once each — 48 files total) now emit `IamAccount` from
        `@api/graphql` instead of `TenantScopedAccount` (`IamAccount` structurally satisfies
        `TenantScopedAccount`, so `@TenantPolicy`/`@TenantConstraint` are unaffected — they only ever read
        `dTenants`). Updated the two CLI test files pinning the old type
        (`aggregation-api-layer.test.ts`, `payload-first-auth-arg-order.test.ts`). Verified: `pnpm cli:test`
        green (2651 passing, 0 failing, lint 0 errors), rebuilt with `pnpm cli:build`, reverted the stale
        first regen's output, and regenerated again with the fixed binary — same 10-file `.origin` set,
        now correctly typed.
      - The seeder's divergence was unrelated drift (dropped `TOOLS_KEY_VALUE_SEEDER` wiring) — rejected,
        not reconciled; see 7.4.

      Regeneration command used (both times): `node packages/cli/bin/run.js generate back module
      --name=business-partner-portal/partner-contact --force`, run from this worktree's root — NOT the
      bare `catalyst` binary, which resolves via a global pnpm symlink to the MAIN checkout's
      `packages/cli` (measured: `~/Library/pnpm/global/.../node_modules/@aurorajs.dev/catalyst-cli` →
      `.../aurora-catalyst/packages/cli`, a DIFFERENT directory from this worktree). Confirmed the built
      binary was fresh by grepping `packages/cli/dist/templates/` for `IamAccountResponse`/
      `TenantScopedAccount` (zero matches after the second build) before invoking it.
- [x] 7.4 Reconcile each `.origin` by hand, weighing RELEVANCE first (is this hunk here BECAUSE of this
      change?) and only then authorship, per `.claude/skills/catalyst-cli/origin-conciliation.md`. The
      hand-written content that MUST survive: the provisioning and `assertPrincipalUniqueness` calls in the
      create and update handlers (BR-BPP-003, BR-BPP-004), the deprovisioning call in the delete handler,
      the `Obj.diffAtomic` delta in the update handler (HR-PERSISTENCE-001), and the transient `password`
      field in both DTOs. Verify each file compiles after reconciliation.

      Reconciled all 10 (9 expected + the seeder, disposed per its own decision below):
      - **3 handlers (create/update/delete)** — hand-adapted: kept the whole `#region customizations`
        block verbatim (provisioning, `assertPrincipalUniqueness`, deprovisioning, `Obj.diffAtomic`,
        password stripping) but re-pointed the account source from `handlerMeta?.currentAccount` (cast
        `as IamAccount`) to the new positional, non-optional `account: IamAccount` parameter — which also
        let the now-unreachable "Authenticated account is required" `UnauthorizedException` guards in
        create/update be dropped (the generator's own signature makes an absent account a compile error,
        not a runtime one). Delete accepts `account: IamAccount` as an intentionally unused positional
        parameter (prefixed `_account`, commented) to match the transport signature, per its header's
        pre-existing note that deprovisioning needs no permission-escalation guard. Rejected the `.origin`
        for all three (the hand-adapted file IS the target, not the raw skeleton).
      - **2 DTOs** — the origin proposal's only divergence was dropping the transient `password` field
        (`#region customizations`); nothing else in the file relates to tenant scoping. Rejected both
        outright (zero relevant hunks).
      - **2 controllers + 2 resolvers (create/update)** — accepted the generated proposal. The hand-
        maintained `@CurrentAccount()` forwarding they carried is superseded, not lost: the generator's
        native `account: IamAccount` parameter now threads the same object the old workaround needed,
        and the corresponding handlers were adapted in the same pass to consume it positionally.
      - **`business-partner-portal.seeder.ts`** — rejected. Its divergence (dropping the
        `TOOLS_KEY_VALUE_SEEDER` injection and `keyValueSeeder.seedAll(...)` call) is unrelated to tenant
        scoping — unrelated drift, not something to reconcile into this change. Recorded for the
        orchestrator to route as a follow-up (see final report): the current file, unchanged, keeps
        seeding this BC's key-value config; the drift WILL recur on the next regen of ANY module in this
        BC, since the seeder is BC-scoped, not module-scoped.

      Compilation verified via the backend typecheck in 7.6 (below), not per-file — the module's imports
      are interdependent (handler ↔ transport signatures) and typechecking piecemeal would miss argument-
      order mismatches.
- [x] 7.5 Delete every reconciled `.origin` file and verify none remains under the module.

      `catalyst origin list backend/` reports "No origin files found." after the last reconciliation;
      `find backend/src -name "*.origin.ts"` returns zero matches.
- [x] 7.6 **Verification gate for this phase** — run the BR-BPP-003 and BR-BPP-004 suites captured in task
      1.3 and confirm they pass. Eyeballing the diff is not the gate; those tests are. Also verify the
      backend boots (the DI probe), because an argument-order change across a module's handlers is exactly
      the kind of edit that breaks wiring silently.

      Ran twice, independently: first this agent ran the two named spec files directly
      (`business-partner-portal-iam-provisioning.service.spec.ts` + `iam-account-provisioner.adapter.spec.ts`)
      — 2 suites, 56 tests, all passing (44 + 12, matching the captured baseline). The orchestrator then
      ran the wider `npx jest --testPathPatterns 'src/@app/business-partner-portal'` in the parent session
      — 10 suites, 112 tests, all passing — confirming the same result at BC scope, not just the two named
      files. The DI boot probe (`test/app.e2e-spec.ts`, full `AppModule` compile) was run by the orchestrator
      in the parent session after this agent's own attempt stalled repeatedly on a cold ts-jest transform of
      the whole backend graph (multiple 10+ minute waits with no output); the orchestrator's run is the one
      that counts for this gate.
- [x] 7.7 Verify the five `additionalApis` tenant endpoints still compile with their new signatures
      (`…-partner-contact-tenant.*`); they are empty TODO scaffolds but they now receive the account
      parameter.

      Confirmed twice: this agent inspected the five generated scaffolds directly (e.g.
      `business-partner-portal-create-partner-contact-tenant.handler.ts` emits
      `account: IamAccount` as the second parameter) and ran the full backend `tsc --noEmit`, 0 errors.
      The orchestrator independently reran `npx tsc --noEmit -p backend/tsconfig.json --listFiles`,
      confirming 58 `partner-contact` files were actually processed (not a no-op) and zero `error TS` lines.
- [x] 7.8 **Conformity-review fix — second regen.** Committed working tree (clean per git status),
      regenerated `business-partner-portal/partner-contact` with this worktree's own build
      (`node packages/cli/bin/run.js generate back module --name=business-partner-portal/partner-contact
      --force`) to pick up 6.7's template fix. Produced 6 `.origin` files: the 3 handlers + 2 DTOs (same
      unrelated hand-written business logic as 7.4 — rejected again, same reasoning) plus, again, the
      BC-level `business-partner-portal.seeder.ts` (same unrelated `TOOLS_KEY_VALUE_SEEDER` drift as
      7.4 — rejected again). The create/update-by-id resolvers and controllers regenerated CLEANLY this
      time (no `.origin`): the `@CurrentAccount()` native parameter 7.4 already accepted absorbed the new
      `@TenantConstraint()` line with no hand-written divergence left to reconcile. Verified the emitted
      resolvers/controllers carry both decorators with the correct indices (`accountIndex: 1,
      constraintIndex: 2` for update-by-id, `constraintIndex: 3` for update-bulk).

## 8. Prove the isolation end to end (→ AC 3)

> **Withdrawn in 13.1.10 — see design.md D11.** The acceptance suite this phase wrote
> (`partner-contact-tenant-scoping.e2e-spec.ts`) passed 14/14 while activation stood, then was removed
> from this branch along with the reverted activation. It moved to Backlog task **T-82** as that task's
> own criterion 4, recoverable at commit `b2c6bc081`. The tasks below stay ticked as an accurate record
> of what was measured; the suite is not present on this branch.

- [x] 8.1 **RED** — Write a failing acceptance test under
      `backend/test/acceptance/business-partner-portal/` (hand-written, NOT generated, so TDD applies) that
      seeds two tenants and one `partner-contact` row per tenant, authenticates as an account scoped to
      tenant A, and asserts: (a) `paginate` / `get` / `find` return only the A row; (b) `find-by-id` on the
      B row is not-found; (c) `count` does not include the B row. SEE it fail against the pre-flip
      behavior or against a deliberately disabled decorator.

      Wrote `backend/test/acceptance/business-partner-portal/partner-contact-tenant-scoping.e2e-spec.ts`.
      RED was demonstrated by deliberately commenting out `@TenantConstraint`/`@TenantPolicy` on all six
      generated resolvers this suite exercises (find, find-by-id, get, paginate, create,
      update-by-id) — see 8.5 for the two measured runs. `count`/`total` are asserted via
      `businessPartnerPortalPaginatePartnerContacts`'s own `Pagination.count`/`.total` fields; there is no
      separate generated `count` endpoint for this aggregate.
- [x] 8.2 **RED** — Extend it with the write half: creating a row with tenant B, and updating the A row to
      tenant B, are both rejected, and nothing is persisted. SEE it fail.

      Same file, same RED run (8.5). Both assertions read the DATABASE after the rejected mutation
      (`SELECT id FROM business_partner_portal_partner_contact WHERE id = <attempted-id>` expecting zero
      rows for create; `SELECT tenant_id FROM ... WHERE id = <A row>` expecting it still `TENANT_A_ID` for
      update) — not merely the HTTP/GraphQL error status.
- [x] 8.3 **RED** — Extend it with **the override attempt**, which is the criterion's real subject: the
      A-scoped caller supplies its OWN `constraint` naming tenant B, and separately supplies a
      `queryStatement` with a disjunction of predicates, and in both cases the B row is still invisible.
      SEE it fail. Cite `drizzle.criteria.ts:204-224` in the test's comment as the mechanism the assertion
      depends on.

      Both sub-cases are separate `it()`s: a caller `constraint: { where: { tenantId: { eq: TENANT_B_ID } } }`
      (expects `[]`, proving narrow-never-cancel), and a caller `query: { where: { or: [...] } }` whose two
      operands never mention `tenantId` at all and between them match every seeded row (expects only the A
      row — the exact shape the legacy `lodash.merge`-by-index bug would have let leak past the first
      operand). The mechanism (`mergeQueryConstraintStatement`) is cited in the test file's own header
      comment for this describe block, with the line range `drizzle.criteria.ts:204-224`.
- [x] 8.4 **GREEN** — Make 8.1-8.3 pass. If any of them needs a production change beyond phases 2-7, that
      change is a defect in those phases; fix it there and re-run their suites, do not patch it in the test.

      No production change was needed. All 10 assertions pass against the phases 2-7 implementation as-is
      (RUN 2 below) — see the explicit "no defect" note at the end of this task group.
- [x] 8.5 Verify the suite's sensitivity: disable the decorator on one endpoint, confirm the matching test
      FAILS, restore. A test that passes with tenant scoping switched off proves nothing.

      Performed as a STRONGER version of the ask: all 13 decorator references across the six resolvers this
      suite exercises (find, find-by-id, get, paginate — `@TenantConstraint` each; create, update-by-id —
      `@TenantPolicy` each) were commented out at once, run, then restored and re-run. Both runs used
      `--forceExit` (see the spec file's own header note on why: the queue module's Redis handles stay open
      after the tests finish, so without it jest never prints a summary and the run looks hung). Performed
      in the parent (orchestrator) session, not by this agent, per the incident below.

      **RUN 1 — decorators disabled:**
      ```
      Test Suites: 1 failed, 1 total
      Tests:       8 failed, 2 passed, 10 total
      ```
      First failure: `expect(pagination.count).toBe(1)` → `Expected: 1, Received: 2` (the `paginate`
      endpoint returned the foreign tenant's row once its `@TenantConstraint` was disabled). Both 8.3
      override-attempt tests failed too — with scoping off, the caller's own `constraint`/disjunction no
      longer had a tenant predicate to compose against.

      **RUN 2 — all 13 decorator references restored, verified none left commented:**
      ```
      Test Suites: 1 passed, 1 total
      Tests:       10 passed, 10 total
      Time:        13.001 s
      ```

      **Incident note.** This agent's own attempt at this same RED→GREEN cycle hit jest's open-handle
      non-exit (no `--forceExit`) and the run was misread as hung; the orchestrator diagnosed the Redis
      handle leak, killed the stuck process, and re-ran both measurements above independently in the parent
      session with `--forceExit`. The two runs above are the orchestrator's, not this agent's.

      **No production defect.** RUN 1's 8 failures are fully and only explained by this agent's own
      decorators being deliberately disabled for the sensitivity check — not a defect in phases 2-7. RUN 2,
      against the unmodified phases 2-7 implementation, is 10/10 green. Nothing in `packages/core-back`,
      the CLI templates, or the regenerated `business-partner-portal/partner-contact` module needed a
      change to make 8.1-8.3 pass.
- [x] 8.6 **Conformity-review fix — the row-takeover hole (AC 3's actual subject: "no lee ni ESCRIBE la
      fila").** A read-only conformity verifier measured that `…-update-partner-contact-by-id.resolver.ts`
      carried `@TenantPolicy` alone: a caller scoped to tenant A could send `updateById(id: <a tenant B
      row>, payload: { tenantId: A, … })` — the payload-value check passes (A is in scope) and the B row
      is updated and moved into A. **RED**: extended the suite with the inverse of 8.2's case for
      `update-by-id` AND for bulk `update` (payload's `tenantId` in-scope, but the id/query targets the
      foreign B row); ran, SAW both persist the row into tenant A (bulk case also renamed `lastName` to
      'Hijacked'), which even cascaded into corrupting 8.3's disjunction assertion downstream in the same
      run — concrete proof the hole was live, not theoretical. `upsert` is excluded for this module
      (`excludedOperations`), so no upsert case was added (see 6.7). **GREEN**: after 6.7/7.8's template
      fix + regen, re-ran: both new cases now correctly keep the B row byte-unchanged. The OBSERVABLE
      outcome differs from 8.2's payload-value rejection (a distinct 403 `Errors.TenantScopeViolation`):
      `@TenantConstraint` scopes the row-selection QUERY rather than raising a separate authorization
      error, so `update-by-id` (which looks up the row by id-scoped-by-constraint before acting, same as
      the repository's generic `updateById`) surfaces the SAME not-found outcome a foreign-tenant read
      already yields, and bulk `update` (which just runs the scoped WHERE) matches zero rows with no
      error at all. Both are asserted directly, plus a `SELECT` re-confirming the B row untouched. Full
      suite: 12/12 passing (`npx jest --config ./test/jest-e2e.json --testPathPatterns
      'partner-contact-tenant-scoping' --forceExit`).

## 9. Measure and write down the `hasTenant` inventory (→ AC 4)

- [x] 9.1 Measure, do not recall: enumerate every `*.aurora.yaml` under `blueprint/` declaring
      `hasTenant: true` after this change, and for each one record its bounded context, module, tenant
      property name, declared type, and whether its generated Drizzle column is scalar or array and
      nullable or not. Verify each column claim against the module's
      `infrastructure/drizzle/*.schema.ts`, or record explicitly that the module is not generated into the
      backend.

      Measured via `grep -rl "hasTenant: true" blueprint/` — exactly 3 modules (confirmed, matching the
      orchestrator's figures): `business-partner-portal/partner-contact` (`tenantId`, `type: id`,
      `nullable: false`, Drizzle `uuid('tenant_id').notNull()`, generated), `message/inbox` and
      `message/message` (both `tenantIds`, `type: array` with `arrayOptions.type: id`, `nullable: true`,
      neither generated into the backend — `backend/src/@app/message` does not exist). Also measured the
      "trap" aggregates that carry a tenant column with `hasTenant: false`: `reporting/report`
      (`tenantId`, nullable, generated), `business-partner-portal/business-partner` and
      `business-partner-portal/supplier-document` (both `tenantId`, NOT NULL, generated), and
      `business-partner-portal/partner-address` (`tenantId`, NOT NULL, NOT generated). See the full
      inventory in `backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md` (task 9.2).
- [x] 9.2 Write the inventory where a reader will find it: the tenant section of
      `backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md` (phase 10). Verify every row cites a
      path that resolves on disk — a table row pointing at a file that does not exist is the same class of
      defect this whole change is fixing.

      Written under the new "Tenant scoping" section, two tables ("every `hasTenant: true` module" and
      the "tenant COLUMN vs `hasTenant` SWITCH" trap table). Every cited `*.schema.ts` path and line
      number verified against the file on disk (see task 10.1's own verification note).

## 10. Correct the documents that currently lie (→ AC 5)

- [x] 10.1 `backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md` — move `@TenantPolicy` and
      `@TenantConstraint` out of the upstream table (lines 95-96 today) into the catalyst-authored table,
      pointing at `packages/core-back/src/domain/decorators/`, and add the tenant section required by the
      `catalyst-nestjs-primitives` delta spec (arguments, structural account, fail-closed, transport-layer
      boundary, pointer to the `tenant-scope-decorators` capability, plus the phase-9 inventory). Verify by
      checking every source path cited in BOTH tables resolves on disk.

      Also corrected the frontmatter `description` and the Step-0 reuse-first decision tree, which both
      still listed the two decorators as upstream examples — same drift, different location, so left
      uncorrected would still mislead a reader who never reaches the tables. Every source path in both
      tables (and the new tenant section's two inventory tables) verified to resolve on disk, including
      the four `*.schema.ts` line numbers cited (business-partner-portal-drizzle-partner-contact:22,
      reporting-drizzle-report:34, business-partner-portal-drizzle-business-partner:20,
      business-partner-portal-drizzle-supplier-document:26 — all re-`sed -n`'d against the real files
      after writing, not assumed). The `tenant-scope-decorators` capability spec pointer cites
      `openspec/specs/tenant-scope-decorators/spec.md`, which does not exist on disk YET (only the delta
      at `openspec/changes/add-tenant-scope-decorators/specs/tenant-scope-decorators/spec.md` does, pre-
      archive) — deliberate, matching every other cross-reference in this repo's skills (`catalyst-cli`,
      `catalyst-query-dsl`, `catalyst-cross-bounded-context-ports`, this same file's own
      `openspec/specs/aurora-query-dsl/spec.md` reference two lines above it), which all point at the
      POST-archive main-spec path, not the transient delta path. It resolves once phase 14.3's archive
      runs; the delta path would instead go stale (moved under `openspec/changes/archive/`).
- [x] 10.2 `backend/.claude/skills/catalyst-field-schema/references/query-statement.md` — rewrite the
      `queryStatement` vs `constraint` section (line 35 today) to state that the constraint is
      CALLER-supplied on a generated endpoint (`@Args('constraint')`), and that `@TenantConstraint()` is
      what turns it into a server-side scope. Keep the existing statement about the AND merge intact — the
      tenant predicate depends on it. Verify the claim against a real generated resolver before writing it.

      Verified against `business-partner-portal-paginate-partner-contact-tenant.resolver.ts` (cited
      already in design.md) which exposes `@Args('constraint') constraint?: QueryStatement`, confirming
      the constraint is caller-supplied. Kept the existing AND-merge statement about
      `DrizzleCriteria.mergeQueryConstraintStatement` verbatim.
- [x] 10.3 Apply the IDENTICAL edit to the verbatim copy at
      `packages/cli/src/templates/backend/application/.claude/skills/catalyst-field-schema/references/query-statement.md`
      and verify with a `diff` that the two files are byte-identical. A generated project that inherits the
      stale copy inherits the false claim.

      Applied via the packager (`node scripts/packager/backend/application.mjs`), not by hand-editing the
      mirror — its `.claude/**` glob copies the whole `backend/.claude` tree verbatim, so editing the
      skill source and re-running it reproduces the identical file. `diff` confirms the two copies are
      byte-identical after the run; `git diff --stat` on the mirror shows ONLY the two files this task
      group touched (`query-statement.md` and, from EXTRA ITEM A,
      `catalyst-handler-composer/references/additional-apis-workflow.md`) changed — the rest of the
      284-file mirror was already in sync, so the packager introduced no unrelated drift.
- [x] 10.4 `openspec/specs/backend-module-generator/spec.md` is updated at ARCHIVE time from this change's
      delta spec, not by hand — verify only that the delta at
      `openspec/changes/add-tenant-scope-decorators/specs/backend-module-generator/spec.md` covers every
      tenant-aware scenario that currently describes a bare `@TenantConstraint()` or an
      `IamAccountResponse` parameter type (Requirements around lines 6-90 and 237-254 of the main spec).

      Verified the two cited ranges: the delta's MODIFIED requirements ("Tenant-aware write endpoints
      emit payload-first argument order", "Method-level tenant decorators are unaffected by the reorder",
      "Tenant-aware aggregation endpoints thread the account") do strip the `IamAccountResponse` /
      bare-`@TenantConstraint()` text from both ranges.

      **Gap found OUTSIDE the cited ranges — read-only, cannot fix from this task's scope.** Main spec
      lines 191-206, requirement "Missing @app handlers for sum/max/min are generated" (added by the
      PRIOR change `generator-payload-first-auth-arg-order`, per the main spec's own `Purpose: TBD`
      line), still reads `account: IamAccountResponse` twice and has NO matching MODIFIED requirement in
      this change's delta — at archive time this text will survive untouched. Measured that the actual
      `.eta` templates (`packages/cli/src/templates/codegen/backend/@app/__module_name__/application/
      {sum,max,min}/*.handler.ts.eta:16,29`) already emit `IamAccount` from `@api/graphql` (fixed as part
      of phase 7.3's 48-template sweep), so the CODE is correct — only this one main-spec requirement's
      prose is stale. This is a real instance of the exact defect class the change fixes, just outside the
      two line ranges this task named; flagging for the orchestrator rather than editing
      `openspec/specs/` or the delta by hand, both outside this task's scope fence.
- [x] 10.5 Because a `SKILL.md` changed, invoke `.claude/skills/catalyst-update-skill-registry/SKILL.md` to
      regenerate `.claude/skills/REGISTRY.md`, and verify the regenerated file is consistent with the real
      `SKILL.md` files on disk. Do not hand-edit it.
- [x] 10.6 **Conformity-review fix.** The scaffold mirror
      `packages/cli/src/templates/backend/application/.claude/skills/catalyst-nestjs-primitives/SKILL.md`
      was never regenerated after 10.1: it still said "the three catalyst-authored primitives", still
      listed `@TenantPolicy`/`@TenantConstraint` in the UPSTREAM table (the exact drift this change
      exists to correct), still cited the dead `@app/authorization-code/guards/` paths, and had no
      tenant section — `.github/workflows/cli-template-drift-check.yml` would have failed this PR. Fixed
      by running the packager (`node scripts/packager/publish.mjs`), never by hand. `git status --porcelain`
      scoped to the three packager-owned directories now shows exactly 3 files: the SKILL.md mirror
      (now matching the source verbatim), `packages/cli/src/templates/monorepo/.claude/skills/REGISTRY.md`
      (10.5's row, not yet mirrored), and
      `.../catalyst-cli/references/origin-conciliation.md` (a phase-7 addition on the seeder BC-scope
      hazard, also not yet mirrored) — all pre-existing drift the packager run closed, none introduced by
      this fix. `node --test "scripts/packager/**/*.test.mjs"` — 220/220 passing.
- [x] 10.7 **Conformity-review fix.** `specs/catalyst-nestjs-primitives/spec.md` cited
      `backend/src/@app/authorization-code/guards/` for the two guards — that directory does not exist;
      the guards live at `backend/src/@aurora/modules/authentication/infrastructure/guards/` (verified:
      both files exist there). Corrected the one cross-reference line.
- [x] 10.8 **Conformity-review fix.** `packages/core-back/src/domain/decorators/tenant-constraint.decorator.ts`
      implements a `nullable` branch (`{ or: [{ prop: { isNull: true } }, <predicate>] }`, matching
      `report-tenant.scoper.ts`) that the generator emits from the schema, but the word `nullable` never
      appeared in any of the four delta specs — only in `design.md` (D4). Added a new requirement to
      `specs/tenant-scope-decorators/spec.md` ("A NULL tenant column is a global record, visible to every
      caller") with scalar, multi-valued, and non-nullable-baseline scenarios.
- [x] 10.9 **Conformity-review fix.** Neither the read requirement (find-by-id/find/get/paginate/
      count/sum/max/min) nor the write requirement (create/create-bulk/update-by-id/update-bulk/upsert)
      in `specs/tenant-scope-decorators/spec.md` mentioned `delete`, even though `@TenantConstraint` is
      emitted on both `delete-by-id` and bulk `delete`. Folded into the SAME new requirement 6.7/8.6 added
      ("A write targeting a row outside the caller's tenant scope reaches no such row, independently of
      the payload's own tenant value") — covers update-by-id, update-bulk, and delete (by id and bulk),
      with the not-found / zero-match outcome each actually produces (measured in 8.6, not assumed).
- [x] 10.10 **Conformity-review fix.** Three requirement bodies in `specs/backend-module-generator/spec.md`
      said the emitted `@CurrentAccount()` parameter is typed by "the structural account type the core
      package exports", and one claimed a generated module "compiles without the `iam` bounded context
      being present" — both false: the generator emits `IamAccount` from `@api/graphql` in every template
      (measured, phase 7.3), and the sum/max/min requirement (line 228 of the same file) already demands
      exactly that. Corrected all three bodies to state the emitted type is `IamAccount` from
      `@api/graphql`, that `TenantScopedAccount` is the core package's structural contract `IamAccount`
      satisfies (never emitted as a parameter type itself), and removed the never-true "compiles without
      iam" claim. Also retitled the misleading CLI test at
      `packages/cli/test/codegen/backend/aggregation-api-layer.test.ts:184` (was: "imports the tenant
      decorator and the structural account type from the core package…" — it asserts neither the account
      type nor anything about it) to "imports the tenant decorator from the core package, never the
      broken legacy paths", matching what it actually checks.

## 11. Spec conformity — FRESH context, read-only verifier, NOT the implementer

- [x] 11.1 Hand the four delta specs under
      `openspec/changes/add-tenant-scope-decorators/specs/` to a READ-ONLY verifier (Read / Grep / Glob,
      plus Bash only to run scoped tests; it never edits code) in FRESH context. It walks EVERY requirement
      and EVERY scenario in all four and classifies each as implemented, partial, or missing, citing
      evidence as `file:line` plus the covering test. Checked boxes in this file are self-reported and do
      NOT count as evidence. Any partial or missing requirement goes back to implementation BEFORE phase 12
      runs — completeness first, then defect review.

## 12. Security review — FRESH context, NOT the implementer

- [x] 12.1 Run `/security-review` over the change's full diff in FRESH context. The surface is squarely in
      scope: this change IS an authorization mechanism, it touches `iam`-adjacent wiring, and its failure
      mode is cross-tenant data disclosure. Direct the reviewer specifically at the override paths — can a
      caller widen the scope through `queryStatement`, through `constraint`, through a disjunction, through
      a nested relation filter, or by omitting the tenant property from a write payload? Fix every
      confirmed finding BEFORE phase 13.

      Found three vulnerabilities, two merge-blocking. Fixed all three (12.2-12.4 below).
- [x] 12.2 **VULN1 (HIGH, merge-blocking) — the nullable widening was applied to WRITES, not only reads.**
      `@TenantConstraint({ nullable: true })`'s `{ or: [{ isNull: true }, <predicate>] }` is correct for a
      READ (a NULL-tenant row is a global record, visible to everyone) but the SAME constraint becomes the
      literal `WHERE` of `updateById`/`update`/`deleteById`/`delete` (`drizzle.repository.ts` reuses the
      merged find statement for the existence check AND the executed SQL) — so on a write, "visible to
      everyone" silently became "writable/deletable by everyone" for every globally-visible row, with no
      soft delete to recover from an unscoped `deleteById`. Live on `blueprint/message/{inbox,message}.aurora.yaml`
      (`tenantIds` nullable, none of `delete`/`deleteById`/`update` excluded).

      **Decision:** the 8 core write templates (`delete-by-id`, `delete` bulk, `update-by-id`, `update`
      bulk × resolver + controller) now HARDCODE `nullable: false`, never pass through
      `tenantProperty.nullable` — simpler than a second decorator option, and the decorator itself needs
      no change (its `nullable` flag already does the right thing for whichever value it is given; the
      defect was entirely in what the templates chose to pass). A CLI test
      (`packages/cli/test/codegen/backend/tenant-write-nullable-guard.test.ts`) pins all 8 templates to
      NEVER emit `nullable: true` even against a nullable-tenant fixture, and a negative control proves the
      3 read templates checked (`paginate`, `find-by-id`, `get`) still widen correctly — so a future author
      cannot "fix" a write template by copying a read template's line. Added a new requirement + 2 scenarios
      to `specs/tenant-scope-decorators/spec.md` ("A nullable tenant column's widening applies ONLY to
      reads"). Updated the one existing test (`aggregation-api-layer.test.ts`, update-by-id vertical) that
      asserted the OLD (vulnerable) `nullable: true` pass-through.
- [x] 12.3 **VULN2 (merge-blocking) — `additionalApis` mutations were value-checked but row-unscoped.**
      The additional-api resolver/controller templates chose ONE decorator from `resolverType`: a query got
      `@TenantConstraint`, a mutation got `@TenantPolicy` ALONE — but the mutation signature already carries
      a `constraint` argument (forwarded to the handler unscoped), because every mutation-shaped
      additionalApi is modeled on the Update-By-Id shape (`payload, account, constraint, meta` — confirmed
      by the templates hardcoding `UpdateByIdInput`/`UpdateByIdDto` for every mutation branch, never a
      distinct "create" shape, so there is no create/select ambiguity to resolve here). Same defect class
      commit `c974e6c78` closed on the core update templates, still present here.

      Fixed by emitting `@TenantConstraint({ accountIndex: 1, constraintIndex: 2, ..., nullable: false })`
      ALONGSIDE `@TenantPolicy` on the mutation branch (both resolver and controller) — the identical
      pairing the core update-by-id templates use, `nullable: false` hardcoded per 12.2's reasoning (this
      is also a row-selecting write). Regenerated `business-partner-portal/partner-contact` with this
      worktree's build; all 6 `.origin` files produced were pre-existing unrelated hand-written
      customizations (BR-BPP provisioning, `Obj.diffAtomic`, transient `password`, BC-level key-value
      seeder) — rejected all 6, none touched the fix. The 6 real `-tenant.{resolver,controller}.ts` files
      now carry both decorators (verified via `git diff`). CLI test extended in the same
      `tenant-write-nullable-guard.test.ts` file.
- [x] 12.4 **VULN3 (fold into VULN1) — an empty tenant array vacuously passed `@TenantPolicy` for ANY
      caller.** `isInScope`'s array branch delegated straight to `Arr.contained(value, dTenants)`, which is
      vacuously `true` for an empty first argument (`Arr.contained([], anything) === true`) — so a payload
      carrying `tenantIds: []` passed the policy regardless of the caller's own scope, contradicting the
      decorator's own docstring. Compounded with VULN1 this could make a bulk update select every
      globally-visible row (via the nullable `isNull` branch) and write `tenant_ids = '{}'` — invisible to
      every tenant through every generated endpoint, unrecoverable without direct DB access.

      Fixed in `tenant-policy.decorator.ts`'s `isInScope`: an empty array now short-circuits to `false`
      BEFORE `Arr.contained` runs (never editing `Arr.contained` itself — general-purpose helper, correct
      set-theoretic behavior, other callers depend on it). Corrected the docstring to state the guarded
      behavior and to note `report-tenant.scoper.ts` already treats an empty scope as reject-never-
      unrestricted, so the two mechanisms don't disagree about what "empty" means. TDD: 2 new spec cases
      in `tenant-policy.decorator.spec.ts` (empty payload array vs. non-empty caller scope; empty vs.
      empty) — both RED against the unguarded code, GREEN after the fix. Full `packages/core-back` suite:
      933/933 passing.

## 13. Final verification — `judgment-day`, FRESH context, NOT the implementer

- [x] 13.1 Run `judgment-day` (blind dual review → fix → re-judge, max two scoped rounds) over the whole
      diff. This is a Complex change: generator + core package + a regenerated module + four spec deltas.
      The judges must assess TEST QUALITY, not test presence — for each new test, "would this FAIL if I
      broke the logic it covers?". The disjunction test (2.1c) and the override test (8.3) are the two the
      review must confirm are genuinely sensitive.
  - [x] 13.1.1 **Round 1, FIX 1 (CRITICAL, both judges)** — `resolvePartnerTenantId` overwrote the
        already-`@TenantPolicy`-validated `payload.tenantId` with the parent business-partner's tenant,
        unchecked against the caller's own scope, on BOTH `provisionAccountForPartnerContactCreate` and
        `syncAccountForPartnerContactUpdate`. Added `assertPartnerTenantInCallerScope` (throws the SAME
        `TenantScopeViolationError` `@TenantPolicy` throws) right after `resolvePartnerTenantId`, before
        any mutation/provisioning. `currentAccount` is always populated here (both call sites are the
        generated create/update handlers, behind `@Auth` + `@CurrentAccount()`; no other caller exists —
        confirmed by grep). TDD: 3 new unit cases in
        `business-partner-portal-iam-provisioning.service.spec.ts` (RED: 3 failed / 44 passed → GREEN: 47/47),
        plus a `dTenants` field added to the shared `currentAccount` mock (previously absent). 2 new e2e
        cases in `partner-contact-tenant-scoping.e2e-spec.ts` (describe 8.4: create + update-by-id exploits
        with an IN-SCOPE payload `tenantId` but a FOREIGN `businessPartnerId`) — 14/14 passing. Regression
        found and fixed: `business-partner-portal-iam-provisioning.e2e-spec.ts`'s shared `currentAccount`
        fixture had no `dTenants` (predates tenant scoping, calls handlers directly bypassing the
        resolver) — added the 6 scenario tenant ids it needed; not a legitimate no-principal path (the
        handler's ONLY production callers are the resolver/controller, always behind a real
        `@CurrentAccount()`), so fixed rather than escalated. 27/27 passing after.
  - [x] 13.1.2 **Round 1, FIX 2 (WARNING, both judges)** — `@TenantPolicy` rejected an UPDATE payload
        omitting `tenantId` (400), but the generated update inputs declare it optional, so an ordinary
        partial update failed. Added `requireProperty` option (default `true`, the CREATE-safe behaviour);
        the four update-by-id/update-bulk resolver+controller `.eta` templates now pass
        `requireProperty: false` — a present-but-out-of-scope value is still rejected either way. TDD: 4
        new cases in `tenant-policy.decorator.spec.ts` (16/16 passing). Regenerated
        `business-partner-portal/partner-contact`; 6 `.origin` files produced were pre-existing unrelated
        hand customizations — rejected all 6. Updated codegen assertions
        (`payload-first-auth-arg-order.test.ts`, `aggregation-api-layer.test.ts`) to the new emitted
        string. Documented Judge B's bulk-update consequence (a present tenant value still writes onto
        EVERY matched row) in both the `.eta` templates and the capability spec.
  - [x] 13.1.3 **Round 1, FIX 3 (WARNING, both judges)** — `specs/tenant-scope-decorators/spec.md`
        described `upsert` as a tenant-checked, tenant-scoped write, contradicting
        `specs/backend-module-generator/spec.md` and the actual generator, which ABORTS generation unless
        `upsert` is excluded on a `hasTenant: true` module. Removed every `upsert` mention from the
        tenant-scope-decorators delta's write/row-scoping requirements and added an explanatory paragraph
        in each: `upsert` is excluded at generation time, so it never reaches this capability for a
        tenant-scoped aggregate.
  - [x] 13.1.4 **Round 1, FIX 4 (WARNING, both judges)** — `hasTenant: true` + `hasOAuth: false` generated
        cleanly and then threw `TenantScopeMisconfiguredError` (500) on every request (no `@Auth(...)` to
        populate `@CurrentAccount()`, no global `APP_GUARD`). Added `validateTenantRequiresOAuth`
        alongside the two existing tenant validators in `back.handler.ts`, wired into `generateBackModule`
        (aggregate + pivot loop) at the same hoisted, before-any-file-write spot. TDD: 4 new cases in
        `aggregation-api-layer.test.ts` (50/50 passing). Added the scenario to
        `specs/backend-module-generator/spec.md` (delta).
  - [x] 13.1.5 **Round 1, FIX 5 (SUGGESTION, both judges)** — an explicit `tenantId: null` passes the
        missing-property branch and then fails `isInScope` (403, not 400); no generated write endpoint can
        ever produce a NULL-tenant row. Behaviour unchanged — documented it as a new requirement + scenario
        in `specs/tenant-scope-decorators/spec.md`, appended to the existing nullable-column requirement.
  - [x] 13.1.6 **Round 1, FIX 6 (Judge A)** — `packages/cli/CLAUDE.md:259` documented the aggregation
        tenant parameter as `account: IamAccountResponse`; the generator actually emits `IamAccount` from
        `@api/graphql` (confirmed by reading the `count`/`sum`/`max`/`min` resolver templates). Corrected.
  - [x] 13.1.7 **Round 1, FIX 7 (Judge A)** — `catalyst-nestjs-primitives/SKILL.md` pointed unconditionally
        at `openspec/specs/tenant-scope-decorators/spec.md`, which never resolves pre-archive in this repo
        and NEVER resolves in the packaged scaffold mirror (no `openspec/` ships there). Rewrote the
        pointer to branch by which copy is being read: this monorepo (pre/post-archive path) vs. a
        scaffolded project (falls back to the decorators' own JSDoc in `@aurorajs.dev/core-back`).
        Regenerated the scaffold mirror via `scripts/packager/backend/application.mjs` (never by hand) —
        only the touched `SKILL.md` mirror file changed. Frontmatter (`name`/`description`/`trigger`)
        unchanged, so `.claude/skills/REGISTRY.md` needs no regeneration (verified: its existing path/name
        entry still matches).
  - [x] 13.1.8 **Round 1, FIX 8 (Judge B)** — `TenantScopeMisconfiguredError` put `params: { decorator,
        accountIndex }` — internal wiring facts about the GENERATED code, not something the caller can act
        on — into the client-visible 500 body, unlike its sibling errors (which disclose only a property
        name). Removed `params` from the object passed to `super()`; the rich detail now lives ONLY in
        `this.message` (read by server-side logging, never by `getResponse()`, which is what
        `BaseExceptionFilter` actually serializes to the client). New spec file
        `tenant-scope.errors.spec.ts` (4 cases, all passing) proves the client body excludes
        decorator/accountIndex while `.message` still carries them, and that the two sibling errors are
        unaffected.
  - [x] 13.1.9 **Round 1, FIX 9 (Judge B)** — `tenant-write-nullable-guard.test.ts`'s `NULLABLE_TENANT_SCHEMA`
        fixture claimed (in its own comment) to mirror `blueprint/message/message.aurora.yaml`'s nullable
        `tenantIds`, but declared a SCALAR `tenantId`/`type: 'id'` — `getTenantProperty` resolved
        `isArray: false`, so the multi-valued write path was never actually rendered by this suite. Made
        the fixture match the comment (`tenantIds`/`type: 'array'`) and added `isArray: true` assertions to
        every affected test (13/13 passing) so the array path is now genuinely proven, not just rendered
        incidentally.
  - [x] 13.1.10 **Round 2 — Activation withdrawn (user decision, design.md D11).** Activated
        `business-partner-portal/partner-contact` (`hasTenant: false` → `true`, regenerated, commit
        `b2c6bc081`) and MEASURED with `pnpm db:query` against the dev database: 0 of the 3 accounts
        holding `businessPartnerPortal.partnerContact.create` had the child tenant of either of the 2
        seeded business partners in their `dTenants`. Root cause: `dTenants` is written only on account
        create/update; the token-issuance recompute path
        (`backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts`, `refreshPermissions`)
        recomputes `dPermissions` only; every business partner creates a brand-new child tenant, so no
        existing account could ever be in scope. Reverted: `blueprint/business-partner-portal/partner-contact.aurora.yaml`,
        `blueprint/business-partner-portal/.locks/back/partner-contact.lock.json`,
        `backend/src/@{api,app}/business-partner-portal/partner-contact/**`, and
        `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.{ts,spec.ts}`
        + its e2e spec restored byte-identical to commit `9bd3832f0` (`git diff --stat` against it is
        empty). Deleted `backend/test/acceptance/business-partner-portal/partner-contact-tenant-scoping.e2e-spec.ts`
        from this branch — recoverable at commit `b2c6bc081`, and named as the recovery point in Backlog
        task T-82's acceptance criteria. The provisioning guard `assertPartnerTenantInCallerScope`
        (13.1.1) is reverted with it: it compared the partner's tenant against the same stale `dTenants`,
        so it would reject the very administrators it was meant to allow, activation or not. The
        decorators, the generator's emission of them, and the generation-time validators are UNCHANGED.
        Re-activation moves to Backlog task T-82, gated on making `dTenants` fresh.
  - [x] 13.1.11 **Round 2, FIX 1 — `TenantScopeMisconfiguredError` leaked its wiring detail through
        GraphQL.** Round 1's FIX 8 moved `decorator`/`accountIndex` out of the client-visible body into
        `this.message`, on the assumption that `.message` is a log-only, REST-only surface. Measured
        false: `@nestjs/apollo`'s driver builds `new GraphQLError(exception.message)`
        (`backend/node_modules/@nestjs/apollo/dist/drivers/apollo-base.driver.js:203,212`), so a GraphQL
        caller reads `.message` directly. Also, Nest's base exception filter never logs an `HttpException`
        on its own and this app registers no `APP_FILTER`, so the code comment claiming the detail
        "reaches the server log" via `.message` was false too. Fix: removed the `this.message` override
        (Nest's own `initMessage()` already sets `.message` to the generic `response.message`); the
        diagnostic detail is now logged explicitly via `new Logger('TenantScopeMisconfiguredError').error(...)`
        at construction time. `tenant-scope.errors.spec.ts` updated: asserts `.message` stays generic
        (would FAIL if the detail reappeared) and that `Logger.prototype.error` is called with the full
        diagnostic. `pnpm --filter core-back test --testPathPatterns=tenant-scope.errors.spec`: 5/5
        passing.
  - [x] 13.1.12 **Round 2, FIX 2 — `catalyst-nestjs-primitives/SKILL.md` options table and scaffold
        fallback.** The `@TenantPolicy` options row omitted `requireProperty` (added in round 1's FIX 2)
        although the prose referenced it — added the column with its default and UPDATE/CREATE
        distinction. The scaffold-mirror fallback pointed at a scaffolded project's
        `node_modules/@aurorajs.dev/core-back`, but that project's `package.json` pins `^2.3.0`
        (`packages/cli/src/templates/backend/application/package.json`) and the newest version satisfying
        it, `2.4.0` (verified via `npm pack @aurorajs.dev/core-back@2.4.0` and inspecting the tarball),
        ships no tenant decorators at all — the pointer led nowhere. Corrected to state the decorators are
        UNAVAILABLE in a scaffolded project until a future core-back release, with the monorepo source as
        the interim reference. Regenerated the packager mirror via `node scripts/packager/publish.mjs`
        (never by hand) — `diff` against the mirror copy is empty.
  - [x] 13.1.13 **Round 2, FIX 3 — the SKILL.md inventory claimed `partner-contact` runs with
        `hasTenant: true`.** False after 13.1.10's revert. Rewrote the inventory: no generated module runs
        with `hasTenant: true` today; states the measurement and root cause from 13.1.10, names
        `iam-account-loader.adapter.ts` and Backlog task T-82.
  - [x] 13.1.14 **Round 2, FIX 4 — `tenant-write-nullable-guard.test.ts`'s `isArray: true` substring check
        was also satisfied by the co-located `@TenantPolicy` line.** The four update templates and the two
        additional-api mutation templates emit `@TenantPolicy(..., isArray: <bool>, ...)` on the SAME
        method as `@TenantConstraint(..., isArray: <bool>, ...)`, so a loose substring check could not
        distinguish a regression in one from the other. Pinned the FULL `@TenantConstraint(...)` line per
        template (verified against each `.eta` template's actual accountIndex/constraintIndex). Proved the
        fix catches the regression the old assertion missed: temporarily hardcoded `isArray: false` on one
        `@TenantConstraint` line, confirmed the new test fails while the old-style loose assertion would
        not have, then reverted (empty `git diff` after). Also added `arrayOptions: { type: 'id' }` to the
        fixture so its "mirrors `blueprint/message/message.aurora.yaml` exactly" comment is literally true.
        13/13 passing.
  - [x] 13.1.15 **Round 2, FIX 5 — `aggregation-api-layer.test.ts`'s hasTenant-without-hasOAuth
        abort-before-write test asserted only a module-path substring.** Every one of the four generator
        validators' error messages shares the same `${boundedContextName}/${moduleName}` substring
        (`message/message` in the fixture), so an unrelated earlier-firing validator could have satisfied
        the old assertion. Pinned the `[tenant-requires-oauth ERROR]` tag, unique to
        `validateTenantRequiresOAuth`. 50/50 passing.

## 14. Close out

- [x] 14.1 Tick every acceptance criterion of Backlog task T-65 with its evidence, mapped to T-65's FOUR
      current criteria (the orchestrator moved the original criterion 3 — the activated-isolation test —
      to Backlog task **T-82** as its own criterion 4; the suite that proved it lives at commit
      `b2c6bc081`, not on this branch) BEFORE opening the PR. Each tick cites a path or a test name that
      exists ON THE BRANCH, never a claim:
      - AC 1 (decorators + their own unit tests) → phases 2-4. Evidence:
        `packages/core-back/src/domain/decorators/tenant-constraint.decorator.spec.ts` and
        `tenant-policy.decorator.spec.ts`, green via `pnpm --filter core-back test`.
      - AC 2 (the generator's `hasTenant` branch imports the decorators from their real path and a
        regeneration emits resolvers/controllers that compile) → phases 5-6 for the generator-side
        evidence that is still on the branch: `packages/cli/src/generator/domain/property-filters.ts`'s
        tenant-property predicate, the 32 edited `.eta` templates, and the specifier assertion in
        `packages/cli/test/codegen/backend/aggregation-api-layer.test.ts`, green via `pnpm cli:test`. The
        "regeneration compiles" half was proven against a LIVE regeneration of `partner-contact` in phase
        7 (tasks 7.6-7.7, `tsc --noEmit` 0 errors) before that regeneration was reverted per design.md
        D11 — cite phase 7's own recorded measurement as the evidence for that half, not a file on disk,
        since the regenerated module itself no longer exists on this branch.
      - AC 3 (the `hasTenant` inventory measured and written) → phase 9. Evidence:
        `backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md`'s "Inventory — every `hasTenant:
        true` module" section.
      - AC 4 (the three documents describe what was migrated, citing nothing that does not exist) →
        phase 10, plus this final documentation pass (phase 14's own predecessor tasks fixing
        `proposal.md`, `design.md`, `tasks.md`, and the two test files) closing the judgment-day
        escalation on documentation findings.
- [x] 14.2 Open the PR to `main` from `task/T-65` following
      `superpowers:finishing-a-development-branch`. Title, body, acceptance criteria and notes in Spanish;
      no AI attribution in the commit messages.
- [x] 14.3 No new business rule is declared in this change. The proposal's `## Business rules affected`
      section lists only `mantiene` entries (BR-IAM-ACCOUNT-003, BR-BPP-001 through BR-BPP-004) and its
      `### Nuevas` subsection is `None` — the transport-order rule originally drafted there was removed
      because no module runs `hasTenant: true` on this branch (activation was measured and withdrawn,
      design.md D11); promoting it would put an unenforced rule in the catalog. **Skip
      `/business-rules:promote` for T-65.** Backlog task T-82 will declare and promote the real rule once
      activation lands for good.

### Close-out evidence (recorded by the orchestrator, after the writer phases)

- **11.1** — a read-only verifier in fresh context walked all four delta specs. Six findings, the
  load-bearing one being a write that validated the tenant VALUE but did not scope the ROW it
  touched (acceptance criterion 3 of T-65 was not met as written). Fixed in `c974e6c78`.
- **13.1** — `judgment-day`, two rounds, blind dual judges. Round 1 confirmed one CRITICAL (the
  provisioning service overwrote the validated tenant with the one derived from the client-named
  `businessPartnerId`) plus four more. Round 2 re-judgment closed R1-R4 and left only documentation
  drift, corrected in `9180cbbb4`. Terminal state ESCALATED: the `dTenants` staleness is a design
  premise, not a defect of this diff, and the human decided to withdraw activation. See design D11.
- **14.1** — T-65's four current criteria ticked with evidence in the task's notes; the original
  criterion 3 moved to T-82 with commit `b2c6bc081`.
- **14.2** — PR https://github.com/avvale/aurora-catalyst/pull/192, merged as `7c3de42b`.
- **14.3** — no business rule promoted, as this task states. `### Nuevas` is `None`.
