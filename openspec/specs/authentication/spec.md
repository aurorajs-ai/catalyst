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

The persisted localStorage key SHALL be `CREDENTIALS_KEY`, matching the value currently exported by `authentication.ts`. The persisted value SHALL be the base64-encoded JSON string of the `Credentials` shape (same encoding as today, to preserve backwards compatibility with already-stored sessions).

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

#### Scenario: Initial state hydrates from localStorage

- **WHEN** the TokenStore service is constructed AND `localStorage` already contains a valid base64-encoded credentials JSON under `CREDENTIALS_KEY`
- **THEN** `tokenStore.getCredentials()` returns the decoded `Credentials` object immediately, without waiting for any signal write

### Requirement: AuthenticationService is purely behavioral

The `AuthenticationService` abstract class under `@aurora/modules/authentication/shared/` SHALL expose ONLY auth-related actions: `signIn`, `signInUsingRefreshToken`, `signOut`, `signUp`, `forgotPassword`, `resetPassword`, `check`. The class MUST NOT expose token state accessors (`accessToken`, `refreshToken`, `authenticated`, `getCredentials`) — those live in `TokenStore`. Concrete adapters (e.g. `AuthenticationAuroraAdapterService`) SHALL inject both `Apollo` and `TokenStore`, delegating every state mutation to `TokenStore.setCredentials` / `TokenStore.clear`.

`check()` SHALL read both tokens from the injected `TokenStore` and return an observable of `boolean`, calling `signInUsingRefreshToken()` when the access token is expired but the refresh token is still valid, and `tokenStore.clear()` when both are absent or expired.

#### Scenario: signIn delegates state writes to TokenStore

- **WHEN** `authenticationService.signIn({ email, password })` succeeds and the OAuth mutation returns credentials
- **THEN** the service calls `tokenStore.setCredentials(returnedCredentials)` exactly once
- **AND** the service does NOT touch `localStorage` directly

#### Scenario: signOut delegates state clearing to TokenStore

- **WHEN** a caller invokes `authenticationService.signOut()`
- **THEN** the service calls `tokenStore.clear()` exactly once
- **AND** the returned observable emits `true` and completes

#### Scenario: check delegates state reads to TokenStore

- **WHEN** `authenticationService.check()` runs
- **THEN** it reads `tokenStore.accessToken()` and `tokenStore.refreshToken()` to determine the path
- **AND** it does NOT read `localStorage` directly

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
