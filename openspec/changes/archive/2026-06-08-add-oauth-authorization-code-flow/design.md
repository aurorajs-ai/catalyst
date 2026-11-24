## Context

The hub exposes an RFC 6749 token endpoint (`POST /api/o-auth/token`,
form-urlencoded + HTTP Basic) supporting only Password and Refresh Token grants,
plus `POST /api/o-auth/revoke` and `GET /.well-known/jwks.json`. Token issuance
is built on ports: `JWT_SIGNER` (RS256 access JWT + opaque refresh),
`CREDENTIAL_VERIFIER` and `ACCOUNT_LOADER` (cross-BC to IAM via `@bridges`), and
client resolution via `oAuthResolveApplicationClient` (Application code + secret →
`OAuthClient` by `grantType`). Hand-written protocol flows live under `flows/`
(scaffold, no generated header) and register into the generated `o-auth.module.ts`
by barrel-and-spread.

The `OAuthAuthorizationCode` aggregate already exists (CRUD generated from
`blueprint/o-auth/authorization-code.aurora.yaml`) with fields: `code` (unique),
`clientId`, `accountId`, `redirectUri`, `scopes`, `codeChallenge`,
`codeChallengeMethod`, `expiresAt`, `isUsed`. The hub frontend has a `sign-in`
component that performs the Password grant. A legacy reference implementation
(`/Users/carlos/Projects/aurora/aurora`, read-only) shows the end-to-end flow but
carries debt we will not reproduce (open CORS, JWT-in-URL session hand-off, dead
`isUsed` flag, no PKCE validation, no `expires_in`).

The backend is API-only (no view engine), so any login/consent UI must live in the
hub frontend SPA — the backend can only redirect and set cookies.

## Goals / Non-Goals

**Goals:**
- Add `GET /api/o-auth/authorize` that mints a single-use, short-lived, PKCE-bound
  authorization code and redirects to the registered `redirect_uri`.
- Add the `authorization_code` grant to `POST /api/o-auth/token`, exchanging the
  code for tokens with atomic single-use and PKCE S256 verification.
- Establish a hub session (cookie) so a logged-in user is not re-prompted on every
  `/authorize`.
- Reuse the existing ports and client-resolution machinery; keep the RFC 6749 §5.1
  token response shape (`access_token`, `token_type`, `expires_in`, `refresh_token`).
- Document the distribution plan so Change 2 (CLI extraction) is pre-planned.

**Non-Goals:**
- Satellite realignment (BFF + frontend login removal) — Change 2.
- CLI extraction (seeder, package/installer updates) — Change 2.
- OAuth scopes as an authorization mechanism — gating stays on `dPermissions`.
- Multiple redirect URIs per client, dynamic client registration, consent-screen
  scope selection — future work.
- Changing Password/Refresh behavior.

## Decisions

### D1 — Token exchange over the existing RFC `/token` (not a new `/credentials`)
`authorization_code` is added as a third `grant_type` on `POST /api/o-auth/token`.
The transport stays `application/x-www-form-urlencoded`; the confidential client
authenticates via HTTP Basic (consistent with Password grant). Body carries `code`,
`redirect_uri`, and `code_verifier`. **Alternative considered:** re-adding the
legacy JSON `/credentials` endpoint — rejected; it perpetuates a non-standard
contract and a divergent client-auth mechanism. Dispatch lives in
`OAuthCreateTokenHandler` (new `AUTHORIZATION_CODE` case → new
`OAuthCreateTokenAuthorizationCodeService`), never duplicated across transports.

### D2 — Hub session via cookie, established by POST (not token-in-URL)
`GET /authorize` reads a `hub_session` cookie (RS256 JWT, `httpOnly`, `sameSite=lax`,
~8h). If absent, it 302-redirects to `{frontend}/sign-in?continue=<authorize-url>`.
The frontend performs the Password grant, then **POSTs** the freshly issued access
token to a session-establishment endpoint that verifies it and sets the
`hub_session` cookie; the frontend then navigates back to `continue` (the
`/authorize` URL), which now finds the session and mints the code.
**Alternatives considered:**
- *Legacy `GET /session/redirect?token=<JWT>&continue=`* — rejected: a JWT in a URL
  query leaks via logs/Referer/history. We keep the legacy's cookie idea but move
  the token off the URL.
