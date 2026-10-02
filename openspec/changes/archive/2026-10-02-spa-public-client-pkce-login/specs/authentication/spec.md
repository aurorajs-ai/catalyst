## MODIFIED Requirements

### Requirement: AuthenticationService is purely behavioral

The `AuthenticationService` abstract class under `@aurora/modules/authentication/shared/` SHALL expose ONLY auth-related actions: `signIn`, `signOut`, `signUp`, `forgotPassword`, `resetPassword`, `check`, `impersonate`, `stopImpersonation`. The class MUST NOT expose token state accessors (`accessToken`, `refreshToken`, `authenticated`, `getCredentials`) — those live in `TokenStore`. Concrete adapters (e.g. `AuthenticationAuroraAdapterService`) SHALL inject `TokenStore` and the transports they need (`HttpClient` for the REST sign-in, `Apollo` for impersonation), delegating every state mutation to `TokenStore.setCredentials` / `TokenStore.clear`.

`signIn(credentials)` SHALL only establish the hub session: it posts the credentials to the sign-in endpoint (capability `frontend-local-provider-login`) and emits `true` on success. It MUST NOT write or clear tokens — tokens reach `TokenStore` only through the authorization code redemption at `/auth/callback`, the refresh grant and the impersonation flow.

`signInUsingRefreshToken()` SHALL NOT be a member of this class. The refresh grant is owned exclusively by the session recovery coordinator, so that no caller can issue a grant outside the coordinator's single flight. A method left on this surface would be read as available by the next caller, and a second concurrent grant against a single-use refresh token ends the operator's session silently. Removing it is a compile-time break by design: TypeScript reports every caller.

`signOut()` SHALL revoke the refresh token the session actually owns. Because an impersonation credential has no refresh token of its own, signing out while impersonating SHALL first unwind the credential stack and then run the single, normal sign-out path against the operator's restored credentials — so the operator's real refresh token is revoked server-side rather than silently left valid, and BOTH slots still end empty. When no stashed session remains there is nothing to revoke and the sign-out SHALL clear locally, as for any session without a refresh token.

