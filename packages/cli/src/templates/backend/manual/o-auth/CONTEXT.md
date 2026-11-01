# OAuth

## Purpose

OAuth 2.0 authentication and authorization infrastructure. Manages OAuth clients, applications, scopes, and token lifecycle. Provides the authentication foundation for all API access through standard OAuth grant types.

## Modules

| Module | Responsibility |
|--------|----------------|
| client | OAuth 2.0 clients defining authentication methods. Configures grant types (authorization_code, client_credentials, refresh_token), token expiration, the registered redirect URI, and scope options. Each account must belong to one client. |
| application | Logical application groupings that can use multiple OAuth clients. Applications have a unique code (the public `client_id`) and declare how they authenticate at the token endpoint (`tokenEndpointAuthMethod`): `NONE` for a public client with no secret (the SPA), `CLIENT_SECRET_BASIC` for a confidential client with a bcrypt-hashed secret. Master applications cannot be deleted. |
| scope | Permission scopes for OAuth tokens. Links to IAM roles to grant specific permissions when a scope is requested during authentication. |
| access-token | Persisted state of each issued access JWT (the row id is the JWT `jti`): client, account, expiration and revocation status. The token value is never stored. Read-only after creation. |
| refresh-token | Long-lived tokens for obtaining new access tokens. One-to-one relationship with access tokens. Persisted only as a SHA-256 digest (`tokenHash`) plus the rotation family (`familyId`). |
| session | Server-side hub session (`OAuthSession`): one row per `hub_session` cookie, with account, expiration and revocation status. Generated with no CRUD API; the sign-in flow is its only writer (one convergence point) and the authorize and logout flows its readers. |

## Key Business Rules

- **Grant Types**: AUTHORIZATION_CODE (with mandatory PKCE `S256`) for web apps and the SPA, CLIENT_CREDENTIALS for service-to-service, REFRESH_TOKEN for token renewal. There is no password grant: credentials are verified only at sign-in, which creates a hub session and issues no token.
- **Client Authentication by Declared Method**: the token and revocation endpoints accept exactly the method the application declares. A `NONE` application sends `client_id` in the form body and no `Authorization` header; a `CLIENT_SECRET_BASIC` application sends HTTP Basic credentials. The other method, a missing secret or an unknown code answers `invalid_client`.
- **Loopback Redirects**: a registered `http` redirect on `localhost`, `127.0.0.1` or `[::1]` matches ignoring only the port (RFC 8252 §7.3), at `/authorize` (`redirect_uri`) and `/logout` (`post_logout_redirect_uri`); every other redirect matches exactly.
- **Master Entities**: Master clients and applications cannot be deleted to prevent system lockout.
- **Token Immutability**: Access and refresh tokens are create-only (no update operations) for security.
- **No Token Values at Rest**: The access JWT is never persisted; the refresh token is persisted only as its SHA-256 hex digest. No API read surface can return a usable token.
- **Scope-to-Role Mapping**: Scopes map to IAM role IDs, allowing OAuth scopes to grant specific role permissions.
- **Token Revocation**: Tokens can be revoked (isRevoked=true) without deletion for audit trail. The guard reads the access-token row on every request, so revocation takes effect on the next request.
- **Inactive Accounts**: No grant (refresh_token, authorization_code, client_credentials) issues tokens for an inactive account, and sign-in refuses it.
- **Account-wide Revocation**: Deactivating an account or changing its password revokes every access token, refresh token and hub session of that account.

## Main Flows

