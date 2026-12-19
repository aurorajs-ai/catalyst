# oauth-authorization-code Specification

## Purpose
TBD - created by archiving change add-oauth-authorization-code-flow. Update Purpose after archive.

## Requirements

### Requirement: `GET /api/o-auth/authorize` issues a single-use authorization code for an authenticated user

The system MUST expose `GET /api/o-auth/authorize` conforming to RFC 6749 §4.1. The endpoint SHALL require query parameters `client_id`, `redirect_uri`, `response_type`, `state`, `code_challenge`, and `code_challenge_method`, and MAY accept `scope` and `resource`. It SHALL validate that `response_type` equals `code` — on an invalid `response_type` (or any other validation error) the endpoint MUST reject with HTTP 400 and MUST NOT redirect to `redirect_uri` (fail-closed; no open-redirect surface). It SHALL resolve the client by treating `client_id` as `OAuthApplication.code` and selecting the linked `OAuthClient` whose `grantType` is `AUTHORIZATION_CODE`, whatever the application's `tokenEndpointAuthMethod`; an unknown client or one not authorized for this grant MUST be rejected with HTTP 400 WITHOUT redirecting. A `client_id` that is a CIMD URL SHALL additionally pass the checks of `oauth-client-id-metadata-document`, all before the session is consulted. `state` MUST be present and non-empty.

The presented `redirect_uri` MUST match the client's registered `OAuthClient.redirect` exactly, with ONE exception (RFC 8252 §7.3): when the registered redirect uses the `http` scheme and its host is a loopback host — `localhost`, `127.0.0.1` or `[::1]` — the port is ignored, and the scheme, host, path and query MUST still be equal. The exception never applies to `https` redirects nor to any other host. A mismatch MUST be rejected with HTTP 400 without redirecting. The code is bound to the PRESENTED `redirect_uri` (port included), so the exchange keeps its exact-match binding.

When the request is valid AND the user has a valid hub session (for a CIMD client, a fresh one as defined by "A CIMD client never receives a code from a pre-existing session"), the endpoint MUST generate a cryptographically random `code`, persist an `OAuthAuthorizationCode` bound to `clientId`, `accountId`, `redirectUri`, `scopes`, `resource`, `codeChallenge`, and `codeChallengeMethod` with a short `expiresAt` (default ~60s) and `isUsed=false`, and 302-redirect to `redirect_uri?code=<code>&state=<state>`. When the user has NO valid hub session, the endpoint MUST 302-redirect to `{OAUTH_SIGN_IN_FRONTEND_URL}{OAUTH_SIGN_IN_PATH}?continue=<url-encoded original authorize URL>` (default path `/auth/sign-in`) and MUST NOT issue a code.

#### Scenario: Authenticated request issues a code and redirects back

- **WHEN** a request to `GET /api/o-auth/authorize` carries a valid `hub_session`, `response_type=code`, a `client_id` matching an application with a linked `AUTHORIZATION_CODE` client, a `redirect_uri` exactly matching `OAuthClient.redirect`, a non-empty `state`, and valid PKCE params
- **THEN** a new `OAuthAuthorizationCode` row is persisted with `isUsed=false`, the resolved `OAuthClient.id`, the session's `accountId`, the `redirectUri`, and the `codeChallenge`
- **AND** the response is a 302 redirect to `redirect_uri?code=<code>&state=<state>`

#### Scenario: Unauthenticated request redirects to the hub sign-in

- **WHEN** an otherwise-valid `GET /api/o-auth/authorize` request carries no valid `hub_session`
- **THEN** the response is a 302 redirect to `{frontend}/auth/sign-in?continue=<encoded authorize URL>`
- **AND** no `OAuthAuthorizationCode` row is persisted

#### Scenario: Loopback redirect on another port is accepted

- **GIVEN** a client whose registered redirect is `http://localhost:4200/auth/callback`
- **WHEN** an authenticated authorize request presents `redirect_uri=http://localhost:4213/auth/callback`
- **THEN** a code is issued and bound to `http://localhost:4213/auth/callback`
- **AND** the response redirects to `http://localhost:4213/auth/callback?code=<code>&state=<state>`

#### Scenario: Loopback redirect with another path is rejected

- **GIVEN** a client whose registered redirect is `http://localhost:4200/auth/callback`
- **WHEN** an authorize request presents `redirect_uri=http://localhost:4213/evil`
- **THEN** the response is HTTP 400, not a redirect, and no code is issued

#### Scenario: Port is never ignored outside http loopback

