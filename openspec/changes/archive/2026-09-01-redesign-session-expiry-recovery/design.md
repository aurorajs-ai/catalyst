## Context

See `proposal.md` — Why for the motivation and the verified mechanism of the double refresh grant.
This section records only the current state and the constraints that SHAPE the approach.

### The four actors today

| Actor                                                                                  | What it decides                                        | Latch it owns                  |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------ |
| `frontend/src/@aurora/modules/graphql/apollo.factory.ts`                                | classifies the 401, picks the branch, whether to retry | the operation's context stamps |
| `frontend/src/@aurora/modules/graphql/handlers/aurora-graphql-auth.handler.ts`          | refresh vs sign-out                                    | `inFlightRefresh`, `signingOut`|
| `.../authentication/shared/adapters/authentication-aurora-adapter.service.ts` `check()` | refresh / rollback / clear                             | none — it bypasses the others  |
| `.../authentication/shared/token-store.service.ts`                                      | nothing; it HOLDS the state everyone reads             | the two credential slots       |

Three of them decide; none of them can see the others' latches. That is the defect class, not a
symptom of it.

### Hard constraints (verified — the design MUST respect all of them)

1. **`TokenStore` keeps ZERO Apollo dependency.** Its own JSDoc says so
   (`token-store.service.ts:13-15`): "Deliberately has zero Apollo dependency so it can be injected
   by the Apollo factory without creating the apolloFactory ↔ AuthenticationService ↔ Apollo cycle."
   That is exactly what lets the Apollo factory inject it eagerly. The identity generation is added
   to `TokenStore` as a plain `number` signal, so this property is preserved.

2. **The coordinator MUST be resolved LAZILY from the graphql side.** The JSDoc at
   `aurora-graphql-auth.handler.ts:46-55` states the mechanism verbatim:

   > DI-aware GraphQL auth handler — the framework default wired by `provideApollo()`.
   >
   > It resolves `AuthenticationService` / `Router` LAZILY through the captured `Injector` (only when
   > a refresh or sign-out is actually needed), so the Apollo client never acquires a
   > construction-time dependency on `AuthenticationService` — avoiding the
   > `Apollo ↔ AuthenticationService ↔ Apollo` cycle the `TokenStore` split exists to prevent.
   > `TokenStore` has zero Apollo dependency, so it is safe to inject eagerly. Lives beside the
   > port/default here (not in `authentication`) because `graphql` already depends on
   > `authentication`, never the reverse.

   `AuthenticationAuroraAdapterService` injects `Apollo` at construction time
   (`authentication-aurora-adapter.service.ts:27`), so ANY construction-time edge from the Apollo
   factory into that graph closes the cycle and Angular reports `NG0200`. The coordinator itself MAY
   inject `TokenStore` and `Apollo` eagerly — it is on the `authentication` side of the edge. The
   direction `graphql → authentication` stays; never the reverse (HR-PORTS-001).

3. **The impersonation credential has NO refresh token and cannot be renewed.** Its TTL is the
   security bound and access-token validation is stateless server-side, so there is NO revocation to
   call. Implements BR-OAUTH-CREDENTIAL-002; do NOT reintroduce a revoke step.

4. **`getActorAccountId` / `isTokenExpired` decode base64URL, not base64.** They live in
   `frontend/src/@aurora/modules/authentication/shared/authentication.ts`, which has a
   BYTE-IDENTICAL mirror at
   `packages/cli/src/templates/frontend/application/src/@aurora/modules/authentication/shared/authentication.ts`.
   It is a plain `.ts` scaffold copy that does NOT auto-propagate. NEVER edit the template: edit the
   reference app, run `node scripts/packager/publish.mjs`, keep `pnpm test:packager` green. The same
   rule holds for every other touched file with a mirror — `apollo.factory.ts`,
   `aurora-graphql-auth.handler.ts`, `token-store.service.ts`, `authentication.service.ts` and the
   adapters all have one (HR-CODEGEN-001).

