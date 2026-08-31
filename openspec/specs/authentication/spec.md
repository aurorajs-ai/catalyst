# authentication Specification

## Purpose

This capability defines the contract for the Aurora frontend authentication subsystem, splitting token state (held by `TokenStore`) from authentication behavior (exposed by `AuthenticationService`), so that the Apollo GraphQL factory can read tokens without creating a circular dependency on the auth service.

## Requirements

### Requirement: TokenStore owns the access/refresh token state

A dedicated `TokenStore` service under `@aurora/modules/authentication/shared/` SHALL hold the credentials, access token, and refresh token as Angular signals, and SHALL be the single source of truth for token persistence to `localStorage`. The service MUST NOT inject Apollo, GraphQL, or any other transport layer — it depends only on Angular's `signal`/`computed` primitives and the browser's `localStorage` API. This zero-transport footprint is what enables it to be injected by the Apollo factory without creating a circular dependency.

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

### Requirement: AuthenticationService is purely behavioral

The `AuthenticationService` abstract class under `@aurora/modules/authentication/shared/` SHALL expose ONLY auth-related actions: `signIn`, `signInUsingRefreshToken`, `signOut`, `signUp`, `forgotPassword`, `resetPassword`, `check`, `impersonate`, `stopImpersonation`. The class MUST NOT expose token state accessors (`accessToken`, `refreshToken`, `authenticated`, `getCredentials`) — those live in `TokenStore`. Concrete adapters (e.g. `AuthenticationAuroraAdapterService`) SHALL inject both `Apollo` and `TokenStore`, delegating every state mutation to `TokenStore.setCredentials` / `TokenStore.clear`.

`signOut()` SHALL revoke the refresh token the session actually owns. Because an impersonation credential has no refresh token of its own, signing out while impersonating SHALL first unwind the credential stack and then run the single, normal sign-out path against the operator's restored credentials — so the operator's real refresh token is revoked server-side rather than silently left valid, and BOTH slots still end empty. When no stashed session remains there is nothing to revoke and the sign-out SHALL clear locally, as for any session without a refresh token.

`check()` SHALL read the tokens from the injected `TokenStore` and return an observable of `boolean`. For a NON-impersonated session it SHALL call `signInUsingRefreshToken()` when the access token is expired but a refresh token is present, and `tokenStore.clear()` when either token is absent. For an impersonated session — recognized through `TokenStore.isImpersonating()` — the missing refresh token MUST NOT be treated as the absence of a session: the impersonation credential is access-token-only and non-renewable by design, so `check()` SHALL report the session as authenticated while that access token is unexpired, and MUST NOT clear the credentials (clearing empties BOTH slots and would destroy the operator's stashed session, making the rollback impossible). When the impersonation access token IS expired, `check()` SHALL unwind to the operator's stashed session and report it as authenticated, and SHALL clear only when there is no stashed session left to restore.

`stopImpersonation()` SHALL report whether the rollback actually happened: `true` when the stashed session was restored, and `false` when no stash remained and therefore NOTHING changed — the active credential is still the impersonation token and the session is still impersonated. Callers MUST check it before announcing a return to the operator's own session; a hardcoded success turns every unwind attempt into a claim the client cannot honour.

Every unwind SHALL re-materialize the session-scoped state (the current account and its permissions) for the restored session, including the unwind `check()` performs when it detects the expiry itself — otherwise the credential is the operator's while the shell still renders the target's identity and a navigation filtered by the target's permissions. On that guard-detected path the client MUST NOT redirect: `check()` runs while a navigation is being resolved, so forcing a route would cancel the navigation the guard is about to allow.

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

- **WHEN** `authenticationService.signIn({ email, password })` succeeds and the OAuth mutation returns credentials
- **THEN** the service calls `tokenStore.setCredentials(returnedCredentials)` exactly once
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
- **THEN** it reads `tokenStore.accessToken()` and `tokenStore.refreshToken()` to determine the path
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

The Apollo factory at `@aurora/modules/graphql/apollo.factory.ts` SHALL inject `TokenStore` directly via `inject(TokenStore)` at factory-construction time. The `SetContextLink` callback SHALL read `tokenStore.accessToken()` to populate the `Authorization: Bearer ...` header. The factory MUST NOT inject `AuthenticationService`, MUST NOT use `Injector.get` for deferred lookups of auth services, and MUST NOT inject an `Injector` for the purpose of resolving auth state.

The factory MAY continue to inject the pluggable `GRAPHQL_AUTH_HANDLER` token for the Basic credentials case (`oAuthCreateCredentials` login operation). When the handler returns a non-null Authorization header, that header wins over the TokenStore-derived Bearer header.

#### Scenario: Apollo factory constructs without circular dependency

- **WHEN** the application bootstraps and Angular constructs the Apollo client via the factory
- **THEN** the factory resolves `TokenStore` directly with no NG0200 error
- **AND** `AuthenticationService` is NOT required during Apollo construction

#### Scenario: SetContextLink reads the access token from TokenStore

- **WHEN** any GraphQL operation traverses the `SetContextLink` callback
- **THEN** the callback calls `tokenStore.accessToken()` to obtain the current token
- **AND** if the token is non-empty and not expired, the request's `Authorization` header is `Bearer <token>`

#### Scenario: Basic credentials handler wins over TokenStore

- **WHEN** the operation is `oAuthCreateCredentials` and `GRAPHQL_AUTH_HANDLER.getAuthorizationHeader('oAuthCreateCredentials')` returns a non-null Basic header
- **THEN** the request's `Authorization` header carries the Basic value
- **AND** the TokenStore Bearer branch is NOT taken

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
