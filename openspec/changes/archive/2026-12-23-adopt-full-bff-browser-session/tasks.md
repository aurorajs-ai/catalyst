# Tasks

Backlog task: T-524. Test runners: `pnpm --filter aurora-back test <path>`,
`pnpm --filter aurora-front test --include=<glob> --watch=false`, `pnpm cli:test`. A task marked RED writes the
failing test and shows that it fails for the expected reason. The next task makes it pass.

## 1. Session module and table

- [x] 1.1 Create `blueprint/o-auth/browser-session.module.yaml` with the fields of design decision 3, no API operation and no DTO; verify it against the Aurora schema
- [x] 1.2 Add `browser-session` to the `o-auth` aggregates of `blueprint/packages/identity.yaml`, run `catalyst generate` for the module and reconcile every `.origin` file; verify the backend compiles and no GraphQL operation and no REST route appears for the module (the generated repository needs the GraphQL types)
- [x] 1.3 Generate the migration of `o_auth_browser_session` (unique `token_hash`, index on `account_id` and on `expires_at`); verify it applies on an empty disposable database and on one with the previous schema

## 2. Move of the BFF into `o-auth`

- [x] 2.1 Move the controller, the PKCE helpers and the verifier store with their specs from `backend/src/@api/authorization-code/` into `o-auth` (design decision 2) with no behavior change, and register them in `OAuthModule`; verify the moved specs pass and every `/auth/*` route answers as before
- [x] 2.2 Delete `backend/src/@api/authorization-code/`, its import in `backend/src/app.module.ts` and `blueprint/packages/authorization-code.yaml`; verify the backend compiles
- [x] 2.3 RED: update the catalog tests of the CLI and of `scripts/packager/` to a catalog without `authorization-code`, and add the new paths to `identity`
- [x] 2.4 Remove the package from `packages/cli/src/generator/domain/config.ts` and from `scripts/packager/`; verify `pnpm cli:test` and the packager tests pass
- [x] 2.5 Document the retirement in `packages/cli/README.md` beside "Leave a package the CLI no longer ships"; verify the steps on a scaffold that has the package locked

## 3. Confidential client

- [x] 3.1 RED: specs of the seeder and of the initializer — confidential seed, missing secret stops the boot with the seeder off, null secret is completed, a stored secret is never replaced, no write outside `local-provider`
- [x] 3.2 Implement the seed and the separate initializer (design decision 11) and cite the active rule BR-OAUTH-APPLICATION-003 with `@rule` until its successor has an id; verify 3.1 passes
- [x] 3.3 Write the data migration that changes `aurora` from `NONE` to `CLIENT_SECRET_BASIC`; verify that other applications do not change and that a second run changes nothing
- [x] 3.4 RED: throttle spec — 60 Basic requests pass, request 121 answers 429 with a right or a wrong secret, a public client keeps the limit of 5
- [x] 3.5 Implement the budget with `THROTTLE_OAUTH_CONFIDENTIAL_CLIENT_LIMIT`; verify 3.4 passes
- [x] 3.6 Stop the replacement of `aurora-mobile` in `scripts/packager/mobile/application.mjs`, first in its test, and update `mobile/README.md`, `scripts/packager/README.md` and the next steps that the CLI prints; verify both test suites pass

## 4. Session store, renewal and resolution

- [x] 4.1 RED: specs of the session service — random identifier of 256 bits, only its digest stored, encrypted tokens, absolute expiry that a renewal does not move, undecryptable row treated as ended
- [x] 4.2 Implement the session service and `OAUTH_BROWSER_SESSION_TTL_SECONDS`, with `@rule BR-OAUTH-ACCESSTOKEN-004` on the write of the tokens; verify 4.1 passes
- [x] 4.3 RED: specs of the renewal — ten concurrent requests give one grant, two instances give one grant, a lost lease is taken after its expiry, `invalid_grant` ends the session, a network failure answers 503 and keeps it, no transaction is open during the grant
- [x] 4.4 Implement the renewal with the lease (design decision 7) for both modes, with `@rule BR-OAUTH-REFRESHTOKEN-002`; verify 4.3 passes
- [x] 4.5 RED then GREEN: port `BROWSER_SESSION_RESOLVER`, its null adapter, its adapter in `@bridges/o-auth` and its binding in `@bridges/providers`; verify a spec where the null adapter gives no session
- [x] 4.6 Measure the cost of one resolution (indexed read and decryption) against a Bearer request and write the figure in the Backlog task