5. **Signal effects coalesce same-tick writes.** A clear-then-set sequence does NOT produce an
   observable `false → true` edge. Anything that must re-materialize session state has to call
   `CurrentAccountService.load()` explicitly; simulating an edge does not work.

6. **`check()` runs inside `canActivate`.** Navigating from there cancels the navigation the spec
   requires to proceed. The archived delta spec states this explicitly and the property is KEPT: the
   guard-detected recovery path must not redirect.

7. **The `navigation` transloco scope is eagerly loaded by a blocking app initializer**, so a toast
   from any screen resolves its key. A lazily-loaded scope would render the raw key, so the
   coordinator's notice keys stay in `navigation`.

8. **`stopImpersonation()` MUST keep reporting `false` truthfully** when no stash remained. Callers
   depend on it; a hardcoded success turns every unwind attempt into a claim the client cannot honour.

## Goals / Non-Goals

**Goals:**

- One owner for the recovery decision, the recovery flight, and the recovery notice.
- Make the six review findings impossible BY CONSTRUCTION, not patched case by case: a single grant
  issuer removes the double grant AND the wider class it belongs to; a coordinator-emitted notice
  removes the silent-termination regression; a generation-checked retry removes the identity-swap
  window at both handling time and re-send time.
- Keep every requirement the archived `add-account-impersonation` delta specs established. The
  redesign CODIFIES them properly; it relaxes none.

**Non-Goals:**

- Re-opening the coordinator's shape. It is decided and approved (see Decision 1).
- Unifying the notice CHANNEL. The coordinator emits through the existing toast/transloco pipeline;
  no new notification abstraction.
- Rewriting the 401 CLASSIFICATION on the backend. The guard's identical message for missing and
  expired tokens is what makes `iamMeAccount` look like an expiry, but hardening it is a separate
  security-surface change; the generation check makes the client correct either way.
- Touching the impersonation flow's backend production code (see `proposal.md` — Out of scope).

## Decisions

### Decision 1 — The coordinator OWNS the grant; `signInUsingRefreshToken()` leaves the public surface

`signInUsingRefreshToken()` MOVES out of `AuthenticationService` and its Aurora adapter into the
coordinator, and is removed from the abstract class's public surface. The adapter keeps the
user-started flows (`signIn`, `signOut`, `impersonate`, `stopImpersonation`) and delegates `check()`
to the coordinator.

*Alternative considered and rejected:* keep `signInUsingRefreshToken()` public and have the
coordinator wrap it. Rejected because a wrapper leaves the exact bypass that produced the critical
finding reachable by the next caller who reads the method as available. No caller can bypass the
single flight if no other code can issue a grant. The cost is a breaking internal API: every caller
must go through `check()` or the coordinator. There are two callers today (the guard path and the
`ErrorLink` path) and both are being rewritten anyway, so the cost is paid once.

### Decision 2 — The coordinator owns exactly three things

(a) **THE SINGLE FLIGHT** — one in-flight operation per recovery KIND (refresh grant; impersonation
unwind; terminal sign-out), awaited by the route guard, the `ErrorLink` and any future caller. Per
kind, not one global latch: an unwind and a grant are different operations with different outcomes,
and collapsing them would make one wait on the other for no reason.

Terminal sign-out is one of the three kinds, so `signingOut` MOVES out of
`aurora-graphql-auth.handler.ts` with `inFlightRefresh`. Leaving it behind would give the terminal
sign-out two latches and reinstate the defect class inside the fix. Two further reasons make the
coordinator the right owner. First, `signingOut` is a boolean reset in `finalize()`, and this
design already rejects that shape for the impersonation latch, because the flag is back to `false`
before the next callback runs. Second, the two callers need DIFFERENT outcomes from the same
decision: from the `ErrorLink` the terminal sign-out navigates to `/auth/sign-in`, while from the
route guard it MUST NOT navigate — `check()` runs inside `canActivate`, so `check()` returns
`false` and the router resolves the redirect (constraint 6). A decision that depends on the
caller's context belongs in the one place that knows both callers. After the move the handler owns
only the Basic-credentials header, which is not a recovery concern at all.

