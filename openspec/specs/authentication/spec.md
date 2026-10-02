# authentication Specification

## Purpose

This capability defines the contract for the Aurora frontend authentication subsystem, splitting token state (held by `TokenStore`) from authentication behavior (exposed by `AuthenticationService`), so that the Apollo GraphQL factory can read tokens without creating a circular dependency on the auth service.

## Requirements

### Requirement: TokenStore owns the access/refresh token state

A dedicated `TokenStore` service under `@aurora/modules/authentication/shared/` SHALL hold the credentials, access token, and refresh token as Angular signals, and SHALL be the single source of truth for token persistence to `localStorage`. The service MUST NOT inject Apollo, GraphQL, or any other transport layer — it depends only on Angular's `signal`/`computed` primitives and the browser's `localStorage` API. This zero-transport footprint is what enables it to be injected by the Apollo factory without creating a circular dependency (HR-PORTS-001).

The service SHALL expose:

- `accessToken: Signal<string>` — empty string when no credentials are stored.
- `refreshToken: Signal<string>` — empty string when no credentials are stored.
- `authenticated: Signal<boolean>` — computed; `true` iff credentials are non-null.
- `setCredentials(credentials: Credentials): void` — persists to localStorage AND updates the signal.
- `getCredentials(): Credentials | null` — synchronous read of the current value.
- `clear(): void` — removes from localStorage AND resets signals to empty state.
- `beginImpersonation(credentials: Credentials): boolean` — stashes the currently active credentials into the origin slot and installs `credentials` as the active session, returning `true`. It MUST refuse when the origin slot is already occupied, leaving both slots untouched and returning `false`, so a nested start can never destroy the operator's real session AND so the caller can distinguish a refused swap from a successful one — proceeding as if a refused swap succeeded (re-materializing session state, navigating away) would leave the ACTIVE credentials as the operator's own token while the UI behaves as though the target's session were active.
- `endImpersonation(): void` — restores the origin slot into the active credentials and empties the origin slot. It MUST be a no-op when the origin slot is empty.
- `isImpersonating: Signal<boolean>` — computed; `true` iff the ACTIVE access token carries an actor claim. It MUST derive from the token, not from the presence of the stash, so that a stale or hand-edited stash can never misreport the session.
- `hasStashedSession: Signal<boolean>` — computed; `true` iff the origin slot holds a session to roll back to. It exists so a caller can tell an unwindable impersonation from a dead-ended one BEFORE attempting it: `endImpersonation()` is a no-op with an empty stash and leaves the active impersonation token in place, so unwinding blindly would keep reporting an impersonated session that can never be restored. It MUST NOT be used as an authorization signal — `isImpersonating` keeps deriving from the token.
- `identityGeneration: Signal<number>` — a monotonic counter that identifies the SESSION IDENTITY the store currently holds. It SHALL increment exactly when the identity tuple `(account, actor)` derived from the active access token CHANGES, and SHALL NOT increment when a write leaves that tuple intact. A refresh rotation therefore keeps the generation, and sign-in, `beginImpersonation`, `endImpersonation` and `clear` each advance it. The store MUST derive the increment from the tuple itself rather than from which method was called, so no future call site can forget to advance it.

The generation is a `number` and carries no credential material, so it is safe to hand to the transport layer as an operation stamp. It is in-memory session state and MUST NOT be persisted: operations do not survive a reload, so a reload legitimately starts a fresh sequence.

The persisted localStorage key SHALL be `CREDENTIALS_KEY`, matching the value currently exported by `authentication.ts`. The persisted value SHALL be the base64-encoded JSON string of the `Credentials` shape (same encoding as today, to preserve backwards compatibility with already-stored sessions). The stashed original session SHALL be persisted under a second, distinct key with the same encoding, so an impersonated session survives a page reload and can always be unwound. `clear()` MUST empty BOTH slots, so signing out can never strand a stashed session in the browser.

#### Scenario: TokenStore is injectable without an Apollo dependency

- **WHEN** a service or factory calls `inject(TokenStore)` during construction of the Apollo client
- **THEN** Angular resolves the TokenStore without ever loading Apollo
- **AND** no `NG0200` circular dependency is reported

#### Scenario: setCredentials persists and emits

