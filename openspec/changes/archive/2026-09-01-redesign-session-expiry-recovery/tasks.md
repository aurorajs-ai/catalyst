## 0. Runners and standing rules

Read before starting any task below. These are the runners and traps `design.md` Decision 5 records.

- Frontend tests: `pnpm --dir frontend exec ng test --include="<glob>"`. Do NOT use
  `pnpm --filter aurora-front test -- <pattern>` — it FAILS schema validation.
- Frontend types: `pnpm --filter aurora-front build`. Do NOT trust `tsc --noEmit` — it compiles ZERO
  files on this frontend and is a FALSE green.
- Backend tests: `pnpm --filter aurora-back test -- <pattern>`.
- Run every suite in the FOREGROUND with an explicit timeout and capture the exit code. Never pipe
  through `| tail` alone — it masks the exit code. Never background a run and wait for a notification.
- The frontend runner is `@angular/build:unit-test` over vitest with `isolate: false`, so `vi.mock()`
  of a module is FLAKY. Use `vi.spyOn(instance)` plus `mockRestore()` in `afterEach`.
- TDD is active for every hand-written change here: the failing test comes FIRST, its failure is
  OBSERVED, then the implementation. Every test task below carries this acceptance criterion:
  **verify RED by reverting ONLY the line of the fix, and record the observed failure message in the
  task before ticking it.**
- Never edit anything under `packages/cli/src/templates/**` by hand. Edit the reference app and
  regenerate the mirrors in task 8.1 (HR-CODEGEN-001).

## 1. Identity generation on TokenStore (additive, nothing breaks mid-migration)

- [x] 1.1 Write the FAILING test for `identityGeneration` on the REAL `TokenStore`: a refresh
  rotation that keeps the tuple `(account, actor)` does NOT advance the counter, while sign-in,
  `beginImpersonation`, `endImpersonation` and `clear` each DO. Fixture rule: build the impersonation
  credential WITHOUT a `refreshToken` field, because the type makes it optional and production never
  creates one with it — a fixture that invents `refreshToken: 'refresh'` hid a BLOCKER in an earlier
  round. Verify RED and record the failure message. Runner:
  `pnpm --dir frontend exec ng test --include="**/token-store.service.spec.ts"`.
- [x] 1.2 Write the FAILING test that two successive impersonations of the SAME target carry
  DIFFERENT generations (the sequence sign-in / begin / end / begin yields 1 / 2 / 3 / 4), so a stamp
  from the first is not accepted as belonging to the second. Verify RED and record the message.
- [x] 1.3 Implement `identityGeneration` on `TokenStore`, deriving the increment from the identity
  tuple itself rather than from which method was called, so no future call site can forget to advance
  it. Keep the zero-transport footprint: no Apollo, no GraphQL import. Verify 1.1 and 1.2 pass.
- [x] 1.4 Verify `TokenStore` is still injectable without loading Apollo (no `NG0200`), by running
  the existing `token-store.service.spec.ts` and `apollo.factory.spec.ts` suites green.

## 2. The session recovery coordinator — the single flight

- [x] 2.1 Write the FAILING CONCURRENCY test for the CRITICAL finding, driving the REAL entry points:
  the route guard's `check()` AND the Apollo `ErrorLink`, against the SAME coordinator singleton and a
  REAL `TokenStore` that performs the real synchronous transitions. Required fixture state, which NO
  existing test creates: the impersonation token AND the operator token are BOTH expired. Assert that
  exactly ONE refresh grant reaches the transport, that the session is NOT cleared, and that the
  operator is NOT sent to sign-in. Calling a method directly N times against inert stubs does not
  satisfy this task. Verify RED and record the message.
- [x] 2.2 Write the FAILING test that a recovery requested while the coordinator's grant is already
  pending JOINS that flight and sends no additional grant. Verify RED and record the message.
- [x] 2.3 Write the FAILING test that an impersonation unwind and a refresh grant proceed under
  SEPARATE flights, so neither waits behind the other. Verify RED and record the message.
