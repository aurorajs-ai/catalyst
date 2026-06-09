## ADDED Requirements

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