- **WHEN** a caller invokes `tokenStore.setCredentials({ accessToken: 'a', refreshToken: 'r' })`
- **THEN** `localStorage.getItem(CREDENTIALS_KEY)` returns the base64-encoded JSON of that object
- **AND** `tokenStore.accessToken()` returns `'a'`
- **AND** `tokenStore.authenticated()` returns `true`

#### Scenario: clear wipes state

- **WHEN** a caller invokes `tokenStore.clear()` while credentials exist
- **THEN** `localStorage.getItem(CREDENTIALS_KEY)` returns `null`
- **AND** `tokenStore.accessToken()` returns `''`
- **AND** `tokenStore.authenticated()` returns `false`
- **AND** the origin slot is empty

#### Scenario: Initial state hydrates from localStorage

- **WHEN** the TokenStore service is constructed AND `localStorage` already contains a valid base64-encoded credentials JSON under `CREDENTIALS_KEY`
- **THEN** `tokenStore.getCredentials()` returns the decoded `Credentials` object immediately, without waiting for any signal write

#### Scenario: beginImpersonation stacks the original session

- **WHEN** a caller invokes `tokenStore.beginImpersonation(impersonationCredentials)` while normal credentials are active
- **THEN** the previously active credentials are persisted in the origin slot
- **AND** `tokenStore.accessToken()` returns the impersonation access token
- **AND** the call returns `true`

#### Scenario: beginImpersonation refuses to nest

- **WHEN** `beginImpersonation` is invoked while the origin slot is already occupied
- **THEN** the call returns `false`
- **AND** both the active credentials and the origin slot are unchanged
- **AND** the caller can therefore tell the swap did not happen, rather than observing a false success

#### Scenario: endImpersonation restores the original session

- **WHEN** a caller invokes `tokenStore.endImpersonation()` while the origin slot holds credentials
- **THEN** those credentials become the active credentials
- **AND** the origin slot is empty

#### Scenario: endImpersonation without a stash is a no-op

- **WHEN** `endImpersonation` is invoked while the origin slot is empty
- **THEN** the call completes without error and the active credentials are unchanged

#### Scenario: Impersonation state is read from the token

- **WHEN** the active access token carries an actor claim
- **THEN** `tokenStore.isImpersonating()` returns `true`
- **AND** when the active access token carries no actor claim it returns `false`, regardless of what the origin slot contains

#### Scenario: A stacked session survives a reload

- **WHEN** the page is reloaded while an impersonated session is active
- **THEN** `tokenStore.accessToken()` returns the impersonation access token
- **AND** the origin slot still holds the operator's original credentials

#### Scenario: hasStashedSession reports whether the impersonation can be unwound

- **WHEN** an impersonation has been started
- **THEN** `tokenStore.hasStashedSession()` returns `true`
- **AND** after `endImpersonation()` or `clear()` it returns `false`

#### Scenario: A refresh rotation does not advance the identity generation

- **WHEN** `setCredentials` installs a rotated credential whose access token carries the same account and the same actor claim as the one it replaces
- **THEN** `tokenStore.identityGeneration()` returns the same value as before the write
- **AND** an operation stamped with that value is still recognized as belonging to the current identity

#### Scenario: Every identity transition advances the generation

- **WHEN** a sign-in, a `beginImpersonation`, an `endImpersonation` or a `clear` changes the identity tuple
- **THEN** `tokenStore.identityGeneration()` returns a value strictly greater than the previous one

#### Scenario: Two successive impersonations of the same target are distinguishable

- **WHEN** the operator impersonates a target, ends that impersonation, and impersonates the SAME target again
- **THEN** the generation recorded during the first impersonation differs from the generation of the second
- **AND** an operation stamped with the first is therefore not treated as belonging to the second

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

### Requirement: Consumers split by concern — state vs. behavior

Any Angular component, guard, resolver, or service that READS auth STATE (`accessToken`, `refreshToken`, `authenticated`, `getCredentials`) SHALL inject `TokenStore`. Any consumer that CALLS auth BEHAVIOR (`signIn`, `signInUsingRefreshToken`, `signOut`, `signUp`, `forgotPassword`, `resetPassword`, `check`) SHALL inject `AuthenticationService`. A consumer that needs both SHALL inject both — the two services are independent and may coexist freely in the same class.

