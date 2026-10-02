## REMOVED Requirements

### Requirement: GraphQL mutation `oAuthCreateToken` for Password Grant

**Reason**: The PASSWORD grant is removed (OAuth 2.1), and the mutation's only consumer was the SPA,
which needed the application secret in its bundle to call it.

**Migration**: Sign in with `POST /api/o-auth/sign-in` and obtain tokens with the authorization code
grant + PKCE at `POST /api/o-auth/token` (`oauth-authorization-code`).

### Requirement: GraphQL mutation `oAuthCreateToken` for Refresh Token Grant

**Reason**: The mutation is removed; it had no consumer other than the SPA, which now refreshes over
the RFC 6749 REST endpoint as a public client.

**Migration**: `POST /api/o-auth/token` with `grant_type=refresh_token` and `client_id` in the form
body (public client) or HTTP Basic (confidential client).

### Requirement: Unsupported grant type returns OAuth2-conformant error

**Reason**: Without the mutation there is no GraphQL grant input to validate; the REST endpoint keeps
its own `unsupported_grant_type` rule (`oauth-token-issuance`).

**Migration**: None — call the REST token endpoint.

### Requirement: GraphQL endpoint authenticates clients via HTTP Basic Auth header

**Reason**: No GraphQL operation authenticates a client any more; client authentication happens only
at the REST token and revocation endpoints, by the application's declared method.

**Migration**: Use `POST /api/o-auth/token` / `POST /api/o-auth/revoke`.

### Requirement: GraphQL mutation reuses Phase 2 handlers verbatim

**Reason**: The resolver that reused the token handlers is deleted with the mutation; the composite
`OAuthCreateTokenHandler` is now fronted by the REST controller only.

**Migration**: None.

### Requirement: `oAuthCreateToken` mutation is rate-limited at parity with the REST token endpoint

**Reason**: The mutation no longer exists; the REST endpoint keeps its throttle
(`oauth-token-issuance`, "Rate limiting on `/api/oauth/token`").

**Migration**: None.