(b) **THE DECISION** — the table today spread across the `ErrorLink`'s ifs, the handler's ifs and
`check()`'s ifs, readable in one place. The inputs are: is the credential impersonated; is it
expired; is a stash present; is a refresh token present; does the operation's identity generation
still match. The outputs are: retry, terminate, refresh-then-retry, unwind, or sign out.

(c) **THE USER-FACING OUTCOME** — exactly one notice per recovery event, emitted by the coordinator.
This is what makes the silent-termination finding impossible: no branch can return before the notice,
because the notice is not on the branch — it is on the coordinator's single exit.

*Alternative considered and rejected:* leave the notice with each caller and add a test per branch.
Rejected because it is precisely the shape that regressed: an earlier round DID produce a toast for
the same input, and a later round's early `return` silently removed it while every test stayed green.

### Decision 3 — The boolean stamp becomes an IDENTITY GENERATION counter on `TokenStore`

`TokenStore` gains a `number` generation that increments exactly when the identity tuple
`(account, actor)` derived from the credential CHANGES. Worked example:

| Transition                | Tuple          | Generation |
| ------------------------- | -------------- | ---------- |
| sign-in                   | `(op, -)`      | 1          |
| begin impersonation       | `(op, target)` | 2          |
| refresh rotation          | `(op, target)` | 2 (unchanged) |
| end impersonation         | `(op, -)`      | 3          |
| begin impersonation again | `(op, target)` | 4          |

A refresh rotation keeps the tuple, so it does NOT increment and a retry after a successful refresh
stays legal — which is the whole point of transparent refresh. Every other transition increments:
sign-in, begin impersonation, end impersonation, clear.

`headersLink` stamps ONE NUMBER instead of the boolean. The coordinator compares the operation's
stamp against the current generation:

- **equal** → the credential is unchanged, so a live read of `isImpersonating()` IS authoritative and
  a retry is safe;
- **different** → the identity the operation was sent under is gone, so NEVER retry and NEVER unwind
  the current identity.

The coordinator re-checks the generation AFTER the refresh round trip and IMMEDIATELY BEFORE
`forward(operation)`. That closes the mirror-guard window by construction: today the guard is
evaluated when the 401 is HANDLED, not when the operation is RE-SENT, so an impersonation that
becomes active during `tryRefresh()`'s round trip lets `forward(operation)` re-run `headersLink` and
attach the target's Bearer to the operator's own request. The counter also separates impersonation #2
from impersonation #4 in the table above, so a late 401 can no longer unwind a DIFFERENT, still-valid
impersonation. The boolean stamp becomes redundant and is removed.

*Alternative considered and rejected:* stamp the impersonation's own identifier (the actor account
id). Rejected because it distinguishes actors, not SESSIONS: two consecutive impersonations of the
same target by the same operator would share a stamp, and that is exactly case #2-vs-#4. A monotonic
counter is also a `number`, so it needs no ACL and no double cast (HR-ACL-001).

### Decision 4 — Typed errors at every signing entry point, and a spec requirement to hold them

`openspec/specs/backend-authentication/spec.md` already requires that "a clear error is thrown stating
that token issuance is disabled in `none` mode" — a MESSAGE contract, which the existing test asserts
with a regex that `TokenIssuanceDisabledError` reproduces byte-identically. So the spec does NOT state
the TYPED contract, and a revert to `new Error(...)` would keep both the spec and the test satisfied.
A minimum delta requirement is therefore added to `backend-authentication`, and `signRefresh` and
`signHubSession` are typed alongside `signAccess`.

