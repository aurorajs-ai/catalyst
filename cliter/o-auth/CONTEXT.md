# OAuth

## Purpose

OAuth 2.0 authentication and authorization infrastructure. Manages OAuth clients, applications, scopes, and token lifecycle. Provides the authentication foundation for all API access through standard OAuth grant types.

## Modules

| Module | Responsibility |
|--------|----------------|
| client | OAuth 2.0 clients defining authentication methods. Configures grant types (authorization_code, client_credentials, password, refresh_token), token expiration, and scope options. Each account must belong to one client. |
| application | Logical application groupings that can use multiple OAuth clients. Applications have unique codes and secrets for API authentication. Master applications cannot be deleted. |
| scope | Permission scopes for OAuth tokens. Links to IAM roles to grant specific permissions when a scope is requested during authentication. |
| access-token | Persisted state of each issued access JWT (the row id is the JWT `jti`): client, account, expiration and revocation status. The token value is never stored. Read-only after creation. |
| refresh-token | Long-lived tokens for obtaining new access tokens. One-to-one relationship with access tokens. Persisted only as a SHA-256 digest (`tokenHash`) plus the rotation family (`familyId`). |
| session | Server-side hub session (`OAuthSession`): one row per `hub_session` cookie, with account, expiration and revocation status. Generated with no CRUD API; the hub session flow is its only writer and reader. |

## Key Business Rules

- **Grant Types**: AUTHORIZATION_CODE for web apps, CLIENT_CREDENTIALS for service-to-service, PASSWORD for trusted apps, REFRESH_TOKEN for token renewal.
- **Master Entities**: Master clients and applications cannot be deleted to prevent system lockout.
- **Token Immutability**: Access and refresh tokens are create-only (no update operations) for security.
- **No Token Values at Rest**: The access JWT is never persisted; the refresh token is persisted only as its SHA-256 hex digest. No API read surface can return a usable token.
- **Scope-to-Role Mapping**: Scopes map to IAM role IDs, allowing OAuth scopes to grant specific role permissions.
- **Token Revocation**: Tokens can be revoked (isRevoked=true) without deletion for audit trail. The guard reads the access-token row on every request, so revocation takes effect on the next request.
- **Inactive Accounts**: No grant (password, refresh_token, authorization_code) issues tokens for an inactive account.
- **Account-wide Revocation**: Deactivating an account or changing its password revokes every access token, refresh token and hub session of that account.

## Main Flows

1. **Client Credentials Flow**: Client authenticates with ID/secret -> Validate client -> Generate access token -> Return token with expiration.
2. **Password Flow**: User provides credentials -> Validate user -> Check client -> Generate access + refresh tokens.
3. **Token Refresh**: Refresh token submitted -> Look up its digest -> Validate not revoked/expired and account active -> Revoke the old row with a conditional update (the loser of a race gets `invalid_grant`) -> Issue a new pair in the same rotation family. Presenting an already-revoked refresh token revokes the whole family and its access tokens.
4. **Token Revocation**: Mark access token as revoked -> Associated refresh token also invalidated.
5. **Hub Session**: `POST /o-auth/session` (allowed `Origin`, live non-impersonated access token) inserts the `o_auth_session` row and sets the `hub_session` cookie whose `jti` is that row id -> `/o-auth/authorize` loads the row on every request -> `/o-auth/logout` revokes it and clears the cookie.

## Dependencies

- **Uses**: iam (accounts linked to clients, scopes link to roles)
- **Used by**: All authenticated APIs (token validation), iam (account authentication)

## Technical Notes

- **Token Storage**: `o_auth_access_token` holds the row the JWT `jti` names (no token value); `o_auth_refresh_token.token_hash` is `char(64)` unique; `o_auth_session` backs the hub cookie. Retention purges expired rows of all three.
- **Claim Set**: The access JWT carries `sub`, `jti` (= access-token row id), `client_id` and `aud` (= requesting `OAuthApplication.code`), `iss` (`Aurora Catalyst`, shared by signer and consumers), `iat`, `exp`, and `act.sub` only on an impersonation token. Header: `typ: at+jwt` and a `kid` matching the JWKS key. The hub session JWT carries `sub`, `jti` (= session row id), `iss`, `iat`, `exp` with header `typ: hub-session+jwt`; both tokens share one key, so `typ` tells them apart.
- **Guard Rejection**: HTTP 401 `{ statusCode, error: 'invalid_token', error_description }` plus `WWW-Authenticate: Bearer error="invalid_token"` (RFC 6750). OAuth flow errors carry a fixed `error_description`; `invalid_grant` has one text for every cause.
- **Expiration Config**: expiredAccessToken and expiredRefreshToken on client define token TTL in seconds.
- **Application-Client Pivot**: Many-to-many relationship allows flexible client sharing across applications.
- **No Auditing on Tokens**: access-token and refresh-token have hasAuditing=false for performance (high-volume operations).
- **Excluded Operations**: Tokens exclude update, upsert, and batch create for security (immutable design). The session module excludes every operation.