## 5. Authentication of requests

- [x] 5.1 RED: specs of the extractor and the guard — header wins, invalid header with a valid cookie answers 401, 403 without the custom header or with an origin that is not allowed, a read without `Origin` passes, 409 for another key, one resolution for several root fields, one more resolution after a parallel rotation, cookie ignored with `OAUTH_STRATEGY=none`
- [x] 5.2 Implement the shared extractor and the checks in the guard, and use the extractor in the Passport adapters, the `typ` reader, the hub consumer and `GET /auth/me`; keep MCP with Bearer only; verify 5.1 and the existing authentication specs pass
- [x] 5.3 RED then GREEN: generate the default binding of the port in `packages/cli/src/generator/domain/backend-composition.ts`, with and without `identity`; verify `pnpm cli:test` passes and the generated composition of this repository matches
- [x] 5.4 Verify that CORS accepts `X-Aurora-Session` with credentials for `APP_CORS_ORIGIN` and refuses another origin, with an acceptance test

## 6. Endpoints of the BFF

- [x] 6.1 RED: specs of `GET /auth/login` and `POST /auth/token` in both modes — login cookie bound to the state, two tabs, code from another browser refused, session cookie attributes, new identifier at each sign-in, previous session ended, no token in the response
- [x] 6.2 Implement both endpoints (design decision 6) with `@rule BR-OAUTH-AUTHCODE-001`; verify 6.1 passes
- [x] 6.3 RED: specs of `GET /auth/session` and `POST /auth/logout` — `no-store`, no session answers 200, header value ignored, token in the body ignored, best-effort revocation, cookie deleted
- [x] 6.4 Implement both; keep `POST /auth/refresh` until group 9; verify 6.3 passes
- [x] 6.5 RED: specs of the impersonation — start, refusal with its translation key, chained start refused, stop, stop with no impersonation, five concurrent requests after the expiry give one restoration and five 409 answers, the mutation refuses a cookie session
- [x] 6.6 Implement `POST` and `DELETE /auth/impersonation` and the refusal in the mutation, with `@rule BR-OAUTH-CREDENTIAL-001` and `@rule BR-OAUTH-CREDENTIAL-005`; verify 6.5 passes
- [x] 6.7 RED then GREEN: include the browser sessions in `OAuthRevokeAccountSessionsService` (`@rule BR-IAM-ACCOUNT-016`) and in the daily purge, with revocation before the deletion; verify the specs of both services
- [x] 6.8 Write the acceptance tests of design decision 15 in `backend/test/acceptance/o-auth/`, for local mode and with an HTTP server that acts as the hub; verify they pass

## 7. Voice socket

- [x] 7.1 RED: gateway specs — cookie accepted, no `Origin` refused, other origin refused, wrong key refused, renewal during a conversation continues, identity change ends it, Bearer works as before
- [x] 7.2 Implement the handshake and the check of each message (design decision 14), with `@rule BR-TOOLS-ASSISTANT-USAGE-010`; verify 7.1 passes

## 8. Frontend