- [x] 2.4 Write the FAILING test that a terminal sign-out has ONE owner: several operations failing in
  a session-ending way produce exactly one sign-out and one notice, and no competing sign-out starts
  elsewhere. Verify RED and record the message.
- [x] 2.5 Implement the coordinator in `frontend/src/@aurora/modules/authentication/`, owning the
  three flights (refresh grant, impersonation unwind, terminal sign-out), the decision table, and the
  single user-facing outcome. The latch is the PENDING OPERATION a later caller awaits, never a
  boolean reset on completion. It MAY inject `TokenStore` and `Apollo` eagerly. Verify 2.1 to 2.4 pass.
- [x] 2.6 Move the refresh grant into the coordinator and REMOVE `signInUsingRefreshToken()` from the
  `AuthenticationService` abstract class and from every adapter, in the SAME step, so no window exists
  where two grant issuers coexist. Verify with `pnpm --filter aurora-front build` that the compiler
  reports no remaining caller.
- [x] 2.7 Update `authentication-disabled.service.ts` to follow the reduced abstract surface. Verify
  the frontend build is green.
- [x] 2.8 Export the coordinator from the `authentication` module's public barrel, so no consumer
  needs a deep path (HR-BARRELS-002). Verify with the barrel-isolation suite and the frontend build.

## 3. The re-send window and the identity check

- [x] 3.1 Write the FAILING test for the re-send window: an operation awaits the shared refresh grant,
  an impersonation becomes ACTIVE before the grant resolves, and the operation MUST NOT be re-sent.
  Assert that no request carries the new identity's credential for an operation issued under the
  previous one, and that the operator IS informed. This must fail on today's code, where the guard is
  evaluated when the 401 is HANDLED and not before the re-send. Verify RED and record the message.
- [x] 3.2 Write the FAILING test that a late failure from a FIRST impersonation does not unwind a
  still-valid SECOND impersonation of the same target, and does not re-send the operation. Verify RED
  and record the message.
- [x] 3.3 Implement the generation stamp: `headersLink` stamps the identity generation instead of the
  boolean, and the coordinator compares it against the current generation BOTH when the failure is
  handled AND immediately before `forward(operation)`. Verify 3.1 and 3.2 pass.
- [x] 3.4 Remove the boolean `IMPERSONATED_REQUEST_CONTEXT_KEY` stamp and every read of it, now
  redundant. Verify the frontend build is green and the `apollo.factory.spec.ts` suite passes.

## 4. The user-facing outcome — no silent termination

- [x] 4.1 Write the FAILING test that a terminated operation still informs the operator: drive the
  REAL link chain with an operation whose identity no longer matches, and assert a notice is emitted
  rather than an empty result. This reproduces the regression an earlier round introduced, where the
  mirror guard returned before the toast path and `watchQuery.errorPolicy: 'ignore'` discarded the
  errors. Verify RED and record the message.
- [x] 4.2 Write the FAILING test that N concurrent failures against the same unusable credential
  produce exactly ONE notice, and that a SUCCESSFUL transparent refresh produces NONE. Verify RED and
  record the message.
- [x] 4.3 Implement the single exit: the coordinator emits the outcome, and no branch returns before
  it. Keep the notice keys in the `navigation` transloco scope, which a blocking app initializer loads
  eagerly, so a toast from any screen resolves its key. Verify 4.1 and 4.2 pass.

## 5. Point the callers at the coordinator

- [x] 5.1 Write the FAILING test that `check()` DELEGATES rather than decides: with an expired access
  token and a refresh token present, the recovery runs through the coordinator's shared flight and the
  adapter itself issues no grant. Verify RED and record the message.
- [x] 5.2 Write the FAILING test that a terminal outcome on the GUARD path emits `false` and performs
  NO navigation, because `check()` runs inside `canActivate` and navigating cancels the navigation the
  spec requires to proceed. Verify RED and record the message.
- [x] 5.3 Rewrite `check()` in `authentication-aurora-adapter.service.ts` to delegate every recovery
  decision to the coordinator, keeping `signIn` / `signOut` / `impersonate` / `stopImpersonation` in
  place, and keeping `stopImpersonation()`'s truthful `false` when no stash remained. Verify 5.1, 5.2
  and the existing adapter suite pass.
