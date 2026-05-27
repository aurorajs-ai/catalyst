## Why

The REST token endpoint `POST /api/o-auth/token` is rate-limited (`ThrottlerGuard` + `@Throttle`, 5 req/min/IP) to blunt credential brute-force and password-spraying. Its GraphQL twin, the `oAuthCreateToken` mutation, has NO rate limiting — yet both transports converge on the same `OAuthCreateTokenHandler` that verifies user credentials. An attacker can therefore bypass the REST throttle entirely and brute-force passwords through `/graphql` without any limit. This is a security parity gap: the protection exists on one transport but not the other, even though they expose the identical credential-checking surface.

## What Changes

- Add a `GqlThrottlerGuard` (extends `@nestjs/throttler`'s `ThrottlerGuard`) that resolves the request/response from a dual HTTP/GraphQL `ExecutionContext` using the project's canonical `Api.getRequestFromExecutionContext` helper (the same one `AuthenticationJwtGuard` uses). It lives in `@aurora/modules/graphql/` because it is transport infrastructure, reusable by any future throttled mutation.
- Apply `@UseGuards(GqlThrottlerGuard)` + `@Throttle({ default: { limit, ttl } })` to the `oAuthCreateToken` resolver, reading the SAME env vars as REST (`THROTTLE_OAUTH_TOKEN_LIMIT`, `THROTTLE_OAUTH_TOKEN_TTL_MS`; defaults 5 / 60000) so both transports share one rate-limit budget shape.
- Add a resolver test asserting the guard is wired and the limit metadata matches REST.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `oauth-graphql-login`: gains a requirement that the `oAuthCreateToken` mutation MUST be rate-limited at parity with the REST endpoint (`oauth-token-issuance`'s "Rate limiting on `/api/oauth/token`" requirement). The mutation was specified and shipped WITHOUT this protection; this change closes the asymmetry at the spec level so the GraphQL transport is no longer a weaker brute-force vector than REST.

## Business rules affected

None. Rate limiting is transport-layer security hardening, not a domain invariant. No new business rules, no derogations.

## Impact

### Backend

- New: `backend/src/@aurora/modules/graphql/guards/gql-throttler.guard.ts` (`GqlThrottlerGuard`) + spec.
- Modified: `backend/src/@api/o-auth/flows/resolvers/o-auth-create-token.resolver.ts` — add `@UseGuards(GqlThrottlerGuard)` + `@Throttle(...)`; read throttle env vars at module scope (mirror the controller).
- Modified: `backend/src/@api/o-auth/flows/resolvers/o-auth-create-token.resolver.spec.ts` — assert guard + throttle metadata.
- `OAuthModule` already imports `ThrottlerModule.forRoot(...)`, so the guard's DI (`ThrottlerStorage`, options, `Reflector`) resolves with no module change. The Apollo context already exposes `req` (`graphql-config.module.ts`: `context: ({ req }) => ({ req })`), so `Api.getRequestFromExecutionContext` returns it.

### Security

- Closes the brute-force bypass: `oAuthCreateToken` becomes rate-limited per IP at the same budget as REST. Password-spraying via `/graphql` is now throttled identically.

### Infrastructure / Dependencies

- No new npm dependencies (`@nestjs/throttler` already present).
- No DB migrations. No new env vars (reuses the REST throttle vars).

### Tests

- 1 new guard unit test (request/response extraction from a GraphQL-shaped ExecutionContext).
- 1-2 resolver tests asserting `@Throttle` metadata + `GqlThrottlerGuard` is applied.
- Existing resolver/handler tests remain green (the guard does not alter the happy-path mapping).
