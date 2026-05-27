## Context

Phase 2.2 of the authentication redistribution. Local-provider login is complete: the composite handler `OAuthCreateTokenHandler` issues tokens for Password and Refresh grants, exposed over REST (`POST /api/o-auth/token`) and GraphQL (`oAuthCreateToken`). Tokens are persisted as an aggregate of three rows — an `OAuthAccessToken` (JWT, RS256, stateless), an `OAuthRefreshToken` (opaque random bytes, looked up in the DB on the refresh grant), and an `OAuthCredential` audit row. Both token models already carry an `isRevoked` column.

Today logout does not exist as a behavior. Verified current state:
- Frontend `signOut()` only does `tokenStore.clear()` and is wired to nothing (no `/sign-out` route, no call site), although the password guard already special-cases the `/sign-out` URL.
- The backend has no revocation flow. `AuthController.logout()` (HUB-consumer path, Phase 3) is a no-op placeholder.
- Access-token validation (`LocalProviderAdapter.validate`) verifies RS256 signature + issuer and loads the account by `aci` (5-min cache). It never consults `isRevoked`.

Constraint: Framework mode, core auth module — mirror the established "one business flow, two transports" pattern (composite handler + barrel-and-spread wiring), no shortcuts.

## Goals / Non-Goals

**Goals:**
- A real logout that revokes the user's refresh token server-side, so it can no longer mint access tokens.
- Expose revocation over both transports (REST RFC 7009 endpoint + GraphQL twin) sharing ONE handler.
- Idempotent, non-enumerable, rate-limited revocation.
- Wire the frontend logout path end-to-end (trigger → revoke best-effort → clear → redirect).

**Non-Goals:**
- Immediate access-token invalidation. Access JWTs remain valid until their TTL (~1h); no denylist.
- "Logout everywhere" (revoking every session of an account). Only the presented session is revoked.
- Transparent refresh-on-401 / wiring `auroraAuthHandler.handleUnauthorized()` (separate follow-up).
- HUB-consumer / OIDC RP-initiated logout (Phase 3).

## Decisions

### D1 — Client authentication via HTTP Basic on both transports
Revoke authenticates the **client** (RFC 7009 §2.1) using HTTP Basic, decoded with the existing `oAuthParseBasicAuth`. The REST controller and GraphQL resolver both read the `Authorization` header and pass `{ clientId, clientSecret }` into the handler.
- **Why over Bearer/user-auth:** RFC 7009 mandates client authentication, and the SPA already sends Basic client credentials for `oAuthCreateToken` via the per-operation `auroraAuthHandler`. Reusing it keeps login and logout symmetric and exposes no new secret (the SPA already holds `applicationCode`/`applicationSecret`). A Bearer/user-auth model would diverge from the token endpoint and from the RFC.
- The frontend change is one line: add `oAuthRevokeToken` to the Basic-auth branch of `auroraAuthHandler.getAuthorizationHeader`.

### D2 — Only refresh-token revocation is runtime-enforced
The service marks BOTH the presented refresh token and its paired access token (`refreshRow.accessTokenId`) `isRevoked = true`, mirroring the rotation logic in `o-auth-create-token-refresh.service.ts:69-76`.
- **Honest limitation:** because `LocalProviderAdapter.validate` never checks `isRevoked`, the access-token flag is **audit/consistency only** — it has no runtime effect. The access token keeps working until its `exp`. Killing it instantly would require a denylist consulted on every request, defeating stateless validation (per-request DB/cache hit). With a short access-token TTL this is the standard, accepted trade-off.
- Implication: after logout, the worst-case window where the old access token still works equals the access-token TTL (~1h). The refresh token is dead immediately, so no NEW access tokens can be minted.

### D3 — Idempotent and non-enumerable
Unknown token, already-revoked token, malformed token → the operation still returns success (REST 200, GraphQL `true`). It never signals whether a token existed (RFC 7009 §2.2; RFC 6819 §5.3.4 enumeration prevention). Only genuine client-authentication failure (`invalid_client`) or a missing `token` parameter (`invalid_request`) produce an error, mirroring the token endpoint's RFC 6749 §5.2 errors.

