## Why

Phase 2 of Aurora Catalyst's authentication redistribution shipped a local OAuth2 provider exposing `POST /api/o-auth/token` (REST, RFC 6749). However, the Aurora Catalyst frontend (`AuthenticationAuroraAdapterService`) was wired to call a GraphQL mutation via Apollo — a mutation that **did not exist** in the Phase 2 backend. As a result, the login form was broken against the local-provider backend.

The architectural intent (user-confirmed) is to support both transports with a single business flow: REST for external integrations (RFC 6749-conformant clients), GraphQL for Aurora's own frontends. This change closes the gap by adding the GraphQL twin of the REST endpoint, both delegating to the same composite handler that owns dispatch and validation. It also tightens the frontend wiring (guard verification, redirects, loading state) and polishes the existing Spartan-based login UI (i18n, accessibility hooks) so the end-to-end Phase 2.2 experience works in the browser.

## What Changes

### Backend
- Add a new GraphQL mutation `oAuthCreateToken(payload: OAuthCreateTokenInput!): OAuthTokens!` (RFC 6749 vocabulary, NOT the legacy aurora-hub `oAuthCreateCredentials` name).
- Implement the resolver and the REST controller under a shared hand-written `flows/` folder, both delegating to a single composite handler `OAuthCreateTokenHandler`. The composite owns RFC 6749 §5.2 validation (client auth, grant-required fields, unsupported grants) and dispatches to variant-specific services (`OAuthCreateTokenPasswordService`, `OAuthCreateTokenRefreshService`) for persistence. Transports do NOT replicate dispatch.
- Extract a `OAuthGetJwksHandler` for the JWKS endpoint that was previously inline in the controller's constructor (RFC 7517).
- Register all hand-written code via the canonical `index.ts` barrel + spread pattern in `o-auth.module.ts` (mirror of how every Catalyst aggregate registers itself). No dedicated `flows.module.ts`.
- Domain types (`OAuthCreateTokenInput`, `OAuthCreateTokenResponse`) live in `flows/domain/flows.types.ts`. Domain errors (`InvalidClientError`, `InvalidGrantError`, `InvalidRequestError`, `UnsupportedGrantTypeError`) live in `flows/domain/errors/`.

### Frontend
- Update the Apollo mutation contract to match the new backend (`oAuthCreateToken` mutation + `OAuthCreateTokenInput` + `OAuthTokens`).
- Rename the local `Credentials` interface to `OAuthTokens` for end-to-end consistency.
- Login form already used Signal Forms + Spartan block; add: loading signal with `finalize()` (NOT `tap`), navigate to `/` or `redirectURL` on success, leave error handling to the existing Apollo `ErrorLink` pipeline.
- Add Transloco scope `auth` with `en.json` + `es.json` for sign-in strings.
- Verify route guard wiring (`AuthenticationPasswordGuard` is the default via `AUTH_GUARD` injection token).

Out of scope: Phase 3 OIDC external consumers (Keycloak/Auth0/EntraId), sign-up flow, forgot-/reset-password flows, 2FA UX.

## Capabilities

### New Capabilities

- `oauth-graphql-login`: GraphQL mutation `oAuthCreateToken` that mirrors the Phase 2 REST `POST /api/o-auth/token` endpoint, exposing Password Grant + Refresh Token Grant. Delegates to the composite handler `OAuthCreateTokenHandler` which owns all RFC 6749 §5.2 validation and dispatch. Variant-specific persistence lives in services. Client credentials travel as HTTP Basic Auth in the `Authorization` header — same RFC 6749 §2.3.1 wire encoding on both transports; the resolver and controller share a single `oAuthParseBasicAuth` helper.

- `frontend-local-provider-login`: End-to-end browser login flow against the local-provider backend, including: token persistence via `TokenStore`, AuthGuard-protected routes, redirects (`/` on success, `/auth/sign-in?redirectURL=...` on guard rejection), loading state during in-flight request, Transloco i18n for hardcoded strings.

### Modified Capabilities

None at the requirement level. Phase 2 capabilities (`local-provider-password-grant`, `local-provider-refresh-grant`) are not modified — their handlers are now invoked through the composite handler instead of directly from the REST controller, but the business logic and persistence behavior are unchanged.

## Business rules affected

None. This change is plumbing for an additional transport over already-shipped Phase 2 business logic. No new domain invariants, no rule modifications.

