# Aurora Catalyst Backend

NestJS 12 + Drizzle + PostgreSQL + GraphQL + REST. Generated from YAML schemas in `../blueprint/`
via the `catalyst` CLI.

## Database

The backend needs an empty PostgreSQL database before its first boot. The CLI distributes schema
definitions, never migrations: the migration history of a project starts with the first
`pnpm db:generate` its developer runs.

1. Create an empty PostgreSQL database.
2. Fill its connection in `backend/.env`: `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_USER`,
   `DATABASE_PASSWORD` and `DATABASE_SCHEMA` (the name of the database).
3. Install the packages the project needs (for example `catalyst add identity`).
4. Generate the first migration, from the backend workspace: `pnpm db:generate --name init`.
   `--name` is mandatory. Repeat it, with a new name, after every change to a `*.schema.ts`.
5. Boot the backend. It applies the pending migrations on boot (`DATABASE_MIGRATE_ON_BOOT`, default
   `true`), or run `pnpm db:migrate` to apply them without booting.

## Authentication

The backend selects an OAuth2 strategy at startup via the `OAUTH_STRATEGY` env var. The strategy is
fixed for the process lifetime.

> **BREAKING CHANGE**: the default has changed from `aurora-hub` to **`none`**. Deployments that
> relied on the implicit `aurora-hub` default MUST now set `OAUTH_STRATEGY=aurora-hub` explicitly. A
> prominent warning is logged at boot whenever the mode is `none`.

| `OAUTH_STRATEGY`         | What it does                                                                                                                                                                                                                                                                                             | Use when                                                                                 |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `none` (**new default**) | No authentication. All requests arrive with an anonymous account (`dPermissions.all=[]`). Endpoints without declared permissions are public. Use as a transient bootstrap state before configuring a real provider.                                                                                      | Fresh install with no identity provider yet configured.                                  |
| `aurora-hub`             | Validates Bearer tokens against an external Aurora HUB via JWKS + `iamMeAccount` GraphQL hydration. The HUB issues the tokens; this backend only consumes them.                                                                                                                                          | This catalyst install is a satellite; another Aurora instance is the identity authority. |
| `local-provider`         | This backend ISSUES tokens itself: credentials sign-in at `POST /api/o-auth/sign-in`, then Authorization Code + PKCE and Refresh grants at `/api/o-auth/authorize` and `POST /api/o-auth/token`. Exposes its public key at `GET /.well-known/jwks.json` so other catalysts can validate tokens it emits. | This catalyst is the identity authority.                                                 |

A missing or empty `OAUTH_STRATEGY` defaults to `none`. An invalid value causes the app to crash at
bootstrap with a message enumerating the valid values.

### Transitioning from `none` to a real provider

`none` is only meant for bootstrap. Once your identity infrastructure is ready:

1. Set `OAUTH_STRATEGY=aurora-hub` (and `OAUTH_HUB_SERVER_URL`) or `OAUTH_STRATEGY=local-provider`
   (and generate keys per the section below).
2. Restart the backend.

### Required setup for `local-provider` and `aurora-hub`

> **NOT required for `none` mode** — the backend boots without any key files when
> `OAUTH_STRATEGY=none`.

The two RSA keys at `backend/.keys/oauth-private.key` and `backend/.keys/oauth-public.key` are
required for `aurora-hub` and `local-provider` modes. Both keys are gitignored; each deploy
generates its own.

```bash
# From the project root:
catalyst keys --out ./backend/.keys/
```

