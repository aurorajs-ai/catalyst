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
