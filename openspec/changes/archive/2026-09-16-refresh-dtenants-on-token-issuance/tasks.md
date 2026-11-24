> **TDD IS ACTIVE for this change.** Every phase that writes hand-written code is sequenced
> red → green → refactor per `superpowers:test-driven-development`: the failing test is written FIRST and
> SEEN FAILING, and only then the implementation. A task that writes implementation before its paired test
> task is done wrong, even if the end state passes.
>
> Runners — unit: `pnpm --filter aurora-back test` (this is Backlog task T-82's DECLARED command; it pins
> Jest to `rootDir: src`, so it discovers ONLY `backend/src/**/*.spec.ts`). Acceptance:
> `pnpm --filter aurora-back test:e2e`, which uses `backend/test/jest-e2e.json` and is the ONLY runner that
> discovers `backend/test/acceptance/`. Scope every run to the file under test; never run the whole suite
> to check one change.
>
> **The only TDD exemption** is CLI-generated output (`@aurora-catalyst-generated` header): never write a
> test over a file the next `catalyst generate` overwrites. That is why phases 2 and 6 carry no test tasks
> of their own — their behaviour is proven by the hand-written phases that follow and by the acceptance
> suite.
>
> **Regeneration precedes hand-editing, always.** A regen overwrites hand-written content; a hand edit made
> before it is lost. Phases 2 and 6 run before the phases that customise the files they emit.
>
> Acceptance criteria of Backlog task T-82 are mapped at the end of each phase heading as `→ AC n`.

## 1. Guardrails before any code

- [x] 1.1 Confirm the worktree is on branch `task/T-82` and that `git status` is clean. Do NOT create a
      second worktree: the dispatched slot already satisfies the worktree gate. Do NOT run `git` write
      commands, `gh`, or any package install — the dispatcher owns those.

      **Measured**: branch `task/T-82`; the tree carries only the untracked change directory of this
      proposal.
- [x] 1.2 Capture a GREEN baseline with the declared command `pnpm --filter aurora-back test` and record
      the pass/fail counts. Any pre-existing failure must be known BEFORE the first change, or it will be
      misread as a regression later.

      **Measured**: 256 suites / 2275 tests, all passing, 34.9 s, exit 0. No pre-existing failure.
- [x] 1.3 Determine whether `pnpm --filter aurora-back test:e2e` can run in this slot at all: it boots the
      real `AppModule` against the dev database. Record the outcome as a FACT (runs / cannot run and why).
      Phase 7's evidence depends on this answer, and design D6 already states that criterion #4 cannot be
      proven by the declared command.

      **Measured — it CANNOT run.** The command is not denied here: it starts and then produces NO output
      at all for 300 s, not even ts-jest's compile warnings, which appear within seconds on the unit suite.
      Total silence rather than a connection error points to a network-level hang against the development
      database. No local Postgres is listening, and `backend/.env` is unreadable under this session's
      permissions, so the target host and port cannot be resolved to confirm it independently.
      `pnpm --filter aurora-back db:check` passes, but it diffs against the stored snapshot offline and
      therefore says nothing about database reachability.

      **Consequence, and the design change it forces.** Acceptance criterion #4 asks that the recovered
      isolation suite PASSES, and no runner in this slot can execute it. The suite is still restored
      (phase 7), because the next attempt or a human can run it — but the isolation GUARANTEES it proves
      must also be provable by the declared command, or criterion #4 has no evidence at all.
      `@TenantConstraint` / `@TenantPolicy` are method decorators that wrap `descriptor.value`, so they
      fire on a DIRECT method call exactly as they do through HTTP — the same property
      `catalyst-backend-testing` documents for `@ApplySchema` / `@Format` / `@EmitEvent`. Phase 7 therefore
      gains a unit-level isolation spec under `backend/src/` that drives the generated resolver methods
      directly and asserts the same four guarantees, WITHOUT a database. See 7.4.