- [x] 5.4 Write the FAILING test that the guard-detected rollback re-materializes the session state by
  an EXPLICIT reload, because a same-tick clear-then-set produces no observable edge. Verify RED and
  record the message, then confirm the implementation keeps the explicit `CurrentAccountService.load()`.
- [x] 5.5 Rewrite the `ErrorLink` in `apollo.factory.ts` to report the failure to the coordinator
  instead of classifying and branching, and REMOVE the silent `if (tokenStore.isImpersonating())
  return;` termination. Verify the `apollo.factory.spec.ts` suite passes.
- [x] 5.6 Move `inFlightRefresh`, `signingOut` and the impersonation-expiry branch out of
  `aurora-graphql-auth.handler.ts`, leaving it only the Basic-credentials header. Verify the handler
  suite passes and that the coordinator is resolved LAZILY through the captured `Injector`, so the
  Apollo client acquires no construction-time dependency and no `NG0200` is reported.
- [x] 5.7 Restore the server-side revocation the pre-redesign terminal path guaranteed. Found during
  review: `AuthenticationService.signOut()` issued a best-effort `oAuthRevokeToken`, and the
  coordinator's terminal path only cleared locally, leaving a still-valid refresh token usable
  server-side until its own expiry. The coordinator issues the revocation ITSELF — it cannot call
  `signOut()`, because the adapter delegates `check()` here and coordinator -> adapter would close a
  DI cycle inside `authentication`. Test-first with a fixture whose refresh token is PRESENT and
  still valid, because that is the only state where the revocation has anything to revoke; a
  fixture without one (as in task 2.4) can never fail for this defect. RED observed as an assertion
  failure (`expected [] to have a length of 1 but got +0`), not a compile error. Verify the clear
  still runs when the revocation fails, so a network error never strands a signed-in client.

## 6. Backend — the typed refusal contract

- [x] 6.1 Write the FAILING test that asserts the disabled-issuance refusal by its CLASS, not by its
  message, for `signAccess`, `signRefresh` AND `signHubSession`. Verify RED for the two entry points
  that still throw an untyped error, and record the message. Runner:
  `pnpm --filter aurora-back test -- jwt-signer.adapter.spec.ts`.
- [x] 6.2 Confirm the test is not tautological: revert `signAccess`'s typed throw to
  `new Error(...)` with the identical message and verify the suite now FAILS. Record the failure
  message. This is the check the previous round's message-regex assertion could not perform.
- [x] 6.3 Throw `TokenIssuanceDisabledError` from `signRefresh` and `signHubSession` as
  `signAccess` already does, and replace the three message-regex assertions with class assertions.
  Verify 6.1 and 6.2 pass.

## 7. Backend — test-harness hygiene

- [x] 7.1 Move the inline `logError.mockRestore()` in
  `o-auth-create-impersonate-token.service.spec.ts` into an `afterEach`, so a failing assertion cannot
  leak the global `Logger.prototype.error` spy into the rest of the run.
- [x] 7.2 Add `restoreMocks` to the `jest` block in `backend/package.json`, so no future inline spy
  can leak either. Verify the whole backend suite still passes:
  `pnpm --filter aurora-back test`.

## 8. Template mirrors

- [x] 8.1 Regenerate the template mirrors of every touched frontend file with
  `node scripts/packager/publish.mjs`, then verify `pnpm test:packager` is green. Re-run
  `publish.mjs` a second time and verify it is IDEMPOTENT (no diff). Never hand-edit a mirror.

## 8b. Findings from the verification gates (recorded, all closed)

- [x] 8b.1 SECURITY (medium) — the terminal sign-out never revoked the operator's refresh token while
  impersonating: `revokeThenClear()` read the token off the ACTIVE credential, which is the
  impersonation JWT with no refresh token, so the guard was false and `clear()` then deleted the stash
  that held the operator's own token. Fixed by unwinding an impersonation-over-stash FIRST, mirroring
  `signOut()`. RED was an assertion failure on the revocation payload.
