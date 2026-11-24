## 1. Shared client authentication helper

- [x] 1.1 Extract phase 1 of `oAuthResolveApplicationClient` into `oAuthAuthenticateApplication(findApplication, { clientId, clientSecret })` in `@app/o-auth/shared/functions/` — finds `OAuthApplication` by `code`, timing-safe compares `secret` (dummy compare on not-found), throws `InvalidClientError` on failure, returns the application
- [x] 1.2 Refactor `oAuthResolveApplicationClient` to call the new helper for its phase 1 (no behavior change); update `@app/o-auth/shared/index.ts` barrel
- [x] 1.3 Run the existing create-token password/refresh service specs to confirm the refactor is behavior-preserving

## 2. Backend domain + application (revoke-token flow)

- [x] 2.1 Add `OAuthRevokeTokenInput` and `OAuthRevokeTokenResponse { revoked: boolean }` to `@app/o-auth/flows/domain/flows.types.ts`
- [x] 2.2 Create `@app/o-auth/flows/application/revoke-token/services/o-auth-revoke-token.service.ts` — authenticate via `oAuthAuthenticateApplication`; find refresh token by `token`; if found, mark it + paired access token (`accessTokenId`) `isRevoked = true` (mirror refresh service 69-76); idempotent success on unknown/already-revoked (no error, no enumeration)
- [x] 2.3 Create `@app/o-auth/flows/application/revoke-token/o-auth-revoke-token.handler.ts` — composite handler: `invalid_client` on empty creds, `invalid_request` on empty `token`, then delegate to the service
- [x] 2.4 Register the handler in `OAuthFlowsHandlers` and the service in `OAuthFlowsServices` in `@app/o-auth/flows/index.ts`
- [x] 2.5 Unit spec for the service: success path revokes both rows; unknown token → success no-op; already-revoked → success no-op
- [x] 2.6 Unit spec for the handler: `invalid_client` on empty creds; `invalid_request` on empty token; delegates to service on valid input

## 3. Backend transports (REST + GraphQL, same handler)

- [x] 3.1 Create `@api/o-auth/flows/controllers/o-auth-revoke-token.controller.ts` — `POST /api/o-auth/revoke`; parse `Authorization: Basic` via `oAuthParseBasicAuth`; body `{ token, token_type_hint? }`; `@Throttle` parity; always respond 200
- [x] 3.2 Create `@api/o-auth/flows/resolvers/o-auth-revoke-token.resolver.ts` — mutation `oAuthRevokeToken(payload): Boolean!`; parse Basic from `context.req` via `oAuthParseBasicAuth`; `@UseGuards(GqlThrottlerGuard)` + `@Throttle` (same env budget as create-token); return `true`
- [x] 3.3 Extend `@api/o-auth/flows/graphql/flows.graphql` — add `input OAuthRevokeTokenInput { token: String! tokenTypeHint: String }` and `oAuthRevokeToken(payload: OAuthRevokeTokenInput!): Boolean!`; document as the GraphQL twin of `POST /api/o-auth/revoke`
- [x] 3.4 Register the controller in `OAuthFlowsApiControllers` and the resolver in `OAuthFlowsApiResolvers` in `@api/o-auth/flows/index.ts` (no change to `o-auth.module.ts` — barrels)
- [x] 3.5 Controller spec mirroring `o-auth-create-token.controller.spec.ts` (Basic parsing, delegation, 200 on unknown token)
- [x] 3.6 Resolver spec mirroring `o-auth-create-token.resolver.spec.ts` (Basic parsing, delegation, returns `true`, guarded by `GqlThrottlerGuard`)
- [x] 3.7 Codegen ran (dev server) and regenerated `@api/graphql.ts` with `OAuthRevokeTokenInput` + `oAuthRevokeToken`. Resolver imports the codegen'd input type (`OAuthRevokeTokenInput as OAuthRevokeTokenGraphQLInput`), consistent with the create-token resolver — no local interface, single source of truth is `flows.graphql`

## 4. Frontend logout wiring

- [x] 4.1 Add the `oAuthRevokeToken` mutation document to `@aurora/modules/authentication/data-access/authentication.graphql.ts`
- [x] 4.2 Add `oAuthRevokeToken` to the Basic-auth branch of `aurora-auth.handler.ts` so it carries `Basic <applicationCode:applicationSecret>`
- [x] 4.3 Update `AuthenticationAuroraAdapterService.signOut()` — read the refresh token before clearing; call `oAuthRevokeToken` best-effort with `finalize`/`catchError` so `tokenStore.clear()` ALWAYS runs; return `of(true)`. Leave `authentication-disabled.service.ts` `signOut()` as-is
- [x] 4.4 Wire the `/sign-out` route/component that calls `signOut()` and redirects to `/auth/sign-in` (top-level unguarded route in `app.routes.ts` + `domains/auth/sign-out/sign-out.component.ts`); logout trigger is the "Log out" item in the sidebar user menu (`domains/admin/layout/sidebar/nav-user.ts`) with `routerLink="/sign-out"`

## 5. Verification

- [x] 5.1 Run backend unit specs for the o-auth flows (all green) — 14 suites / 105 tests passing
- [ ] 5.2 Manual smoke: log in, hit logout, confirm the refresh token is rejected with `invalid_grant` on a subsequent refresh, and the user lands on `/auth/sign-in`
- [ ] 5.3 Manual smoke: logout with the backend unreachable → local credentials still cleared, user still redirected (best-effort honored)

## 6. Business rules

- [ ] 6.1 After `/opsx:archive`, run `/business-rules:promote` to crystallize BR-OAUTH-CREDENTIAL (revocación de sesión en logout) into `blueprint/o-auth/business-rules/credential.md`
