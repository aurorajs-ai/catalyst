# oauth-hub-session Specification

## Purpose
Defines the hub session as server-side state: each `hub_session` cookie names an `o_auth_session` row
that can be revoked, and only a same-origin, non-impersonated, live access token can create one.

## Requirements

### Requirement: Every hub session is backed by a revocable row

The system SHALL persist one `o_auth_session` row per established hub session, with the columns `id`, `account_id`, `is_revoked` (default `false`), `expires_at`, `created_at`, `updated_at` and no others. The table SHALL be declared in `blueprint/o-auth/session.module.yaml` and generated, with no CRUD API exposed over REST or GraphQL; the only writer that creates rows is the sign-in convergence point. The `hub_session` cookie value SHALL be an RS256 JWT whose payload is exactly `{ sub: <account id>, jti: <session row id>, iss, iat, exp }`, whose `exp` equals the row's `expires_at`, and whose JOSE header is `{ alg: "RS256", typ: "hub-session+jwt", kid }`; it SHALL NOT carry a `type` payload claim. Every read of the cookie SHALL load the row by primary key, with no cache, and SHALL treat the session as absent when the row is missing, revoked or expired.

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

Every endpoint that can establish a hub session MUST reject, with HTTP 403 and without verifying any credential or code, setting any cookie or writing any row, every request whose `Origin` header is absent or not allowed (anti login-CSRF). Those endpoints are `POST /api/o-auth/sign-in`, `POST /api/o-auth/sign-in/two-factor`, `POST /api/o-auth/sign-in/two-factor/enrollment` and `POST /api/o-auth/sign-in/two-factor/enrollment/confirmation`. An `Origin` is allowed when it exactly matches one entry of the comma-separated `APP_CORS_ORIGIN` allowlist; when `APP_CORS_ORIGIN` is unset, only the backend's own origin is allowed. The Origin check is the only CSRF mechanism of these endpoints and runs before any other validation (BR-OAUTH-HUBSESSION-007, extended to the second-factor endpoints).

#### Scenario: Allowed origin establishes the session

- **WHEN** `POST /api/o-auth/sign-in` carries valid credentials of a user without 2FA and `Origin` equal to an `APP_CORS_ORIGIN` entry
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

#### Scenario: Second-factor endpoints check the Origin first

- **WHEN** `POST /api/o-auth/sign-in/two-factor` carries a live challenge and a valid code but a foreign `Origin`
- **THEN** the response is HTTP 403 `access_denied`, the code is not checked, the challenge is not consumed and no cookie is set

### Requirement: Credentials sign-in creates a hub session without issuing tokens

The system SHALL expose `POST /api/o-auth/sign-in` over REST only. It SHALL accept a JSON body `{ username, password }` and verify the pair through the credential verifier that owns the timing and lockout guarantees of `iam-login-protection` (no second verification path). When the verified user needs no second factor (2FA inactive, or the capability disabled, and no forced enrollment) it SHALL create a hub session (row + `hub_session` cookie per "Every hub session is backed by a revocable row") for the verified account and answer HTTP 204 with the `Set-Cookie` header and `Cache-Control: no-store`, exactly as before the second factor existed. When the verified user needs a second factor it SHALL answer HTTP 200 with `Cache-Control: no-store` and the JSON body `{ "step": "totp" | "enroll", "challenge": <opaque string> }` — `totp` for a user whose 2FA is active, `enroll` for a user without 2FA under the forced policy (capability `iam-two-factor-authentication`) — and SHALL set no cookie and write no `o_auth_session` row. It MUST NOT issue, return or persist any access token, refresh token or `OAuthCredential` row. Every verification failure — unknown user, wrong password, inactive account, locked account — MUST produce one identical response: HTTP 400 `{ "error": "invalid_grant", "error_description": <the shared invalid_grant text> }`, with no cookie, no row and no challenge. A body without a non-empty `username` or `password` MUST be rejected with HTTP 400 `invalid_request` before any verification. The endpoint MUST be rate-limited per remote IP with its own budget, configurable through `THROTTLE_OAUTH_SIGN_IN_LIMIT` (default 5) and `THROTTLE_OAUTH_SIGN_IN_TTL_MS` (default 60000); excess requests are rejected with HTTP 429.

#### Scenario: Valid credentials create a session and no tokens

- **WHEN** `POST /api/o-auth/sign-in` from an allowed `Origin` carries the correct username and password of an active, unlocked account whose user has no active 2FA
- **THEN** the response is HTTP 204 with a `hub_session` cookie that is `httpOnly`
- **AND** one `o_auth_session` row exists for that account
- **AND** the body carries no token and no row is written to `o_auth_access_token`, `o_auth_refresh_token` or `o_auth_credential`

#### Scenario: A 2FA user gets the code step and no session

- **GIVEN** the capability is enabled and a user whose 2FA is active
- **WHEN** the user signs in with the correct username and password
- **THEN** the response is HTTP 200 with `step: "totp"` and a `challenge`
- **AND** no `Set-Cookie` header is emitted and no `o_auth_session` row is written

#### Scenario: Forced policy yields the enrollment step

