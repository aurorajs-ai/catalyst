# oauth-hub-session Specification

## Purpose
Defines the hub session as server-side state: each `hub_session` cookie names an `o_auth_session` row
that can be revoked, and only a same-origin, non-impersonated, live access token can create one.

## Requirements

### Requirement: Every hub session is backed by a revocable row

The system SHALL persist one `o_auth_session` row per established hub session, with the columns `id`, `account_id`, `is_revoked` (default `false`), `expires_at`, `created_at`, `updated_at` and no others. The table SHALL be declared in `cliter/o-auth/session.aurora.yaml` and generated, with no CRUD API exposed over REST or GraphQL. The `hub_session` cookie value SHALL be an RS256 JWT whose payload is exactly `{ sub: <account id>, jti: <session row id>, iss, iat, exp }`, whose `exp` equals the row's `expires_at`, and whose JOSE header is `{ alg: "RS256", typ: "hub-session+jwt", kid }`; it SHALL NOT carry a `type` payload claim. Every read of the cookie SHALL load the row by primary key, with no cache, and SHALL treat the session as absent when the row is missing, revoked or expired.

#### Scenario: Establishing a session writes a row and a matching cookie

- **WHEN** a session is established for account `abc-123`
- **THEN** one `o_auth_session` row exists with `account_id = abc-123` and `is_revoked = false`
- **AND** the `hub_session` cookie decodes to `sub = abc-123` and `jti` = that row's `id`
- **AND** its header `typ` is `"hub-session+jwt"`

#### Scenario: The session row is not exposed as an API

- **WHEN** the GraphQL schema and the REST routes are inspected
- **THEN** no query, mutation or route reads or writes `o_auth_session`

#### Scenario: A revoked row ends the session immediately

- **GIVEN** a live hub session
- **WHEN** its row is set `is_revoked = true` by any path (logout, deactivation, password change)
- **THEN** the next `GET /api/o-auth/authorize` carrying that cookie is treated as unauthenticated

### Requirement: Access and session tokens are not interchangeable

The system SHALL accept as a Bearer access token only a JWT whose header `typ` is `at+jwt`, and as a `hub_session` only a JWT whose header `typ` is `hub-session+jwt`. Both are signed by the same key, so the header type is the discriminator.

#### Scenario: A hub_session cookie value is rejected as a Bearer token

- **WHEN** a request presents a valid `hub_session` JWT in `Authorization: Bearer` to an `@Auth`-protected endpoint
- **THEN** the response is HTTP 401 `invalid_token`

#### Scenario: An access token is rejected as a hub_session

- **WHEN** an authorize request carries a valid access JWT as the `hub_session` cookie value
- **THEN** the request is treated as unauthenticated

### Requirement: Session establishment requires an allowed Origin

`POST /api/o-auth/session` MUST reject, with HTTP 403 and without setting any cookie or writing any row, every request whose `Origin` header is absent or not allowed (anti login-CSRF). An `Origin` is allowed when it exactly matches one entry of the comma-separated `APP_CORS_ORIGIN` allowlist; when `APP_CORS_ORIGIN` is unset, only the backend's own origin is allowed. The Origin check is the only CSRF mechanism of this endpoint; accepted body encodings are unchanged.

#### Scenario: Allowed origin establishes the session

- **WHEN** `POST /api/o-auth/session` carries a valid access token and `Origin` equal to an `APP_CORS_ORIGIN` entry
- **THEN** the response is 204 with a `hub_session` cookie

#### Scenario: Foreign origin rejected

- **WHEN** the request carries a valid access token and `Origin: https://evil.example`, not in the allowlist
- **THEN** the response is HTTP 403 with a body carrying `error: "access_denied"` and an `error_description`
- **AND** no `Set-Cookie` header is emitted and no `o_auth_session` row is written

#### Scenario: Missing Origin rejected

- **WHEN** the request carries a valid access token and no `Origin` header (including an urlencoded form post)
- **THEN** the response is HTTP 403 and no cookie is set

#### Scenario: Allowlist unset falls back to own origin

- **GIVEN** `APP_CORS_ORIGIN` is unset
- **WHEN** the request `Origin` equals the backend's own origin
- **THEN** the session is established
- **AND** any other `Origin` is rejected with HTTP 403

### Requirement: Only a live, non-impersonated access token creates a session

`POST /api/o-auth/session` MUST create a session only from an access token that is signature-valid, `typ: at+jwt`, unexpired, whose `o_auth_access_token` row (by `jti`) exists, is not revoked and is not expired, whose account exists and is active (the same liveness rule every authenticated request passes, implemented once), and that carries NO `act` claim. A token carrying `act` (impersonation) MUST be rejected with HTTP 401 `invalid_token` and MUST NOT create a row nor set a cookie (implements the new rule on impersonation tokens in `o-auth/hub-session`).

#### Scenario: Impersonation token cannot create a hub session

- **WHEN** `POST /api/o-auth/session` presents a valid impersonation access token (it carries `act`) from an allowed origin
- **THEN** the response is HTTP 401 with `error: "invalid_token"`
- **AND** no `hub_session` cookie is set and no `o_auth_session` row is written

#### Scenario: Revoked access token cannot create a hub session

- **WHEN** the presented access token's row is `is_revoked = true`
- **THEN** the response is HTTP 401 with `error: "invalid_token"` and no cookie is set

#### Scenario: Live token of an inactive account cannot create a hub session

- **WHEN** the presented access token's row is live but its account is inactive
- **THEN** the response is HTTP 401 with `error: "invalid_token"` and no cookie is set
