## Why

Local-provider login works (Password + Refresh grants over REST and GraphQL), but there is **no logout**. The frontend `signOut()` only clears local storage and is not even wired to any trigger, and the backend has **no token-revocation flow at all** — a "logged out" user's opaque refresh token stays VALID in the database until natural expiry, so a captured refresh token keeps minting access tokens after the user believes the session ended. For a core auth module this is a security gap, not a missing nicety.

## What Changes

- **NEW backend revoke-token flow** (`@app/o-auth/flows/revoke-token`): a composite handler exposed over two transports — REST `POST /api/o-auth/revoke` (RFC 7009 endpoint) and the GraphQL twin mutation `oAuthRevokeToken`. The presented refresh token and its paired access token are marked `isRevoked = true`; any subsequent refresh attempt collapses to `invalid_grant`.
- **Client authentication via HTTP Basic** (RFC 7009 §2.1) on both transports, reusing the existing `oAuthParseBasicAuth` helper — symmetric with the token endpoint.
- **Idempotent, non-enumerable** revocation: unknown or already-revoked tokens return success without revealing whether the token existed (RFC 7009 §2.2, RFC 6819 §5.3.4).
- **Rate-limited** at parity with token issuance (`GqlThrottlerGuard` + `@Throttle`, same env budget) so revoke is not a probing vector.
- **Frontend logout wiring**: `signOut()` calls `oAuthRevokeToken` best-effort (always clears local credentials even if the call fails), the `oAuthRevokeToken` operation carries Basic client credentials via the existing per-operation auth handler, and a logout trigger is wired (the `/sign-out` route the guard already reserves) with redirect to `/auth/sign-in`.
- **NOT changed**: access-token validation stays stateless. Revoking an access token has no runtime effect (the JWT strategy never checks `isRevoked`); access tokens die at their TTL (~1h). An access-token denylist is explicitly out of scope.

## Capabilities

### New Capabilities
- `oauth-token-revocation`: backend revocation of an issued session — composite revoke-token handler, REST + GraphQL transports, Basic client auth, refresh+paired-access revocation, idempotent/non-enumerable behavior, and rate limiting.
- `frontend-local-provider-logout`: the Aurora SPA logout path — best-effort server-side revocation through `signOut()`, Basic-auth header injection for the revoke operation, a wired logout trigger, and post-logout redirect.

### Modified Capabilities
<!-- No spec-level requirement changes to existing capabilities. Login (frontend-local-provider-login),
     token issuance (oauth-token-issuance), GraphQL login (oauth-graphql-login) and backend-authentication
     keep their requirements unchanged; this change only ADDS the revocation/logout capabilities. -->

## Business rules affected

The Business Rules Catalog is currently empty (`blueprint/business-rules-index.json` → 0 rules), so there is no existing rule to derogate or extend. This change introduces one new invariant worth recording.

### Nuevas
- BR-OAUTH-CREDENTIAL en `o-auth/credential` — Revocación de sesión en logout: revocar marca el refresh token presentado Y su access token pareado como `isRevoked`; la operación es idempotente y no enumerable (token desconocido o ya revocado → éxito sin filtrar existencia); sólo la revocación del refresh token tiene efecto en runtime (el access es un JWT stateless y muere por TTL).

## Impact

- **New backend code**: `@app/o-auth/flows/application/revoke-token/` (handler + service, + specs); `@api/o-auth/flows/controllers/o-auth-revoke-token.controller.ts` + `resolvers/o-auth-revoke-token.resolver.ts` (+ specs).
- **Edited backend code**: `@app/o-auth/flows/domain/flows.types.ts`, the two flow barrels (`@app/o-auth/flows/index.ts`, `@api/o-auth/flows/index.ts`), `@api/o-auth/flows/graphql/flows.graphql`, possibly `@app/o-auth/shared` (extract an `oAuthAuthenticateApplication` helper). `o-auth.module.ts` needs no change (barrel-and-spread).
- **Edited frontend code**: `data-access/authentication.graphql.ts`, `graphql/handlers/aurora-auth.handler.ts`, `shared/adapters/authentication-aurora-adapter.service.ts`, and the route config / a `/sign-out` trigger.
- **New public API surface**: REST `POST /api/o-auth/revoke` and GraphQL mutation `oAuthRevokeToken`.
- **No schema/migration change**: the `isRevoked` columns already exist on the access/refresh token models.
- **No new dependencies.**