- [x] 8.1 RED: specs of `SessionStore` and `AuthenticationService` — one `GET /auth/session` for several guards, state only from the backend, sign-out reports a failure and keeps the state, old `localStorage` entries deleted and never sent
- [x] 8.2 Implement `SessionStore`, the service and its adapter; verify 8.1 passes
- [x] 8.3 RED: specs of the Apollo factory and the coordinator — credentials and header in every operation, no `Authorization`, one notice for concurrent failures, no second send, the paths for 401, 409 and 503
- [x] 8.4 Implement both and add the new notices to the translation files in English and Spanish; verify 8.3 passes
- [x] 8.5 RED then GREEN: one login guard and one callback guard for both strategies; delete `pkce.ts` and the state of `authorization-request.ts`; verify that `redirectURL` reaches the landing resolver and that a failed exchange does not start again
- [x] 8.6 RED then GREEN: sign-out page, account list action, header indicator, current account adapter and authenticated initializer over the new state; verify their specs with response fixtures that have the real shape of the backend
- [x] 8.7 RED then GREEN: voice client with the cookie and the identity key, without its own token recovery; verify its spec
- [x] 8.8 Delete `TokenStore` and update `frontend/src/@aurora/modules/authentication/README.md`; verify that `localStorage` holds no credential and that the full frontend suite and build pass
- [x] 8.9 RED then GREEN: a failed `POST /auth/logout` keeps the state, and `/sign-out` shows the failure with a retry instead of the navigation; verify the specs of the adapter and of the page

## 9. Removal of the old surface, tools and documentation

- [x] 9.1 Delete `POST /auth/refresh` and its specs; verify that no source calls it
- [x] 9.2 Change `scripts/manual/record.ts` to use the session cookie and the header instead of `localStorage`; verify that it records one chapter
- [x] 9.3 Set the cookie suffix per worktree and the insecure cookie for `localhost` in `scripts/dev.ts` and `scripts/dev-ports.ts`; verify that two worktrees keep separate sessions
- [x] 9.4 Add the new variables to the environment of `blueprint/packages/identity.yaml` and to the deployment templates of the CLI; verify the package environment tests
- [x] 9.5 Update `blueprint/o-auth/CONTEXT.md` and `blueprint/hub/CONTEXT.md` to the new state, with the same-site requirement and the migration plan; verify that no sentence says that a token reaches the frontend
- [x] 9.6 Regenerate the template mirror with `node scripts/packager/publish.mjs`; verify that a new scaffold with `identity` builds, boots and signs in
- [x] 9.7 Give the confidential budget only to a registered confidential application; invented names spend the budget of the IP
- [x] 9.8 Demand `OAUTH_APPLICATION_CODE` at the boot in `local-provider` mode; name it and the plain HTTP cookie in the upgrade guide

## 10. Integration checks

- [x] 10.1 In a browser, against `pnpm dev` of the worktree: sign in, work past the expiry of the access token, impersonate, use voice, sign out, and use two tabs with two identities; verify in the network panel and in the storage panel that no token appears
- [x] 10.2 Repeat the sign-in, the renewal and the sign-out with a satellite and a hub on two different sites
- [x] 10.3 Verify the mobile application, the MCP server and one client-credentials integration with Bearer
- [x] 10.4 Run the backend, frontend, CLI and packager suites, Prettier on the diff, the barrels lint, `pnpm br:validate` and `pnpm hr:validate`
- [x] 10.5 SPEC CONFORMITY — fresh context, read-only verifier, not the implementer: classify every requirement and scenario of `specs/**` as implemented, partial or missing, with file, line and test. Checked boxes are not evidence. Every partial or missing item returns to implementation
- [x] 10.6 `/security-review` of the diff in fresh context; fix every confirmed finding before 10.7
- [x] 10.7 FINAL verification in fresh context: `judgment-day` with two blind judges, verification of every severe finding, one scoped second judgment, and `/code-review high` because the diff touches `packages/`
- [x] 10.8 Tick every acceptance criterion of T-524 with its evidence before the pull request opens (the criterion of the technical documentation closes after the archive)

## Workflow follow-up

- Before the first boot that applies the migrations on the shared development database, a person sets `OAUTH_APPLICATION_SECRET` and checks the satellites that use the application `aurora`.
- After the archive: `/business-rules:promote`, with the result written in T-524.
- At the archive, rewrite the Purpose of `openspec/specs/authentication/spec.md`: it still describes `TokenStore`, and a delta changes requirements only.