## Impact

### Backend (final state, post-implementation)

**Hand-written code, all under `flows/` umbrella**:

```
backend/src/@app/o-auth/flows/
├── application/
│   ├── create-token/
│   │   ├── o-auth-create-token.handler.ts                  ← OAuthCreateTokenHandler (composite)
│   │   └── services/
│   │       ├── o-auth-create-token-password.service.ts     ← OAuthCreateTokenPasswordService
│   │       └── o-auth-create-token-refresh.service.ts      ← OAuthCreateTokenRefreshService
│   └── get-jwks/
│       └── o-auth-get-jwks.handler.ts                      ← OAuthGetJwksHandler
├── domain/
│   ├── errors/                                             ← Invalid{Client,Grant,Request} + UnsupportedGrantType
│   └── flows.types.ts                                      ← OAuthCreateToken{Input,PasswordInput,RefreshInput,Response}
└── index.ts                                                ← OAuthFlowsHandlers + OAuthFlowsServices arrays

backend/src/@api/o-auth/flows/
├── controllers/
│   ├── o-auth-create-token.controller.ts                   ← OAuthCreateTokenController (REST)
│   └── o-auth-get-jwks.controller.ts                       ← OAuthGetJwksController (REST)
├── resolvers/
│   └── o-auth-create-token.resolver.ts                     ← OAuthCreateTokenResolver (GraphQL)
├── graphql/
│   └── flows.graphql                                       ← mutation + input + response types
└── index.ts                                                ← OAuthFlowsApiControllers + OAuthFlowsApiResolvers
```

**Modified — manually-maintained sections in `o-auth.module.ts`**:
- Imports + spreads of `OAuthFlowsHandlers`, `OAuthFlowsServices` (from `@app/o-auth/flows`).
- Imports + spreads of `OAuthFlowsApiControllers`, `OAuthFlowsApiResolvers` (from `./flows`).
- Additional providers: `TokenRetentionService`, `OAuthClientReaderAdapter`.
- Exports: `OAuthClientReaderAdapter` only.

**Codegen**: `pnpm graphql:types` regenerates `backend/src/@api/graphql.ts` to include `IMutation.oAuthCreateToken`, `OAuthCreateTokenInput`, `OAuthTokens`.

### Frontend (final state, post-implementation)

- `authentication.graphql.ts`: mutation renamed to `oAuthCreateToken` with `OAuthCreateTokenInput!`.
- `aurora-auth.handler.ts`: operationName check updated to `'oAuthCreateToken'` (Basic auth header injection for the login mutation).
- `authentication-aurora-adapter.service.ts`: uses `oAuthCreateToken` mutation + maps `OAuthTokens` response into `TokenStore.setCredentials()`.
- `authentication.types.ts`: local `Credentials` → `OAuthTokens`; `CreateCredentialInput` → `CreateTokenInput` (unused locally; kept renamed for consistency).
- `token-store.service.ts` + `authorization-code-callback.guard.ts` + `authentication.ts`: imports + references updated.
- `aurora.types.ts`: regenerated via `pnpm graphql:types`.
- `login-form.ts`: loading signal with `finalize()`, navigate on success (honors `?redirectURL=`), error no-op (Apollo `ErrorLink` handles via existing pipeline).
- `sign-in.component.ts`: Transloco directive + scope `auth`.
- `frontend/public/i18n/auth/{en,es}.json`: new Transloco scope.

### Infrastructure / Dependencies
- No new npm dependencies.
- No DB migrations.
- No new env vars. Client credentials reach the GraphQL resolver the same way they reach the REST controller — via `Authorization: Basic <base64(clientId:clientSecret)>` (RFC 6749 §2.3.1). The frontend already injects this header for the `oAuthCreateToken` operation via `aurora-auth.handler.ts`; the operator only needs to ensure `environment.oAuth.applicationCode` / `applicationSecret` match the `OAuthClient` row sown in the database.

### Tests
- 14 new tests in `o-auth-create-token.handler.spec.ts` (composite dispatch + validation).
- 13 new tests in `o-auth-create-token.resolver.spec.ts` (GraphQL transport mapping).
- 15 new tests in `o-auth-create-token.controller.spec.ts` (REST transport mapping).
- 9 new tests in `o-auth-get-jwks.handler.spec.ts` (JWKS construction with real RSA fixture).
- 3 new tests in `o-auth-get-jwks.controller.spec.ts` (transport delegation).
- Existing sub-service specs migrated from the old `IssueToken*Handler` naming to `OAuthCreateToken*Service`.
- **Total: 102/102 tests green** (Phase 2 baseline was 54; added 48 across composite + transports + JWKS).