- *Stateless (require `Authorization: Bearer` on `/authorize`)* — rejected: breaks
  the browser-redirect SSO UX (the browser cannot attach a Bearer header on a
  top-level navigation).
- *Server-side session store* — rejected for now: adds infra; a self-contained
  signed cookie suffices.

### D3 — PKCE S256 mandatory, `plain` rejected
`/authorize` accepts `code_challenge` + `code_challenge_method`; the exchange
requires `code_verifier` and verifies `BASE64URL(SHA256(code_verifier)) ==
code_challenge`. Only `S256` is accepted; `plain` (and a missing challenge) are
rejected with `invalid_request`. **Rationale:** OAuth 2.1 requires PKCE for the
authorization code flow; the aggregate already has the fields. Defense-in-depth even
for confidential first-party clients.

### D4 — Atomic single-use
The exchange marks the code used with a conditional write
(`UPDATE ... SET is_used = true WHERE id = ? AND is_used = false`) and treats
"0 rows affected" as `invalid_grant`. This closes the multi-instance race the legacy
hard-delete masked. If the generated CRUD lacks a conditional update, a targeted
repository method is added on the aggregate's infrastructure (not a shadow service).
A used or expired code returns `invalid_grant`. (Hard-delete or a retention sweep of
expired codes is an operational concern; the unique index on `code` plus the
conditional update is the correctness boundary.)

### D5 — Reuse client resolution; exact `redirect_uri` match
`/authorize` and the exchange both resolve the client via
`oAuthResolveApplicationClient(..., grantType: AUTHORIZATION_CODE)`. `redirect_uri`
is matched **exactly** against `OAuthClient.redirect` at authorize time and bound
into the code; the exchange re-checks the same value. `state` must be non-empty and
is echoed back unchanged (the satellite validates it). **Known limitation:**
`OAuthClient.redirect` is a single string — one registered URI per client.

### D6 — Authorization stays on `dPermissions`; scope is cosmetic
The access token continues to assert identity (`aci` = accountId); the guard resolves
`dPermissions` server-side and the client reads them via `iamMeAccount` (`/me`). The
OAuth `scope` parameter is accepted and stored on the code for traceability but does
NOT gate anything in this first-party phase. **Rationale:** scopes are a delegation
mechanism for third-party clients; conflating them with the permission model would
duplicate authorization.

### D7 — Distribution plan (for Change 2, documented here)
- The `authorization-code` aggregate CRUD is **codegen** from YAML; PKCE fields
  already exist, so no schema change is expected (if one is needed it follows
  YAML → `catalyst generate` → `.origin` reconciliation).
- The new `flows/` code (authorize controller/handler, session endpoint,
  authorization_code service) is **scaffold**; it **auto-publishes** to the CLI via
  `scripts/packager/backend/o-auth.mjs` (whole-dir copy of `@api`/`@app`/`@bridges`
  o-auth).
- Change 2 manual CLI work: a bootstrap seeder creating an `OAuthApplication`/
  `OAuthClient` with `grantType=AUTHORIZATION_CODE`; updating the satellite BFF
  package + `installers/authorization-code.ts` to the RFC `/token` contract; removing
  the satellite frontend's local login.
- **Gotcha:** scaffold files have no `.origin` three-way merge. Adding the
  `AUTHORIZATION_CODE` case to an already-distributed `create-token` handler means
  existing instances need `catalyst add --force` + manual diff.

## Risks / Trade-offs

- **Session cookie cross-origin (frontend :4200 ↔ backend :3000)** → cookie set on
  the backend origin; `sameSite=lax` survives the top-level redirect back to
  `/authorize`. If frontend and backend are different sites in production, revisit
  `sameSite=none; secure` and CORS credentials. Mitigation: make cookie domain/
  sameSite configurable via env.
- **CSRF on the session-establishment endpoint** → it accepts a token, not a cookie,
  and sets the cookie; require the token in the POST body/Authorization, not a GET.
  Mitigation: POST + verify token signature before setting the cookie.