Typing all three rather than only `signAccess`: the contract is "issuance is disabled for the active
mode" and it applies at all three entry points. Leaving two untyped means a caller cannot distinguish
a mode limitation from a genuine signing failure — the exact asymmetry the error class was introduced
to remove, and the exact thing a message-regex test hides. `TokenIssuanceDisabledError` already
exists, so the cost is two throws and no new artifact.

The Jest spy-leak finding gets NO spec requirement: it is test-harness hygiene with no externally
observable behavior. It is covered by tasks (`restoreMocks` in `backend/package.json`'s `jest` block,
plus moving the inline restore into `afterEach`).

### Decision 5 — Test strategy and runners

**TDD is active for every hand-written change here** (`superpowers:test-driven-development`): the
failing test comes first, its failure is OBSERVED, then the implementation.

- **Frontend runner:** `pnpm --dir frontend exec ng test --include="<glob>"`.
  `pnpm --filter aurora-front test -- <pattern>` FAILS schema validation — do not use it.
  `tsc --noEmit` compiles ZERO files on this frontend (a FALSE green); verify types with
  `pnpm --filter aurora-front build`.
- **Frontend runner caveat:** the builder is Angular 22's `@angular/build:unit-test` over vitest with
  `isolate: false`, so `vi.mock()` of a module is FLAKY. Project convention: `vi.spyOn(instance)` plus
  `mockRestore()` in `afterEach`.
- **Backend runner:** `pnpm --filter aurora-back test -- <pattern>` (Jest).
- Never background a test run waiting for a notification: run it in the foreground with an explicit
  timeout and capture the exit code. Never pipe through `| tail` alone — it masks the exit code.

**Why the test discipline is a design decision, not a task detail.** Three consecutive fix rounds
passed with roughly 3500 green tests because their tests COULD NOT FAIL for the production scenario:
round 1's fixture gave every impersonation credential a `refreshToken: 'refresh'` default — a shape
production never creates — hiding a BLOCKER; round 2's `TokenStore` mock returned a CONSTANT access
token and its `stopImpersonation` stub mutated nothing, while the real one swaps the credential
synchronously; round 3's operator token expired at `+3600` (i.e. NOT expired), so the branch under
test short-circuited before reaching the defect. So the acceptance criteria on every test task are:

1. The fixture reproduces the STATE that caused the defect, not a convenient neighbour. When a type
   makes a field optional, exercise the variant WITHOUT that field.
2. RED is VERIFIED by reverting ONLY the line of the fix, and the failure message is RECORDED in the
   task.
3. A concurrency test drives the REAL entry point (the actual link chain / the actual coordinator)
   with N operations and a store that performs the real transitions. Calling a method directly N
   times against inert stubs proves nothing.
4. Two specific uncovered fixture combinations the investigation named MUST be added: (i) no existing
   test sets BOTH the operator token AND the impersonation token expired on a REAL `TokenStore`;
   (ii) no existing test drives two concurrent refresh calls — one via the guard's `check()`, one via
   the `ErrorLink` — against the same singleton.

### Decision 6 — Harness rules honored by construction

- **HR-PORTS-001, HR-BARRELS-001** — the coordinator is exposed through the `authentication` module
  barrel and resolved lazily from `graphql` through the captured `Injector`. Direction
  `graphql → authentication` preserved; no `@aurora → app` inversion; no deep-path adapter import.
- **HR-CODEGEN-001** — every touched frontend file has a template mirror; mirrors are regenerated
  with `node scripts/packager/publish.mjs`, never hand-edited, and `pnpm test:packager` gates it.
- **HR-ACL-001** — the generation is a `number`; no `as unknown as` anywhere.
- **HR-FLOWS-001, HR-PERSISTENCE-001, HR-MODES-001** — untouched by the approach (no new flow
  registration, no persistence delta, no defensive loops); recorded in `proposal.md`.
- `HR-MODGRAPH-001` does not govern (no backend module file is touched), but its rationale — a leaf
  module cannot import its consumers — is the same rule constraint 2 above enforces on the frontend.

