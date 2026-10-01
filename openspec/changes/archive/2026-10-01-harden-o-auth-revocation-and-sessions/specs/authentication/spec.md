## ADDED Requirements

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
