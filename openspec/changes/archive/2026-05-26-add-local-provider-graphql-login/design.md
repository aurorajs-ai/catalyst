## Context

Phase 2 (already on this branch) shipped the backend local OAuth2 provider as a REST endpoint at `POST /api/o-auth/token`, dispatched by the hand-written `IssueTokenController` and backed by two application handlers (`IssueTokenPasswordHandler`, `IssueTokenRefreshHandler`). The handlers live under `@app/o-auth/issue-token/application/` and encapsulate the entire business flow: client authentication, credential verification, account loading, token signing, persistence of `OAuthAccessToken` + `OAuthRefreshToken` + `OAuthCredential` audit row, and refresh-token rotation.

The Aurora Catalyst frontend has had a working login form against the legacy aurora-hub for some time. It uses an existing adapter (`AuthenticationAuroraAdapterService`) that calls a GraphQL mutation `oAuthCreateCredentials` via Apollo. The mutation signature observed in `frontend/src/@aurora/modules/authentication/data-access/authentication.graphql.ts`:

```graphql
mutation oAuthCreateCredentials($payload: OAuthCreateCredentialsInput!) {
  oAuthCreateCredentials(payload: $payload) {
    accessToken
    refreshToken
  }
}
```

The input shape that the frontend actually sends (combining type declarations and adapter usage):

```typescript
interface OAuthCreateCredentialsInput {
  grantType: 'PASSWORD' | 'REFRESH_TOKEN' | 'AUTHORIZATION_CODE' | 'CLIENT_CREDENTIALS';
  username?: string;       // PASSWORD grant
  password?: string;       // PASSWORD grant
  refreshToken?: string;   // REFRESH_TOKEN grant
}
```

This mutation **does not exist** in the Aurora Catalyst backend. Phase 2 only exposed REST. The frontend's login is therefore broken against the local-provider backend today.

Backend GraphQL configuration: `backend/src/@aurora/modules/graphql/graphql-config.module.ts` uses `typePaths: ['./**/*.graphql']`. Any `.graphql` file dropped under `backend/src/` is auto-discovered. Schema-first NestJS GraphQL.

## Goals / Non-Goals

**Goals:**
- Expose the Phase 2 Password Grant and Refresh Token Grant flows over GraphQL with a single mutation matching the shape the frontend already sends — zero frontend transport changes required.
- Reuse the existing application handlers as-is. One business flow, two transports (REST + GraphQL).
- Verify and tighten the end-to-end frontend wiring (TokenStore mapping, refresh interceptor on Apollo `ErrorLink`, guard configuration, redirects).
- Polish the existing Spartan-based login UI: loading state, OAuth2 error mapping to translated strings, i18n via Transloco.

**Non-Goals:**
- Add a third grant type (`CLIENT_CREDENTIALS`, `AUTHORIZATION_CODE`) over GraphQL. Out of scope for this change; will land in Phase 3.
- Rewrite the frontend login form (it already mirrors the Spartan block).
- Migrate Signal Forms → Reactive Forms. Aurora's direction is Signal Forms; the Spartan reference block is Reactive only because that's what Spartan ships.
- Add observability/metrics for login attempts. Tracked separately.

## Decisions

### Decision 1: Schema location — new sibling `oauth-flows.graphql`

The new mutation goes in a NEW file `backend/src/@api/o-auth/oauth-flows/oauth-flows.graphql` alongside the hand-written controller `issue-token.controller.ts` and the new resolver `issue-token.resolver.ts`.

