# Spec Delta

## ADDED Requirements

### Requirement: The frontend holds session state and no token

The frontend SHALL keep the state of the session in one store: whether the user is authenticated, the account id, the actor account id, the identity key and the expiry time. The state SHALL come only from the backend and SHALL live only in memory. The store SHALL have no transport dependency, so the Apollo factory can inject it without a cycle (HR-PORTS-001). No frontend code SHALL read or write an OAuth token.

#### Scenario: Reload

- **WHEN** the user reloads the page with a live session
- **THEN** the frontend reads `GET /auth/session` before the first guard decides, and the user stays signed in

#### Scenario: Impersonation comes from the backend

- **WHEN** the session state has an actor account id
- **THEN** the store reports an impersonated session

#### Scenario: No token in the frontend

- **WHEN** the frontend sources are inspected
- **THEN** no code decodes a JWT of the session or stores an access token or a refresh token

### Requirement: Credentials stored by earlier versions are deleted

At start, the frontend SHALL delete the `localStorage` entries where earlier versions stored the active and the stashed credentials. It SHALL NOT read or send their content.

#### Scenario: First start after the upgrade

- **GIVEN** a browser with credentials that an earlier version stored
- **WHEN** the new version starts
- **THEN** both entries are deleted and the user signs in again

### Requirement: Requests to the own backend carry the cookie and the identity key

Every request of the frontend to its own backend that needs a session SHALL be sent with credentials and with the header `X-Aurora-Session` set to the identity key at the time of the request. The Apollo factory SHALL read the key from the session store and SHALL NOT inject `AuthenticationService`. No request SHALL carry an `Authorization` header.

#### Scenario: GraphQL operation

- **WHEN** any GraphQL operation is sent
- **THEN** it is sent with credentials and `X-Aurora-Session`, and with no `Authorization` header

#### Scenario: Request to another host

- **WHEN** the frontend requests a resource of another host
- **THEN** the request has no `X-Aurora-Session` header and no credentials

### Requirement: AuthenticationService exposes behavior and no state

The `AuthenticationService` abstract class SHALL expose ONLY auth-related actions: `signIn`, `signOut`, `signUp`, `forgotPassword`, `resetPassword`, `check`, `impersonate`, `stopImpersonation`. It MUST NOT expose session state. Its adapters SHALL write to the session store only the state that the backend returned.

#### Scenario: signIn does not change the session state

- **WHEN** `signIn({ email, password })` succeeds
- **THEN** exactly one request reaches the sign-in endpoint with cookies enabled
- **AND** the session store is unchanged, because the browser session starts only when the callback completes

#### Scenario: signOut reports a failed call

- **WHEN** `signOut()` runs and `POST /auth/logout` fails
- **THEN** the returned observable errors and the session state is unchanged, because the backend did not confirm the end of the session

### Requirement: check reports whether the session is live

`check()` SHALL read the session state from the backend once per page load and SHALL answer from the store afterwards. It MUST NOT redirect and MUST NOT renew anything: the guard decides the navigation.

#### Scenario: check with a live session

- **WHEN** several guards call `check()` at once for the first time in a page with a live session
- **THEN** exactly one `GET /auth/session` request is sent
- **AND** each returned observable emits `true`

#### Scenario: check without a session does not navigate

- **WHEN** `check()` runs and the backend reports no session
- **THEN** the returned observable emits `false` and no navigation is performed from inside `check()`

### Requirement: Impersonation actions report the real result

`impersonate()` and `stopImpersonation()` SHALL call the backend endpoints and SHALL report whether the identity changed. Callers MUST check the result before they announce a change. After every identity change the current account and its permissions SHALL be reloaded explicitly for the new identity.

#### Scenario: stopImpersonation reports that nothing changed

- **WHEN** `stopImpersonation()` runs and the backend reports that the session is not impersonated
- **THEN** the returned observable emits `false`, the account is not reloaded and no navigation is performed

#### Scenario: An identity change reloads the account

- **WHEN** `impersonate()` or `stopImpersonation()` changes the identity
- **THEN** the current account and its permissions are reloaded for the new identity

### Requirement: Session state and authentication behavior have separate consumers

Any Angular component, guard, resolver, or service that READS session STATE SHALL inject the session store. Any consumer that CALLS auth BEHAVIOR (`signIn`, `signOut`, `signUp`, `forgotPassword`, `resetPassword`, `check`, `impersonate`, `stopImpersonation`) SHALL inject `AuthenticationService`. A consumer that needs both SHALL inject both.

#### Scenario: Component that needs both

- **WHEN** a component calls `signOut()` and also reads whether the session is impersonated
- **THEN** it injects both `AuthenticationService` and the session store

#### Scenario: State is not reachable through the behavior class

- **WHEN** TypeScript compiles a caller that reads session state from `AuthenticationService`
- **THEN** the compiler reports a type error

## REMOVED Requirements

### Requirement: TokenStore owns the access/refresh token state

**Reason**: The browser holds no token.

**Migration**: "The frontend holds session state and no token" replaces it. "Credentials stored by earlier versions are deleted" covers the stored entries.

### Requirement: apolloFactory injects TokenStore directly

**Reason**: No GraphQL operation carries an `Authorization` header.

**Migration**: "Requests to the own backend carry the cookie and the identity key" replaces it and keeps the no-cycle rule.

### Requirement: The frontend reads standard token claims and the RFC 6750 error code

**Reason**: The frontend reads no token claim. The backend reports the account and the actor.

**Migration**: `GET /auth/session` gives the identity. The error classification moves to `frontend-transparent-token-refresh`.

### Requirement: Token refresh is serialized across tabs

**Reason**: The browser sends no refresh grant.

**Migration**: `oauth-browser-session` serializes the renewal at the backend and detects an identity change between tabs.

### Requirement: AuthenticationService is purely behavioral

**Reason**: The class no longer renews, unwinds or reads tokens; the backend does it.

**Migration**: "AuthenticationService exposes behavior and no state" replaces it.

### Requirement: Consumers split by concern — state vs. behavior

**Reason**: The token store no longer exists.

**Migration**: "Session state and authentication behavior have separate consumers" replaces it.