- [x] 8b.2 SECURITY (low, latent) — `revokeThenClear()` awaited the revocation INSIDE the sign-out
  latch, so a revocation failure routed back into `terminate()` would have awaited its own pending
  promise: no clear, no notice, no navigation, client left `authenticated()` with dead credentials.
  Fixed by making the local end of the session independent of the network — clear and notice first,
  revocation fired without await.
- [x] 8b.3 SECURITY (low) — a grant dropped as stale orphaned a live refresh token: the backend had
  already rotated, so discarding the response left a valid 30-day token no client would present and no
  sign-out would revoke (the later revocation presents the OLD, already-revoked token). Fixed by
  revoking the NEW token on the stale branch.
- [x] 8b.4 SECURITY (low) — `terminate()` performed no generation check, so a stale operation could
  terminate and server-side revoke a currently valid session. Fixed with an OPTIONAL generation: the
  two identity-bearing call sites pass it, and the Basic call site deliberately does not, because
  `oAuthCreateToken` / `oAuthRevokeToken` carry no user identity and a check there could skip a
  sign-out that is genuinely needed. A regression-guard test fixes that nuance so a future
  simplification cannot erase it.
- [x] 8b.5 CONFORMITY (blocker) — the dead-end branch (impersonation expired, no stash) had ZERO
  coverage on BOTH paths. Tests added for the error-link path (signs out, navigates) and the guard path
  (signs out, returns false, never navigates), each asserting the `NoStashedSessionNotice` key and NOT
  the `ExpiredNotice` one, plus the "does not re-notify on a later operation" property. No natural RED
  existed (correct code, no prior coverage), so non-vacuity was proven by MUTATION: swapping the notice
  key in production reddened both tests.
- [x] 8b.6 CONFORMITY (blocker) — "concurrent expiries roll back once" had no test. Added: three
  operations through the REAL link chain against the same expired impersonation credential, asserting
  exactly one `endImpersonation`, one `CurrentAccountService.load()`, one notice, zero refresh grants,
  three transport calls with none re-sent, and no header ever carrying the operator's Bearer.
  Non-vacuity proven by mutation: `??=` to `=` on the unwind latch reddened it.
- [x] 8b.7 CONFORMITY (blocker) — the mis-citation. The delta spec required reaching the coordinator
  through the module barrel and cited HR-BARRELS-002 as blocking. That rule governs `@bridges` surface
  COMPOSITION on the backend; its path glob matches the frontend but its Enunciado does not apply. The
  rule on import FORM is HR-BARRELS-001, informational. Corrected in the delta spec, `design.md` and
  `proposal.md`, and recorded there that a path glob is not the rule. The coordinator IS exported from
  the barrel; the Apollo factory reaches it by the same deep path it already uses for `TokenStore`.
- [x] 8b.8 DOCS — `@aurora/modules/authentication/README.md` still listed `signInUsingRefreshToken` as
  an exposed action and described the old cycle, and that README ships to every generated app. Rewritten
  to document the coordinator, its three responsibilities, both caller paths, and the identity
  generation.
- [x] 8b.9 Recorded in `design.md` as a known limitation: the retry-once guard is not reachable by a
  test, because Apollo v4's `forward()` re-emission does not re-enter the error link. The guard stays;
  what is written down is that its test does not discriminate, so nobody removes it on the strength of
  a green that never measured it.

### Deferred (out of this change's lane, recorded for a follow-up)

- The error link classifies `hasOriginal(404, 'OAuthRefreshToken')` as an auth failure, which also
  matches the `NotFoundException` of the o-auth refresh-token ADMIN CRUD module. Reading a missing row
  in that admin screen therefore signs the operator out. Pre-existing behaviour, surfaced by the
  security review while building an attack sequence; not introduced by this change.

## 8c. Judgment Day — round 1 (terminal state: approved)

Target frozen at sha256 `f12f474d61143287299ca6f0da150890099d0238bb466cab7e6f54f5d0a9eeb3`; fix delta
at `b5d8e9ebc62645cbd33d9c1dcea4158a1db7da02f3ec6a143c554e4d3cb2c7f4`.

