## Why

Four actors independently decide what happens when a credential is no longer usable, and each keeps
its own latch: the Apollo `ErrorLink` (`apollo.factory.ts`) classifies the 401 and picks the branch,
the GraphQL auth handler (`aurora-graphql-auth.handler.ts`) owns `inFlightRefresh` and `signingOut`,
the authentication adapter's `check()` decides refresh / rollback / clear and calls
`signInUsingRefreshToken()` directly, and `TokenStore` holds the state all three read. Wiring the
impersonation credential's expiry into that path took three fix rounds; each round fixed its target
and introduced a new defect in the same area, and a blind dual review ended ESCALATED with six live
findings. They are one structural problem, not six bugs: nobody owns the recovery decision, so every
new branch has to re-derive it and every latch is only correct for the caller that installed it.

The most expensive symptom is a live double refresh grant. In `check()` the identity swap
(`endImpersonation()`) is synchronous and happens BEFORE `currentAccount.load()`, so the
`iamMeAccount` query goes out stamped as non-impersonated and with no `Authorization` header
(`headersLink` omits the Bearer when the token is locally expired). The backend JWT guard throws the
SAME `UnauthorizedException({ statusCode: 401, message: 'OAuthAccessToken not allowed' })` for a
MISSING token as for an expired one, so the `ErrorLink` classifies it as access expiry and calls
`tryRefresh()` — grant A, coalesced by `inFlightRefresh`. Meanwhile the recursive `check()` reaches
`signInUsingRefreshToken()` directly — grant B, which never touches `inFlightRefresh`. The backend
marks the refresh token revoked on first use, so the loser gets `InvalidGrantError` (HTTP 400
`invalid_grant`, no message and no translation key, by RFC 6819 design), whose `catchError` calls
`tokenStore.clear()` while its own `skipGlobalErrors: ['invalid_grant']` suppresses the toast: the
operator is SILENTLY signed out. A 401 round trip is cheaper than a token grant, so the loser
usually reads the pre-rotation refresh token — the race is the LIKELY case, not the unlikely one.

The hazard is wider than impersonation. `check()` bypasses `inFlightRefresh` on EVERY expired-operator
navigation, so any unrelated operation already in flight that 401s during that navigation produces
the same double grant. Fixing the impersonation instance alone would leave the class intact.

## What Changes

- **A new SESSION RECOVERY COORDINATOR** under
  `frontend/src/@aurora/modules/authentication/`, owning three things that today are spread across
  four files: (a) THE SINGLE FLIGHT — one in-flight operation per recovery kind, awaited by the route
  guard, the `ErrorLink` and any future caller; (b) THE DECISION — the table currently scattered
  across the `ErrorLink`'s ifs, the handler's ifs and `check()`'s ifs, readable in one place; (c) THE
  USER-FACING OUTCOME — exactly one notice per recovery event, emitted by the coordinator, so no
  branch can return before the notice.
- **BREAKING (internal API): `signInUsingRefreshToken()` MOVES into the coordinator and LEAVES the
  public surface of `AuthenticationService`.** The coordinator becomes the only code that can issue a
  refresh grant. The adapter keeps the user-started flows (`signIn`, `signOut`, `impersonate`,
  `stopImpersonation`) and DELEGATES `check()` to the coordinator. A coordinator that merely wrapped a
  still-public method would leave the bypass reachable by a future caller; no caller can bypass the
  single flight if no other code can issue a grant.
- **The boolean impersonation stamp becomes an IDENTITY GENERATION counter on `TokenStore`.** The
  counter increments exactly when the identity tuple `(account, actor)` derived from the credential
  CHANGES. A refresh rotation keeps the tuple, so it does NOT increment and a retry stays legal;
  sign-in, begin impersonation, end impersonation and clear all increment. `headersLink` stamps ONE
  NUMBER instead of the boolean; the coordinator compares the operation's stamp against the current
  generation (equal → the credential is unchanged, a live `isImpersonating()` read is authoritative
  and a retry is safe; different → the identity the operation was sent under is gone, so NEVER retry
  and NEVER unwind the current identity). The generation is re-checked AFTER the refresh round trip
  and IMMEDIATELY BEFORE `forward(operation)`. The boolean stamp becomes redundant and is removed.
