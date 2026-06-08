## Context

The satellite is an OAuth **client**. Its browser-facing surface is a BFF
(`@api/authorization-code/auth.controller.ts`) exposing `/auth/login`, `/auth/token`,
`/auth/refresh`, `/auth/me`, `/auth/verify`. The frontend hits its OWN backend BFF
(same-origin), and the BFF talks to the hub server-side (holding the client secret).

The hub now speaks the RFC Authorization Code contract (`add-oauth-authorization-code-flow`):
`GET /api/o-auth/authorize` requires PKCE S256 and `client_id = OAuthApplication.code`;
`POST /api/o-auth/token` is `application/x-www-form-urlencoded` + HTTP Basic with
`grant_type=authorization_code` + `code_verifier`. The legacy BFF speaks the OLD contract
(no PKCE, UUID `client_id`, `/credentials` JSON) → `invalid_request` against the new hub.

The flow that must work end-to-end:
```
SPA ─/auth/login─▶ BFF ──302 /authorize?...code_challenge,client_id=aurora,state─▶ HUB
                   (stashes verifier by state)                                       │
HUB (no hub_session) ─302─▶ HUB frontend /sign-in?continue=… (Change 1)              │
HUB ──302 redirect_uri=…/callback?code=&state=──────────────────────────────────────┘
SPA /callback ─POST {code,state}─▶ BFF ──POST /token (form, Basic, grant_type=authorization_code,
                                          code, redirect_uri, code_verifier[by state])─▶ HUB
HUB ──{access_token, refresh_token}──▶ BFF ──▶ SPA TokenStore
```

## Goals / Non-Goals

**Goals**
- Make the BFF speak the hub's RFC Authorization Code contract (PKCE, `client_id=code`,
  `/token`).
- Correlate the PKCE `code_verifier` between `/authorize` and the exchange without exposing
  it to the browser.
- Implement once in the testbench source, propagate to the CLI via the packager, patch the
  live `aurora-app1` so the smoke passes.

**Non-Goals**
- Changing the hub (done in Change 1).
- Removing the satellite frontend's local login UI (explicit follow-up slice).
- Multi-instance shared verifier store (see Risks — in-memory is acceptable for the current
  single-instance satellite; documented).

## Decisions

### D1 — `code_verifier` stored server-side, keyed by `state` (the central decision)
On `/auth/login` the BFF generates `state`, `code_verifier`, `code_challenge`, stashes the
verifier in a short-TTL cache **keyed by `state`**, and redirects with `code_challenge` +
`state`. On `/auth/token` the BFF receives `{code, state}` from `/callback`, looks up the
verifier by `state`, sends it to `/token`, and deletes the entry (single use).
**Why:** the verifier never touches the browser (correct BFF posture); `state` already
round-trips through the whole flow, so it is the natural correlation key.
**Alternatives considered:**
- *httpOnly cookie carrying the verifier* — works, but adds a cookie and puts the secret
  material on the client boundary; rejected in favor of pure server-side.
- *Pass the verifier back through the SPA* — rejected: exposes it to the browser, defeating
  PKCE's purpose for a confidential BFF.

### D2 — `client_id` = the application `code` (`aurora`), not the `OAuthClient` UUID
The hub resolves `client_id` as `OAuthApplication.code`. The legacy BFF sent the UUID
(`OAUTH_APPLICATION_CODE`). The BFF must send the application code. **Env:** `OAUTH_APPLICATION_CODE`
becomes the code (`aurora`), or the BFF reads a dedicated `OAUTH_APPLICATION_CODE`. Prefer
reusing `OAUTH_APPLICATION_CODE` set to the code to avoid a new var (documented in the installer).

### D3 — RFC `/token` exchange (form-urlencoded + HTTP Basic)
`exchangeToken`/`refreshToken` POST to `/api/o-auth/token` with
`Content-Type: application/x-www-form-urlencoded`, body `grant_type` + grant fields
(`code`+`redirect_uri`+`code_verifier`, or `refresh_token`), and `Authorization: Basic
base64(<application code>:<secret>)`. Drop the `/credentials` JSON calls.

### D4 — Implement in testbench, propagate via packager, patch live
Source of truth = `aurora-catalyst/backend/src/@api/authorization-code/`. After implementing
+ testing there, run `scripts/packager/backend/authorization-code.mjs` to update the CLI
template, then patch `aurora-app1` (manual copy of the BFF + verifier store, or
`catalyst add back --force` + reconcile). Scaffold has no `.origin` merge — overwrites are
the model.

### D5 — Client secret stays backend-only
The secret is read from `OAUTH_APPLICATION_SECRET` in the BFF and used only for the Basic header.
Confirm the satellite frontend `environment.ts` does not depend on `oAuth.applicationSecret`
in auth-code mode (flag raised; verify and, if vestigial, note for cleanup).

## Risks / Trade-offs

- **In-memory verifier store is single-instance** → behind multiple BFF replicas, a verifier
  stashed on instance A is invisible to instance B at exchange time. Mitigation: acceptable
  for the current single-instance satellite; document, and make the store an injectable so a
  shared (Redis) impl can replace it later. Use a short TTL (~5 min) + single-use deletion.
- **`state` is the correlation key** → it must be unguessable (already `randomBytes`) and the
  verifier entry must be deleted on use to prevent replay. The satellite still validates
  `state` itself for CSRF.
- **Depends on Change 1 being live on the hub** (the `/authorize` + `/token` grant). aurora-hub
  was installed with the new flow — confirmed by the smoke reaching `invalid_request`.
- **Propagation gotcha** (HR-CODEGEN-001): updating an already-distributed scaffold means
  `aurora-app1` won't auto-merge; patch it directly this round.

## Migration Plan

Additive on the BFF surface (the `/auth/*` endpoints keep their shapes for the frontend); the
satellite↔hub wire contract changes (PKCE + `/token`). Rollback = revert the BFF controller +
remove the verifier store. A seeded `OAuthApplication` `aurora` with an `AUTHORIZATION_CODE`
`OAuthClient` whose `redirect` = `http://localhost:4201/callback` (exact) must exist on the
hub for the flow to complete.

## Open Questions

- Reuse `OAUTH_APPLICATION_CODE` (set to `aurora`) vs introduce `OAUTH_APPLICATION_CODE`? Leaning
  reuse to avoid env churn — confirm during apply.
- Verifier store: plain in-memory `Map` with TTL vs the framework's cache-manager (if already
  a dependency). Prefer the lightest that is testable; decide at apply.