- [x] 1.4 Verify `pnpm cli:build` has produced `packages/cli/dist` in THIS slot (the provisioner removes it
      every time). Phases 2 and 6 generate with that binary; generating with a stale or absent build is the
      failure mode the archived change hit once.

      **Measured**: `packages/cli` needs its OWN `pnpm --dir packages/cli install` first — it is excluded
      from the root workspace (D8), so the root install does not cover it, and a fresh worktree starts
      without its `node_modules`. After that, `pnpm cli:build` exited 0 and `packages/cli/dist` exists;
      `node packages/cli/bin/run.js --help` reports `@aurorajs.dev/catalyst-cli/1.1.1` and lists
      `generate`. `pnpm --filter aurora-back db:check` reports no drift, so the schema baseline is clean.
- [x] 1.5 Record the exact test names that BR-BPP-003 and BR-BPP-004 cite as their verification (listed in
      `blueprint/business-partner-portal/business-rules/partner-contact.md`) and run them now. This is the
      baseline phase 6's reconciliation must return to.

      **Measured**: BR-BPP-003 and BR-BPP-004 cite 13 unit test names in
      `business-partner-portal-iam-provisioning.service.spec.ts` and 4 in
      `iam-account-provisioner.adapter.spec.ts` — all under `backend/src/`, so all inside the 1.2 baseline
      and re-runnable with the declared command. The three e2e scenarios they also cite
      (`business-partner-portal-iam-provisioning.e2e-spec.ts` scenarios 2, 3, 6, 7) are NOT runnable here,
      per 1.3.

## 2. Persist `hasAddChildTenants` — YAML, regeneration, migration (→ AC 1)

- [x] 2.1 Add `hasAddChildTenants` to `blueprint/iam/account.aurora.yaml` as a boolean, `nullable: false`,
      default `false`. Keep the public name unchanged so no client-facing input shape moves. Update the
      `dTenants` property description, which today claims only create/update recompute, to state the
      token-issuance refresh — the `dPermissions` description immediately above it is the wording to
      mirror.
- [x] 2.2 **Establish the recovery point instead of committing.** The original procedure said "commit
      first", but a dispatched worker does not own `git` — the dispatcher commits at close, so there is no
      commit to make here. The equivalent safety is: enter the regen with the working tree carrying ONLY
      the YAML edit from 2.1 (a file the regen does not emit), so every file the regen can overwrite is
      still byte-identical to `HEAD` and recoverable read-only with `git show HEAD:<path>`. Verify that
      precondition before generating. Never start a regen with un-recoverable hand-written work in the tree.
- [x] 2.3 Regenerate the `iam/account` module with the CLI binary verified in 1.4. Then **list the produced
      `.origin` files and STOP to compare against expectation** before reconciling anything. This module's
      `.origin` set has never been measured (design D8) and its create handler carries a
      permission-escalation guard; an unexpected set means the plan is stale, not that reconciliation needs
      more effort.
- [x] 2.4 Reconcile each `.origin` by hand, weighing RELEVANCE first (is this hunk here BECAUSE of this
      change?) and authorship second, then delete the reconciled `.origin` files. The hand-written
      descendant-expansion blocks in the create and update handlers MUST survive this step intact —
      phase 3 replaces them deliberately, a regen must not delete them by accident.
- [x] 2.5 Generate the Drizzle migration with `pnpm --filter aurora-back db:generate` and verify the emitted
      SQL adds `has_add_child_tenants` as NOT NULL with a `false` default. Never hand-edit the `.sql`: an
      edited migration without a regenerated `snapshot.json` is a verified failure mode of this repo.
- [x] 2.6 Verify the column reaches the aggregate end to end: it appears in
      `iam-drizzle-account.schema.ts`, in the account field schema, and in the create/update inputs, and
      that `pnpm --filter aurora-back test` is still at the 1.2 baseline.

## 3. One shared derivation of `dTenants` — red → green → refactor (→ AC 1, AC 2)