This produces `oauth-private.key` and `oauth-public.key` (RSA 2048, PEM, PKCS#1). The private key
MUST be protected; the public key may be served publicly via the JWKS endpoint.

### Local Provider Setup

To run this backend as the identity authority:

1. **Generate keys** (one time per deploy):

   ```bash
   catalyst keys --out ./backend/.keys/
   ```

2. **Configure env vars** in `backend/.env`:

   ```sh
   # Strategy selection
   OAUTH_STRATEGY=local-provider

   # Key paths (defaults shown — override only if you store keys elsewhere).
   # Paths are resolved relative to the backend's cwd, which is `backend/` at runtime.
   OAUTH_PRIVATE_KEY_PATH=./.keys/oauth-private.key
   OAUTH_PUBLIC_KEY_PATH=./.keys/oauth-public.key

   # JWT lifetimes (defaults shown)
   JWT_ACCESS_TTL_SECONDS=3600         # 1 hour
   JWT_REFRESH_TTL_SECONDS=2592000     # 30 days
   JWT_IMPERSONATION_TTL_SECONDS=900   # 15 min — governs ONLY tokens carrying an `act` claim
                                       # (impersonate-token flow); independent of the two above.

   # Retention windows for the daily 03:00 UTC purge job (defaults shown)
   OAUTH_ACCESS_TOKEN_RETENTION_DAYS=7
   OAUTH_REFRESH_TOKEN_RETENTION_DAYS=7
   OAUTH_SESSION_RETENTION_DAYS=7      # hub sessions (`o_auth_session`), measured from `expiresAt`
   OAUTH_CREDENTIAL_RETENTION_DAYS=90

   # Login lockout (defaults shown): after N consecutive failed password verifications the
   # account is locked for the given seconds and answers like a wrong password, even with the
   # right one. A successful login resets the counter.
   OAUTH_LOGIN_MAX_ATTEMPTS=5
   OAUTH_LOGIN_LOCK_SECONDS=900        # 15 min

   # Rate limiting per IP (defaults shown)
   THROTTLE_OAUTH_TOKEN_LIMIT=5        # /o-auth/token and /revoke, public and unknown clients, per IP
   THROTTLE_OAUTH_CONFIDENTIAL_CLIENT_LIMIT=120  # same endpoints, registered confidential clients, per client_id and IP
   THROTTLE_OAUTH_TOKEN_TTL_MS=60000
   THROTTLE_OAUTH_SIGN_IN_LIMIT=5      # POST /o-auth/sign-in
   THROTTLE_OAUTH_SIGN_IN_TTL_MS=60000

   # Browser session of the web application (`/auth/*`, both strategies). The web application is
   # the confidential client `aurora`: the backend holds its secret and the tokens, and the browser
   # holds one HttpOnly cookie. Both are required in local-provider mode; generate your own secret,
   # for example with `openssl rand -hex 32`.
   OAUTH_APPLICATION_CODE=aurora
   OAUTH_APPLICATION_SECRET=
   OAUTH_BROWSER_SESSION_TTL_SECONDS=43200   # absolute maximum of a session, 12 hours
   # OAUTH_BROWSER_SESSION_COOKIE_SECURE=false  # only for plain HTTP (local development)
   # OAUTH_BROWSER_SESSION_COOKIE_SUFFIX=       # keeps two copies of one application on one host apart

   # Where /o-auth/authorize sends a user without a hub session (defaults shown)
   OAUTH_SIGN_IN_FRONTEND_URL=http://localhost:4200
   OAUTH_SIGN_IN_PATH=/auth/sign-in

   # MCP resource and CIMD clients (all optional; undeclared, none of it exists)
   MCP_RESOURCE_URL=                       # Public URL of the MCP endpoint (e.g. https://erp.example/mcp). Declaring it
                                           # enables GET /.well-known/oauth-authorization-server, makes /authorize accept
                                           # `resource` equal to it and signs that value as the token `aud`.
                                           # An account also needs the `mcp.access` permission (a role, through IAM) to use it.
   OAUTH_CIMD_ALLOWED_HOSTS=               # Comma-separated hostnames whose Client ID Metadata Document may be fetched at
                                           # /authorize. Empty or unset: no CIMD client can authorize.
   OAUTH_CIMD_MAX_AUTH_AGE_SECONDS=60      # A CIMD client is only authorized by a session created this recently

   # Origins allowed to call POST /o-auth/sign-in (comma-separated; unset = the backend's own origin)
   # and to use the session cookie (requests and the voice socket). The frontend and its backend must
   # be same-site: the cookie is SameSite=Strict.
   APP_CORS_ORIGIN=http://localhost:4200

   # Password reset (public REST endpoints POST /iam/user/forgot-password and /iam/user/reset-password).
   # The emailed link is OAUTH_SIGN_IN_FRONTEND_URL (above) + /auth/reset-password/<token>; the
   # origin is never taken from the request. Defaults shown.
   IAM_PASSWORD_RESET_TOKEN_TTL_MINUTES=60   # lifetime of the link; the email shows it in hours
   THROTTLE_IAM_PASSWORD_RESET_LIMIT=5       # per IP, applied to both endpoints
   THROTTLE_IAM_PASSWORD_RESET_TTL_MS=60000

   # Two-factor authentication (TOTP) for IAM users. Defaults shown.
   # Capability switch: only the exact string `true` enables it. While it is off, every sign-in is
   # password-only and the profile and sign-in screens hide the feature. Users keep their enrolled
   # secret, so turning it back on restores their second factor.
   IAM_TWO_FACTOR_ENABLED=false
   # Consecutive wrong second-factor codes before that user's second factor locks. It counts apart
   # from OAUTH_LOGIN_MAX_ATTEMPTS: a wrong code never touches the password lock.
   IAM_TWO_FACTOR_MAX_ATTEMPTS=5
   IAM_TWO_FACTOR_LOCK_SECONDS=900     # 15 min
   # Issuer label authenticator apps show beside the account (the `otpauth://` URI issuer).
   IAM_TWO_FACTOR_ISSUER=Aurora
   ```

   The forced-enrollment policy is not an environment variable but the `tools` key-value
   `iam.twoFactor.required` (BOOLEAN, seeded `false`, changed at runtime without a redeploy). When
   it is `true` and `IAM_TWO_FACTOR_ENABLED` is `true`, every USER account without 2FA must enrol
   during its next sign-in, before it gets a session; live sessions are not revoked.

   The TOTP secret is stored encrypted with the OAuth public key (RSA-wrapped AES-256-GCM) and
   decrypted with the private key at verification. Replacing the key pair makes every stored secret
   undecryptable: those users cannot pass the second step until an administrator resets their 2FA
   (permission `iam.account.resetTwoFactor`) and they enrol again.

3. **Ensure an `OAuthApplication` + a linked `OAuthClient` exist in the database.** Per RFC 6749
   §2.2, the public `client_id` is the `OAuthApplication.code` (e.g. `aurora`). The application
   declares how it authenticates at the token endpoint in `tokenEndpointAuthMethod` (RFC 7591):

   | `tokenEndpointAuthMethod` | Client kind  | At `/o-auth/token` and `/o-auth/revoke`                                                                      |
   | ------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------ |
   | `NONE`                    | Public       | `client_id` in the form body, no secret, no `Authorization` header. The application has no stored secret.    |
   | `CLIENT_SECRET_BASIC`     | Confidential | `Authorization: Basic <base64(application_code:application_secret)>`; the secret is stored as a bcrypt hash. |

   Presenting the other method than the declared one answers `invalid_client`. The application is
   linked to its `OAuthClient` rows through the `OAuthApplicationClient` pivot table. Minimum seed
   for the web login, which an empty database receives at boot from `OAuthBootstrapSeeder`:
   - `OAuthApplication { code: 'aurora', tokenEndpointAuthMethod: 'CLIENT_SECRET_BASIC' }`, its
     secret taken from `OAUTH_APPLICATION_SECRET`
   - `OAuthClient { grantType: 'AUTHORIZATION_CODE', redirect: '<frontend>/auth/callback', ... }` +
     `OAuthApplicationClient { applicationId, clientId }`

   In `local-provider` mode the boot fails without `OAUTH_APPLICATION_CODE` and
   `OAUTH_APPLICATION_SECRET`. On a database that already holds a confidential `aurora` with no
   stored secret, the boot stores the hash of that secret; a stored secret is never replaced.

   The token-issuance flow authenticates the application, then resolves the single client matching
   the requested grant type. `OAuthClient.secret` is NOT read for authentication. A refresh token is
   bound to the client that issued it, so the same application refreshes it without a second client
   row.

   `/o-auth/authorize` matches `redirect_uri` exactly against `OAuthClient.redirect`, except that an
   `http` redirect on `localhost`, `127.0.0.1` or `[::1]` ignores only the port (RFC 8252 §7.3), so
   a worktree running the frontend on another port needs no extra registration. `/o-auth/logout`
   applies the same rule to `post_logout_redirect_uri`.

4. **Ensure user accounts exist** with hashed passwords (the `IamUser.password` field stores bcrypt
   hashes; create users via the standard `iam/user` mutations).

5. **Boot the backend**:

   ```bash
   pnpm back:dev
   ```

6. **Log in** with sign-in, authorize and token. The sign-in creates the hub session; it issues no
   token. `/o-auth/authorize` then reads the session cookie and answers with an authorization code
   bound to a PKCE challenge, which `/o-auth/token` redeems against the matching verifier:

   ```bash
   # 1. Sign in: sets the hub_session cookie (204). The Origin must be allowed by APP_CORS_ORIGIN.
   curl -i -c cookies.txt -X POST http://localhost:9080/api/o-auth/sign-in \
     -H "Origin: http://localhost:4200" -H "Content-Type: application/json" \
     -d '{"username":"<username>","password":"<password>"}'

   # 2. Authorize: the 302 Location carries ?code=...&state=... (S256 only; plain is rejected).
   VERIFIER=$(openssl rand -base64 48 | tr '+/' '-_' | tr -d '=\n')
   CHALLENGE=$(printf %s "$VERIFIER" | openssl dgst -sha256 -binary | openssl base64 | tr '+/' '-_' | tr -d '=\n')
   curl -i -b cookies.txt -G http://localhost:9080/api/o-auth/authorize \
     --data-urlencode "response_type=code" --data-urlencode "client_id=aurora" \
     --data-urlencode "redirect_uri=http://localhost:4200/auth/callback" \
     --data-urlencode "state=<random>" --data-urlencode "code_challenge=$CHALLENGE" \
     --data-urlencode "code_challenge_method=S256"

   # 3. Token: a confidential client authenticates with Authorization: Basic.
   curl -X POST http://localhost:9080/api/o-auth/token \
     -u "aurora:$OAUTH_APPLICATION_SECRET" \
     -d "grant_type=authorization_code&code=<code>" \
     --data-urlencode "redirect_uri=http://localhost:4200/auth/callback" \
     -d "code_verifier=$VERIFIER"
   ```

   Successful token response (HTTP 200):

   ```json
   {
     "access_token": "eyJhbGciOiJSUzI1NiIs...",
     "token_type": "Bearer",
     "expires_in": 3600,
     "refresh_token": "abc123...XYZ"
   }
   ```

7. **Use the access token**:

   ```bash
   curl http://localhost:9080/api/iam/account/me \
     -H "Authorization: Bearer <access_token>"
   ```

8. **Refresh when the access token nears expiration**:

   ```bash
   curl -X POST http://localhost:9080/api/o-auth/token \
     -d "grant_type=refresh_token&client_id=aurora&refresh_token=<refresh_token>"
   ```

   A confidential application presents `-u "<client_id>:<client_secret>"` instead of `client_id`.

   The old access + refresh pair is revoked atomically by a conditional update, so of two concurrent
   refreshes with the same token exactly one succeeds and the other answers `invalid_grant`.
   Presenting an already-revoked refresh token is reuse: it answers `invalid_grant` and revokes the
   whole rotation family and its access tokens (single-use rotation per RFC 6819 §5.2.2.3). The
   database stores only the SHA-256 digest of a refresh token and never an access token value.

### Access token claims

An access token is a signed JWT (RS256) with header `typ: at+jwt` and a `kid` matching the JWKS key,
and the claims of RFC 9068:

| Claim              | Value                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------ |
| `iss`              | `Aurora Catalyst`, one constant shared by the signer, the guard and the satellite consumer |
| `sub`              | The account the token acts as                                                              |
| `jti`              | `o_auth_access_token.id`, the row the guard loads                                          |
| `client_id`, `aud` | The `OAuthApplication.code` that requested the token                                       |
| `iat`, `exp`       | Issue and expiry times                                                                     |
| `act.sub`          | Only on an impersonation token: the operator behind it (RFC 8693)                          |

The guard loads the `o_auth_access_token` row named by `jti` on every request and rejects a token
whose row is missing, revoked, expired or bound to another account, or whose account is inactive.
Revocation (logout, deactivating an account, changing a password) therefore takes effect on the next
request. A rejection answers HTTP 401 with
`{ "statusCode": 401, "error": "invalid_token", "error_description": "..." }` and
`WWW-Authenticate: Bearer error="invalid_token"` (RFC 6750).

The hub session cookie (`hub_session`) is a JWT with header `typ: hub-session+jwt` whose `jti` is
the id of an `o_auth_session` row. `/o-auth/authorize` loads that row on every request and treats a
revoked, missing or expired row as unauthenticated; `/o-auth/logout` revokes it.

### Hub session establishment and Origin

`POST /o-auth/sign-in` is the only endpoint that sets the cookie. It takes the JSON body
`{ username, password }`, verifies them with the same lockout and timing rules as every other
credential check, creates the `o_auth_session` row and answers 204 with the `hub_session` cookie and
`Cache-Control: no-store`. It issues no token. It requires an `Origin` header that exactly matches
one entry of the comma-separated `APP_CORS_ORIGIN` allowlist (with the variable unset or empty, only
the backend's own origin is allowed) and answers 403 `access_denied` otherwise, including when
`Origin` is absent; that check runs before the credentials are read.

Deactivating an account (`isActive` true to false) or changing a password through the IAM account
and user update handlers revokes every access token, refresh token, hub session and browser session
of the account in the same request.

### Validating tokens from another catalyst (HUB mode)

A second catalyst instance can run in `aurora-hub` mode pointing to this one as its HUB. That second
instance will:

- Fetch the JWKS from `<this-instance>/.well-known/jwks.json` to verify token signatures.
- Hydrate accounts by calling `<this-instance>/graphql` with the standard `iamMeAccount` query,
  using the user's Bearer token as authorization.

A satellite accepts only tokens whose `aud` equals its own `OAuthApplication.code`. It caches the
hydrated account for 5 minutes keyed by the token's `jti`, so a token revoked on the hub stops
working on a satellite within 5 minutes.

Set on the consumer instance:

```sh
OAUTH_STRATEGY=aurora-hub
OAUTH_HUB_SERVER_URL=http://<this-instance>:9080
OAUTH_APPLICATION_CODE=<code of the application registered for this satellite>   # required
OAUTH_APPLICATION_SECRET=<its secret>
OAUTH_REDIRECT_URI=<frontend>/callback
APP_CORS_ORIGIN=<frontend>                                                       # required for the web sign-in
```

### Error responses

OAuth flow errors follow RFC 6749 §5.2: `error`, a fixed `error_description` and an optional
NestJS-injected `statusCode`:

| HTTP | Body                                            | When                                                                                                                                                                                                                                                                        |
| ---- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 400  | `{ "error": "invalid_grant" }`                  | User-not-found, wrong password (at sign-in or code exchange), inactive or locked account, expired/revoked/unknown refresh token, refresh-token reuse. All collapse to the same response, with one fixed `error_description`, to prevent user enumeration (RFC 6819 §5.3.4). |
| 400  | `{ "error": "invalid_request" }`                | `POST /o-auth/sign-in` without `username` or `password`; `/o-auth/authorize` without a PKCE `code_challenge` or with a method other than `S256`.                                                                                                                            |
| 400  | `{ "error": "unsupported_grant_type" }`         | `grant_type` value other than `authorization_code` or `refresh_token`.                                                                                                                                                                                                      |
| 401  | `{ "error": "invalid_client" }`                 | Unknown `client_id`, wrong `client_secret`, or an authentication method other than the application's declared `tokenEndpointAuthMethod`.                                                                                                                                    |
| 403  | `{ "error": "access_denied" }`                  | `POST /o-auth/sign-in` with a missing or foreign `Origin`.                                                                                                                                                                                                                  |
| 415  | (default NestJS body)                           | Request `Content-Type` is not `application/x-www-form-urlencoded`.                                                                                                                                                                                                          |
| 429  | (default NestJS body, `Retry-After` header set) | Rate limit exceeded — defaults to 5 requests per minute per IP on the token endpoint and 10 on sign-in.                                                                                                                                                                     |

## Standard commands

```bash
pnpm dev               # back + front concurrently
pnpm back:dev          # backend only (watch mode)
pnpm back:test         # unit tests
pnpm back:test:e2e     # e2e tests (Vitest, vitest.config.e2e.ts)
pnpm back:lint         # oxlint --type-aware
pnpm db:generate --name <name>   # new migration from the *.schema.ts diff
pnpm db:migrate        # apply pending migrations without booting
pnpm db:check          # drift check: exit 0 means every schema has its migration
```

> **E2E note:** Unit tests (`pnpm back:test`) run `src/**/*.spec.ts` with Vitest. E2E specs
> (`test/**/*.e2e-spec.ts`, including `test/acceptance/`) run with Vitest through
> `vitest.config.e2e.ts`.