### D4 — Client authentication: application-only (phase 1 of resolution)
Revoke is not a grant, so the grant→`OAuthClient` resolution in `oAuthResolveApplicationClient` (its phase 2) does not apply. Revoke authenticates only the `OAuthApplication`: find by `code`, timing-safe compare `secret` (`oAuthSafeStringCompare`), dummy-compare on not-found to equalize timing.
- **Decision:** extract phase 1 of `oAuthResolveApplicationClient` into a shared `oAuthAuthenticateApplication(findApplication, { clientId, clientSecret })` in `@app/o-auth/shared`, and have `oAuthResolveApplicationClient` call it. Framework-mode reuse, no duplicated authentication logic, and the revoke service consumes it directly.
- **Token ownership check:** the service does NOT cross-check that the refresh token belongs to the authenticated application. For the single-client local provider this adds no security (one client) and a mismatch path would risk an enumeration signal. If multi-client arrives, revisit (verify-and-degrade-to-success). Recorded as an open question.

### D5 — Frontend logout trigger: the `/sign-out` route
The password guard already reserves `/sign-out`. We wire a route/component for it that calls `AuthenticationService.signOut()` and redirects to `/auth/sign-in`, rather than only a menu button — the route is the canonical, deep-linkable logout and the guard already accounts for it. A user-menu entry can navigate to `/sign-out`. The exact placement of the menu entry follows the existing layout during apply.

### D6 — `token_type_hint` accepted but minimal
Both transports accept an optional `token_type_hint` (RFC 7009 §2.1). The implementation treats the presented token as a refresh token (the only revocable credential that matters here). The hint is not required and an `access_token` hint does not change behavior. Keeps the surface RFC-shaped without building access-token revocation.

### D7 — Rate limiting at parity with issuance
The GraphQL resolver is guarded by `GqlThrottlerGuard` + `@Throttle` using the same env-driven budget as `oAuthCreateToken` (`THROTTLE_OAUTH_TOKEN_LIMIT` / `THROTTLE_OAUTH_TOKEN_TTL_MS`); the REST controller mirrors it. Revoke must not become an unthrottled probing endpoint.

## Risks / Trade-offs

- **[Access token survives logout until TTL]** → Mitigation: keep access-token TTL short (~1h); the refresh token is revoked immediately so the session cannot be extended. Documented as accepted (D2). Denylist deferred.
- **[Best-effort revoke can leave a live refresh token if the network call fails]** → Mitigation: the frontend always clears local credentials, but a failed revoke means the server-side token lingers until expiry. Acceptable for logout UX; the user perceives logout instantly. A future "retry/queue revoke" is not warranted now.
- **[SPA holds the client secret to send Basic]** → Not introduced here — already true for login. The proper fix (public client + PKCE) is a Phase 3 concern, out of scope.
- **[Idempotent success could mask real failures in tests]** → Mitigation: specs assert both the success-path side effects (both rows revoked) AND the no-op success on unknown token, so the two are distinguished by DB state, not by response.

## Migration Plan

- Additive only: new endpoint + mutation, new flow files, barrel edits. No DB migration (`isRevoked` columns exist). No change to existing login/issuance behavior.
- Rollback: remove the revoke entries from the two barrels and the GraphQL fragment; the frontend `signOut()` degrades to client-only clear (its prior behavior). No data to undo (revocation only sets flags that nothing else depended on yet).

## Open Questions

- Multi-client future: when more than one `OAuthClient` per application exists, should revoke verify token ownership against the authenticated client? (Deferred; D4.)
- Should the revocation event write an `OAuthCredential` audit row (symmetry with issuance) or stay side-effect-light? Leaning side-effect-light (revocation is a flag flip, not an issuance); to confirm during apply.
