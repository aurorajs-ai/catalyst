## Context

`OAuthCreateTokenController` (REST) guards `POST /api/o-auth/token` with:

```ts
@UseGuards(ThrottlerGuard)
@Throttle({ default: { limit: THROTTLE_LIMIT, ttl: THROTTLE_TTL_MS } })
```

`OAuthCreateTokenResolver` (GraphQL `oAuthCreateToken`) has no equivalent. Both call `OAuthCreateTokenHandler.main()`, which verifies user credentials — so the GraphQL path is an unthrottled brute-force vector.

The stock `ThrottlerGuard` extracts request/response via `context.switchToHttp()`, which returns empty objects under a GraphQL execution context (the resolver args live elsewhere). The project already solves dual-context request extraction: `AuthenticationJwtGuard` overrides `getRequest()` with `Api.getRequestFromExecutionContext(context)` (`@aurorajs.dev/core-back`), and the Apollo config exposes the request as `context: ({ req }) => ({ req })`.

## Goals / Non-Goals

**Goals:**
- Rate-limit `oAuthCreateToken` at parity with the REST endpoint (same limit/ttl, same env vars, per-IP).
- Reuse the project's canonical dual-context request extraction, not a bespoke `GqlExecutionContext` dance.
- Keep the guard generic so any future throttled mutation can use it.

**Non-Goals:**
- Per-username or per-account throttling (REST is per-IP today; keep parity, defer smarter strategies).
- A global GraphQL throttle on every operation (only the credential-checking mutation needs it now).
- Distributed/Redis throttle storage (in-memory `ThrottlerModule.forRoot` is what the project uses today).

## Decisions

### Decision 1: `GqlThrottlerGuard` overrides `getRequestResponse`, reusing `Api.getRequestFromExecutionContext`

```ts
@Injectable()
export class GqlThrottlerGuard extends ThrottlerGuard {
  getRequestResponse(context: ExecutionContext) {
    const req = Api.getRequestFromExecutionContext(context);
    return { req, res: req.res };
  }
}
```

`ThrottlerGuard` calls `getRequestResponse(context)` to obtain `{ req, res }` (it reads the client IP from `req` and sets `Retry-After` on `res`). Express attaches `res` to `req` (`req.res`), and the Apollo context carries `req`, so this returns a valid pair under both transports. Using `Api.getRequestFromExecutionContext` matches `AuthenticationJwtGuard` exactly — one dual-context extraction convention across the codebase.

**Alternative considered:** override with `GqlExecutionContext.create(context).getContext().req`. Rejected — introduces a second, divergent extraction pattern when the project already standardized on `Api.getRequestFromExecutionContext`. Consistency over novelty.

### Decision 2: Guard lives in `@aurora/modules/graphql/guards/`

It is GraphQL transport infrastructure, not o-auth domain logic, and not authentication (it throttles, it does not authenticate). `@aurora/modules/graphql/` already owns the GraphQL transport config; the guard is reusable by any throttled mutation in any BC.

**Alternative considered:** colocate in `@api/o-auth/flows/`. Rejected — would re-implement it for the next BC that needs a throttled mutation. It is cross-cutting transport infra.

### Decision 3: Parity budget via the SAME env vars as REST

The resolver reads `THROTTLE_OAUTH_TOKEN_LIMIT` / `THROTTLE_OAUTH_TOKEN_TTL_MS` (defaults 5 / 60000) at module scope, exactly like the controller. One operational knob governs both transports; an operator tightening the REST limit tightens GraphQL identically.

**Note on shared budget:** REST and GraphQL are throttled independently (different routes/handlers), so the effective ceiling for an attacker hitting BOTH is 2×limit. Accepted for v1 — the point is to cap each vector, not to share a single counter. A unified counter would require a custom tracker keyed on a shared identifier; out of scope.

### Decision 4: Throttle only the credential mutation, per-IP

`@Throttle` is applied at the resolver method, not globally. Per-IP matches REST. The IP comes from `req.ip`; the existing `ThrottlerModule.forRoot` in `OAuthModule` supplies the storage + options the guard injects.

## Risks / Trade-offs

- **[Risk] `req.res` undefined under some GraphQL setups.** With Apollo + Express (this project's driver) the response is reachable. If a future driver swap (e.g., Fastify/Yoga) breaks this, the guard's `Retry-After` set would fail. Mitigation: the guard test asserts `{ req, res }` extraction; a driver swap would surface it.
- **[Trade-off] Independent budgets (2× ceiling).** Documented in Decision 3. Acceptable: each transport is individually capped, which defeats unthrottled brute-force. A shared counter is a future hardening if telemetry shows cross-transport abuse.
- **[Trade-off] In-memory throttle storage.** Per-instance counters; horizontal scaling multiplies the effective limit by instance count. This is the project's existing posture (REST has the same property) — parity, not regression. Distributed storage is a separate infra decision.
