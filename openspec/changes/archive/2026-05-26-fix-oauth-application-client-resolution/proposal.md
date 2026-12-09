## Why

Phase 2's token-issuance services (`OAuthCreateTokenPasswordService`, `OAuthCreateTokenRefreshService`) treat the `clientId` from the HTTP Basic Auth header as a `OAuthClient.id` UUID lookup. This breaks the model: `OAuthClient` is the internal **configuration** entity (grant type, redirect URI, token lifetimes); the public identifier in OAuth 2.0 §2.2 is the application's stable code (Google's `<id>.apps.googleusercontent.com`, GitHub's `Iv1.xxx`, Keycloak's `my-app` — all are human-readable codes, never opaque UUIDs).

The Aurora model already encodes this distinction correctly. `blueprint/o-auth/application.aurora.yaml` declares `OAuthApplication.code` (varchar 64, unique, lowercase-hyphenated) with a description that says verbatim: **"Used as the client_id in OAuth flows"**. `OAuthApplication` has its own `secret`, and the M2M relation `OAuthApplicationClient` resolves which technical `OAuthClient` (and therefore which grant type, lifetimes, etc.) applies to a given application. Phase 2's services bypassed this and queried `OAuthClient` by UUID directly, which is why the frontend's `applicationCode = 'aurora'` lookup fails with `InvalidClientError` — no `OAuthClient` row has `id = 'aurora'`, and no plausible operator would ever set one.

This change corrects the semantic alignment between the spec, the YAML model, and the implementation so the public client identifier is the application code, exactly as the schema documents it.

## What Changes

- The two flow services (`OAuthCreateTokenPasswordService`, `OAuthCreateTokenRefreshService`) replace their `OAuthFindClientByIdService` dependency with `OAuthFindApplicationService` (which already accepts a `QueryStatement`, the established Aurora pattern).
- The "client authentication" step (step 1 of each service) becomes a two-phase resolution:
  1. **Authenticate**: find `OAuthApplication` where `code = <Basic.clientId>`, then `safeStringCompare(application.secret, <Basic.clientSecret>)`. Either fails → `InvalidClientError`.
  2. **Resolve technical client**: find the `OAuthClient` linked to that application via the M2M pivot whose `grantType` matches the flow's grant (PASSWORD or REFRESH_TOKEN). Since `OAuthClient.grantType` is single-valued, the grant type IS the explicit selector: zero matches → `UnauthorizedClientError` (application not authorized for this grant); exactly one → use it; more than one → ambiguous configuration, throw a 500 + log error (the resolver never guesses — see design.md Decision 5).
- All downstream persistence (`OAuthAccessToken.clientId`, `OAuthCredential.clientId`) continues to receive the resolved `OAuthClient.id` UUID — the FK contract is unchanged.
- The unused `OAuthClient.secret` field stays in the schema (deletions are Phase-3 cleanup); the column is no longer read for authentication, only `OAuthApplication.secret` is. A note in design.md flags it as candidate for removal.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `oauth-token-issuance`: the two requirements "Password grant flow issues access + refresh tokens after verifying credentials" and "Refresh token grant flow rotates the refresh token" gain an explicit precondition for client authentication — the `Authorization: Basic` header decodes to `<application.code>:<application.secret>`, the service authenticates against `OAuthApplication`, and then resolves the technical `OAuthClient` for the flow's grant type via the M2M pivot. Previously these requirements said "valid Basic client auth" without disambiguating which entity authenticates and which provides the technical configuration.

## Business rules affected

None. RFC 6749 §2.2 already names "client_id" as the public identifier; Aurora's `OAuthApplication.code` is the model's expression of that identifier. This change brings the implementation back in line with both the RFC and the existing schema documentation. No new domain invariants are introduced, no existing rules are derogated.

## Impact

### Backend

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-password.service.ts` — replace `OAuthFindClientByIdService` with `OAuthFindApplicationService` + `OAuthFindClientService`. Introduce a shared helper `resolveApplicationAndClient(payload.clientId, payload.clientSecret, 'PASSWORD')` (extracted to `@app/o-auth/shared/functions/` next to `o-auth-parse-basic-auth.function.ts`).
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.ts` — same refactor with grant `'REFRESH_TOKEN'`.
- Tests for both services updated: mocks now return `OAuthApplication` from `findApplication` + `OAuthClient` from `findClient`; existing scenarios (invalid client secret, no client found) become "no application found", "application secret mismatch", "application has no client for grant".
- New tests added to cover the resolution helper itself: 0 clients matching grant, N clients (master-preference), Sequelize throws → `null`.

### Frontend

- `frontend/src/environments/environment.ts` already uses `applicationCode: 'aurora'` and `applicationSecret: '...'`. After this change the operator only needs to seed `OAuthApplication { code: 'aurora', secret: <plaintext> }` and at least one `OAuthClient` linked via `OAuthApplicationClient` with `grantType: PASSWORD` (and one with `REFRESH_TOKEN`, often the same row since `OAuthClient.grantType` is a single value — but two distinct rows are also legal).
- Bundle change is zero — `aurora-auth.handler.ts` already sends `Authorization: Basic <base64(applicationCode:applicationSecret)>` for the `oAuthCreateToken` operation.

### Operator-facing

- The previous workaround proposed in `add-local-provider-graphql-login` smoke notes (seed `OAuthClient` with a UUID matching `environment.applicationCode`) is REPLACED by the correct seed: `OAuthApplication` with `code = 'aurora'` and a matching `OAuthApplicationClient` pivot row. The smoke checklist in that change's `tasks.md` (12.5) needs updating after this change archives.

### Infrastructure / Dependencies

- No new npm dependencies.
- No DB migrations (the schema already supports the correct flow; the column `OAuthClient.secret` becomes vestigial — flagged in design.md as Phase-3 cleanup).
- No env var changes.

### Tests

- ~6 new tests in password.service.spec (application-not-found, application-secret-mismatch, no-client-for-grant, multiple-clients-prefer-master, repository-throws, happy-path).
- ~5 new tests in refresh.service.spec (same shape minus master-preference if N/A).
- ~4 new unit tests for the `resolveApplicationAndClient` helper itself.
- All existing 101 tests remain green (the public interface of the services — input/output types — is unchanged; only internals shift).