Type errors at compile time SHALL catch state-reads through the old `AuthenticationService` surface (because those members are removed).

#### Scenario: Sign-in component injects both services

- **WHEN** a sign-in component needs to call `signIn(...)` and later read `tokenStore.authenticated()` to gate the UI
- **THEN** the component injects both `AuthenticationService` and `TokenStore`
- **AND** the compile succeeds without any cross-service workaround

#### Scenario: Guard injects only TokenStore

- **WHEN** an Angular route guard checks whether the user is authenticated
- **THEN** the guard injects ONLY `TokenStore` and reads `tokenStore.authenticated()`
- **AND** the guard does NOT inject `AuthenticationService` because no behavior is invoked

#### Scenario: Token migration is invisible to existing localStorage sessions

- **WHEN** a user has an existing session persisted under `CREDENTIALS_KEY` from before this refactor
- **THEN** after upgrading to the new code, `TokenStore` hydrates the same session on construction without any localStorage migration step
- **AND** the user remains signed in across the upgrade

### Requirement: The frontend reads standard token claims and the RFC 6750 error code

The frontend authentication subsystem SHALL derive the session identity from the standard access-token claims: the account from `sub` and the actor from `act.sub` (no `aci` fallback), and token expiry from `exp`. The Apollo error classification SHALL treat a GraphQL error whose original error carries `statusCode: 401` and `error: "invalid_token"` as a recoverable access-token rejection (the same recovery path the former `'OAuthAccessToken not allowed'` message triggered), and SHALL NOT depend on the error's `message` text. The BFF's own `{ accessToken, refreshToken }` contract and the stored token format are out of this requirement.

#### Scenario: Identity tuple from standard claims

- **WHEN** the token store holds an access token with `sub = "abc-123"` and `act.sub = "admin-9"`
- **THEN** the derived identity is `(account: "abc-123", actor: "admin-9")`

#### Scenario: Normal token has no actor

- **WHEN** the access token carries `sub` and no `act`
- **THEN** the derived actor is `null`

#### Scenario: invalid_token triggers access-token recovery

- **WHEN** a GraphQL response carries an error whose original error is `{ statusCode: 401, error: "invalid_token" }`
- **THEN** the client runs the same session-recovery path it ran for an expired access token

### Requirement: Token refresh is serialized across tabs

The frontend SHALL issue a refresh grant only while holding a cross-tab lock (Web Locks API, a single stable lock name). Inside the lock it SHALL re-read the stored credentials and compare the identity they carry (account and actor claims) with the identity the tab held. When the identity differs (a sibling tab started an impersonation or signed in as another user) the tab SHALL NOT adopt or refresh: it reloads to rehydrate from storage, and it SHALL NOT sign out or clear storage, so the shared origin stash survives. When the identity is the same and the stored refresh token differs from the one the failed request used, another tab already rotated it, so the stored pair is adopted; if the adopted access token is already expired, one refresh grant runs with the STORED refresh token, otherwise no refresh request is made. Otherwise the grant runs with the stored refresh token and its result is persisted before the lock is released. The backend keeps revoking the whole family on refresh-token reuse; the client never presents a rotated token.

#### Scenario: A sibling tab already rotated the token

- **GIVEN** tab A rotated the refresh token and stored the new pair
- **WHEN** tab B, still holding the old pair in memory, needs a refresh
- **THEN** tab B adopts the stored pair and sends no refresh request

#### Scenario: Nothing rotated meanwhile

- **WHEN** the stored refresh token equals the one in memory
- **THEN** exactly one refresh grant runs under the lock with that token and the result is persisted

#### Scenario: The adopted pair is already expired

- **GIVEN** a sibling tab rotated the token but the adopted access token is expired
- **WHEN** tab B needs a refresh
- **THEN** exactly one refresh grant runs under the lock with the stored refresh token and the result is persisted

#### Scenario: A sibling tab switched the identity

- **GIVEN** a sibling tab started an impersonation or signed in as a different user, so the stored credentials carry another identity
- **WHEN** tab B needs a refresh
- **THEN** tab B reloads, sends no refresh request, does not sign out, and leaves the stored credentials and the origin stash untouched