- **GIVEN** a client whose registered redirect is `https://app.example/auth/callback` (or `https://localhost:4200/auth/callback`, or `http://app.example:8080/auth/callback`)
- **WHEN** an authorize request presents the same URI on another port
- **THEN** the response is HTTP 400, not a redirect, and no code is issued

#### Scenario: Non-code response_type rejected (fail-closed)

- **WHEN** a request carries `response_type=token` (or any value other than `code`)
- **THEN** the response is HTTP 400
- **AND** no authorization code is issued
- **AND** the response is NOT a redirect (fail-closed: the endpoint never redirects on error to avoid open-redirect exposure)

#### Scenario: redirect_uri not matching the registered client rejected without redirect

- **WHEN** a request carries a `redirect_uri` that does not equal the resolved `OAuthClient.redirect` under the rule above
- **THEN** the response is HTTP 400
- **AND** the response is NOT a redirect to the presented `redirect_uri` (no open redirect)
- **AND** no code is issued

#### Scenario: Unknown or unauthorized client rejected without redirect

- **WHEN** a request carries a `client_id` that matches no `OAuthApplication.code`, or one whose application has no linked `AUTHORIZATION_CODE` client
- **THEN** the response is HTTP 400 and not a redirect
- **AND** no code is issued

#### Scenario: Missing or empty state rejected

- **WHEN** a request omits `state` or sends an empty `state`
- **THEN** no code is issued

#### Scenario: CIMD checks run before the sign-in redirect

- **WHEN** a request without a hub session carries a registered CIMD `client_id` whose document does not list the presented `redirect_uri`
- **THEN** the response is HTTP 400, not a redirect to sign-in

### Requirement: The authorization endpoint requires PKCE with the S256 method

The authorize endpoint MUST require a `code_challenge` and a `code_challenge_method` equal to `S256`. A request missing `code_challenge`, or sending `code_challenge_method=plain` or any value other than `S256`, MUST be rejected with HTTP 400 (`invalid_request`) and MUST NOT redirect (fail-closed; no open-redirect surface). The `code_challenge` MUST be stored on the issued `OAuthAuthorizationCode`.

#### Scenario: Missing code_challenge rejected

- **WHEN** a valid authenticated authorize request omits `code_challenge`
- **THEN** the request is rejected with `invalid_request`
- **AND** no code is issued

#### Scenario: code_challenge_method=plain rejected

- **WHEN** an authorize request sends `code_challenge_method=plain`
- **THEN** the request is rejected with `invalid_request`

#### Scenario: S256 challenge stored on the code

- **WHEN** a valid authorize request sends `code_challenge=<c>` and `code_challenge_method=S256`
- **THEN** the persisted `OAuthAuthorizationCode` has `codeChallenge=<c>` and `codeChallengeMethod=S256`

### Requirement: A hub session cookie governs authorization without re-prompting

The system MUST support a `hub_session` cookie (an RS256 JWT, `httpOnly`, `sameSite` and TTL configurable, default ~8h) whose contract and server-side state are defined by the `oauth-hub-session` capability: its `jti` names an `o_auth_session` row and its `sub` the authenticated account. The cookie SHALL be created only by the sign-in flow defined in `oauth-hub-session` (`POST /api/o-auth/sign-in`), never from an access token. The authorize endpoint MUST treat a `hub_session` as proof of authentication only when its signature, header `typ` and `exp` are valid AND its `o_auth_session` row exists, is not revoked and is not expired; any other case is unauthenticated. The row is loaded on every cookie read, with no cache.

#### Scenario: Session established after login sets the cookie

- **WHEN** a browser signs in through `POST /api/o-auth/sign-in` and then requests `GET /api/o-auth/authorize` with the returned cookie
- **THEN** the authorize request is treated as authenticated and, being otherwise valid, issues a code

#### Scenario: Token is never placed in a URL query

- **WHEN** a browser signs in and the session is established
- **THEN** the credentials travel in the JSON body of `POST /api/o-auth/sign-in`, never in a URL query parameter
- **AND** no token is involved in establishing the session

#### Scenario: No endpoint turns an access token into a session

- **WHEN** a client POSTs a valid access token to `POST /api/o-auth/session`
- **THEN** no route handles it (HTTP 404) and no `hub_session` cookie is set

#### Scenario: Valid session authorizes without re-prompting

- **WHEN** an authorize request carries a valid `hub_session` whose row is live
- **THEN** the user is not redirected to sign-in and a code is issued (given the rest of the request is valid)

#### Scenario: Revoked session row is unauthenticated

- **WHEN** an authorize request carries a signature-valid, unexpired `hub_session` whose `o_auth_session` row is revoked or missing
- **THEN** the request is treated as unauthenticated and redirected to sign-in
- **AND** no authorization code is issued

