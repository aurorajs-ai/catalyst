# Design

## Context

See `proposal.md` for the reason of the change. These facts of the current code shape the approach:

- The BFF exists in part: `backend/src/@api/authorization-code/` redirects and exchanges the code, then
  returns both tokens to the frontend. Its PKCE verifier store is an in-memory map with a 5-minute TTL, and
  the `state` is not bound to the browser.
- In local mode the SPA is a public client that calls `/api/o-auth/token` itself.
- Several readers take the access token from the `Authorization` header: the Passport adapters, the `typ`
  reader, the hub consumer, `GET /auth/me`, the MCP controller and the voice gateway.
- The authentication guard runs once per protected root field of a GraphQL request.
- A rotation revokes the previous access token at once, and the refresh token is single-use with revocation of
  the family on reuse (BR-OAUTH-REFRESHTOKEN-002).
- Without the `identity` package the CLI generates disabled guards. Every application with a login therefore
  has `o-auth`, satellites included.
- `type: encrypted` uses the key pair `OAUTH_PUBLIC_KEY_PATH` / `OAUTH_PRIVATE_KEY_PATH`. Each deployment has its
  own pair.
- The bootstrap seeder is off in production unless `BOOTSTRAP_SEED` is set, and its failures do not stop the boot.

```
Browser              Own backend (BFF + API)                 Issuer (same backend, or the hub)
  | GET /auth/login      |                                          |
  |--------------------->| state + PKCE + login cookie              |
  |<------- 302 ---------|                                          |
  |------------------- GET /api/o-auth/authorize ------------------>|
  |<------------------ 302 callback?code&state ---------------------|
  | POST /auth/token     |                                          |
  |--------------------->| code + verifier + client secret -------->|
  |                      |<------------ access + refresh -----------|
  |<-- session cookie ---| o_auth_browser_session (encrypted)       |
  | API + cookie + key   |                                          |
  |--------------------->| cookie -> access token -> same guards    |
```

## Goals / Non-Goals

**Goals:**

- One implementation of the browser session for `local-provider` and `aurora-hub`.
- No change for clients that send Bearer tokens.
- One place that reads the token of a request.

**Non-Goals:**

- Protection against a script that runs while the page is open. Such a script can send requests with the cookie.
  This change prevents the theft of the credentials; the Content Security Policy of F-001 reduces the rest.
- An idle timeout, back-channel logout from the hub, a list of open sessions for the user.
- A frontend and a backend on different sites. RFC 10017 describes a BFF whose cookie is `SameSite=Strict`.

## Decisions

### 1. Full BFF, not a cookie for the refresh token only

The backend is a confidential OAuth client and proxies every call. It is the pattern that RFC 10017 strongly
recommends for business applications.

- *Alternative: refresh token in a cookie, access token in the browser* (token-mediating backend). Less work, but
  a script still reads the access token.
- *Alternative: `sessionStorage`*. It shortens the exposure and does not remove it.

### 2. The code lives in `o-auth`, and the package `authorization-code` is retired

The table, the BFF routes, the token flows and the revocation belong to one bounded context. With the BFF in both
modes, a separate package would be a mandatory companion of `identity`. The routes `/auth/*` do not change. The
handwritten flow goes to `@app/o-auth/flows/application/browser-session/` with thin controllers in
`@api/o-auth/flows/` (HR-FLOWS-001).

- *Alternative: `identity` requires `authorization-code`*. It keeps two packages that nobody can install apart.

### 3. `OAuthBrowserSession` is a table of its own

| Field | Purpose |
| --- | --- |
| `id` | Primary key; never leaves the backend |
| `tokenHash` | SHA-256 of the cookie value, unique |
| `accountId` | Account that signed in; indexed for the account-wide revocation |
| `accessToken`, `refreshToken` | `encrypted`; the pair of the signed-in account |
| `accessTokenExpiresAt` | Decides the renewal without a decryption |
| `impersonatedAccountId`, `impersonationAccessToken`, `impersonationExpiresAt` | `encrypted` token; null outside an impersonation |
| `identityKey` | Random value of the current identity |
| `renewalLeaseExpiresAt` | Lease of the renewal in progress |
| `isRevoked`, `expiresAt`, `createdAt`, `updatedAt` | As in `OAuthSession` |

`o_auth_session` is the session of the user at the issuer (`hub_session`); this table is the session of the browser
at the client. In local mode both exist and end separately. No CRUD API is generated.

- *Alternative: Redis*. It needs persistence to keep sessions across restarts, and the revocation by account already
  works in SQL.
- *Alternative: encrypted cookie with the tokens*. It cannot be revoked and exceeds the cookie size.

**Rule trade-off.** BR-OAUTH-ACCESSTOKEN-004 forbids a stored access token. The issuer keeps that rule: it never needs
the value again. An OAuth client must present the value, so it stores it encrypted. The exception is limited to this
table.

### 4. One extractor, one port, one resolution per request

