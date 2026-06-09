## Context

The `hub_session` cookie (RS256 JWT, `httpOnly`, ~8h TTL) is set only by the process that
runs `/api/o-auth/authorize` and `POST /api/o-auth/session` — the **hub**. Topology is
decided by `OAUTH_STRATEGY`:

- `local-provider`: aurora-catalyst is hub AND satellite (same origin). The cookie is
  same-origin.
- `aurora-hub`: aurora-catalyst is a satellite; the hub is remote (`OAUTH_HUB_SERVER_URL`)
  and sets `hub_session` on the hub's domain.

Today `OAuthHubSessionService.clearSessionCookie()` exists and is correct, but has **zero
callers**. Sign-out (`AuthenticationService.signOut()`) revokes the token pair and clears
`localStorage`; it never clears the hub cookie. The original design explicitly deferred
"whether logout should clear `hub_session`". This change implements that deferred decision.

Reference: proposal.md (motivation), specs/oauth-rp-initiated-logout (requirements),
specs/oauth-satellite-bff (BFF revocation delta).

## Goals / Non-Goals

**Goals:**

- Terminate the hub session on logout in BOTH topologies with a single mechanism.
- Prevent the silent re-authentication that a surviving `hub_session` currently allows.
- Validate the post-logout redirect destination (no open redirect).
- Revoke the hub-issued refresh token in `aurora-hub` mode (un-stub `/auth/logout`).

**Non-Goals:**

- OIDC Discovery (`/.well-known/openid-configuration`) or full `end_session_endpoint`
  metadata. We add the behavior, not the discovery document.
- Front-channel logout fan-out to multiple RPs via iframes (`frontchannel_logout_uri`) and
  back-channel logout (server-to-server logout tokens). Single RP only.
- Active eviction of the 5-minute account cache in `AuroraHubConsumerAdapter` (expires on
  its own).
- `id_token_hint` (the project does not issue ID tokens).

## Decisions

### D1 — Top-level navigation, not AJAX

The hub logout is a **navigable** `GET /api/o-auth/logout`, and the satellite triggers it
with `window.location.href`, NOT `fetch`/XHR. Rationale: an `httpOnly` cookie on another
domain cannot be cleared by client JavaScript, and a cross-site `fetch` cannot reliably
carry/clear a `SameSite=Lax` cookie. A top-level GET navigation sends the `Lax` cookie and
lets the hub apply the clearing `Set-Cookie` on its own domain. This is the standard
OIDC RP-initiated logout shape and is symmetric to the login bounce that already navigates
to `/authorize`. **Alternative considered:** `DELETE /api/o-auth/session` called with
`withCredentials` — rejected because it only works same-origin and breaks silently in the
`aurora-hub` (cross-domain) topology, which is the case we must cover.

### D2 — The frontend navigates to its OWN BFF; the BFF redirects to the hub (symmetric to login)

The satellite frontend MUST NOT know the hub URL. It navigates to its own origin
(`${environment.api.rest}/auth/logout`) and the BFF issues the 302 to the hub — exactly how
login already works: `authorization-code.guard.ts` navigates to `${environment.api.rest}/auth/login`
and `AuthController.login()` redirects to `${OAUTH_HUB_SERVER_URL}/api/o-auth/authorize`. This
keeps the hub URL backend-only (like the client secret), avoids duplicating
`OAUTH_HUB_SERVER_URL` into the frontend `Environment`, and removes any per-mode branching on
the frontend. **Alternative considered and rejected:** exposing `OAUTH_HUB_SERVER_URL` in the
frontend `Environment` and navigating straight to the hub — asymmetric with login, leaks the
hub topology to the browser, and duplicates config. In `local-provider` the BFF's `hubApiUrl`
is its own origin, so the same path works with no special-casing.

### D8 — BFF navigable logout endpoint (`GET /auth/logout`)

`AuthController` gains a navigable `GET /auth/logout` (distinct from the existing `POST /auth/logout`
revocation, same route different verb) that 302-redirects to
`${hubApiUrl}/api/o-auth/logout?client_id=${applicationCode}&post_logout_redirect_uri=${frontendUrl}/signed-out&state=…`.
`applicationCode`, `hubApiUrl` and `frontendUrl` are already BFF config. The refresh-token
revocation stays on `POST /auth/logout` (called from the sign-out flow with the token in the
body, never in a navigable URL) — this also gives that endpoint a real caller, closing the
"un-stubbed but uncalled" gap. The hub `GET /api/o-auth/logout` (D1/D3) is unchanged; the BFF
is just a same-origin façade in front of it for the cross-domain topology.

### D3 — Endpoint placement honors the harness catalog

`o-auth-logout.controller.ts` lives in `backend/src/@api/o-auth/flows/controllers/` and is
registered by adding it to the `OAuthFlowsApiControllers` barrel (`@api/o-auth/flows/index.ts`),
which is spread into the generated `o-auth.module.ts` — per **HR-FLOWS-001** (hand-written
flow via barrel-and-spread) and **HR-MODULES-001** (no shadow `logout.module.ts`). The
controller injects the existing `OAuthHubSessionService` intra-BC, so no new cross-layer
`@aurora ↔ app` dependency is introduced (**HR-PORTS-001** COMPLY) and `AuthenticationModule`
stays a leaf (**HR-MODGRAPH-001** COMPLY). The cookie parsing reuses the same
`parseHubSessionCookie` approach as `OAuthAuthorizeController`. No `as unknown as` double
cast is used (**HR-ACL-001** COMPLY). The operation is a pure cookie-clear + validated
redirect, so — like `OAuthSessionController` — no dedicated handler is required; the
endpoint is REST-only, so there is no cross-transport dispatch to duplicate.