## Implementation deviations (vs. initial plan)

Documented here as ground truth because the implementation diverged in several places from the original proposal. Each deviation was the result of a user pushback or a realization mid-implementation:

### Naming — `oAuthCreateCredentials` → `oAuthCreateToken`

Original plan kept the legacy aurora-hub mutation name (`oAuthCreateCredentials`) for frontend compat. User pushback during refactor: "credentials" is the audit-log entity name (RFC 6749 §3.2.1 vocabulary); the user-facing concept is "token" (RFC 6749 §5.1 vocabulary, every major IdP uses this). Renamed end-to-end:
- Backend: mutation, input type (`OAuthCreateTokenInput`), response type (`OAuthTokens`), resolver method, codegen.
- Frontend: gql definition, adapter, auth handler operation-name check, local `Credentials` → `OAuthTokens` interface.

### Folder + class naming convention — full alignment with Catalyst aggregates

Initial implementation placed files flat in `@api/o-auth/oauth-flows/`. User pushback: this fragments the convention vs every Catalyst aggregate (which uses `controllers/` + `resolvers/` + `graphql/` subdirs). Refactored:
- `@api/o-auth/oauth-flows/` → `@api/o-auth/flows/` (kebab-case consistent; no redundant `o-auth-` prefix inside the BC).
- Files moved to `controllers/`, `resolvers/`, `graphql/` subdirs.
- Class names follow the aggregate pattern `<Pkg><Action><Entity>{Handler,Controller,Resolver,Service}`: `OAuthCreateTokenHandler`, `OAuthCreateTokenController`, `OAuthCreateTokenResolver`, `OAuthCreateTokenPasswordService`, etc.
- Method names: `main()` (NestJS Aurora convention for handler entrypoints).

### Module registration — barrel + spread, NOT a dedicated `flows.module.ts`

Initial implementation created a dedicated `flows.module.ts` imported by `app.module.ts` alongside `OAuthModule`. User pushback: every Catalyst aggregate uses the barrel-and-spread pattern (`index.ts` exports arrays, `<bc>.module.ts` spreads them); hand-written flows MUST follow the same convention. Refactored:
- `@app/o-auth/flows/index.ts` exports `OAuthFlowsHandlers` + `OAuthFlowsServices` + domain.
- `@api/o-auth/flows/index.ts` exports `OAuthFlowsApiControllers` + `OAuthFlowsApiResolvers`.
- `o-auth.module.ts` (Catalyst-generated, manually-maintained section) imports both barrels and spreads them. No `flows.module.ts`, no entry in `app.module.ts`.

### Composite handler — services, NOT sub-handlers

Initial implementation called the variant-specific code "sub-handlers" (`IssueTokenPasswordHandler`, `IssueTokenRefreshHandler`). User pushback: per Aurora's handler-vs-service split, code that PERSISTS (compose aggregate, repository writes) is a `Service`, not a `Handler`. Refactored:
- Composite (`OAuthCreateTokenHandler`): orchestrates + validates client creds + validates grant-required fields + dispatches.
- Services (`OAuthCreateTokenPasswordService`, `OAuthCreateTokenRefreshService`): persist (JWT signing, write to access/refresh/credential repos).

### JWKS — extracted to handler

Initial JWKS implementation (Phase 2) loaded the public key, converted PEM→JWK, and built the RFC 7517 document INSIDE the controller's constructor. User pushback during the same handler-vs-controller cleanup: "Toda la construcción del JWKS document es lógica de negocio". Refactored: `OAuthGetJwksHandler` in `@app/o-auth/flows/application/get-jwks/`. Controller is a single-line delegate.

### Bootstrap check — soft warn, not hard fail (later removed)

Initial implementation used `OnModuleInit` with a `throw` if `OAUTH_DEFAULT_GRAPHQL_CLIENT_ID` / `OAUTH_DEFAULT_GRAPHQL_CLIENT_SECRET` env vars were missing → blocked the entire backend from booting if you only wanted the REST flow. User reported the boot crash. Refactored to constructor `Logger.warn`. **Later removed entirely** when the resolver switched to reading the Basic Auth header (see next deviation) — no env vars to check at boot anymore.