`check()` SHALL delegate every recovery decision to the session recovery coordinator and return an observable of `boolean`. It MUST NOT decide, or perform, a refresh, an unwind or a session clear on its own, and MUST NOT call the refresh grant directly. It reads the tokens from the injected `TokenStore` only to describe the situation it hands over. The observable behavior the coordinator SHALL produce on this path is unchanged from what this capability already requires: for a NON-impersonated session, a refresh when the access token is expired but a refresh token is present, and a cleared session when either token is absent; for an impersonated session — recognized through `TokenStore.isImpersonating()` — the missing refresh token MUST NOT be treated as the absence of a session, because the impersonation credential is access-token-only and non-renewable by design (BR-OAUTH-CREDENTIAL-004), so the session SHALL be reported as authenticated while that access token is unexpired and the credentials MUST NOT be cleared (clearing empties BOTH slots and would destroy the operator's stashed session, making the rollback impossible). When the impersonation access token IS expired, the coordinator SHALL unwind to the operator's stashed session and report it as authenticated, and SHALL clear only when there is no stashed session left to restore.

The guard path MUST NOT redirect. `check()` runs while a navigation is being resolved, so forcing a route would cancel the navigation the guard is about to allow; when the outcome is a terminal sign-out, `check()` SHALL report `false` and leave the redirect to the router.

`stopImpersonation()` SHALL report whether the rollback actually happened: `true` when the stashed session was restored, and `false` when no stash remained and therefore NOTHING changed — the active credential is still the impersonation token and the session is still impersonated. Callers MUST check it before announcing a return to the operator's own session; a hardcoded success turns every unwind attempt into a claim the client cannot honour.

Every unwind SHALL re-materialize the session-scoped state (the current account and its permissions) for the restored session, including the unwind the coordinator performs when `check()` detects the expiry itself — otherwise the credential is the operator's while the shell still renders the target's identity and a navigation filtered by the target's permissions. Re-materialization SHALL be an explicit reload, because a same-tick clear-then-set of the session signals produces no observable edge for a consumer to react to.

#### Scenario: The refresh grant is not reachable from AuthenticationService

- **WHEN** TypeScript compiles a caller that attempts `authenticationService.signInUsingRefreshToken()`
- **THEN** the compiler reports a type error, because the method is not a member of the class
- **AND** the caller is forced through `check()` or the coordinator, which share one in-flight grant

#### Scenario: check delegates the decision instead of taking it

- **WHEN** `authenticationService.check()` runs with an expired access token and a refresh token present
- **THEN** the recovery is performed by the coordinator's shared flight
- **AND** no refresh grant is issued by the adapter itself

#### Scenario: A terminal outcome on the guard path does not navigate

- **WHEN** `authenticationService.check()` resolves to a terminal sign-out
- **THEN** the returned observable emits `false`
- **AND** no navigation is performed from inside the guard

#### Scenario: stopImpersonation reports a rollback that did not happen

- **WHEN** `authenticationService.stopImpersonation()` runs while no stashed session remains
- **THEN** the returned observable emits `false`
- **AND** the active credential is unchanged and still impersonated
- **AND** the session-scoped state is NOT reloaded and no navigation is performed

#### Scenario: A guard-detected rollback re-materializes the session state

- **WHEN** `authenticationService.check()` unwinds an expired impersonation
- **THEN** the current account and its permissions are reloaded for the restored session
- **AND** the navigation the guard is resolving is not redirected

#### Scenario: signIn delegates state writes to TokenStore

- **WHEN** `authenticationService.signIn({ email, password })` succeeds
- **THEN** exactly one request reaches the sign-in endpoint with cookies enabled
- **AND** `tokenStore.setCredentials` and `tokenStore.clear` are NOT called
- **AND** the service does NOT touch `localStorage` directly

#### Scenario: signOut delegates state clearing to TokenStore

- **WHEN** a caller invokes `authenticationService.signOut()`
- **THEN** the service calls `tokenStore.clear()` exactly once
- **AND** the returned observable emits `true` and completes

#### Scenario: signOut while impersonating revokes the operator's own refresh token

- **WHEN** a caller invokes `authenticationService.signOut()` while an impersonated session is active and a stash exists
- **THEN** the revocation request carries the OPERATOR's refresh token, taken from the restored stash
- **AND** both the active and origin slots end empty
- **AND** when no stash exists, no revocation request is issued and the sign-out clears locally

#### Scenario: check delegates state reads to TokenStore

- **WHEN** `authenticationService.check()` runs
- **THEN** it reads `tokenStore.accessToken()` and `tokenStore.refreshToken()` to describe the situation it hands to the coordinator
- **AND** it does NOT read `localStorage` directly

#### Scenario: check keeps an impersonated session alive without a refresh token

- **WHEN** `authenticationService.check()` runs while the active credential is an unexpired impersonation credential with no refresh token
- **THEN** it reports the session as authenticated
- **AND** it does NOT clear the credentials
- **AND** the stashed operator session is still present afterwards

#### Scenario: check unwinds an expired impersonation instead of ending the session

- **WHEN** `authenticationService.check()` runs while the active impersonation credential is expired and a stashed operator session exists
- **THEN** the stashed session becomes the active one and the session is reported as authenticated
- **AND** the operator is informed that the impersonation ended

#### Scenario: AuthenticationService surface excludes state accessors

- **WHEN** TypeScript compiles a caller that attempts `authenticationService.accessToken`
- **THEN** the compiler reports a type error (`accessToken` is no longer a member of the class)
- **AND** the caller is forced to inject `TokenStore` instead

### Requirement: apolloFactory injects TokenStore directly

The Apollo factory at `@aurora/modules/graphql/apollo.factory.ts` SHALL inject `TokenStore` directly via `inject(TokenStore)` at factory-construction time. The `SetContextLink` callback SHALL read `tokenStore.accessToken()` to populate the `Authorization: Bearer ...` header, which is the only `Authorization` value any GraphQL operation carries. The factory MUST NOT inject `AuthenticationService`, MUST NOT use `Injector.get` for deferred lookups of auth services, and MUST NOT inject an `Injector` for the purpose of resolving auth state. No pluggable per-operation authorization handler exists: no GraphQL operation authenticates a client.

#### Scenario: Apollo factory constructs without circular dependency

- **WHEN** the application bootstraps and Angular constructs the Apollo client via the factory
- **THEN** the factory resolves `TokenStore` directly with no NG0200 error
- **AND** `AuthenticationService` is NOT required during Apollo construction

#### Scenario: SetContextLink reads the access token from TokenStore

- **WHEN** any GraphQL operation traverses the `SetContextLink` callback
- **THEN** the callback calls `tokenStore.accessToken()` to obtain the current token
- **AND** if the token is non-empty and not expired, the request's `Authorization` header is `Bearer <token>`

#### Scenario: Basic credentials handler wins over TokenStore

- **WHEN** any GraphQL operation is sent
- **THEN** its `Authorization` header is either absent or `Bearer <token>`, never `Basic …`
- **AND** the `@aurora/modules/graphql` barrel exports no `GRAPHQL_AUTH_HANDLER` token and no `GraphQLAuthHandler` type
