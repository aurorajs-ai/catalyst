## MODIFIED Requirements

### Requirement: A hub session cookie governs authorization without re-prompting

The system MUST support a `hub_session` cookie (an RS256 JWT, `httpOnly`, `sameSite` and TTL configurable, default ~8h) whose contract and server-side state are defined by the `oauth-hub-session` capability: its `jti` names an `o_auth_session` row and its `sub` the authenticated account. The system MUST expose a session-establishment endpoint that accepts a freshly issued access token via POST (request body or `Authorization` header, NEVER a URL query parameter) and on success creates the session row and sets the `hub_session` cookie. The authorize endpoint MUST treat a `hub_session` as proof of authentication only when its signature, header `typ` and `exp` are valid AND its `o_auth_session` row exists, is not revoked and is not expired; any other case is unauthenticated. The row is loaded on every cookie read, with no cache.

#### Scenario: Session established after login sets the cookie

- **WHEN** the frontend POSTs a valid, freshly issued access token to the session-establishment endpoint from an allowed origin
- **THEN** the response sets a `hub_session` cookie that is `httpOnly`
- **AND** the cookie is NOT set when the posted token fails signature, expiry, or row validation

#### Scenario: Token is never placed in a URL query

- **WHEN** the session is established
- **THEN** the access token is transmitted in the POST body or `Authorization` header, never as a URL query parameter

#### Scenario: Valid session authorizes without re-prompting

- **WHEN** an authorize request carries a valid `hub_session` whose row is live
- **THEN** the user is not redirected to sign-in and a code is issued (given the rest of the request is valid)

#### Scenario: Revoked session row is unauthenticated

- **WHEN** an authorize request carries a signature-valid, unexpired `hub_session` whose `o_auth_session` row is revoked or missing
- **THEN** the request is treated as unauthenticated and redirected to sign-in
- **AND** no authorization code is issued

### Requirement: `authorization_code` grant exchanges a code for tokens with atomic single-use

When `grant_type=authorization_code`, `POST /api/o-auth/token` MUST require body parameters `code`, `redirect_uri`, and `code_verifier`, and MUST authenticate the client via HTTP Basic using the same two-phase resolution as the other grants but selecting the `OAuthClient` whose `grantType` is `AUTHORIZATION_CODE`. The handler MUST look up the `OAuthAuthorizationCode` by `code` and reject with `invalid_grant` when it does not exist, is already used, or is past `expiresAt`. It MUST verify that the code's stored `clientId` equals the resolved client and that the stored `redirectUri` equals the presented `redirect_uri`; any mismatch MUST be rejected with `invalid_grant`. It MUST verify PKCE by computing `BASE64URL(SHA256(code_verifier))` and comparing it to the stored `codeChallenge`; a mismatch MUST be rejected with `invalid_grant` (per RFC 7636 §4.6 — the token endpoint returns `invalid_grant` for verifier mismatches, unlike the authorize endpoint which uses `invalid_request` for missing/unsupported challenge). The code MUST be marked used **atomically** (a conditional update guarded by `is_used = false`); if the conditional update affects zero rows the request MUST be rejected with `invalid_grant` (a concurrent exchange already consumed it). The handler MUST reject with `invalid_grant` when the account bound to the code is missing or inactive, and in that case MUST NOT issue tokens. On success the handler MUST issue an access token and refresh token via the existing signing port (claim set per `oauth-token-issuance`, `client_id`/`aud` = the Basic `client_id`, refresh token stored as digest with a new `familyId`), persist an `OAuthCredential` with `grantType=AUTHORIZATION_CODE`, and return HTTP 200 with `{ access_token, token_type: "Bearer", expires_in, refresh_token }`.

#### Scenario: Successful authorization_code exchange

- **WHEN** a request `POST /api/o-auth/token` carries valid Basic client auth for an application with a linked `AUTHORIZATION_CODE` client, `grant_type=authorization_code`, a valid unused unexpired `code` bound to an active account, the matching `redirect_uri`, and a `code_verifier` whose S256 hash equals the stored `code_challenge`
- **THEN** the response is HTTP 200 with `{ access_token, token_type: "Bearer", expires_in, refresh_token }`
- **AND** an `OAuthCredential` row exists with `grantType=AUTHORIZATION_CODE`
- **AND** the `OAuthAuthorizationCode` is marked used (or removed) so it cannot be exchanged again

#### Scenario: Code bound to an inactive account rejected

- **WHEN** a valid code is exchanged after its account was set `isActive = false`
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`
- **AND** no tokens are issued and no `OAuthCredential` row is written

#### Scenario: Reused code is rejected atomically

- **WHEN** the same `code` is exchanged a second time (or concurrently)
- **THEN** the second exchange responds HTTP 400 with `error: "invalid_grant"`
- **AND** no second pair of tokens is issued

#### Scenario: Expired code rejected

- **WHEN** a `code` is exchanged after its `expiresAt`
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`

#### Scenario: redirect_uri mismatch at exchange rejected

- **WHEN** the `redirect_uri` presented at exchange differs from the one bound to the code
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`

#### Scenario: PKCE verifier mismatch rejected

- **WHEN** the `code_verifier` does not S256-hash to the stored `code_challenge`
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`
- **AND** no tokens are issued

### Requirement: Authorization gating remains permission-based; OAuth scope is non-authorizing

The issued access token MUST continue to assert only identity (`sub`) plus token metadata (`jti`, `client_id`, `aud`, `iss`, `iat`, `exp`); authorization MUST be resolved from `dPermissions` (retrieved by consumers via the `iamMeAccount` query), NOT from the OAuth `scope`. The `scope` parameter MAY be recorded on the authorization code for traceability but MUST NOT grant or restrict any capability, and the token MUST NOT carry a `scope` claim.

#### Scenario: Scope does not alter token authority

- **WHEN** two authorization codes are issued for the same account with different `scope` values and exchanged
- **THEN** both access tokens assert the same `sub`, carry no `scope` claim and no scope-derived authorization
- **AND** the effective permissions resolved for each are identical (driven by `dPermissions`, not `scope`)