`@aurora/modules/authentication` declares the port `BROWSER_SESSION_RESOLVER`. `resolve(request)` returns the access
token and the identity, or a typed refusal. `@bridges/o-auth` holds the adapter and a null adapter is the default of a
clean scaffold (HR-PORTS-001, HR-BRIDGES-004). The composition file that the CLI generates binds the default, as it does
for `ACCESS_TOKEN_STATE_READER`.

The guard resolves the cookie before Passport runs and keeps the result in a `WeakMap` keyed by the request. The shared
extractor reads the header first and that result second. All the readers of the Context section use the extractor. The
request headers are not modified, so logs and audits show what the client sent.

If the liveness check refuses the token of a cookie session, the guard resolves the session once more. A parallel request
can rotate the pair between the read and the check, and its previous token is revoked at once.

- *Alternative: a middleware that writes `Authorization`*. Simpler, but every later reader would see a header that the
  client did not send, and the MCP endpoint would accept the cookie.

### 5. One header gives the CSRF defence and the identity check

`X-Aurora-Session` carries the identity key. A page on another site cannot set it without a CORS preflight, and it cannot
read the key. The key is random, not a counter: two sessions of two users would start at the same number, and a tab of the
first user would then act as the second.

| Case | Answer |
| --- | --- |
| Header absent, or `Origin` not in `APP_CORS_ORIGIN` | 403 |
| Key of another identity | 409 `session_identity_changed` |
| Session ended | 401 `invalid_token` |
| Issuer not available | 503 `session_unavailable` |

A request without `Origin` passes the origin check, because browsers omit it in same-origin reads; the header still
protects it. The GraphQL error keeps `statusCode` and `error` in the original error, as `invalid_token` does today.

- *Alternative: a double-submit CSRF cookie*. It protects against forgery and not against an identity change.

### 6. Login

`GET /auth/login` creates the `state` and the PKCE pair and sets a login cookie (random, `HttpOnly`, `SameSite=Strict`, 5
minutes). The verifier store keeps the digest of the login cookie beside the verifier. A second login in the same browser
reuses a live login cookie, so two tabs do not break each other. `POST /auth/token` compares it: this closes login CSRF,
where an attacker makes the victim use the session of the attacker.

The verifier store stays in memory. Several instances of one backend need sticky routing for the seconds of a login, as
today.

In local mode the BFF calls `OAuthCreateTokenHandler` in the process, with the client code and secret and the Basic
method, so the same authentication, binding and audit run. An HTTP call to itself would add a network hop and spend the
request budget of the token endpoint. The redirect to `/api/o-auth/authorize` is relative.

### 7. Renewal with a lease, not a row lock

1. The resolver reads the row. If the access token is valid for more than 30 seconds, it uses it.
2. Otherwise it takes the lease with one conditional `UPDATE` (`renewal_lease_expires_at` null or past).
3. The winner runs the grant with no open transaction, stores the pair and clears the lease in one `UPDATE`.
4. The others read the row again every 100 ms until the access token changes or the lease expires (10 seconds). The
   timeout of the grant is shorter than the lease.

A `SELECT ... FOR UPDATE` would hold a connection during an HTTP call and could exhaust the pool.

If the winner stops after the issuer rotated the pair and before it stored it, the next grant presents a used token. The
issuer revokes the family and the user signs in again. This is the correct outcome of the reuse rule and needs an instance
to stop in that interval.

### 8. Lifetime and end of a session

`expiresAt = now + OAUTH_BROWSER_SESSION_TTL_SECONDS` at sign-in and never changes. A session ends by sign-out, a new sign-in
in the same browser, account revocation, `invalid_grant` or `expiresAt`. The first three and the presentation after `expiresAt`
revoke the refresh token at the issuer. A browser that never returns is covered by the daily purge, which revokes and then
deletes. In local mode the revocation is a direct call; in hub mode it is `POST {hub}/api/o-auth/revoke` with Basic.

`OAuthRevokeAccountSessionsService` updates the new table in its existing transaction, by `accountId`. In a satellite the hub
revokes its own tokens and the renewal then answers `invalid_grant`.

### 9. Impersonation

`POST /auth/impersonation` calls the existing composite handler of the impersonation flow with the principal of the session.
The permission, the vetoes and the audit stay there (BR-OAUTH-CREDENTIAL-001). The resolver uses the impersonation token when
it is present and live. When it is expired or refused, one conditional `UPDATE` clears it and sets a new key; every concurrent
request answers 409. The request is never executed as the operator.

**Rule trade-off.** BR-OAUTH-CREDENTIAL-005 makes the GraphQL mutation the only transport. The mutation returns a token, so a
cookie session must not reach it: a script could call it and get a token. The proposal records an exception. The alternative
is to derogate the rule and remove the mutation, which breaks clients that use Bearer.

### 10. Cookie names and local development