- **The mirror guard's silent termination is removed.** Today `if (tokenStore.isImpersonating())
  return;` terminates the operation before the toast path, and `defaultOptions.watchQuery.errorPolicy:
  'ignore'` drops the errors, so an affected list renders EMPTY with no indication of failure. Since
  the coordinator owns the notice, no path can return without emitting one.
- **The typed-error contract at the producing end gains a spec requirement and a real assertion.**
  `jwt-signer.adapter.spec.ts` asserts `rejects.toThrow(/token issuance disabled.*OAUTH_STRATEGY=aurora-hub/i)`
  — a regex on the MESSAGE that `TokenIssuanceDisabledError` reproduces byte-identically, so reverting
  the throw to `new Error(...)` keeps the test green. `signRefresh` and `signHubSession` in the same
  file still throw plain `new Error(...)`: all three are typed and all three get a class assertion.
- **Backend test hygiene.** `jest.spyOn(Logger.prototype, 'error')` in
  `o-auth-create-impersonate-token.service.spec.ts` is restored inline, so a failing assertion leaks
  the global spy into the rest of the run; `backend/package.json`'s `jest` block sets neither
  `restoreMocks` nor `resetMocks`.

### Out of scope

- **The backend impersonation flow** (handler, service, vetoes, deny-list, audit row, migration). It
  survived all three review rounds with no new defect. Only the two test-quality findings touch
  backend files, and only as this path's test contract.
- **Masking the unmasked `token` / `code` columns of `o-auth/access-token` and `o-auth/refresh-token`,
  and hashing refresh tokens.** A real gap, already recorded as a separate deferred change.
- **Any direct edit under `packages/cli/src/templates/**`.** Every frontend file this change touches
  has a byte-identical template mirror that does NOT auto-propagate: the reference app is edited, then
  `node scripts/packager/publish.mjs` regenerates the mirrors.
- **Reintroducing a revoke step for the impersonation credential.** It has no refresh token, its TTL
  is the security bound, and access-token validation is stateless server-side, so there is nothing to
  revoke.

## Capabilities

### New Capabilities

None. The redesign codifies behavior that three existing capabilities already claim; it introduces no
new capability.

### Modified Capabilities

- `authentication`: `check()` delegates to the coordinator; `signInUsingRefreshToken()` leaves the
  public surface of `AuthenticationService`; `stopImpersonation()` keeps its truthful `false`.
- `frontend-transparent-token-refresh`: ONE owner issues the refresh grant, ONE flight per recovery
  kind, every entry point awaits the same flight, and a second concurrent recovery request never
  produces a second grant.
- `frontend-account-impersonation`: the identity generation replaces the boolean stamp, the generation
  check runs BEFORE `forward()` as well as at handling time, and exactly one user-facing notice is
  emitted per recovery event with no branch that returns before it.
- `backend-authentication`: token issuance disabled by the active mode is signalled by a TYPED error
  from every signing entry point, not only by a message.

## Business rules affected

- **BR-OAUTH-CREDENTIAL-001** — `mantiene`. The three anti-escalation vetoes are untouched. Referenced
  because the change edits `o-auth-create-impersonate-token.service.spec.ts`, a file the rule cites.
- **BR-OAUTH-CREDENTIAL-002** — `mantiene`. The rule states the impersonation credential is
  access-token-only, short-TTL and NON-RENEWABLE; the redesign reaffirms it. The coordinator never
  issues a grant for an impersonation credential and no revoke step is introduced. The change edits
  `jwt-signer.adapter.ts` and `jwt-signer.adapter.spec.ts` (both cited by the rule) only to type the
  remaining two throws and assert the class instead of the message — the TTL semantics are unchanged.
- **BR-OAUTH-CREDENTIAL-003** — `mantiene`. The audit-row assertions stay exactly as they are; only
  the `Logger.prototype` spy restoration in the cited spec file is made failure-safe.
- **BR-IAM-ACCOUNT-001** — `mantiene`. The `refresh_token` grant keeps recomputing `dPermissions` on
  every issuance. The change moves WHICH client code may issue that grant; it does not touch the grant
  or the loader port.

No contradiction was found: every rule above constrains the BACKEND issuance path, and the redesign
changes the CLIENT's recovery ownership. Nothing in the catalog says a second client-side grant is
legitimate, so removing the second one extends no rule and derogates none.

### Nuevas

None. The identity-generation counter and the recovery single flight are client-side mechanisms with
no aggregate to attach to; the domain invariant they protect (the impersonation credential cannot be
renewed) is already BR-OAUTH-CREDENTIAL-002.

## Harness rules applicable

Touched paths: `frontend/src/@aurora/modules/authentication/**`, `frontend/src/@aurora/modules/graphql/**`,
`backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/**`,
`backend/src/@app/o-auth/flows/application/impersonate-token/services/*.spec.ts`,
`backend/package.json`, and the regenerated mirrors under `packages/cli/src/templates/frontend/**`.

- **HR-BARRELS-001** (informational) — COMPLY with one recorded exception. The coordinator is
  exported from `@aurora/modules/authentication`'s public barrel, so it is part of the module's
  declared surface. The Apollo factory reaches it by deep path, exactly as it already reaches
  `TokenStore` and `isTokenExpired` — the factory is the module's transport-facing consumer and
  importing the full barrel would pull the module's guards, provider and adapters into its module
  graph for no benefit. The rule is informational and this follows its established frontend usage;
  no NEW deep-path pattern is introduced.
- **HR-BARRELS-002** (blocking) — DOES NOT GOVERN. Its `byPath` glob matches
  `frontend/src/@aurora/**`, but its Enunciado governs the surface COMPOSITION of a
  `@bridges/<bc>/<module>` on the backend — what a module barrel exports versus what its
  `adapters/` sub-barrel exports. It says nothing about a frontend `@aurora/modules` import. The
  rule that governs the FORM of an import is HR-BARRELS-001, declared above. Recorded explicitly
  because an earlier draft of this proposal cited 002 as COMPLY on the strength of the path glob
  alone; a path glob is not the rule.
- **HR-PORTS-001** (blocking) — COMPLY. Direction `graphql → authentication` is preserved and never
  inverted; the coordinator injects `TokenStore` and `Apollo` eagerly and is itself resolved lazily
  from the graphql side, so no `@aurora → app` inversion and no construction-time cycle appears.
- **HR-MODES-001** (informational) — COMPLY. The session-recovery ownership is framework work under
  `@aurora`, declared as such; the backend edits are YAGNI-scoped to the two findings and add no
  defensive loop.
- **HR-CODEGEN-001** (blocking) — COMPLY. No `@aurora-catalyst-generated` file is bypassed with a
  parallel copy; the template mirrors are regenerated with the packager, never hand-edited.
- **HR-PERSISTENCE-001** (blocking) — COMPLY. No update payload and no persistence delta is computed
  anywhere in this change.
- **HR-FLOWS-001** (blocking) — COMPLY. The hand-written OAuth token flow keeps its single composite
  handler and its barrel-and-spread registration; only a spec file under it is edited.
- **HR-ACL-001** (blocking, content-blocked) — COMPLY. No `as unknown as` double cast is introduced;
  the identity generation is a `number` on `TokenStore` and the operation stamp is read as such.

`HR-MODGRAPH-001` does not govern: it binds
`backend/src/@aurora/modules/authentication/*.module.ts`, and no module file is touched. Its frontend
analogue — the lazy-`Injector` rule that keeps `Apollo → AuthenticationService → Apollo` from closing
— is a hard constraint of this design and is documented in `design.md`.

## Impact

**Frontend, `@aurora/modules/authentication/`**

- NEW: the session recovery coordinator (single flight, decision table, one notice per event).
- `shared/authentication.service.ts` — `signInUsingRefreshToken()` removed from the abstract surface.
- `shared/adapters/authentication-aurora-adapter.service.ts` — `signInUsingRefreshToken()` moves out;
  `check()` delegates to the coordinator; `signIn` / `signOut` / `impersonate` / `stopImpersonation`
  stay, and `stopImpersonation()` keeps reporting `false` truthfully.
- `shared/token-store.service.ts` — identity generation counter added, incremented on every identity
  transition and NOT on a refresh rotation.
- `shared/adapters/authentication-disabled.service.ts` — its surface follows the abstract class.

**Frontend, `@aurora/modules/graphql/`**

- `apollo.factory.ts` — `headersLink` stamps the generation instead of the boolean; the `ErrorLink`
  stops classifying and branching and hands the failure to the coordinator; the silent
  `isImpersonating()` return is removed.
- `handlers/aurora-graphql-auth.handler.ts` — `inFlightRefresh`, `signingOut` and the
  impersonation-expiry branch ALL move to the coordinator. The handler keeps only the
  Basic-credentials header, which is not a recovery concern. Leaving `signingOut` behind would
  give the terminal sign-out TWO latches — the very shape this change removes — and the two
  callers need different outcomes: from the `ErrorLink` the sign-out navigates to `/auth/sign-in`,
  while from the route guard it MUST NOT navigate, because `check()` runs inside `canActivate`.

**Backend**

- `@aurora/modules/authentication/infrastructure/strategies/local-provider/jwt-signer.adapter.ts` —
  `signRefresh` and `signHubSession` throw `TokenIssuanceDisabledError` like `signAccess`.
- the same directory's `.spec.ts` — class assertions instead of message regexes, for all three.
- `@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts`
  — the `Logger.prototype` spy is restored in `afterEach`, not inline.
- `package.json` — the `jest` block gains `restoreMocks` so a failing assertion cannot leak a spy.

**Tooling**

- `node scripts/packager/publish.mjs` regenerates every touched frontend template mirror, and
  `pnpm test:packager` must stay green.

**Not affected**

- The backend impersonation flow's production code, the OAuth grant services, the guards, the
  database schema, and every bounded context under `frontend/src/app/domains/`.