### D4 — `client_id` resolution and SAME-ORIGIN validation of `post_logout_redirect_uri`

The endpoint resolves the client from a `client_id` query parameter (the
`OAuthApplication.code`, consistent with `/authorize` and the satellite BFF) via the shared
helper `oAuthResolveApplicationClientWithoutSecret`. It then validates `post_logout_redirect_uri`
by **same-origin** comparison against the client's registered `OAuthClient.redirect`: the
post-logout destination is accepted iff `new URL(postLogout).origin === new URL(registered).origin`
(both must be absolute http(s) URLs — the C1 guard still applies).

Rationale (resolves O1): `OAuthClient.redirect` is a SINGLE-valued field that the login flow
needs set to the callback (e.g. `…/callback`). An exact match would reject the logout
destination (`…/signed-out`) with 400 and break the happy path. The post-logout destination
is less sensitive than the authorization `redirect_uri` (it receives no code/token), so
constraining it to the SAME ORIGIN as a registered redirect is a sound anti-open-redirect
boundary (an attacker still cannot bounce the victim to another domain) while letting login
and logout share one registered value. The `/authorize` endpoint keeps its stricter exact-match
discipline (BR-OAUTH-AUTHCODE-005) unchanged — only the post-logout destination uses
same-origin. **O1 is hereby resolved as: reuse `redirect`, validate by origin.**

### D5 — GET that mutates state: accepted trade-off

Clearing a session via a navigable GET technically mutates state on a safe-method verb. This
is the deliberate OIDC RP-initiated logout convention (the destination must be reachable by
top-level navigation, which is a GET). The risk (logout CSRF) is low-impact (an attacker can
at most log the user out) and mitigated by the `post_logout_redirect_uri` allowlist (an
attacker cannot redirect the victim to an arbitrary site) and the `state` echo. We do NOT
add a confirmation interstitial for the MVP.

### D6 — BFF revocation is best-effort

`POST /auth/logout` (`auth.controller.ts`) un-stubs to perform a server-to-server refresh
token revocation at the hub using HTTP Basic (same client auth as `/auth/token`). A hub-side
failure does not block the user's logout — the cookie clearing (D1) is the authoritative
session terminator; revocation is defense-in-depth against a leaked refresh token.

**Caller wiring (resolves the Round-2 dead-code finding):** the `@app` sign-out flow MUST call
`POST /auth/logout` with the refresh token (read from the token store BEFORE local cleanup
clears it) for the `AUTHORIZATION_CODE` strategy, then proceed to the BFF-redirect navigation.
The `@aurora` adapter stays framework-agnostic (HR-PORTS-001): the hub-revocation call lives in
the `@app` sign-out layer, not in the adapter. In `aurora-hub` mode this is the ONLY path that
actually revokes the hub-issued token (the GraphQL `oAuthRevokeToken` reaches the satellite's
own backend, where the hub token does not exist), so it is required, not optional, for the
revocation goal to hold end-to-end.

### D7 — Test strategy (TDD, runner per workspace)

Hand-written logic is covered test-first (red → green → refactor).

- Backend runner: `pnpm --filter @aurora-catalyst/backend test` (scope to the new
  controller spec and the `auth.controller` logout spec). Tests assert: cookie cleared with
  matching attributes, allowlist accept/reject, `state` echo, idempotent no-session path,
  and best-effort revocation. Note the existing limitation (memory: Jest + `@Auth` ESM) — if
  the logout controller is `@Auth`-decorated, unit-test the validation/clearing logic
  directly and cover the wired controller by code-review + smoke, as done elsewhere.
- Frontend runner: `pnpm --filter <frontend-pkg> test` (scope to the auth adapter /
  sign-out). Tests assert: local cleanup happens before navigation, and the navigation
  target is the hub logout URL with `post_logout_redirect_uri` + `state` under the
  `AUTHORIZATION_CODE` strategy.

## Risks / Trade-offs

- **[SameSite blocks the clearing on a cross-site navigation]** → Use top-level navigation
  (D1); `SameSite=Lax` permits sending the cookie on top-level GET, so the hub's clearing
  `Set-Cookie` applies. Verify cookie attributes at clear-time exactly match set-time
  (already guaranteed by `clearSessionCookie` reusing the same env-driven attributes).
- **[Open redirect via `post_logout_redirect_uri`]** → Allowlist validation against the
  client's registered redirects (D4); reject non-matching destinations without redirecting
  to them.
- **[Logout CSRF]** → Low impact (forced logout only), bounded by the redirect allowlist and
  `state` (D5).
- **[`aurora-hub` mode: cross-domain reach to the hub]** → The satellite reaches the hub
  through its own BFF (D2/D8: `GET /auth/logout` → `res.redirect` to
  `${OAUTH_HUB_SERVER_URL}/api/o-auth/logout`), never directly from the browser — so no hub URL
  in the frontend and no cross-origin cookie problem. In this project the hub IS aurora-catalyst
  running `local-provider`, so shipping the hub endpoint here covers the hub role for satellites too.
- **[Stale account cache after logout]** → Accepted; 5-min TTL self-expires. Eviction is a
  deferred non-goal.

## Open Questions

- **O1 (RESOLVED, see D4):** reuse `OAuthClient.redirect` and validate the post-logout
  destination by SAME-ORIGIN (not exact match), so login (`/callback`) and logout
  (`/signed-out`) can share the single registered value. A dedicated field is a possible
  future refinement but not needed.
- **O2:** Should logout also clear any satellite-side cookie/state beyond `localStorage`
  (currently none exists)? Assumed no for now.