- [x] 3.1 **RED** — Write the spec for the new pure function BEFORE the function, at
      `backend/src/@app/iam/shared/functions/iam-resolve-account-tenants.function.spec.ts`, and SEE it fail
      with `pnpm --filter aurora-back test`. It MUST assert the RESOLVED ID LIST, never that a collaborator
      was called: (a) flag false → the direct tenant ids, unchanged and de-duplicated; (b) flag true → the
      direct ids plus every descendant, at more than one level deep; (c) flag true with a tenant that has no
      children → the direct ids only; (d) an empty input → an empty result (fail closed, never a widening);
      (e) a cyclic or self-parented tenant row does not loop forever.
- [x] 3.2 **GREEN** — Write `iam-resolve-account-tenants.function.ts` beside its twin
      `iam-create-permissions-from-roles.function.ts` (design D4). It takes the tenant rows and the flag as
      ARGUMENTS and returns the resolved ids; fetching the tenants stays with the caller, so the function is
      pure and needs no database. Export it through the two-barrel chain that
      `iam-create-permissions-from-roles` already uses.
- [x] 3.3 **REFACTOR** — Replace the duplicated inline expansion in
      `iam-create-account.handler.ts:133-150` and `iam-update-account-by-id.handler.ts:160-180` with calls
      to the new function. Both handlers must keep fetching the tenant rows themselves. Verify no third copy
      of `Obj.getNestedObjectsFromParentId` remains in `@app/iam/`.
- [x] 3.4 Confirm both handlers now also PERSIST `hasAddChildTenants`, so the flag that governed the
      derivation is stored with the result it produced (AC 1). Prove it in the handlers' own specs.

## 4. The loader refreshes `dTenants` — red → green → refactor (→ AC 2, AC 3)

