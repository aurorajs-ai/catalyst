# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
