## MODIFIED Requirements

### Requirement: Post-logout redirect destination validated by same-origin against the registered redirect

The endpoint MUST validate the requested `post_logout_redirect_uri` by SAME-ORIGIN comparison against the resolved client's registered `OAuthClient.redirect` before redirecting to it. Both MUST be absolute `http(s)` URLs; the destination is accepted only when its origin equals the registered redirect's origin. The same loopback exception as `/authorize` applies (RFC 8252 §7.3): when the registered redirect uses the `http` scheme and its host is `localhost`, `127.0.0.1` or `[::1]`, the port is ignored and scheme and host MUST still be equal; the exception never applies to `https` nor to any other host. A destination on a different origin MUST NOT be used as a redirect target (anti-open-redirect; precedent: the successor of BR-OAUTH-AUTHCODE-005). Same-origin (rather than the stricter exact-match the `/authorize` endpoint applies to `redirect_uri`) is deliberate: `OAuthClient.redirect` is single-valued and set to the login callback, so the post-logout destination (`/signed-out`) shares the login origin but a different path.

#### Scenario: Same-origin destination is honored

- **WHEN** `GET /api/o-auth/logout` is called with a `post_logout_redirect_uri` whose origin matches the resolved client's registered `redirect` (e.g. registered `https://app.example/callback`, requested `https://app.example/signed-out`)
- **THEN** the endpoint 302-redirects to that destination
- **AND** the `state` query parameter, when supplied, is echoed back on the redirect

#### Scenario: Loopback destination on another port is honored

- **GIVEN** the client's registered `redirect` is `http://localhost:4200/auth/callback`
- **WHEN** `GET /api/o-auth/logout` is called with `post_logout_redirect_uri=http://localhost:4213/signed-out`
- **THEN** the endpoint 302-redirects to that destination

#### Scenario: Cross-origin destination is rejected

- **WHEN** `GET /api/o-auth/logout` is called with a `post_logout_redirect_uri` on a different origin than the registered `redirect` (a different port included, unless the registered redirect is `http` loopback)
- **THEN** the endpoint does NOT redirect the browser to that destination
- **AND** it responds with a client error (no open redirect)

#### Scenario: Non-absolute destination is rejected

- **WHEN** `GET /api/o-auth/logout` is called with a `post_logout_redirect_uri` that is not an absolute `http(s)` URL
- **THEN** the endpoint responds with a client error (no `TypeError`/500)