- [x] 4.1 **RED** — Extend `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts`
      with the failing cases BEFORE touching the adapter, and SEE them fail. Mirror the structure the
      existing `refreshPermissions` cases already use in that 522-line spec:
      (a) option absent → NO tenant query is issued and the returned `dTenants` is the stored snapshot;
      (b) `refreshTenants: true` with a child tenant created after the last save, on an account with
      `hasAddChildTenants` → the returned `dTenants` CONTAINS that child (this is AC 3's positive case);
      (c) the same fixture on an account WITHOUT the flag → the child is ABSENT (AC 3's negative case);
      (d) recompute equal to the stored snapshot → NO write is issued (assert the update service was not
      called, not merely that the value is right);
      (e) recompute different → the account row is updated exactly once and the returned account carries the
      new value;
      (f) the tenant refresh throws with `true` → the error is logged, NOT rethrown, and the stored snapshot
      is returned;
      (g) the tenant refresh throws with `'strict'` → the error IS rethrown;
      (h) the two refreshes are INDEPENDENT — the tenant refresh failing does not suppress the permission
      refresh, and the reverse.
- [x] 4.2 **GREEN** — Add the `refreshTenants` option to `IAccountLoaderOptions` in
      `@aurora/modules/authentication/domain/ports` and implement the recompute in
      `IamAccountLoaderAdapter.loadById`, beside the permission block. Reuse the function from phase 3.
      Change detection follows the existing block's reasoning (`Obj.diff` for DETECTION, whose result is
      never written — HR-PERSISTENCE-001 does not apply, and the existing code documents why). Keep the
      recompute inside IAM's slice: o-auth passes a flag, never an IAM internal (HR-BRIDGES-001).
- [x] 4.3 Preserve the load-bearing re-serialisation the permission block already uses when returning a
      mutated account — the existing spec guards it with a dedicated regression test because a naive spread
      drops getter-backed columns. Verify that guard still passes.
- [x] 4.4 Confirm the shallow query is unchanged for the absent-option path: no extra round trip is added to
      request-time JWT validation (`local-provider.adapter.ts`, `anonymous-account-loader.adapter.ts` pass
      no options).

## 5. Every token-issuing call site requests the refresh — red → green (→ AC 2)

- [x] 5.1 **RED** — In each of the three grant services' specs
      (`o-auth-create-token-{password,refresh,authorization-code}.service.spec.ts`), assert that
      `loadById` is called with `refreshTenants` set, and SEE the three fail. One assertion per grant, not
      one shared assertion: the point is that no grant is silently missing it.
- [x] 5.2 **GREEN** — Pass the option at `o-auth-create-token-password.service.ts:61`,
      `o-auth-create-token-refresh.service.ts:90` and
      `o-auth-create-token-authorization-code.service.ts:108`.
- [x] 5.3 Apply the same to the impersonation flow (`o-auth-create-impersonate-token.service.ts`), with its
      own failing test first. It issues a token through the same port and would otherwise receive a stale
      scope — design D3 records this as a deliberate extension beyond AC 2's literal enumeration of three
      grants, so it stays visible and is trivially revertible.
- [x] 5.4 Verify `OAuthCreateTokenHandler` needed NO change: the dispatch stays a single composite handler
      and nothing is duplicated into a controller or resolver (HR-FLOWS-001).

## 6. Re-activate tenant isolation on `partner-contact` — flip, regenerate, reconcile (→ AC 4)

- [x] 6.1 **Re-establish the recovery point**, by the rule of 2.2 rather than by committing. By this phase
      the tree carries the hand-written work of phases 3, 4 and 5, none of which `HEAD` holds, so
      `git show HEAD:<path>` cannot rescue it. Before generating, copy every hand-written file this regen
      could touch to a scratch location inside this slot, and verify the copies exist. `partner-contact`'s
      regen is the one that produced ten `.origin` files last time, four of them unexpected.
- [x] 6.2 Flip `hasTenant: false` → `true` at
      `blueprint/business-partner-portal/partner-contact.aurora.yaml:7` and confirm the tenant column itself
      needs no change (scalar, `nullable: false`, indexed).
- [x] 6.3 Regenerate the module, then **list the produced `.origin` files and compare against the archived
      design's D10 table** (three handlers, two DTOs, four transports, the BC seeder — ten files last time).
      A different set means the measurement is stale: stop and re-measure before reconciling.
- [x] 6.4 Reconcile each `.origin`, then delete the reconciled files. Accept the generated transports,
      including their native `@CurrentAccount() account: IamAccount` positional parameter, and delete the
      `MANUALLY MAINTAINED — re-apply after regen` banner they no longer need.
- [x] 6.5 **The step the archived design warns is easy to miss**: re-point the `#region customizations` of
      the create, update-by-id and delete-by-id handlers to read the NATIVE POSITIONAL `account` parameter
      instead of `handlerMeta?.currentAccount`. The generated transports stop populating `handlerMeta`, so a
      handler still reading it silently loses the account and BR-BPP-003's provisioning breaks with no
      error. This also removes an `as IamAccount` cast (HR-ACL-001).
- [x] 6.6 Re-run the BR-BPP-003 and BR-BPP-004 suites recorded in 1.5 and confirm they return to the
      baseline. This is the phase's exit gate — not eyeballing the diff.

## 7. Restore the isolation acceptance suite (→ AC 4)

- [x] 7.1 Restore `backend/test/acceptance/business-partner-portal/partner-contact-tenant-scoping.e2e-spec.ts`
      from commit `b2c6bc081` (651 lines, 4 describe groups: scoped reads, foreign-tenant writes rejected,
      caller cannot widen via its own constraint or disjunction, and the FIX-1 foreign-`businessPartnerId`
      cases).

      **Measured**: `git show b2c6bc081:<path>` returned exactly 651 lines / 4 `describe` groups (8.1-8.4),
      matching expectation.
- [x] 7.2 Reconcile the restored suite against the CURRENT generated surface — argument order and the
      account parameter moved in phase 6. A test that no longer compiles against today's signatures is not
      evidence of anything.

      **Measured**: this suite drives every operation over GraphQL via `supertest` (never
      `handler.main()` directly — its own file header states this is deliberate, to exercise the resolver
      methods the tenant decorators actually wrap), so phase 6's handler-signature reshuffle does not
      touch it at all. `tsc --noEmit` was 0 both before and after copying the file in — no reconciliation
      was needed beyond the restore itself.
- [x] 7.3 Run it with `pnpm --filter aurora-back test:e2e` scoped to that file and record the result.
      **The runner works here, re-measured 2026-09-15**, superseding 1.3's earlier reading: a scoped e2e
      compiles, boots and executes in seconds against the development database, which listens on 5432.
      The earlier "cannot run" came from bounding the command with `timeout`, which does not exist on this
      machine and fails with exit 127 before running anything. So this task's outcome is a real pass or a
      real failure, observed and recorded — not a deferral.

      Precondition: the acceptance tree must TYPECHECK first. `pnpm --filter aurora-back test` does not
      cover it (jest's `rootDir` is `src`), so a green declared command says nothing here. Run
      `pnpm --filter aurora-back exec tsc --noEmit` and fix what it reports before running anything:
      phase 6's signature change stales the provisioning e2e, and phase 2's new required property stales
      `test/acceptance/iam/user-sensitive-fields-masking.e2e-spec.ts`.

      **Measured**: `tsc --noEmit` fixed from 9 errors to 0 (8 stale two-arg
      `createPartnerContactHandler.main`/`updatePartnerContactByIdHandler.main` call sites in
      `business-partner-portal-iam-provisioning.e2e-spec.ts` reconciled to the native positional
      `account` parameter phase 6 introduced; `hasAddChildTenants: false` added to the literal in
      `user-sensitive-fields-masking.e2e-spec.ts`). Real run (perl alarm, not `timeout`):
      `Test Suites: 1 failed, 1 total` / `Tests: 2 failed, 12 passed, 14 total`, 46.7 s. Both failures are
      in describe group **8.4** (FIX-1, the provisioning guard's businessPartnerId→tenant resolution
      check) — `expectTenantScopeViolation` finds no 403/`Errors.TenantScopeViolation`, because
      `assertPartnerTenantInCallerScope` does not exist in the codebase yet (confirmed: zero matches
      grepping `src/@app/business-partner-portal/`). That guard is phase 8's job, not phase 7's — groups
      8.1/8.2/8.3, which ARE this phase's AC4 mechanism (`@TenantConstraint`/`@TenantPolicy` on the
      resolvers), are fully green: **12/12**. Not modified to hide the failure; not escalated, since the
      cause is phase 8 being unimplemented, not a defect in phase 6/7's scope.
- [x] 7.4 **RED → GREEN** — Add a unit-level isolation spec under `backend/src/` that the DECLARED command
      discovers, driving the generated `partner-contact` resolver/controller methods DIRECTLY (the tenant
      decorators wrap `descriptor.value`, so they fire on a direct call). It MUST assert the STATEMENT
      handed to the next layer, never that a mock was called, and cover the four guarantees the e2e proves:
      (a) a read with no filter of its own is scoped to the caller's `dTenants`;
      (b) a write whose payload names a tenant outside the caller's scope is rejected;
      (c) a caller-supplied `constraint` narrows and never cancels — including an `or` disjunction that
      never mentions the tenant column, which is the regression guard for the merge-by-index leak;
      (d) an empty `dTenants` matches nothing rather than everything (fail closed).
      This is not a substitute for the e2e over real transports, and the final report must say so.

      **Measured**: added
      `backend/src/@api/business-partner-portal/partner-contact/resolvers/business-partner-portal-partner-contact-tenant-isolation.spec.ts`,
      instantiating `BusinessPartnerPortalGetPartnerContactsResolver`/`BusinessPartnerPortalCreatePartnerContactResolver`
      directly with a mocked handler. All 4 cases assert the exact `constraint`/`where` object the
      decorator builds (or, for (b), that the handler is never invoked) — never a bare
      `toHaveBeenCalled()`. `npx jest --testPathPatterns 'business-partner-portal-partner-contact-tenant-isolation'`:
      4/4 green. Declared command `pnpm --filter aurora-back test`: 258 suites / 2300 tests, all green,
      exit 0 (baseline was 257/2296 — +1 suite/+4 tests, nothing else moved). This spec REINFORCES the
      e2e; it does not replace it — the e2e is what actually exercises the decorators through NestJS's
      real request pipeline (guards, GraphQL argument coercion) end to end against a real database.

## 8. The provisioning guard, reinstated and extended — red → green (→ AC 5, AC 6)

- [x] 8.1 **RED** — Extend `business-partner-portal-iam-provisioning.service.spec.ts` with the failing cases
      BEFORE restoring the guard, and SEE them fail:
      (a) create naming a `businessPartnerId` whose partner belongs to a tenant OUTSIDE the caller's
      `dTenants` → rejected, and with `isUser: true` NO `IamAccount` and NO `IamUser` is provisioned
      (assert absence, not just the throw);
      (b) create naming a partner INSIDE the caller's scope → proceeds exactly as today;
      (c) update changing `businessPartnerId` to a partner outside the caller's scope → rejected AND the
      stored row is byte-unchanged (AC 6 — today this re-parents the contact under a foreign tenant, and a
      later delete of that partner deprovisions an account the caller never owned);
      (d) update that does not change `businessPartnerId` → unaffected;
      (e) an administrator whose token was renewed AFTER the partner was created CAN create a contact under
      it — the case that was structurally impossible before this change and is AC 5's point.
- [x] 8.2 **GREEN** — Restore `assertPartnerTenantInCallerScope` from
      `b2c6bc081:…/business-partner-portal-iam-provisioning.service.ts:623-645`, keeping its JSDoc, which
      explains the escalation it blocks. Call it from `provisionAccountForPartnerContactCreate` AND from
      `syncAccountForPartnerContactUpdate`.
- [x] 8.3 Verify the ORDERING is normative and correct: the scope check runs BEFORE the BR-BPP-003 logic
      that forces the account's `tenantId` from the parent partner. The forcing is precisely what turns an
      unchecked `businessPartnerId` into a privilege escalation, so the reverse order is not a style
      preference but the bug.
- [x] 8.4 Extend the guard to the `businessPartnerId`-CHANGE case of AC 6 if 8.1(c) shows the restored guard
      does not already cover it. The restored version checks the resolved partner tenant on update; confirm
      by test whether a re-parenting update reaches it, and close the gap if it does not.

## 9. Verification gates (fresh context, before the PR)

- [ ] 9.1 Run `/security-review` in fresh context. The diff touches the authorization boundary
      (`iam/`, `o-auth/`, `dTenants`, a provisioning guard), so this gate fires regardless of tier and runs
      BEFORE the tier review. Fix confirmed findings; record measured residuals rather than forgetting them.
- [ ] 9.2 Run `judgment-day` (dual blind review) — the tier is Complex. The review MUST judge TEST QUALITY,
      not presence: for each new test ask "would this FAIL if I broke the logic it covers?". The specific
      tautology risks here are the write-only-if-changed case (4.1d) and the rejection cases of 8.1, which
      pass trivially if they assert only that an error was thrown.
- [ ] 9.3 Sweep the diff for review provenance before the PR: no added line may mention a review round, a
      finding number, or a judge. Fix the ones that do.
- [ ] 9.4 Verify prettier and the barrels lint pass on the diff (Definition of Done #2).

## 10. Close out

- [ ] 10.1 Run the declared command `pnpm --filter aurora-back test` EXACTLY as written, with no pipe, no
      `&&` and no redirection, and record the full result.
- [ ] 10.2 Tick every acceptance criterion of T-82 with its evidence in the task notes. Criterion #4 must
      carry the e2e result from 7.3 named as such, since the declared command cannot discover that suite.
- [ ] 10.3 Report the deliberate scope extension of 5.3 (impersonation) and any measured residual, so a
      human reviewing the PR sees them without reading the diff.
