## ADDED Requirements

### Requirement: The REST impersonation response uses RFC 6749 member names

`POST /api/o-auth/impersonate` MUST answer HTTP 200 with the body `{ "access_token": <jwt>, "token_type": "Bearer", "expires_in": <seconds> }` (RFC 6749 §5.1 member names) and no other member; in particular no `refresh_token`. The GraphQL mutation `oAuthCreateImpersonateToken` keeps its camelCase fields `accessToken`, `tokenType`, `expiresIn`. Both transports return the same token from the same composite handler. The issued token carries the actor as `act.sub` and the target as `sub` (claim set defined by `oauth-token-issuance`, "JWT payload contains only minimal claims"), and like every access token it is revocable through its `jti` row.

#### Scenario: REST body uses snake_case members

- **WHEN** an authorized client calls `POST /api/o-auth/impersonate` for an eligible target
- **THEN** the response body has exactly the keys `access_token`, `token_type`, `expires_in`
- **AND** `token_type` is `"Bearer"`

#### Scenario: GraphQL keeps its field names

- **WHEN** an authorized client calls `oAuthCreateImpersonateToken`
- **THEN** the result exposes `accessToken`, `tokenType`, `expiresIn`

#### Scenario: Impersonation token names target and actor with standard claims

- **WHEN** an administrator `admin-9` impersonates account `abc-123`
- **THEN** the issued token's `sub` is `"abc-123"` and its `act.sub` is `"admin-9"`
- **AND** it carries no `aci` claim

### Requirement: Ending an impersonation revokes its access token

When the frontend ends an impersonation (stop impersonation, sign-out or session recovery while impersonating), it SHALL revoke the impersonation access token through the revoke flow with `tokenTypeHint` `access_token` before restoring or clearing the operator session. The revocation is best-effort: the local unwind never waits for or depends on it.

#### Scenario: Stopping an impersonation revokes the impersonation token

- **GIVEN** an operator impersonating an account
- **WHEN** the operator stops the impersonation
- **THEN** the impersonation access token is sent to the revoke flow with `tokenTypeHint = "access_token"`
- **AND** the operator's own credentials are restored regardless of the outcome of that call

#### Scenario: A stale stash behind the operator's own token revokes nothing

- **GIVEN** an origin stash left in storage while the ACTIVE access token carries no `act` claim
- **WHEN** stop impersonation is invoked
- **THEN** it reports failure, sends no revoke request and leaves the active credentials untouched

#### Scenario: Signing out while impersonating revokes both credentials

- **WHEN** the operator signs out during an impersonation
- **THEN** the impersonation access token is revoked as an access token and the operator's refresh token is revoked
