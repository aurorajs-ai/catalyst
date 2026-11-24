# Tasks — add-oauth-authorization-code-flow

> TDD is ACTIVE (Medium/Complex). For every logic-bearing task, write the FAILING
> test first, see it fail, then implement. Test runner: `pnpm --filter <backend-pkg> test`
> scoped to the file under test. Decorated controllers/resolvers cannot be unit-tested
> under ts-jest (ESM auth import) — test the handler/service directly and cover
> transports by code review + smoke.

## 1. Preconditions & local fixtures

- [x] 1.1 Confirm `OAuthAuthorizationCode` aggregate fields exist (`code`, `clientId`, `accountId`, `redirectUri`, `scopes`, `codeChallenge`, `codeChallengeMethod`, `expiresAt`, `isUsed`) in `backend/src/@app/o-auth/authorization-code/` and `blueprint/o-auth/authorization-code.aurora.yaml`; only edit the YAML + regenerate (`catalyst generate back module --name=o-auth/authorization-code`) + reconcile `.origin` IF a field is missing.
- [x] 1.2 Create a local testbench `OAuthApplication` + linked `OAuthClient` with `grantType=AUTHORIZATION_CODE` and a registered `redirect` URI (manual seed/fixture for end-to-end validation; the distributable seeder is Change 2).
- [x] 1.3 Read the legacy reference (read-only) `/.../aurora/backend/src/@api/o-auth/credential/{o-auth-authorize.controller.ts,o-auth-authorize.handler.ts,o-auth-create-credentials.handler.ts}` to mine logic, NOT to copy debt.

## 2. Domain — types & errors

- [x] 2.1 Extend the `grantType` union in `@app/o-auth/flows/domain/flows.types.ts` to include `'AUTHORIZATION_CODE'`; add `OAuthCreateTokenAuthorizationCodeInput` (`code`, `clientId`, `clientSecret`, `redirectUri`, `codeVerifier`).
- [x] 2.2 Add `OAuthAuthorizeInput` / `OAuthAuthorizeResult` types for the authorize handler.
- [x] 2.3 Add any missing RFC error helpers (`invalid_request`, `access_denied`) in `@app/o-auth/flows/domain/errors/` following the existing `invalid-client.error.ts` shape.

## 3. Authorization code exchange service (TDD)

- [x] 3.1 Write FAILING unit tests for `OAuthCreateTokenAuthorizationCodeService`: success; reused code → `invalid_grant`; expired code → `invalid_grant`; `clientId` mismatch → `invalid_grant`; `redirect_uri` mismatch → `invalid_grant`; PKCE S256 mismatch → `invalid_grant`; response shape includes `token_type`/`expires_in`.
- [x] 3.2 Implement the atomic single-use mark: conditional update `WHERE is_used = false` asserting affected-rows = 1; add a targeted repository method on the aggregate infrastructure if the generated CRUD cannot express it (no shadow service).
- [x] 3.3 Implement `OAuthCreateTokenAuthorizationCodeService` (sibling of `o-auth-create-token-password.service.ts`): resolve client via `oAuthResolveApplicationClient(grantType=AUTHORIZATION_CODE)`, find code (unused+unexpired), verify bindings, verify PKCE S256, atomic consume, load account via `ACCOUNT_LOADER`, issue tokens via `JWT_SIGNER`, persist `OAuthCredential` with `grantType=AUTHORIZATION_CODE`. Make the tests pass; refactor.

## 4. Token endpoint dispatch

- [x] 4.1 Write FAILING tests for `normalizeGrantType` mapping `authorization_code → AUTHORIZATION_CODE` in both the REST controller and the GraphQL resolver.
- [x] 4.2 Add the `authorization_code → AUTHORIZATION_CODE` mapping in `@api/o-auth/flows/controllers/o-auth-create-token.controller.ts` and the GraphQL resolver.
- [x] 4.3 Add the `AUTHORIZATION_CODE` case to `OAuthCreateTokenHandler` dispatching to the new service (test the handler case directly).

## 5. PKCE utility (TDD)

- [x] 5.1 Write FAILING tests for the S256 verifier: `BASE64URL(SHA256(code_verifier)) === code_challenge` (match, mismatch, malformed verifier).
- [x] 5.2 Implement the S256 verification helper in `@app/o-auth/flows/shared` (or reuse existing crypto util); reject `plain` and missing challenge with `invalid_request`.

## 6. Authorize endpoint (TDD on the handler)

- [x] 6.1 Write FAILING unit tests for `OAuthAuthorizeHandler`: valid+session → issues code + redirect target; no session → sign-in redirect with `continue`; `response_type≠code`; unknown/unauthorized client → 400 no-redirect; `redirect_uri` mismatch → 400 no-redirect; empty `state` rejected; missing/`plain` PKCE rejected; persisted code carries binding + `codeChallenge`.
- [x] 6.2 Implement `OAuthAuthorizeHandler` in `@app/o-auth/flows/application/authorize/` (mint random code, persist `OAuthAuthorizationCode` with TTL + bindings + PKCE, compute redirect targets).
- [x] 6.3 Implement `OAuthAuthorizeController` (`GET /api/o-auth/authorize`) in `@api/o-auth/flows/controllers/` as a slim transport: read query params, call the handler, return 302; protect with throttling consistent with the token endpoint.

## 7. Hub session (cookie + establishment)

- [x] 7.1 Write FAILING tests for the session helper: signing/verifying the `hub_session` JWT (RS256, TTL); rejecting an invalid/expired posted access token before setting the cookie.
- [x] 7.2 Implement the `hub_session` cookie helper (`httpOnly`, `sameSite`, TTL, domain from env) and a session-establishment endpoint that accepts the access token via POST body/`Authorization` (NEVER URL), verifies it, and sets the cookie.
- [x] 7.3 Wire the authorize handler to read/validate `hub_session` for the authenticated path.

## 8. Wiring & registration

- [x] 8.1 Export the new controller/handler/service from the `flows/` barrels (`OAuthFlowsApiControllers`, `OAuthFlowsHandlers`, `OAuthFlowsServices`) so they register into the generated `o-auth.module.ts` by spread (no shadow module).
- [x] 8.2 Confirm `app`/`o-auth.module` boot wiring and DI resolve (new service injected into the composite handler); run a boot smoke check.

## 9. Frontend (hub sign-in continue-flow)

- [x] 9.1 Update `frontend/src/app/domains/auth/sign-in` to read `?continue=`, perform the Password-grant login, POST the issued token to the session-establishment endpoint, then navigate back to `continue` (default route when absent).
- [x] 9.2 Manual/browser smoke: full round-trip (satellite-style `/authorize` → sign-in → back to authorize → code → exchange) against the local AC client fixture from 1.2.

## 10. Verification & docs

- [x] 10.1 Run scoped backend tests green; run `openspec validate add-oauth-authorization-code-flow --strict`.
- [x] 10.2 Smoke the RFC contract: `GET /api/o-auth/authorize` issues a code; `POST /api/o-auth/token` with `grant_type=authorization_code` returns `{ access_token, token_type, expires_in, refresh_token }`; reused code → `invalid_grant`; wrong Content-Type → 415.
- [x] 10.3 Run the Complex-tier verification gate (`judgment-day`) over the diff; the review MUST judge test quality (would each test fail if the logic broke?).
- [x] 10.4 Note the Change-2 follow-up handoff (CLI seeder, satellite BFF→RFC, satellite frontend login removal) in the change notes; business rules to crystallize post-archive via `/business-rules:promote`.
