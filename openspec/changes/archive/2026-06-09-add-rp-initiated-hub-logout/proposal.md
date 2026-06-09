## Why

Logging out does not terminate the hub session. The `hub_session` cookie (RS256 JWT,
`httpOnly`, ~8h TTL) survives sign-out because the only code able to clear it —
`OAuthHubSessionService.clearSessionCookie()` — has **zero callers**, and an `httpOnly`
cookie set on the hub's domain is unreachable from satellite JavaScript by design. The
current sign-out only revokes the token pair and clears local storage. As the code
comments already warn, after "logging out" a user who navigates to a protected route is
**silently re-authenticated** via the still-valid hub cookie: the logout is apparent, not
real. The design that introduced `hub_session` explicitly deferred this ("whether logout
should clear `hub_session` — to be decided"). This change implements the deferred
RP-initiated (front-channel) logout.

## What Changes

- **NEW** navigable hub logout endpoint `GET /api/o-auth/logout` (hand-written protocol
  flow under `@api/o-auth/flows`): reads the `hub_session` cookie, calls
  `clearSessionCookie(res)`, validates `post_logout_redirect_uri` against the requesting
  client's registered allowlist, and 302-redirects back to it carrying `state`.
- **NEW** anti-open-redirect validation for `post_logout_redirect_uri`, mirroring the
  existing `/authorize` `redirect_uri` discipline.
- **CHANGED** frontend `signOut()`: after revoking the token and clearing local
  credentials (unchanged), it performs a **top-level navigation** to the hub logout
  endpoint instead of stopping at local cleanup. Symmetric to the login bounce that
  already navigates to `/authorize`.
- **CHANGED** satellite BFF `POST /auth/logout` (`auth.controller.ts`, currently a no-op
  stub): in `aurora-hub` mode it revokes the refresh token against the hub
  (server-to-server), closing the existing `TODO`.
- A single navigable endpoint serves **both** topologies: same-origin (`local-provider`,
  hub == satellite) and cross-domain (`aurora-hub`, remote hub). No per-mode branch.
- **Out of scope (deferred):** active eviction of the 5-minute account cache in
  `AuroraHubConsumerAdapter` — it expires on its own; immediate invalidation is not
  required for this change.

## Capabilities

### New Capabilities

- `oauth-rp-initiated-logout`: the system supports RP-initiated logout — a navigable hub
  endpoint that terminates the `hub_session` and redirects to a validated
  `post_logout_redirect_uri`, plus the satellite client behavior that initiates it by
  top-level navigation after local cleanup.

### Modified Capabilities

- `oauth-satellite-bff`: the BFF `POST /auth/logout` stops being a no-op — in `aurora-hub`
  mode it revokes the refresh token at the hub. (New requirement; existing `/auth/login`,
  `/auth/token`, `/auth/refresh` behavior unchanged.)

## Business rules affected

- `BR-OAUTH-AUTHCODE-005` — `mantiene`: the `/authorize` endpoint and its `redirect_uri`
  validation are NOT modified. The new logout endpoint applies the same anti-open-redirect
  principle to `post_logout_redirect_uri` by analogy; the existing rule is referenced as
  the precedent, not changed.

### Nuevas

- en `o-auth/hub-session` — Logout RP-initiated termina la sesión del hub: tras el logout,
  navegar a una ruta protegida NO re-autentica silenciosamente (la cookie `hub_session` se
  borra en el dominio del hub).
- en `o-auth/hub-session` — Validación de `post_logout_redirect_uri` sin open-redirect: el
  destino post-logout DEBE coincidir con un `redirect_uri` registrado del cliente; un
  destino no permitido se rechaza sin redirigir a él.

## Harness rules applicable

- `HR-FLOWS-001` COMPLY: the logout endpoint is a hand-written protocol flow placed in
  `@api/o-auth/flows/controllers/` and registered by barrel-and-spread in
  `OAuthFlowsApiControllers`; no dedicated `logout.module.ts`. It is REST-only (navigable),
  so there is no cross-transport dispatch to duplicate.
- `HR-MODULES-001` COMPLY: no shadow module — the new controller is wired through the
  existing `@api/o-auth/flows` barrel spread into the generated `o-auth.module.ts`.
- `HR-CODEGEN-001` COMPLY: generated `@api/o-auth/flows` files are edited in place and
  reconciled via `.origin`; the hand-written logout flow coexists, no parallel module.
- `HR-MODGRAPH-001` COMPLY: `AuthenticationModule` stays a leaf — logout logic lives in the
  o-auth flows (registered in `OAuthModule`), never in `AuthenticationModule`.
- `HR-PORTS-001` COMPLY: no new cross-layer `@aurora ↔ app` dependency — the `@api` logout
  controller injects `OAuthHubSessionService` intra-BC; the frontend reads the hub URL from
  environment config, importing nothing from `@app`.
- `HR-BARRELS-001` COMPLY: assets imported via public barrels (`@api/o-auth/flows`,
  `@aurora`), never deep-path.
- `HR-MODES-001` COMPLY: this is a justified new flow (framework-level auth capability), not
  a defensive patch over a single field.
- `HR-ACL-001` COMPLY: no `as unknown as` double cast; canonical types from `@api/graphql`
  where DTOs are involved.

## Impact

- **Backend (new):** `backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.ts`
  + its barrel registration in `backend/src/@api/o-auth/flows/index.ts`
  (`OAuthFlowsApiControllers`). Reuses `OAuthHubSessionService.clearSessionCookie()`
  (existing). Redirect-allowlist validation reuses the `OAuthClient.redirect` resolution
  already used by `/authorize`.
- **Backend (changed):** `backend/src/@api/authorization-code/controllers/auth.controller.ts`
  `logout()` — un-stub the hub refresh-token revocation in `aurora-hub` mode.
- **Frontend (changed):**
  `frontend/src/@aurora/modules/authentication/shared/adapters/authentication-aurora-adapter.service.ts`
  (`signOut()` triggers the hub navigation) and
  `frontend/src/app/domains/auth/sign-out/sign-out.component.ts` (remove the "DEFERRED
  FOLLOW-UP" note once wired). The `signed-out` terminal page is the natural
  `post_logout_redirect_uri` target.
- **Config:** documents the `post_logout_redirect_uri` resolution and the hub URL the
  frontend navigates to (`OAUTH_HUB_SERVER_URL` / environment). No new secret.
- **Specs:** new `oauth-rp-initiated-logout`; delta on `oauth-satellite-bff`.
- **Security:** closes a real logout-completeness gap (silent re-auth via surviving hub
  cookie); adds anti-open-redirect validation on the post-logout destination.
- **No breaking changes** to the login or authorize flows.
