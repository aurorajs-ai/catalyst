## ADDED Requirements

### Requirement: `oAuthCreateToken` mutation is rate-limited at parity with the REST token endpoint

The `oAuthCreateToken` GraphQL mutation MUST be rate-limited per client IP, using the SAME budget as the REST `POST /api/o-auth/token` endpoint (see `oauth-token-issuance` → "Rate limiting on `/api/oauth/token`"). The resolver SHALL apply a `GqlThrottlerGuard` (a `ThrottlerGuard` whose `getRequestResponse` resolves the request/response from a dual HTTP/GraphQL `ExecutionContext` via the project's `Api.getRequestFromExecutionContext` helper) together with `@Throttle({ default: { limit, ttl } })`, where `limit` and `ttl` are read from `THROTTLE_OAUTH_TOKEN_LIMIT` and `THROTTLE_OAUTH_TOKEN_TTL_MS` (defaults 5 requests / 60000 ms). The throttle MUST reject excess attempts BEFORE the resolver invokes `OAuthCreateTokenHandler`, so no credential verification runs for throttled requests.

#### Scenario: Excessive mutation attempts are throttled before credential check

- **WHEN** a single client IP sends more than `THROTTLE_OAUTH_TOKEN_LIMIT` `oAuthCreateToken` mutations within `THROTTLE_OAUTH_TOKEN_TTL_MS`
- **THEN** the surplus requests are rejected by `GqlThrottlerGuard` with a throttling error (HTTP 429 / `ThrottlerException`)
- **AND** `OAuthCreateTokenHandler.main()` is NOT invoked for the throttled requests (no credential verification, no DB lookup)

#### Scenario: Requests within the limit reach the handler

- **WHEN** a client sends `oAuthCreateToken` mutations at or below the configured limit within the window
- **THEN** each mutation reaches `OAuthCreateTokenHandler` and is processed normally

#### Scenario: GraphQL throttle budget matches the REST endpoint

- **WHEN** `THROTTLE_OAUTH_TOKEN_LIMIT` / `THROTTLE_OAUTH_TOKEN_TTL_MS` are configured (or left at defaults)
- **THEN** both `POST /api/o-auth/token` and the `oAuthCreateToken` mutation enforce that same per-IP limit/ttl
- **AND** the two transports throttle independently (separate counters), so neither is an unthrottled bypass of the other
