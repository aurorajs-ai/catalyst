## 1. GqlThrottlerGuard

- [x] 1.1 Create `backend/src/@aurora/modules/graphql/guards/gql-throttler.guard.ts`: `GqlThrottlerGuard extends ThrottlerGuard`, override `getRequestResponse(context)` returning `{ req, res: req.res }` where `req = Api.getRequestFromExecutionContext(context)` (`@aurorajs.dev/core-back`).
- [x] 1.2 Export it from the graphql module's barrel if one exists; otherwise import by path.

## 2. Apply to the resolver

- [x] 2.1 In `o-auth-create-token.resolver.ts`: add module-scope constants `THROTTLE_LIMIT = Number(process.env.THROTTLE_OAUTH_TOKEN_LIMIT ?? 5)` and `THROTTLE_TTL_MS = Number(process.env.THROTTLE_OAUTH_TOKEN_TTL_MS ?? 60_000)` (mirror the controller).
- [x] 2.2 Decorate the `oAuthCreateToken` method with `@UseGuards(GqlThrottlerGuard)` + `@Throttle({ default: { limit: THROTTLE_LIMIT, ttl: THROTTLE_TTL_MS } })`.
- [x] 2.3 Confirm `OAuthModule` already imports `ThrottlerModule.forRoot(...)` (it does) so the guard's DI resolves; no module change expected.

## 3. Tests

- [x] 3.1 Unit test `GqlThrottlerGuard.getRequestResponse`: given a GraphQL-shaped `ExecutionContext` (mock `Api.getRequestFromExecutionContext` returning a req with `.res`), it returns `{ req, res }`.
- [x] 3.2 Resolver test: assert `@Throttle` metadata is present with the configured limit/ttl, and `GqlThrottlerGuard` is among the method guards (Reflector on the handler).
- [x] 3.3 Run `pnpm jest` — all suites green (existing resolver/handler tests unaffected; the guard is bypassed in unit tests as the controller spec does with `ThrottlerGuard`).

## 4. Validate + manual smoke

- [x] 4.1 `openspec validate add-graphql-token-rate-limiting --strict` passes.
- [x] 4.2 MANUAL SMOKE (operator): verified — >5 `oAuthCreateToken` mutations within 60s from one IP throttle (429 / ThrottlerException); a within-limit request still logs in.
