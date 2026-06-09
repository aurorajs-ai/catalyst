# oauth-satellite-bff Specification

## Purpose
TBD - created by archiving change align-satellite-oauth-authorization-code. Update Purpose after archive.
## Requirements
### Requirement: `/auth/login` issues a PKCE-bearing authorize redirect with the application code

The satellite BFF `GET /auth/login` MUST 302-redirect the browser to the hub's
`GET /api/o-auth/authorize` carrying: `response_type=code`, a non-empty random `state`,
`redirect_uri` (the satellite callback), `code_challenge`, and `code_challenge_method=S256`.
The `code_challenge` MUST equal `BASE64URL(SHA256(code_verifier))` for a freshly generated,
URL-safe high-entropy `code_verifier`. The `client_id` MUST be the **`OAuthApplication.code`**
(e.g. `aurora`), NOT the `OAuthClient` UUID. The `code_verifier` MUST NOT appear in the
redirect URL or anywhere the browser can read it.

#### Scenario: Authorize redirect carries PKCE and the application code

- **WHEN** the browser hits `GET /auth/login`
- **THEN** the response is a 302 to `{hub}/api/o-auth/authorize` whose query contains `response_type=code`, a non-empty `state`, `code_challenge`, `code_challenge_method=S256`, and `client_id` equal to the configured application code
- **AND** the redirect URL does NOT contain the `code_verifier`

#### Scenario: Each login uses a fresh verifier/challenge

- **WHEN** two `/auth/login` requests are made
- **THEN** their `state` and `code_challenge` values differ

### Requirement: The BFF correlates the `code_verifier` server-side by `state`

The BFF MUST persist the `code_verifier` server-side, keyed by the `state` it generated, with
a short TTL, and MUST NOT transmit it to the browser. On a successful exchange the entry MUST
be deleted (single use). A `/auth/token` call whose `state` has no stored verifier (unknown,
expired, or already consumed) MUST be rejected without issuing tokens.

#### Scenario: Verifier retrieved by state at exchange

- **WHEN** `/auth/login` stashed a verifier under `state=S` and `/auth/token` is called with `state=S`
- **THEN** the BFF retrieves that verifier and sends it to the hub `/token` exchange

#### Scenario: Unknown or replayed state rejected

- **WHEN** `/auth/token` is called with a `state` that was never issued, has expired, or was already consumed
- **THEN** no token exchange is performed and the caller receives an error (no tokens issued)

### Requirement: `/auth/token` exchanges the code via the hub RFC `/token` endpoint

When exchanging the authorization code, the BFF MUST POST to `{hub}/api/o-auth/token` with
`Content-Type: application/x-www-form-urlencoded` and body
`grant_type=authorization_code`, `code`, `redirect_uri`, and `code_verifier`. The BFF MUST
authenticate the client via the `Authorization: Basic base64(<application code>:<secret>)`
header. It MUST NOT call the legacy `/api/o-auth/credentials` endpoint and MUST NOT send the
client secret in the body. On success it returns the `{ access_token, refresh_token }` pair to
the frontend.

#### Scenario: Successful authorization_code exchange

- **WHEN** `/auth/token` is called with a valid `{code, state}` and the verifier is found
- **THEN** the BFF POSTs `application/x-www-form-urlencoded` to `{hub}/api/o-auth/token` with `grant_type=authorization_code`, `code`, `redirect_uri`, `code_verifier`, and an `Authorization: Basic` header
- **AND** it returns the access and refresh tokens to the caller

#### Scenario: Legacy endpoint not used

- **WHEN** any token exchange runs
- **THEN** no request is made to `/api/o-auth/credentials`
- **AND** the client secret is never placed in the request body

### Requirement: `/auth/refresh` uses the RFC `/token` refresh grant

`POST /auth/refresh` MUST exchange a refresh token at `{hub}/api/o-auth/token` with
`Content-Type: application/x-www-form-urlencoded`, `grant_type=refresh_token`, the
`refresh_token` parameter, and HTTP Basic client authentication. It MUST NOT use the legacy
`/credentials` endpoint.

#### Scenario: Refresh via /token

- **WHEN** `/auth/refresh` is called with a refresh token
- **THEN** the BFF POSTs form-urlencoded to `{hub}/api/o-auth/token` with `grant_type=refresh_token` and a Basic auth header

### Requirement: The client secret stays backend-only

The OAuth client secret MUST be read only by the BFF (from `OAUTH_APPLICATION_SECRET`) and used
only for the HTTP Basic header to the hub. It MUST NOT be required by, or shipped in, the
satellite frontend bundle for the Authorization Code flow.

#### Scenario: Secret confined to the BFF

- **WHEN** the Authorization Code flow runs
- **THEN** the client secret is present only in the satellite backend (BFF) requests to the hub
- **AND** the satellite frontend does not need `oAuth.applicationSecret` to complete the flow

### Requirement: `/auth/logout` revokes the refresh token at the hub

The satellite BFF `POST /auth/logout` MUST revoke the caller's refresh token at the hub when running in `aurora-hub` mode, replacing the current no-op stub. Because the token was issued by the hub, the satellite cannot revoke it locally; the BFF MUST perform a server-to-server revocation against the hub using the same HTTP Basic client authentication used for the token exchange, and MUST NOT place the client secret in any browser-reachable location. Revocation is best-effort: a hub-side failure MUST NOT prevent the logout from completing for the user.

#### Scenario: Refresh token revoked at the hub on logout

- **WHEN** `POST /auth/logout` is called with a refresh token while the satellite runs in `aurora-hub` mode
- **THEN** the BFF performs a server-to-server revocation request to the hub authenticated with HTTP Basic
- **AND** the client secret is never exposed to the browser

#### Scenario: Hub revocation failure does not block logout

- **WHEN** the hub-side revocation request fails (network error or hub rejection)
- **THEN** `POST /auth/logout` still resolves successfully for the caller
- **AND** local sign-out proceeds (the surviving hub cookie is independently cleared by the RP-initiated logout navigation)

### Requirement: `GET /auth/logout` is a same-origin façade that redirects to the hub logout

The satellite BFF MUST expose a navigable `GET /auth/logout` that 302-redirects the browser to the hub's `GET /api/o-auth/logout`, carrying `client_id` (the configured application code), a `post_logout_redirect_uri` pointing at the satellite terminal page, and a `state`. The hub URL MUST be resolved from backend config (`OAUTH_HUB_SERVER_URL`) and MUST NOT be exposed to the browser — symmetric to how `GET /auth/login` redirects to the hub `/api/o-auth/authorize`. This is distinct from the `POST /auth/logout` revocation (same route, different verb).

#### Scenario: BFF redirects the browser to the hub logout

- **WHEN** the browser navigates to `GET /auth/logout` on the satellite
- **THEN** the response is a 302 to `${hub}/api/o-auth/logout` whose query carries `client_id`, a `post_logout_redirect_uri` at the satellite terminal page, and `state`
- **AND** the hub URL is never sent to or read by the browser

#### Scenario: Works the same in local-provider

- **WHEN** the satellite runs in `local-provider` mode (its own origin IS the hub)
- **THEN** the same `GET /auth/logout` redirects to the local `/api/o-auth/logout` with no special-casing