### Requirement: `authorization_code` grant exchanges a code for tokens with atomic single-use

When `grant_type=authorization_code`, `POST /api/o-auth/token` MUST require body parameters `code`, `redirect_uri`, and `code_verifier`, and MUST authenticate the client as defined by `oauth-token-issuance` "Client authentication follows the application's declared token endpoint auth method" — a public (`NONE`) client sends `client_id` in the body and no secret, a confidential (`CLIENT_SECRET_BASIC`) client uses HTTP Basic — and then select the `OAuthClient` whose `grantType` is `AUTHORIZATION_CODE`. The handler MUST look up the `OAuthAuthorizationCode` by `code` and reject with `invalid_grant` when it does not exist. It MUST verify that the code's stored `clientId` equals the resolved client and that the stored `redirectUri` equals the presented `redirect_uri` exactly; any mismatch MUST be rejected with `invalid_grant`. It MUST verify PKCE by computing `BASE64URL(SHA256(code_verifier))` and comparing it to the stored `codeChallenge`; a mismatch MUST be rejected with `invalid_grant` (per RFC 7636 §4.6 — the token endpoint returns `invalid_grant` for verifier mismatches, unlike the authorize endpoint which uses `invalid_request` for missing/unsupported challenge). A failure of the client binding, the `redirect_uri` binding or PKCE MUST revoke nothing, whether or not the code was already used: whoever holds only the code must not be able to end the legitimate session. Once those three checks pass, a code that is already used MUST be treated as a replay (RFC 6749 §4.1.2): the handler MUST revoke every `OAuthRefreshToken` whose `authorizationCodeId` is the code's id and every access token paired with them, then reject with `invalid_grant`, issuing nothing and without consuming the code; this check MUST come before the expiry check, because a code outlives its use by seconds and a replay usually arrives after `expiresAt`. A code past `expiresAt` that was never used MUST be rejected with `invalid_grant`, revoking nothing. The code MUST be marked used **atomically** (a conditional update guarded by `is_used = false`); if the conditional update affects zero rows the request MUST be rejected with `invalid_grant` and MUST NOT revoke anything (a concurrent exchange already consumed it, indistinguishable from two browser tabs racing). The revocation reaches only rows already inserted: a pair that the first exchange or a rotation is still issuing when the replay arrives is not revoked; that limit is accepted. The handler MUST reject with `invalid_grant` when the account bound to the code is missing or inactive, and in that case MUST NOT issue tokens. On success the handler MUST issue an access token and refresh token via the existing signing port (claim set per `oauth-token-issuance`, `client_id`/`aud` = the authenticated `client_id`, refresh token stored as digest with `authorizationCodeId` set to the exchanged code's id, a real foreign key to the code), persist an `OAuthCredential` with `grantType=AUTHORIZATION_CODE`, and return HTTP 200 with `{ access_token, token_type: "Bearer", expires_in, refresh_token }`.

#### Scenario: Successful authorization_code exchange

- **WHEN** a request `POST /api/o-auth/token` carries valid Basic client auth for a `CLIENT_SECRET_BASIC` application with a linked `AUTHORIZATION_CODE` client, `grant_type=authorization_code`, a valid unused unexpired `code` bound to an active account, the matching `redirect_uri`, and a `code_verifier` whose S256 hash equals the stored `code_challenge`
- **THEN** the response is HTTP 200 with `{ access_token, token_type: "Bearer", expires_in, refresh_token }`
- **AND** an `OAuthCredential` row exists with `grantType=AUTHORIZATION_CODE`
- **AND** the `OAuthAuthorizationCode` is marked used (or removed) so it cannot be exchanged again

#### Scenario: Successful authorization_code exchange by a public client

- **WHEN** the same exchange is sent by a `NONE` application with `client_id` in the form body and no `Authorization` header
- **THEN** the response is HTTP 200 with the token pair and `client_id`/`aud` equal to that application's code

#### Scenario: Satellite confidential flow is unchanged

- **WHEN** a satellite BFF exchanges a code with HTTP Basic credentials of its `CLIENT_SECRET_BASIC` application and a redirect registered as `/callback`
- **THEN** the exchange succeeds exactly as before this change

#### Scenario: Code bound to an inactive account rejected

- **WHEN** a valid code is exchanged after its account was set `isActive = false`
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`
- **AND** no tokens are issued and no `OAuthCredential` row is written

#### Scenario: Reused code is rejected atomically

- **WHEN** the same `code` is exchanged concurrently by two requests that both read it unused
- **THEN** exactly one exchange succeeds and the other responds HTTP 400 with `error: "invalid_grant"`
- **AND** no second pair of tokens is issued
- **AND** nothing is revoked: the winner's tokens stay valid

#### Scenario: Replaying a used code revokes the tokens its exchange issued

- **GIVEN** a code was exchanged and its refresh token was rotated once
- **WHEN** the same `code` is presented again with the matching client, `redirect_uri` and `code_verifier`
- **THEN** the response is HTTP 400 with `error: "invalid_grant"` and no tokens are issued
- **AND** every refresh token whose `authorizationCodeId` is that code's id, the rotated one included, and every access token paired with them are `isRevoked=true`

#### Scenario: Replaying a used and expired code still revokes

- **GIVEN** a code was exchanged and is now past its `expiresAt`
- **WHEN** the same `code` is presented again with the matching client, `redirect_uri` and `code_verifier`
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`
- **AND** the tokens its exchange issued are revoked

#### Scenario: A failed proof on a used code revokes nothing

- **GIVEN** a code was exchanged
- **WHEN** the same `code` is presented with a wrong `code_verifier`, a different `redirect_uri` or another client
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`
- **AND** the tokens its exchange issued stay valid

#### Scenario: A code that still has refresh tokens cannot be deleted

- **WHEN** a delete of an `OAuthAuthorizationCode` row that is referenced by an `OAuthRefreshToken` reaches the database
- **THEN** the foreign key refuses it; there is no cascade and no set-null
- **AND** the `oAuthDeleteAuthorizationCodeById` API answers HTTP 409 with the translation `o-auth.authorization-code.Errors.HasRefreshTokens` ("The authorization code has refresh tokens and cannot be deleted") and the row remains

#### Scenario: Expired code rejected

- **WHEN** a `code` is exchanged after its `expiresAt`
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`

#### Scenario: redirect_uri mismatch at exchange rejected

- **WHEN** the `redirect_uri` presented at exchange differs from the one bound to the code (a different port included)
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

### Requirement: A CIMD client never receives a code from a pre-existing session

For a CIMD client, `/authorize` SHALL treat a live hub session as authenticating only when its session row was
created no more than `OAUTH_CIMD_MAX_AUTH_AGE_SECONDS` (default 60) before the request; an older live session
SHALL get the sign-in redirect, exactly as no session. Non-CIMD clients SHALL keep issuing a code from any live
session. Implements the successor of BR-OAUTH-AUTHCODE-006 declared by this change.

#### Scenario: Long-lived session is ignored for a CIMD client
- **GIVEN** a user whose live hub session was created two hours ago
- **WHEN** a valid authorize request for a registered CIMD client arrives with that session
- **THEN** the response is the 302 redirect to sign-in with `continue`, and no code is issued

#### Scenario: Session created by that sign-in authorizes
- **GIVEN** the user signed in through the redirect above, creating a new session row
- **WHEN** the browser follows `continue` to the same authorize request within the window
- **THEN** a code is issued and the response redirects to the presented `redirect_uri`

#### Scenario: Non-CIMD client unchanged
- **GIVEN** a user whose live hub session was created two hours ago
- **WHEN** a valid authorize request for the SPA client (`client_id=aurora`) arrives
- **THEN** a code is issued without a sign-in redirect

### Requirement: `/authorize` accepts only the MCP resource as resource indicator

When `resource` is present it SHALL equal the configured MCP resource URL exactly, else the request SHALL be
rejected with HTTP 400 (`invalid_target`, RFC 8707) without redirecting. A CIMD client SHALL present it: omitting
it is rejected the same way, before the session is consulted. The accepted value SHALL be stored on the code;
only a non-CIMD request without `resource` SHALL store null.

#### Scenario: MCP resource accepted
- **GIVEN** the MCP resource URL `https://erp.example/mcp`
- **WHEN** an authenticated, otherwise valid authorize request carries `resource=https://erp.example/mcp`
- **THEN** a code is issued and its row stores `resource = "https://erp.example/mcp"`

#### Scenario: Foreign resource rejected
- **WHEN** an authorize request carries `resource=https://other.example/api`
- **THEN** the response is HTTP 400 with `invalid_target`, not a redirect, and no code is issued

#### Scenario: CIMD client without a resource rejected
- **GIVEN** a registered CIMD client and no live hub session
- **WHEN** its authorize request carries no `resource` (or an empty one)
- **THEN** the response is HTTP 400 with `invalid_target`, not a redirect to sign-in, and no code is issued

#### Scenario: Non-CIMD client without a resource
- **WHEN** a valid authorize request for the SPA client (`client_id=aurora`) carries no `resource`
- **THEN** a code is issued and its row stores `resource = null`