### Client credentials — Basic Auth header on BOTH transports (revisited)

Initial GraphQL implementation read `OAUTH_DEFAULT_GRAPHQL_CLIENT_ID` / `OAUTH_DEFAULT_GRAPHQL_CLIENT_SECRET` from the backend env and ignored any `Authorization` header from the SPA. Rationale at the time: SPAs cannot hold a real secret (the JS bundle is public), so the backend "auto-resolves" the client.

User pushback during manual smoke: this fragments the convention vs REST (which authenticates clients via `Authorization: Basic` per RFC 6749 §2.3.1) and creates a separate config surface (env vars) for what is functionally the same thing. The "security" argument is theatre — an attacker who extracts the secret from the bundle can hit the endpoint with those credentials regardless of where the backend reads them from. Real SPA security requires PKCE + Authorization Code Grant, not env-based client masking.

Refactored to **parity with REST**:
- Extracted `oAuthParseBasicAuth` to `@app/o-auth/shared/functions/` (the convention already used by `@app/iam/shared/functions/`). Single source of truth for RFC 6749 §2.3.1 wire decoding.
- Resolver reads `context.req.headers.authorization`, calls `oAuthParseBasicAuth`, passes the result to the handler. Same code path as the REST controller.
- Removed `ConfigService` from the resolver, removed the soft-warn `Logger`, removed `OAUTH_DEFAULT_GRAPHQL_CLIENT_ID` / `OAUTH_DEFAULT_GRAPHQL_CLIENT_SECRET` env vars from the deploy contract.
- The frontend was already sending the `Authorization: Basic` header for the `oAuthCreateToken` operation (via `aurora-auth.handler.ts` reading `environment.oAuth.applicationCode` / `applicationSecret`); the resolver was discarding it. Now it reads it.

### Validation — fully in the handler, transports pass-through

Initial implementation duplicated validation across the REST controller and the GraphQL resolver (each checked `username`/`password` non-empty, etc.). User pushback: dispatch logic duplicated across transports is the antipattern that the composite-handler pattern exists to prevent. Refactored:
- Transports parse their on-wire shape, pass empty/undefined to the handler.
- Handler raises `InvalidClientError` / `InvalidRequestError` / `UnsupportedGrantTypeError` in one place.
- The `IssueTokenInput` discriminated union was replaced with a flat shape with optional fields; the handler decides per-grant which fields are required.

### Apollo `ErrorLink` transparent refresh — DEFERRED

Initial spec required the Apollo client to transparently refresh expired access tokens and retry the operation. **NOT implemented** — implementing it cleanly requires lazy `inject(Injector)` to break the Apollo↔AuthService circular dep, and the risk did not justify the scope. Current behavior: 401 GraphQL errors redirect to sign-in (existing `auroraAuthHandler.handleUnauthorized()` behavior). UX gap documented; targeted for Phase 2.3.

### Backend errors with translation keys — DEFERRED

Initial spec required backend domain errors to carry `translation` keys so the frontend's `GRAPHQL_ERROR_HANDLER` could toast localized messages. **NOT implemented** — the existing errors throw plain `BadRequestException`/`UnauthorizedException` with `{ error: '<rfc-code>' }` payloads. Frontend currently shows raw error fallback. UX gap documented; targeted for Phase 2.3.

### Harness updates (anti-recurrence) — added beyond the initial scope

The implementation surfaced repeated patterns that needed enforcement to prevent regression. Added:
- Skill `catalyst-project-structure` — new section "Hand-written protocol-flow endpoints (non-aggregate)" with required structure, barrel pattern, antipattern callouts.
- Skill `catalyst-handler-composer` — new section "Composite handlers" with the dispatch pattern + antipattern detection rule (no duplicate dispatch across transports).
- Hook `architecture-checkpoint.ts` — path classification (aggregate / hand-written-flow / cross-bc / framework) with tailored messages directing the model to specific skill sections.
- Memory `feedback_protocol_flow_structure_and_dispatch.md` — captures the full lesson + the two corrections made mid-implementation.
- `REGISTRY.md` — triggers of both skills updated.

These changes are not in the original `tasks.md` scope but are documented here because they shipped together with the code and are the safety net that prevents the same naming/structure drift in future hand-written flows.