The name is `__Host-Http-aurora-session-<application code>`. Browsers that do not know the `__Host-Http-` prefix apply the
rules of `__Host-`, because the name also starts with it. With `OAUTH_BROWSER_SESSION_COOKIE_SECURE=false` the name has no
prefix. Cookies ignore the port, so the application code keeps two applications on `localhost` apart. Two worktrees of the same
application share the name: a sign-in in one ends the session of the other. `scripts/dev.ts` sets a suffix per worktree through
`OAUTH_BROWSER_SESSION_COOKIE_SUFFIX`.

### 11. `aurora` becomes confidential

An SQL migration cannot read the environment, and a manual step in the panel is not possible: nobody can sign in between the
upgrade and that step. The upgrade therefore has two parts:

1. The migration changes `aurora` from `NONE` to `CLIENT_SECRET_BASIC` and leaves `secret` null.
2. In `local-provider` mode an initializer, separate from the bootstrap seeder, stores the hash of `OAUTH_APPLICATION_SECRET`
   when `aurora` is confidential and has no secret. It also stops the boot if the variable is missing.

A confidential application with no secret cannot authenticate, so the write replaces no value of an operator. The successor of
BR-OAUTH-APPLICATION-003 records this.

The packager stops the replacement of `aurora-mobile` by `aurora` in the mobile template. A project with a mobile application
registers `aurora-mobile` as a public application.

### 12. Request budget of confidential clients

The limit of 5 per minute and IP is for public clients. One satellite sends all its renewals from one address. Requests with
HTTP Basic for a registered confidential application use their own limit, 120 per minute, counted per `client_id` and IP. The
count includes failed requests, so the limit also applies to attempts to guess a secret.

`OAuthTokenThrottlerGuard` looks up the application before it selects the budget. Without the lookup, each invented name would
open a new budget of 120. The cost is one read by a unique index for each request with HTTP Basic.

### 13. Frontend

`SessionStore` replaces `TokenStore` and holds the state of `GET /auth/session` in memory. The coordinator keeps its role as the
single owner of the user-facing outcome, without a grant, a retry or an unwind. The Apollo factory sends credentials and the
header. Both callback guards become one. `authorization-request.ts` keeps only `redirectURL`; `pkce.ts` is deleted.

`/sign-out` leaves for the issuer only after `POST /auth/logout` succeeds. A failed call shows that the session can still be open
and offers a retry. Before this change the client held the tokens, so it could end its own session; now it cannot delete the
`HttpOnly` cookie. To end the session in `GET /auth/logout` was rejected: a navigation has no CSRF header.

### 14. Voice socket

The handshake accepts the cookie, requires `Origin`, and takes the identity key from the handshake auth, because a browser cannot
set headers in a WebSocket. The gateway keeps the session id and the key in the socket, not the token id: a renewal revokes the
previous token and must not end the conversation.

### 15. Test strategy

Test-first, with Vitest: `pnpm --filter aurora-back test <path>` and `pnpm --filter aurora-front test --include=<glob>
--watch=false`. The CLI uses `pnpm cli:test`. Unit tests cover the resolver, the lease, the checks and the mapping of errors.
Acceptance tests in `backend/test/acceptance/o-auth/` cover the login, the forged request, the renewal by two instances, the
revocation by account and the impersonation. A test with a local HTTP server acts as the hub. Generated files are tested in
their `.eta` templates.

## Risks / Trade-offs

- [Every request reads the session row and decrypts one token] → One indexed read and one RSA operation per request. Measure it in
  task 4.6 before the merge; a memory cache would delay the revocation.
- [A wrong `APP_CORS_ORIGIN` blocks every user] → The 403 names the cause in the log, and the upgrade guide checks the variable.
- [A satellite whose frontend and backend are on different sites stops working] → The upgrade guide states the requirement.
- [A stolen database and a stolen key pair give the tokens] → The key pair is outside the database. The tokens end with the session.
- [The hub is down] → Sessions work until the access token expires, then answer 503 and continue when the hub returns.
- [The change of the key pair ends all sessions] → Accepted; the users sign in again.
- [The change is large] → The task groups 1 to 7 add the backend; group 8 changes the frontend; group 9 removes the old surface.
- [The present frontend cannot sign in with `local-provider` between groups 3 and 8] → Group 3 makes `aurora` confidential, and
  the present SPA requests the token without a secret, so the token endpoint refuses it. The branch merges complete. Until
  group 8 is done, run the branch only against a disposable database: its migration would stop the login of every checkout
  that uses the same database.

## Migration Plan

1. Set `OAUTH_APPLICATION_SECRET` and `APP_CORS_ORIGIN`. Check that the frontend and its backend are same-site.
2. If the project has a mobile application, register the public application `aurora-mobile` and publish that version of the
   application first.
3. If `aurora.lock.yaml` contains `authorization-code`, remove it on a clean `main` and run `catalyst upgrade`. The code now
   arrives with `identity`.
4. Upgrade the hub before its satellites, so the new request budget is active.
5. Deploy the backend and the frontend together. Every user signs in again.

**Rollback**: deploy the previous version and set `aurora` back to `NONE` with a null secret. The new table can stay. The users
sign in again.