1. **Client Credentials Flow**: `POST /o-auth/token` with `grant_type=client_credentials` and HTTP Basic (`client_id` = application code) -> only confidential applications (declared `CLIENT_SECRET_BASIC`; a `NONE` application gets `unauthorized_client`) with a `CLIENT_CREDENTIALS` client -> the token acts as the single active SERVICE account of that client (none -> `unauthorized_client`, more than one -> `500`, never a pick) -> access token only, no refresh token; `scope` is ignored. Operator note: that account's permissions come from its roles, recomputed at every issuance, so a SERVICE account with no roles gets none.
2. **Sign-in and Authorization Code Flow**: `POST /o-auth/sign-in` (allowed `Origin`, JSON `{ username, password }`) verifies the credentials and, when no second factor applies, creates the hub session -> `GET /o-auth/authorize` finds the session cookie, validates the client, the redirect URI and the PKCE challenge, and redirects with a single-use code (without a session it redirects to the sign-in form with a `continue` back to the same request) -> `POST /o-auth/token` redeems the code with the PKCE verifier and issues an access + refresh pair.
3. **Token Refresh**: Refresh token submitted -> Look up its digest -> Validate not revoked/expired and account active -> Revoke the old row with a conditional update (the loser of a race gets `invalid_grant`) -> Issue a new pair in the same rotation family. Presenting an already-revoked refresh token revokes the whole family and its access tokens.
4. **Token Revocation**: Mark access token as revoked -> Associated refresh token also invalidated.
5. **Two-Step Sign-in**: after the password is verified, the `OAUTH_SECOND_FACTOR` port (`@bridges/o-auth/second-factor/`, implemented by iam in `@bridges/iam/user/adapters/iam-second-factor.adapter.ts`) answers `begin(accountId)`. `none` -> the hub session is created and the response is `204` + cookie. `totp` or `enroll` -> the response is `200` JSON `{ step, challenge }` with `Cache-Control: no-store` and **no cookie**: the challenge is an opaque, single-use, 10-minute proof that the password was right, never a session, and only the three endpoints below accept it. All endpoints check `Origin` first and share the sign-in throttle budget (`THROTTLE_OAUTH_SIGN_IN_*`):
   - `POST /o-auth/sign-in/two-factor` `{ challenge, code | recoveryCode }` -> `verify` -> hub session -> `204` + cookie.
   - `POST /o-auth/sign-in/two-factor/enrollment` `{ challenge }` -> `200 { otpauthUri, secret }` for a forced enrollment; it does not consume the challenge.
   - `POST /o-auth/sign-in/two-factor/enrollment/confirmation` `{ challenge, code }` -> activates 2FA, hub session, `200 { recoveryCodes }` + cookie (the codes are shown once).

   Failures answer `400 { error, error_description }` with `invalid_challenge`, `invalid_code`, `two_factor_locked` or `invalid_request`. A wrong code keeps the challenge; the lockout bounds the retries. The convergence point `OAuthCompleteSignInService` stays the only creator of hub sessions, and o-auth holds no two-factor policy: whether a second factor is needed, and how it is verified, belongs to iam.
6. **Hub Session**: sign-in inserts the `o_auth_session` row and sets the `hub_session` cookie whose `jti` is that row id -> `/o-auth/authorize` loads the row on every request -> `/o-auth/logout` revokes it and clears the cookie.

## Dependencies

- **Uses**: iam (accounts linked to clients, scopes link to roles)
- **Used by**: All authenticated APIs (token validation), iam (account authentication)

## Technical Notes

- **Token Storage**: `o_auth_access_token` holds the row the JWT `jti` names (no token value); `o_auth_refresh_token.token_hash` is `char(64)` unique; `o_auth_session` backs the hub cookie. Retention purges expired rows of all three.
- **Claim Set**: The access JWT carries `sub`, `jti` (= access-token row id), `client_id` and `aud` (= requesting `OAuthApplication.code`), `iss` (`Aurora Catalyst`, shared by signer and consumers), `iat`, `exp`, and `act.sub` only on an impersonation token. Header: `typ: at+jwt` and a `kid` matching the JWKS key. The hub session JWT carries `sub`, `jti` (= session row id), `iss`, `iat`, `exp` with header `typ: hub-session+jwt`; both tokens share one key, so `typ` tells them apart.
- **Guard Rejection**: HTTP 401 `{ statusCode, error: 'invalid_token', error_description }` plus `WWW-Authenticate: Bearer error="invalid_token"` (RFC 6750). OAuth flow errors carry a fixed `error_description`; `invalid_grant` has one text for every cause.
- **Token Lifetimes**: `JWT_ACCESS_TTL_SECONDS` and `JWT_REFRESH_TTL_SECONDS` set every token lifetime; the client's lifetime fields are not read by token issuance.
- **Application-Client Pivot**: Many-to-many relationship allows flexible client sharing across applications.
- **No Auditing on Tokens**: access-token and refresh-token have hasAuditing=false for performance (high-volume operations).
- **Excluded Operations**: Tokens exclude update, upsert, and batch create for security (immutable design). The session module excludes every operation.
