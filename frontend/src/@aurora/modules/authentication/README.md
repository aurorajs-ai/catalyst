# `@aurora/modules/authentication`

## Architecture: state vs. behavior split

Authentication is split into two coordinated services with deliberately distinct responsibilities.

### `TokenStore` — state only

`shared/token-store.service.ts`. Holds the credentials, `accessToken`, `refreshToken`, and
`authenticated` signals. Owns localStorage I/O for the session under `CREDENTIALS_KEY`. **Zero
Apollo dependency.** Safe to inject from anywhere — including the Apollo factory itself.

Inject `TokenStore` when you need to READ auth state:

- Route guards checking `tokenStore.authenticated()`.
- Components gating UI on the current session.
- The Apollo factory's `SetContextLink` reading `tokenStore.accessToken()` for the `Authorization`
  header.

### `AuthenticationService` — behavior only

`shared/authentication.service.ts` (abstract) plus concrete adapters under `shared/adapters/`.
Exposes the USER-STARTED auth actions: `signIn`, `signOut`, `signUp`, `forgotPassword`,
`resetPassword`, `check`, `impersonate`, `stopImpersonation`.

It does NOT expose a refresh grant. Renewing a credential belongs to
`SessionRecoveryCoordinatorService` (below), which owns the only one.

Concrete adapters (`AuthenticationAuroraAdapterService`, `AuthenticationDisabledService`) inject
`Apollo` (impersonation mutation), `HttpClient` (the REST sign-in) and `TokenStore` (for state
persistence). Every state mutation goes through the store.

`signIn` only creates the hub session cookie (`POST /o-auth/sign-in`); it never touches the store.
Tokens arrive when `/auth/callback` redeems the authorization code of the PKCE request that
`authenticationLocalGuard` (or the sign-in page) starts.

Inject `AuthenticationService` when you need to CALL an auth action:

- Sign-in form's submit handler calling `signIn(...)`.
- Sign-out button calling `signOut()`.
- Route guards calling `check()` to validate / refresh on navigation.

### `SessionRecoveryCoordinatorService` — recovery only

`shared/session-recovery-coordinator.service.ts`. The single owner of "a credential is no longer
usable". It owns three things, and owning all three in one place is the point:

- **The single flight** — one pending operation per recovery kind (refresh grant, impersonation
  unwind, terminal sign-out), shared by every caller. The latch is the pending promise a later
  caller awaits, never a boolean reset on completion, which is already back to its initial value
  before the next failure callback runs.
- **The decision** — is the credential impersonated, is it expired, is a stash present, is a refresh
  token present, does the operation's identity generation still match.
- **The user-facing outcome** — exactly one notice per recovery event, on the coordinator's single
  exit. A notice that lived on the branches would go missing the next time someone added a branch.

It is the ONLY code that can issue a refresh grant. That is structural, not a convention: no other
surface exposes one, so no caller can start a second grant against a single-use refresh token.

Callers do not choose a recovery: they report a situation.

- The route guard's `check()` delegates to `recoverForGuard()`, which never navigates — `check()`
  runs inside `canActivate`, so forcing a route would cancel the navigation the guard is resolving.
- The Apollo `ErrorLink` reports a failed operation to `recoverForOperation(generation)`, passing
  the identity generation stamped on that operation when it was SENT. From there a terminal sign-out
  DOES navigate to `/auth/sign-in`.

### Identity generation — which session a request belongs to

`TokenStore.identityGeneration` is a counter that advances exactly when the identity tuple
`(account, actor)` derived from the active access token changes. A refresh rotation keeps the tuple,
so it does not advance and a retry after a transparent refresh stays legal; a sign-in, an
impersonation start, an impersonation end and a clear each advance it.

The Apollo headers link stamps the current generation on every operation. The coordinator compares
that stamp against the live value both when a failure is handled AND immediately before the
operation is re-sent. The second check is not redundant: a refresh is a network round trip, and an
impersonation can become active while it is in flight. Without it, re-sending re-runs the headers
link and attaches a different identity's credential to the original request.

The graphql side resolves the coordinator LAZILY through a captured `Injector`, for the same reason
the Apollo factory injects `TokenStore` rather than `AuthenticationService`: a construction-time
edge into the adapter's graph closes the cycle described below.

## Why the split

Originally `AuthenticationService` held both state and behavior. The Apollo factory needed the state
(`accessToken`) to populate the `Authorization` header; the service needed Apollo to call OAuth
mutations (`signIn`, `signInUsingRefreshToken`). Angular detected the cycle and threw
[`NG0200`](https://angular.dev/errors/NG0200).

A workaround using `Injector.get` for lazy lookup of `AuthenticationService` inside the Apollo link
callback existed for a while. It worked but was folk wisdom — neither Apollo's docs,
apollo-angular's docs, nor Angular's own NG0200 page documented the pattern. Angular's official
guidance was "refactor the dependencies to not be reliant on one another".

This module's current shape implements that refactor. The Apollo factory now injects `TokenStore`
directly (zero cycle); `AuthenticationService` injects `TokenStore` + `Apollo` and orchestrates the
OAuth mutations.

The full rationale, alternatives considered, and migration plan are recorded in the archived
OpenSpec change `split-token-store-from-authentication-service` under
`openspec/changes/archive/<date>-split-token-store-from-authentication-service/`.

## Consumer cheatsheet

| Need                                                  | Inject                      |
| ----------------------------------------------------- | --------------------------- |
| Read `accessToken` / `refreshToken` / `authenticated` | `TokenStore`                |
| Persist new credentials after an external flow        | `TokenStore.setCredentials` |
| Wipe session on sign-out from a guard                 | `TokenStore.clear`          |
| Call `signIn(email, password)`                        | `AuthenticationService`     |
| Call `signOut()`                                      | `AuthenticationService`     |
| Call `check()` from a guard                           | `AuthenticationService`     |
| Both (e.g., sign-in form gating UI on auth state)     | both — they are independent |

## Forbidden coupling

- `TokenStore` MUST NOT inject Apollo, HttpClient, or any transport. Keep it pure state. The Apollo
  factory depends on this contract.
- Application code MUST NOT inject `TokenStore` to write tokens directly except in the narrow
  "external auth callback" case (e.g., OAuth authorization-code callback guard receiving credentials
  from a non-Apollo HTTP endpoint). All OAuth mutation flows go through `AuthenticationService`.
