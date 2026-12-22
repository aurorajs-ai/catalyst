# Spec Delta

## MODIFIED Requirements

### Requirement: Satellite initiates RP logout by navigating to its own BFF after local cleanup

The frontend SHALL, in both strategies: (1) end the browser session via `POST /auth/logout`, which revokes its refresh token at the issuer, (2) clear its session state, then (3) perform a top-level browser navigation to its OWN backend logout endpoint (`${api.rest}/auth/logout`), NOT directly to the hub. The frontend MUST NOT need to know the hub URL — the BFF owns it (symmetric to how login navigates to `${api.rest}/auth/login`). This is what makes the `httpOnly` hub cookie — unreachable from client JavaScript and possibly on another domain — clearable by the hub itself. The first call MUST be best-effort (its failure MUST NOT block navigation).

#### Scenario: Authorization Code strategy revokes then navigates to the BFF logout

- **WHEN** a user signs out while the active auth strategy is `AUTHORIZATION_CODE`
- **THEN** `POST /auth/logout` is sent with the session cookie and no token
- **AND** the session state is cleared
- **AND** the browser performs a top-level navigation to the satellite's own `${api.rest}/auth/logout`, carrying no hub URL

#### Scenario: Round-trip lands on the terminal page

- **WHEN** the BFF redirects to the hub logout and the hub redirects back to the satellite `post_logout_redirect_uri`
- **THEN** the user lands on the `signed-out` terminal page with the browser session already ended
