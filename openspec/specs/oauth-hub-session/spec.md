# oauth-hub-session Specification

## Purpose
Defines the hub session as server-side state: each `hub_session` cookie names an `o_auth_session` row
that can be revoked, and only a same-origin, non-impersonated, live access token can create one.

## Requirements

### Requirement: Every hub session is backed by a revocable row

The system SHALL persist one `o_auth_session` row per established hub session, with the columns `id`, `account_id`, `is_revoked` (default `false`), `expires_at`, `created_at`, `updated_at` and no others. The table SHALL be declared in `cliter/o-auth/session.aurora.yaml` and generated, with no CRUD API exposed over REST or GraphQL; the only writer that creates rows is the sign-in convergence point. The `hub_session` cookie value SHALL be an RS256 JWT whose payload is exactly `{ sub: <account id>, jti: <session row id>, iss, iat, exp }`, whose `exp` equals the row's `expires_at`, and whose JOSE header is `{ alg: "RS256", typ: "hub-session+jwt", kid }`; it SHALL NOT carry a `type` payload claim. Every read of the cookie SHALL load the row by primary key, with no cache, and SHALL treat the session as absent when the row is missing, revoked or expired.

#### Scenario: Establishing a session writes a row and a matching cookie

- **WHEN** a sign-in succeeds for account `abc-123`
- **THEN** one `o_auth_session` row exists with `account_id = abc-123` and `is_revoked = false`
- **AND** the `hub_session` cookie decodes to `sub = abc-123` and `jti` = that row's `id`
- **AND** its header `typ` is `"hub-session+jwt"`

#### Scenario: The session row is not exposed as an API

- **WHEN** the GraphQL schema and the REST routes are inspected
- **THEN** no query, mutation or route reads or writes `o_auth_session` other than sign-in, authorize and logout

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

`POST /api/o-auth/sign-in` MUST reject, with HTTP 403 and without verifying the credentials, setting any cookie or writing any row, every request whose `Origin` header is absent or not allowed (anti login-CSRF). An `Origin` is allowed when it exactly matches one entry of the comma-separated `APP_CORS_ORIGIN` allowlist; when `APP_CORS_ORIGIN` is unset, only the backend's own origin is allowed. The Origin check is the only CSRF mechanism of this endpoint and runs before any other validation.

#### Scenario: Allowed origin establishes the session

- **WHEN** `POST /api/o-auth/sign-in` carries valid credentials and `Origin` equal to an `APP_CORS_ORIGIN` entry
- **THEN** the response is 204 with a `hub_session` cookie

#### Scenario: Foreign origin rejected

- **WHEN** the request carries valid credentials and `Origin: https://evil.example`, not in the allowlist
- **THEN** the response is HTTP 403 with a body carrying `error: "access_denied"` and an `error_description`
- **AND** no `Set-Cookie` header is emitted, no `o_auth_session` row is written and the credential verifier is not called

#### Scenario: Missing Origin rejected

- **WHEN** the request carries valid credentials and no `Origin` header (including an urlencoded form post)
- **THEN** the response is HTTP 403 and no cookie is set

#### Scenario: Allowlist unset falls back to own origin

- **GIVEN** `APP_CORS_ORIGIN` is unset
- **WHEN** the request `Origin` equals the backend's own origin
- **THEN** the session is established
- **AND** any other `Origin` is rejected with HTTP 403

### Requirement: Credentials sign-in creates a hub session without issuing tokens

The system SHALL expose `POST /api/o-auth/sign-in` over REST only. It SHALL accept a JSON body `{ username, password }`, verify the pair through the credential verifier that owns the timing and lockout guarantees of `iam-login-protection` (no second verification path), and on success create a hub session (row + `hub_session` cookie per "Every hub session is backed by a revocable row") for the verified account and answer HTTP 204 with the `Set-Cookie` header and `Cache-Control: no-store`. It MUST NOT issue, return or persist any access token, refresh token or `OAuthCredential` row. Every verification failure — unknown user, wrong password, inactive account, locked account — MUST produce one identical response: HTTP 400 `{ "error": "invalid_grant", "error_description": <the shared invalid_grant text> }`, with no cookie and no row. A body without a non-empty `username` or `password` MUST be rejected with HTTP 400 `invalid_request` before any verification. The endpoint MUST be rate-limited per remote IP with its own budget, configurable through `THROTTLE_OAUTH_SIGN_IN_LIMIT` (default 5) and `THROTTLE_OAUTH_SIGN_IN_TTL_MS` (default 60000); excess requests are rejected with HTTP 429.

#### Scenario: Valid credentials create a session and no tokens

- **WHEN** `POST /api/o-auth/sign-in` from an allowed `Origin` carries the correct username and password of an active, unlocked account
- **THEN** the response is HTTP 204 with a `hub_session` cookie that is `httpOnly`
- **AND** one `o_auth_session` row exists for that account
- **AND** the body carries no token and no row is written to `o_auth_access_token`, `o_auth_refresh_token` or `o_auth_credential`

#### Scenario: Wrong password and unknown user are indistinguishable

- **WHEN** one sign-in presents a wrong password for an existing user and another presents an unknown username
- **THEN** both responses are HTTP 400 with the same `error` and `error_description`
- **AND** neither sets a cookie nor writes a session row

#### Scenario: Inactive account never gets a session

- **WHEN** the correct credentials of an account with `isActive = false` are presented
- **THEN** the response is HTTP 400 `invalid_grant`, identical to a wrong password
- **AND** no `hub_session` cookie is set and no `o_auth_session` row is written

#### Scenario: Locked account never gets a session

- **WHEN** the correct credentials of a locked account are presented
- **THEN** the response is HTTP 400 `invalid_grant`, identical to a wrong password, and no cookie is set

#### Scenario: Missing fields rejected before verification

- **WHEN** the body lacks `username` or `password`, or either is empty
- **THEN** the response is HTTP 400 with `error: "invalid_request"`
- **AND** no credential verification runs

#### Scenario: Sign-in is throttled

- **WHEN** the same IP exceeds `THROTTLE_OAUTH_SIGN_IN_LIMIT` sign-in requests within `THROTTLE_OAUTH_SIGN_IN_TTL_MS`
- **THEN** the next request is rejected with HTTP 429 before reaching the verifier

### Requirement: Every sign-in factor converges on one session-creation point

The system SHALL create a hub session through exactly ONE application entry point that receives an already-verified account id and creates the session row; no other code path SHALL create an `o_auth_session` row. The credentials sign-in is the only factor today; any future factor (second factor, magic link, an SSO callback received by the backend) SHALL verify its own proof and then call that same entry point, so the session rules live in one place.

#### Scenario: One caller creates sessions

- **WHEN** the backend source is inspected for callers of the session-row creation
- **THEN** exactly one caller exists: the sign-in convergence point
- **AND** the sign-in endpoint reaches session creation only through it