**Alternatives considered:**
- Extend `backend/src/@api/o-auth/credential/graphql/o-auth-credential.graphql` (currently only Query). Rejected because the credential aggregate is configured as audit-log read-only externally (see `blueprint/o-auth/credential.aurora.yaml`'s `excludedOperations` + `excludedFiles`). Mixing a write mutation into its schema file blurs that boundary and risks Catalyst's three-way merge fighting future regens.
- Inline into the auto-generated `o-auth-credential.graphql` and mark as manually maintained. Rejected for the same reason.

**Rationale**: `oauth-flows.graphql` lives in the same hand-written folder as the REST controller. It documents (by location) that this is the protocol-flow surface — not a Catalyst-generated CRUD aggregate. Backend `typePaths: ['./**/*.graphql']` will pick it up without any module config change.

### Decision 2: Single polymorphic mutation, dispatched by `grantType`

The mutation accepts one polymorphic input and dispatches in the resolver:

```graphql
input OAuthCreateCredentialsInput {
  grantType: OAuthGrantTypeEnum!
  username: String
  password: String
  refreshToken: String
  # clientId / clientSecret omitted in v1 — see Decision 4
}

type Credentials {
  accessToken: String!
  refreshToken: String!
}

extend type Mutation {
  oAuthCreateCredentials(payload: OAuthCreateCredentialsInput!): Credentials!
}
```

**Alternatives considered:**
- Two separate mutations (`oAuthCreateCredentialsPassword` + `oAuthCreateCredentialsRefresh`). Cleaner from a schema typing standpoint (no nullable fields per grant), but **breaks the frontend** which already calls `oAuthCreateCredentials` polymorphically. Adopting two mutations would force a frontend rewrite, contradicting the goal "zero frontend transport changes."
- One mutation, union type response with `__typename`. Over-engineered for two grant types; the frontend ignores it anyway.

**Rationale**: Polymorphic input is the lesser evil here. The frontend already commits to this shape (legacy aurora-hub compatibility). Resolver-level dispatch by `grantType` is straightforward; per-grant validation (e.g., PASSWORD requires `username` AND `password`) lives in the handler, not the schema.

### Decision 3: Resolver delegates to the same handlers as the REST controller

The new `IssueTokenResolver` injects the same two handlers (`IssueTokenPasswordHandler`, `IssueTokenRefreshHandler`) that `IssueTokenController` uses. Dispatch by `grantType`:

```typescript
@Mutation('oAuthCreateCredentials')
async create(@Args('payload') payload: OAuthCreateCredentialsInput) {
  switch (payload.grantType) {
    case 'PASSWORD':       return this.passwordHandler.handle({ ... });
    case 'REFRESH_TOKEN':  return this.refreshHandler.handle({ ... });
    default: throw new UnsupportedGrantTypeError(payload.grantType);
  }
}
```

**Alternatives considered:**
- Extract a shared `IssueTokenDispatcher` service. Premature abstraction for two call-sites (REST controller + GraphQL resolver). Resolver and controller stay small; if a third transport appears later (e.g., gRPC), extract then.

**Rationale**: One business flow, two transport entry points. Handlers stay framework-agnostic. No new application code, no new domain code.

### Decision 4: Client credentials via HTTP Basic Auth header — parity with REST

Both transports (REST controller and GraphQL resolver) authenticate clients with the SAME wire encoding: `Authorization: Basic <base64(clientId:clientSecret)>` per RFC 6749 §2.3.1. There is ONE way to present client credentials to Aurora, regardless of transport.

The frontend already injects this header for the `oAuthCreateToken` operation via `aurora-auth.handler.ts` (which reads `environment.oAuth.applicationCode` + `applicationSecret`). The resolver reads `context.req.headers.authorization`, delegates decoding to `oAuthParseBasicAuth` (the shared helper at `@app/o-auth/shared/functions/`), and forwards the result to the composite handler. The REST controller does exactly the same with `@Headers('authorization')`. Missing or malformed credentials → `oAuthParseBasicAuth` returns empty strings → handler raises `InvalidClientError` (RFC 6749 §5.2).

**Alternatives considered:**
- Require `clientId`/`clientSecret` in the GraphQL payload directly. Forces every consumer to invent its own payload shape; loses RFC 6749 §2.3.1 wire compatibility.
- Server-side env var fallback (`OAUTH_DEFAULT_GRAPHQL_CLIENT_ID/SECRET`). Tried first; rejected because (a) the "SPA can't hold a secret" rationale is theatre — an attacker who extracts credentials from the bundle can hit the endpoint anyway — and (b) it created two config surfaces (frontend env + backend env) for the same thing. Real SPA security requires PKCE + Authorization Code Grant (Phase 3), not env-based masking.
- Require `clientId` only (no secret) for public clients per RFC 6749 §2.1. Cleaner long-term path; would require the frontend to omit the secret. Acceptable future evolution.

**Rationale**: Single source of truth for §2.3.1 wire decoding (`oAuthParseBasicAuth`). Operator configures ONE place: the `OAuthClient` row in DB plus the matching `environment.oAuth.applicationCode/Secret` in the frontend bundle. No backend env var needed for the GraphQL flow.

### Decision 5: Refresh-on-401 via Apollo `ErrorLink`, not HttpInterceptor

GraphQL errors are NOT carried in HTTP 401 responses by default; Apollo Server returns 200 with `errors[]`. Therefore an `HttpInterceptor` is the wrong layer to detect token expiry — the right layer is Apollo's link chain.

The implementation will look like:
1. `ErrorLink` inspects each response. If `errors[0].extensions.code === 'UNAUTHENTICATED'` or status 401, trigger refresh.
2. If `TokenStore.refreshToken()` is present and not expired, call `signInUsingRefreshToken()`, then retry the original operation (Apollo `forward(operation)`).
3. If refresh fails OR refresh token expired, clear `TokenStore` and `router.navigate(['/auth/sign-in'])`.

**Alternatives considered:**
- Eager refresh on a timer based on `expiresIn`. Avoids the 401 round-trip but adds a background timer that may misalign with server clock skew. Defer to a later iteration.
- HttpInterceptor at the global level. Works for non-Apollo calls (none today in Aurora's auth path), but adds duplicate logic. Use the link.

**Rationale**: Apollo `ErrorLink` is the canonical layer for this in Apollo-Angular. Aligns with the existing `GRAPHQL_ERROR_HANDLER` pipeline (memory: backend throws HttpException with translation → ErrorLink Apollo → handler → toast).

### Decision 6: Loading state via local signal in the form component

The `LoginForm` component owns a `loading = signal(false)` that toggles around the `signIn(...)` Observable subscription via `finalize()` (memory: never use `tap` for loading off — see `[rxjs finalize for loading]`).

**Alternatives considered:**
- Lift loading state to a service (`AuthenticationLoadingService`). Overkill — only the login form needs it today.
- Use a global progress bar at the layout level. Out of scope here; could be added independently.

**Rationale**: Local state, single owner, minimum change. The signal drives `[disabled]` on inputs/button and renders a spinner.

### Decision 7: OAuth2 error mapping happens server-side, frontend just renders

The backend already throws domain errors (`InvalidGrantError`, `InvalidClientError`, `UnsupportedGrantTypeError`) that map to OAuth2 RFC 6749 §5.2 error codes. The Aurora error pipeline (memory: `[Aurora error pipeline]`) carries `translation` + `params` in the error payload; `GRAPHQL_ERROR_HANDLER` in the frontend produces toasts via `translation` key.

For Phase 2.2 we will:
1. Verify the backend errors carry `translation` keys (e.g., `o-auth.error.invalidGrant`).
2. Add the corresponding translation strings to the auth scope (`o-auth.error.invalidGrant: "Credenciales incorrectas"`, etc.).

**Rationale**: Single source of truth for error vocabulary lives in the backend domain. Frontend renders what comes back. No client-side mapping table to drift.

## Risks / Trade-offs

- **[Risk]** Schema mismatch between frontend mutation expectations and new backend types breaks login silently (200 with `errors[]`, login button gets stuck). **Mitigation**: Decision 2 anchors the mutation/input shape verbatim from the frontend file. Resolver test (`issue-token.resolver.spec.ts`) asserts the exact GraphQL contract.

- **[Risk]** `typePaths: ['./**/*.graphql']` glob may not include the new file if Nest's compile output strips it. **Mitigation**: Verify by running `pnpm back:dev` after writing the schema; check that `graphql.ts` codegen contains `IMutation.oAuthCreateCredentials`. The proposal verification step in tasks covers this.

- **[Trade-off]** Polymorphic input (Decision 2) lets the resolver receive `OAuthCreateCredentialsInput` with `username:null,password:null,refreshToken:"..."` for refresh grants, vs `username:"x",password:"y",refreshToken:null` for password grants. Validation is in the handler, not the schema. The frontend client and any tooling that infers schema types will see all fields as optional. **Decision**: accept this; rename docstrings to make per-grant requirements explicit.

- **[Risk]** Mismatch between the frontend `environment.oAuth.applicationCode/Secret` and the seeded `OAuthClient` row causes 100% of logins to fail (both transports — REST and GraphQL). **Mitigation**: the manual smoke checklist in `backend/README.md` documents the matching requirement; the failure surfaces as a clear `InvalidClientError` (RFC 6749 §5.2) at request time, not a silent misroute. Future: a backend bootstrap check that probes the configured `OAuthClient` row exists (deferred — `tasks.md` follow-up 13.3).

- **[Risk]** Apollo `ErrorLink` refresh + retry can produce infinite loops if the refresh response itself returns UNAUTHENTICATED. **Mitigation**: tag operations with a `_retried` boolean in their context; ErrorLink only retries once. Document inline.

- **[Trade-off]** No client credentials in the GraphQL payload (Decision 4) means external integrators must use REST. Documenting this in `oauth-flows.graphql` as a docstring on the mutation.

## Migration Plan

This is an **additive** change — no breaking modifications.

1. **Backend (Block A)**:
   - Add schema + resolver + spec.
   - Register in `OAuthModule`. Add bootstrap check for env var.
   - Run `pnpm back:dev` locally; verify codegen picks up the mutation in `graphql.ts`.
   - Run unit tests: `pnpm back:test --testPathPatterns=issue-token.resolver`.
   
2. **Frontend (Block B)**:
   - Verify mutation signature matches by running `pnpm front:dev` and triggering login in the browser. Expect either success or a clear error.
   - Audit `app.routes.ts` guard wiring. Adjust if Phase 2 left it dangling.
   - Verify ErrorLink covers refresh-on-401. If absent, add it to the Apollo client config (in `apollo.provider.ts` or equivalent).

3. **Frontend (Block C)**:
   - Add `loading` signal, wire `finalize()`.
   - Add Transloco scope file `auth.json` for the sign-in module.
   - Add translation strings for `o-auth.error.*` keys backend produces.

**Rollback**: any step rolls back to the previous commit. The backend addition is fully additive (REST untouched). The frontend changes are isolated to `domains/auth/sign-in/` plus the Transloco scope file.

## Open Questions

1. **GraphQL endpoint authentication**: ~~should the `oAuthCreateCredentials` mutation be marked `@SkipAuth`?~~ → **RESOLVED**: Aurora Catalyst uses opt-in protection (no `APP_GUARD` global); endpoints are public by default. No `@SkipAuth` decorator needed.

2. **Aurora client provisioning**: ~~does the Phase 2 seeder create an "aurora-frontend" client?~~ → **RESOLVED**: NOT NEEDED — `o-auth.seeder.ts` only seeds IAM bounded contexts + permissions. OAuth clients are operator-provisioned outside the codegen layer. Documented as operator responsibility.

3. **Client credentials in GraphQL (Phase 3 prep)**: ~~allow `clientId` override in payload?~~ → **DEFERRED**: YAGNI for Phase 2.2. Re-evaluate when a second first-party client (mobile app, partner portal) appears.

## Implementation Outcomes — what changed vs. these Decisions

This section was added post-implementation to document where the actual code diverged from the seven Decisions above. The proposal's "Implementation deviations" section covers the narrative; this section is the Decision-by-Decision cross-reference for future maintainers reading the design doc.

### Decision 1 — Schema location: KEPT (with rename)

The schema does live in its own file under `oauth-flows/` (now renamed `flows/graphql/flows.graphql` per kebab-case + folder-scope simplification). NOT extended into `o-auth-credential.graphql`. Decision 1 holds.

### Decision 2 — Single polymorphic mutation: KEPT (with rename)

Mutation kept as one polymorphic operation dispatched by `grantType`. Decision 2 holds.

CHANGED: the mutation name went from `oAuthCreateCredentials` (the original frontend legacy name) to `oAuthCreateToken` (RFC 6749 vocabulary). Input renamed `OAuthCreateCredentialsInput` → `OAuthCreateTokenInput`; response renamed `Credentials` → `OAuthTokens`. Frontend updated to match. The original goal "zero frontend transport changes" was traded for "naming consistency end-to-end" once the user pointed out the divergence.

### Decision 3 — Resolver delegates to handlers: REINFORCED (composite handler introduced)

Original Decision 3 said the resolver and REST controller would both inject `IssueTokenPasswordHandler` and `IssueTokenRefreshHandler` directly and do their own `switch (grantType)`. Implementation revealed this duplicated the dispatch — exactly the antipattern the design was meant to prevent.

CHANGED: introduced a composite `OAuthCreateTokenHandler` that owns the dispatch + RFC 6749 §5.2 validation. The two transports inject ONLY this composite. The variant-specific code stayed as services (renamed `OAuthCreateTokenPasswordService`, `OAuthCreateTokenRefreshService`) injected by the composite. Decision 3's intent ("one business flow, two transports") is now actually enforced in code, not just documented.

### Decision 4 — `clientId`/`clientSecret`: REVISITED — Basic Auth header on both transports

Originally KEPT with env-driven default client (`OAUTH_DEFAULT_GRAPHQL_CLIENT_ID` + `OAUTH_DEFAULT_GRAPHQL_CLIENT_SECRET` read from `ConfigService`, with a soft-warn at boot if missing). REVISITED during manual smoke: user surfaced that this fragments the convention vs REST and the "SPA can't hold secret" rationale is theatre.

CHANGED: the resolver now reads `Authorization: Basic` from the request headers (same as REST), delegates decoding to the shared `oAuthParseBasicAuth` helper at `@app/o-auth/shared/functions/`, and forwards the result to the composite handler. Removed `ConfigService` from the resolver, removed the soft-warn `Logger`, removed `OAUTH_DEFAULT_GRAPHQL_CLIENT_ID/SECRET` from the deploy contract. The frontend was already sending the Basic header via `aurora-auth.handler.ts`; the resolver now consumes it instead of discarding.

The helper extraction (`@app/o-auth/shared/functions/o-auth-parse-basic-auth.function.ts`) follows the convention already used by `@app/iam/shared/functions/`. Single source of truth for RFC 6749 §2.3.1 wire decoding across transports.

### Decision 5 — Refresh-on-401 via Apollo `ErrorLink`: DEFERRED

NOT implemented in this change. Implementing it cleanly requires lazy `inject(Injector)` to break the Apollo↔AuthService circular DI; the complexity-to-benefit ratio was not worth it for Phase 2.2 scope. The existing `auroraAuthHandler.handleUnauthorized()` redirects to sign-in on 401 — that is the current behavior. Refresh tokens (30d lifetime) are stored but not auto-applied; users re-login when access token expires (1h default).

UX gap documented in `tasks.md` follow-up 13.1. Targeted for Phase 2.3.

### Decision 6 — Loading state via local signal + `finalize()`: KEPT

`LoginForm.loading = signal(false)` set synchronously before subscribe, cleared via `finalize()` (never `tap`). Decision 6 holds verbatim.

### Decision 7 — OAuth2 error mapping server-side: DEFERRED

Backend domain errors (`InvalidGrantError`, `InvalidClientError`, etc.) throw `BadRequestException`/`UnauthorizedException` with `{ error: '<rfc-code>' }` payloads but **do NOT carry `translation` keys**. The frontend's `GRAPHQL_ERROR_HANDLER` consequently does not produce localized toasts for these errors. The login form fails silently (form stays visible) instead of showing "Credenciales incorrectas".

UX gap documented in `tasks.md` follow-up 13.2. Targeted for Phase 2.3.

### Decision 8 (NEW, post-implementation) — Module registration follows the barrel-and-spread aggregate pattern

This was NOT in the original design — emerged during implementation. The first attempt created a dedicated `flows.module.ts` imported by `app.module.ts`. User pushback: every Catalyst aggregate uses the barrel-and-spread pattern (`<aggregate>/index.ts` exports arrays; `<bc>.module.ts` spreads them); hand-written flows MUST follow the same convention to avoid fragmenting the project's mental model.

OUTCOME: `flows.module.ts` removed. `@app/o-auth/flows/index.ts` exports `OAuthFlowsHandlers` + `OAuthFlowsServices` + domain. `@api/o-auth/flows/index.ts` exports `OAuthFlowsApiControllers` + `OAuthFlowsApiResolvers`. `o-auth.module.ts` (Catalyst-generated, manually-maintained sections) imports both barrels and spreads them — no entry in `app.module.ts`.

This deviation triggered updates to the `catalyst-project-structure` skill + the `architecture-checkpoint` hook + the project memory so this convention is enforced in future hand-written flows.

### Decision 9 (NEW, post-implementation) — JWKS construction extracted to a dedicated handler

Phase 2 had the JWKS document construction inline in the controller's constructor (read PEM, convert to JWK, compute kid). During the handler-vs-controller refactor, the user pointed out this is business logic, not transport. Extracted to `OAuthGetJwksHandler` (`@app/o-auth/flows/application/get-jwks/`). Controller is a single-line delegate. Decision 9 was implicit in the project's hexagonal layering rules but not called out in the original design — documented now.