- **Atomic single-use depends on a conditional write** → if the data layer cannot
  express `WHERE is_used = false`, add a targeted repo method. Mitigation: verify
  affected-rows = 1; reject otherwise.
- **`@Auth`/ESM unit-test limitation** (known: decorated resolvers/controllers break
  ts-jest) → test the handler/service directly; cover transports by code review +
  smoke. Mitigation noted for the tasks phase.
- **Single redirect URI per client** → acceptable for the current first-party setup;
  documented as a limitation, not fixed here.
- **JWT-validation cache lag (5 min)** inherited from the auth strategy → not changed
  here, but flagged so token revocation expectations are realistic.
- **B1 — POST /api/o-auth/session accepts an access token (also a resource-server Bearer)
  and mints an ~8h hub_session, with no audience/type separation.** Exploitability is
  LIMITED: a hub_session only lets the browser obtain authorization CODES, which are
  useless without the client secret at /token. Hardening via a token `aud`/`type` claim
  is DEFERRED because it conflicts with the `oauth-token-issuance` minimal-claims
  requirement (exactly aci/iss/iat/exp); revisit as a follow-up.
- **RFC 6749 §5.1 `Cache-Control: no-store` gap (GraphQL transport)** — The REST
  `/api/o-auth/token` endpoint sets `Cache-Control: no-store` on the token response per
  RFC 6749 §5.1. The GraphQL `oAuthCreateToken` mutation (which now supports the
  `authorization_code` grant alongside `password` and `refresh_token`) does NOT set this
  header because GraphQL responses go through Apollo's HTTP response pipeline and there is
  no per-mutation response-header hook. This gap is **pre-existing** for the password and
  refresh_token grants; the authorization_code grant inherits the same limitation. A
  follow-up should add a NestJS interceptor or GraphQL plugin that sets
  `Cache-Control: no-store, Pragma: no-cache` on the `/graphql` route globally (or at
  least for token mutation responses).
- **`@nestjs/throttler` keys on `req.ip` — proxy configuration now env-driven** — The
  `/authorize`, `/session`, and `/token` endpoints use `ThrottlerGuard` with per-IP
  limits. When the backend runs behind a reverse proxy (nginx, AWS ALB, Cloud Run
  etc.) `req.ip` is the proxy's IP without trust-proxy configuration, meaning all
  clients share the same throttle bucket. `trust proxy` is now configured via the
  `TRUST_PROXY` environment variable in `main.ts`: set to a numeric hop count (e.g.
  `1`) or `"true"` to trust all XFF headers. Default is **disabled** (safe for
  direct-connect; prevents X-Forwarded-For spoofing when there is no proxy). This also
  ensures the `ipAddress` persisted to `OAuthCredential` is the actual client IP rather
  than the proxy address when a proxy is present.
- **PKCE verified before atomic consume — deliberate** — In the token exchange,
  `oAuthVerifyPkceS256` is called (step 5) before `authCodeRepo.consumeCode` (step 6).
  A failed PKCE check therefore does NOT burn the code; the code remains unconsumed and
  the client can retry with the correct verifier. This is intentional: consuming on any
  failed attempt would let a code-only attacker DoS the legitimate exchange (burning the
  code before the real client can use it). Brute-forcing a passing verifier is infeasible
  given the ≥256-bit verifier entropy, the ~60 s TTL, and the `/token` throttler (5 req/min
  default). The risk is accepted and mitigated; the ordering is not an oversight.

## Migration Plan

- Additive change: new endpoint + new grant; Password/Refresh untouched. No data
  migration (aggregate fields already exist). Rollback = remove the authorize
  controller/session endpoint and the `AUTHORIZATION_CODE` case (revert to
  `unsupported_grant_type`). A client/application with `grantType=AUTHORIZATION_CODE`
  must exist to exercise the flow end-to-end (seeded in Change 2; can be created
  manually in the testbench for validation).

## Open Questions

- Exact name/verb of the session-establishment endpoint (e.g.
  `POST /api/o-auth/session`) and whether logout should clear `hub_session` — to be
  finalized while implementing D2.
- Whether to add an expired-code retention sweep now or defer (leaning defer; TTL is
  short and the unique index bounds growth).