- **GIVEN** the capability is enabled, the forced policy is on and a user without 2FA
- **WHEN** the user signs in with the correct username and password
- **THEN** the response is HTTP 200 with `step: "enroll"` and a `challenge`, and no cookie is set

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

The system SHALL create a hub session through exactly ONE application entry point that receives an already-verified account id and creates the session row; no other code path SHALL create an `o_auth_session` row. Two factors exist: the credentials sign-in (for a user that needs no second factor) and the TOTP second factor (code, recovery code, or forced-enrollment confirmation); each verifies its own proof and then calls that same entry point, so the session rules live in one place. The second factor SHALL reach IAM data only through a cross-bounded-context port (HR-BRIDGES-002).

#### Scenario: One caller creates sessions

- **WHEN** the backend source is inspected for callers of the session-row creation
- **THEN** exactly one caller exists: the sign-in convergence point
- **AND** the credentials sign-in and every second-factor endpoint reach session creation only through it

#### Scenario: A verified second factor creates exactly one session

- **WHEN** a valid challenge and a valid code are presented to `POST /api/o-auth/sign-in/two-factor`
- **THEN** exactly one `o_auth_session` row is created for the challenge's account

### Requirement: A second factor completes the sign-in of a 2FA user

The system SHALL expose `POST /api/o-auth/sign-in/two-factor` over REST only, accepting the JSON body `{ challenge, code }` or `{ challenge, recoveryCode }` (exactly one of the two proofs). When the challenge is live and the proof is accepted (capability `iam-two-factor-authentication`) it SHALL create the hub session through the convergence point, set the `hub_session` cookie and answer HTTP 204 with `Cache-Control: no-store`, issuing no token. Otherwise it SHALL set no cookie, write no session row and answer HTTP 400 with `error` set to `invalid_challenge` (unknown, expired, consumed or replaced challenge, or account no longer active — the client must restart from the password), `invalid_code` (wrong, expired or already used code or recovery code), or `two_factor_locked` (the second-factor step is locked), each with an `error_description`. A body without a non-empty `challenge`, or with both or neither proof, SHALL be rejected with HTTP 400 `invalid_request`. The endpoint SHALL be rate-limited per remote IP with the same `THROTTLE_OAUTH_SIGN_IN_LIMIT` / `THROTTLE_OAUTH_SIGN_IN_TTL_MS` budget, counted on its own.

#### Scenario: Valid code establishes the session

- **GIVEN** a live `totp` challenge
- **WHEN** it is posted with the current TOTP code
- **THEN** the response is HTTP 204 with an `httpOnly` `hub_session` cookie and no body

#### Scenario: Wrong code keeps the challenge alive

- **WHEN** a live challenge is posted with a wrong code
- **THEN** the response is HTTP 400 `invalid_code` and no cookie is set
- **AND** posting the same challenge with the correct code afterwards succeeds

#### Scenario: Recovery code establishes the session

- **WHEN** a live challenge is posted with an unused recovery code
- **THEN** the response is HTTP 204 with a `hub_session` cookie

#### Scenario: Locked step

- **GIVEN** a user whose second-factor step is locked
- **WHEN** a live challenge is posted with the correct code
- **THEN** the response is HTTP 400 `two_factor_locked` and no cookie is set

#### Scenario: Expired challenge

- **WHEN** a challenge older than its 10-minute lifetime is posted with a valid code
- **THEN** the response is HTTP 400 `invalid_challenge`

### Requirement: Forced enrollment completes inside the sign-in

The system SHALL expose two REST-only endpoints for an `enroll` challenge. `POST /api/o-auth/sign-in/two-factor/enrollment` with `{ challenge }` SHALL generate the user's pending secret and answer HTTP 200 with `Cache-Control: no-store` and `{ otpauthUri, secret }`, without consuming the challenge and without setting a cookie. `POST /api/o-auth/sign-in/two-factor/enrollment/confirmation` with `{ challenge, code }` SHALL verify the code against the pending secret and, when accepted, activate 2FA, consume the challenge, create the hub session through the convergence point, set the `hub_session` cookie and answer HTTP 200 with `Cache-Control: no-store` and `{ recoveryCodes }` (ten codes, shown this once). Both endpoints SHALL refuse a `totp` challenge, an unknown or expired one, or one whose account is no longer active, with HTTP 400 `invalid_challenge`; a wrong code SHALL answer HTTP 400 `invalid_code` and a locked step `two_factor_locked`, never setting a cookie. Both SHALL apply the Origin check and the sign-in throttling budget.

#### Scenario: Forced enrollment end to end

- **GIVEN** an `enroll` challenge
- **WHEN** the client posts it to the enrollment endpoint and then posts the challenge with the current code of the returned secret to the confirmation endpoint
- **THEN** the confirmation answers HTTP 200 with ten recovery codes and a `hub_session` cookie
- **AND** the user's 2FA is active

#### Scenario: Confirmation with a wrong code

- **WHEN** the confirmation endpoint receives a live `enroll` challenge and a wrong code
- **THEN** the response is HTTP 400 `invalid_code`, no cookie is set and 2FA stays inactive

#### Scenario: A totp challenge cannot enrol

- **WHEN** a `totp` challenge is posted to the enrollment endpoint
- **THEN** the response is HTTP 400 `invalid_challenge` and the stored secret is unchanged