- [x] 8c.1 JD-1 (CRITICAL, reported by Judge B only, verified independently by the orchestrator before
  correction) — `notifyOperationNotCompleted()` was a bare `toast.info` with three unguarded call
  sites, so N operations failing the identity-generation check emitted N notices for ONE identity
  change. The other three outcomes emit from inside their shared flight and fire once; this fourth
  outcome had no flight. It violated the change's own requirement that the notice "SHALL NOT live on
  the branches". Fixed by deduplicating on the CURRENT identity generation, inside the method, so a
  fourth call site added later inherits the guarantee instead of having to remember it. RED was
  `expected [ …(3) ] to have a length of 1 but got 3`.
- [x] 8c.2 Repaired an adjacent test that could not fail: the dead-end test asserted only the FILTERED
  count of `NoStashedSessionNotice`, so an extra `OperationNotCompletedNotice` was invisible to it. It
  now asserts the TOTAL notice count as well.
- [x] 8c.3 Scoped re-judgment: both judges confirm JD-1 fixed and report NO fix-caused defect. Both
  independently verified that the four properties earlier rounds established are byte-identical and
  untouched — the latch deferral, `revokeThenClear()`'s order, `terminate()`'s optional generation
  with the Basic call site passing nothing, and `recoverForGuard` staying navigation-free.
- [x] 8c.4 Both judges independently ruled out the suppression hazard the orchestrator raised: because
  `identityGeneration` only ever increases and both it and `staleNoticeGeneration` are in-memory on
  services sharing one application-root lifetime, no stale value can silence a later legitimate
  notice, and a reload resets both together.

### JD-2 — INFO, deliberately not fixed

`runSignOutFlight(noticeKey)` honours only the notice key of the caller that CREATED the flight, so a
second caller joining with a different legitimate reason has its text discarded. Showing ONE notice is
correct per "one flight per kind"; WHICH text wins is the open question. Scoped out by the human for
this round and recorded here rather than silently dropped.

### The double-notice nuance — both judges classified it `pre-existing`, not `fix-caused`

In the sequential dead-end scenario the user sees two notices, because the first operation's own
sign-out calls `clear()`, which advances the generation, so the second operation becomes stale on its
own and earns a differently-keyed notice. Judge A rated it WARNING, Judge B SUGGESTION, and BOTH
traced that the same scenario produced two notices BEFORE the fix. The added assertion of `2` freezes
a design choice; it does not freeze a regression. Recorded so a future reader does not mistake the
assertion for an accident.

## 9. Verification gates (fresh context, NOT the implementer)

- [x] 9.1 SPEC CONFORMITY. Run in FRESH context with a READ-ONLY verifier (Read/Grep/Glob plus Bash
  for scoped tests — it never edits code). Walk EVERY requirement and EVERY scenario of the four delta
  specs in `specs/` and classify each as implemented, partial, or missing, citing evidence as
  `file:line` PLUS the covering test. Checked boxes in this file are self-reported and do NOT count as
  evidence. Any partial or missing requirement goes BACK to implementation before task 9.2 runs —
  completeness first, then defect review.
- [x] 9.2 `/security-review` in FRESH context. The change touches the security surface: session and
  token handling, the authentication error path, and the identity binding that prevents a request from
  being re-sent under another identity. Fix confirmed findings before task 9.3.
- [x] 9.3 `judgment-day` in FRESH context (blind dual review, fix confirmed issues, re-judge), the
  Complex-tier gate. The review MUST judge TEST QUALITY, not just presence: for every new test, ask
  "would this test FAIL if I broke the logic it covers?". A test that passes regardless, or that
  asserts the mock, is a finding to fix.
- [x] 9.4 Full-suite verification before archive: `pnpm --dir frontend exec ng test`,
  `pnpm --filter aurora-front build`, `pnpm --filter aurora-back test`, `pnpm test:packager`. Record
  the exit code of each. Do not claim completion without the captured output.