No harness rule is derogated and none is violated, so no catalog edit and no `pnpm hr:generate` run is
part of this change.

## Risks / Trade-offs

- **The coordinator becomes a new single point of failure for every session recovery** → It is also
  the only place a defect can hide, which is the point: one file to review, one decision table to
  test exhaustively. Mitigated by the SPEC CONFORMITY pass and the `judgment-day` gate, both in fresh
  context.
- **Removing `signInUsingRefreshToken()` from the public surface is a breaking internal API** → It is
  a compile-time break, not a runtime one: TypeScript reports every caller. Both existing callers are
  rewritten in this change; `authentication-disabled.service.ts` follows the abstract class.
- **The generation counter is client-side state, so a hand-edited `localStorage` entry can desynchronize
  it** → The consequence of a mismatch is CONSERVATIVE by construction: a stamp that does not match
  means "never retry, never unwind", i.e. the operation surfaces its error to its caller. A tampered
  counter can cost a retry; it can never authorize a request under the wrong identity.
- **A generation that increments on `clear()` means a sign-out invalidates in-flight operations** →
  Intended. An operation issued under a session that has ended must not be re-sent.
- **`isolate: false` in the frontend runner makes module mocks flaky** → The convention
  (`vi.spyOn(instance)` + `mockRestore()` in `afterEach`) is stated in Decision 5 and is an explicit
  acceptance criterion on the test tasks, so a flaky green cannot be mistaken for a pass.
- **The backend guard still answers the same 401 for a missing token as for an expired one** → Left
  as-is on purpose (Non-Goals). The generation check makes the client correct without depending on
  the distinction, and narrowing the backend message is a separate security-surface change.
- **Six template mirrors must be regenerated in lockstep** → A forgotten `publish.mjs` run makes the
  scaffold ship the OLD recovery path. `pnpm test:packager` is a task, and the drift check runs in CI.

### Known limitation — the retry-once guard is not reachable by a test

`apollo.factory.ts` marks an operation `__refreshRetried` before asking for recovery, so a second
access-expiry 401 on the same operation terminates instead of starting a fresh grant. The spec
conformity pass found that the existing test for it passes for the WRONG reason: Apollo v4's
`forward()` re-emission does not re-enter `errorLink`, so a retried operation's second failure never
arrives at the guard, and the flag is not what stops the second grant.

The guard is kept — it is correct, cheap, and the behaviour it protects is required by
`frontend-transparent-token-refresh` ("Each operation is retried at most once"). What is recorded
here is that its test does not discriminate, and that this is a property of the transport, not of
the guard. Anyone who removes the flag on the grounds that "the test still passes" is reading a
green that was never measuring it. A real test needs a link-level harness that re-enters the error
link on a forwarded operation; building one is out of scope for this change.

## Migration Plan

1. Add the identity generation to `TokenStore` (test-first). It is additive: the boolean stamp still
   works, so nothing breaks mid-migration.
2. Introduce the coordinator with the single flight, the decision table and the notice, and move
   `signInUsingRefreshToken()` into it (test-first). Remove it from the abstract surface in the same
   step, so no window exists where two grant issuers coexist.
3. Point `check()`, the `ErrorLink` and the auth handler at the coordinator, and remove the boolean
   stamp and the silent `isImpersonating()` return.
4. Type the two remaining backend throws and replace the message regexes with class assertions; add
   `restoreMocks` and fix the inline spy restore.
5. Regenerate the template mirrors (`node scripts/packager/publish.mjs`) and verify
   `pnpm test:packager`.
6. Verification gates in fresh context: SPEC CONFORMITY, then `/security-review`, then `judgment-day`.

**Rollback:** the change is client-side plus two backend throws and test hygiene; there is no
migration, no schema change and no persisted-format change (the generation is derived, not stored), so
rollback is a plain revert of the commit range followed by a `publish.mjs` run.
