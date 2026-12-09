## 1. Schema, regeneration and migration

- [x] 1.1 In `blueprint/iam/user.aurora.yaml`: add `rememberTokenExpiresAt` (`dateTime`, `nullable: true`, `readOnly: true`, after `rememberToken`, WHY-description per `catalyst-schema`); rewrite the `rememberToken` description to the implemented flow (digest of the reset token, one live link, cleared on use); add `src/@api/iam/user/resolvers/iam-forgot-password-user.resolver.ts` and `src/@api/iam/user/resolvers/iam-reset-password-user.resolver.ts` to `excludedFiles`. Verify the YAML loads in the next step without errors.
- [x] 1.2 Prepare the CLI (`pnpm --dir packages/cli install`, `pnpm cli:build`), then run `node packages/cli/bin/run.js generate back module --name=iam/user --force` and `... generate front module --name=iam/user --force`. Reconcile every `.origin` ONE FILE AT A TIME per `.claude/skills/catalyst-cli/SKILL.md` (relevance first: keep only hunks caused by the new field / excluded resolvers; keep the hand-maintained repository methods and earlier customizations; reject drift); revert unrelated changes to `iam.seed.ts`, navigation and icon providers. Verify `catalyst origin list` is empty and `git status` shows only intended files.
- [x] 1.3 Delete the two resolver files, and remove the `iamForgotPasswordUser` / `iamResetPasswordUser` mutations by hand from `backend/src/@api/iam/user/graphql/iam-user.graphql` and their documents from `frontend/src/app/domains/admin/apps/iam/user/data-access/user.graphql.ts` (design D9); regenerate `pnpm back:graphql:types` and `pnpm front:graphql:types`. Verify `grep -rn "ForgotPasswordUser\|ResetPasswordUser" backend/src/@api/graphql.ts frontend/src/app/aurora.types.ts` returns nothing and both type generations succeed.
- [x] 1.4 `pnpm db:generate --name add-iam-user-remember-token-expires-at`; verify the `migration.sql` only adds the nullable `remember_token_expires_at` column and `pnpm db:check` reports no drift.

## 2. Token digest and repository (test-first)

- [x] 2.1 RED: spec for the iam-local digest function in `backend/src/@app/iam/shared/functions/` (known SHA-256 hex vector, 64 lowercase chars). Verify it fails: `pnpm --filter aurora-back test src/@app/iam/shared/`.
- [x] 2.2 GREEN: implement the function and export it from the `@app/iam/shared` barrel (HR-BARRELS-004). Verify the spec passes.
- [x] 2.3 RED: extend `iam-drizzle-user.repository.spec.ts` for `storePasswordResetToken` (single UPDATE filtered by active account email through the DSL relation predicate, DB-clock expiry, returns `{ id, accountId, langId }` or `null`) and `consumePasswordResetToken` (single UPDATE setting password, clearing token/expiry, `failedLoginAttempts = 0`, `lockedUntil = null`, WHERE digest AND expiry `> now()`, returns `{ id, accountId }` or `null`; the masked-property guard REJECTS the predicate without the exemption and accepts it with an `IamUser`/`rememberToken` exemption). Verify it fails: `pnpm --filter aurora-back test src/@app/iam/user/infrastructure/`.
- [x] 2.4 GREEN: implement both methods in `IamDrizzleUserRepository` ("Manually maintained", design D3/D4). Verify the spec passes.

## 3. Forgot-password flow (test-first)

- [x] 3.1 RED: spec for the password-reset email service beside the handler (`application/forgot-password/`): link = `OAUTH_SIGN_IN_FRONTEND_URL + '/auth/reset-password/' + token`; `template: 'forgot-password.mjml'`; subject key `iam.PasswordRecovery`; context `{ lang, resetLink, username, email, validHours = ttlMinutes / 60 }`; language from `langId` with fallback; a send failure is logged with the user id and never with token or link. Verify it fails with `pnpm --filter aurora-back test src/@app/iam/user/application/forgot-password/`.
- [x] 3.2 GREEN: implement the service (MailerService, I18nService, CoreGetLangsService, CoreGetFallbackLangService, ConfigService, IamFindAccountByIdService). Verify the spec passes.
- [x] 3.3 RED: rewrite `iam-forgot-password-user.handler.spec.ts`: empty/missing email → 400 and no work; existing AND unknown email both call the generator, the digest and `storePasswordResetToken` exactly once and resolve `true`; with a never-settling send the handler still resolves; send only when a row returned; TTL default 60 from `IAM_PASSWORD_RESET_TOKEN_TTL_MINUTES`. Verify it fails.
- [x] 3.4 GREEN: implement `IamForgotPasswordUserHandler.main({ email })` (design D6), fire-and-forget email with caught rejection. Verify the spec passes.

## 4. Reset-password flow (test-first)

- [x] 4.1 RED: spec `iam-reset-password-user.handler.spec.ts`: short password → 400 and repository never called (the `@Sanitize` pipeline runs in TestingModule); missing token/password → 400; zero rows → 400 body `{ statusCode: 400, message, translation: 'iam.error.invalidPasswordResetToken' }` and no revocation; one row → `revokeAllForAccounts([accountId])` awaited and the hash written is bcrypt and matches the plaintext; revocation failure propagates; the repository receives a genuine `IamUser`/`rememberToken` exemption. Verify it fails with `pnpm --filter aurora-back test src/@app/iam/user/application/reset-password/`.
- [x] 4.2 GREEN: implement `IamResetPasswordUserHandler.main({ token, password })` with `@Sanitize({ schema: IamUserFieldSchema, operation: 'update' })`, the literal `unsafeAllowMaskedPropertyQuery({ aggregate: 'IamUser', properties: ['rememberToken'], reason })`, and the `IAM_ACCOUNT_SESSION_REVOKER` port (design D4, D5, D7); cite `@rule BR-IAM-ACCOUNT-006` and `@rule BR-IAM-USER-002`. Verify the spec passes.
- [x] 4.3 Add the reset handler's call site to `REVIEWED_EXEMPTION_ALLOWLIST` in `scripts/contracts/masked-property-guard.test.ts`. Verify `pnpm test:contracts` passes (and fails if the entry is removed).
- [x] 4.4 Add `error.invalidPasswordResetToken` to `backend/src/i18n/{en,es}/iam.json` and `frontend/public/i18n/iam/{en,es}.json`, and the key to `scripts/contracts/iam-self-service-i18n.test.ts`. Verify `pnpm test:contracts` passes.

## 5. REST transport

- [x] 5.1 RED: controller specs for both endpoints: no `@Auth` metadata; `ThrottlerGuard` + `@Throttle` metadata with defaults 5 / 60000 overridable by `THROTTLE_IAM_PASSWORD_RESET_LIMIT` / `THROTTLE_IAM_PASSWORD_RESET_TTL_MS`; only the declared keys are forwarded to the handler (an extra `id` is dropped); no auditing/timezone/constraint parameter. Verify they fail with `pnpm --filter aurora-back test src/@api/iam/user/`.
- [x] 5.2 GREEN: create `IamForgotPasswordUserDto { email }` and `IamResetPasswordUserDto { token, password }` in `backend/src/@api/iam/user/dto/`, export them from the dto and module barrels, and rewrite both controllers (design D8, D9; `@HttpCode(200)`). Verify the controller specs pass and `pnpm --filter aurora-back build` compiles.
- [x] 5.3 Document `IAM_PASSWORD_RESET_TOKEN_TTL_MINUTES`, `THROTTLE_IAM_PASSWORD_RESET_LIMIT`, `THROTTLE_IAM_PASSWORD_RESET_TTL_MS` (and the reuse of `OAUTH_SIGN_IN_FRONTEND_URL` for the link) in the env block of `backend/README.md`. Verify by reading the section.

## 6. Backend acceptance

- [x] 6.1 Write `backend/test/acceptance/iam/password-reset.e2e-spec.ts` with the mailer overridden to capture the link: stored digest ≠ token; existing vs unknown email same answer; superseded link refused; expired link refused (expiry set in the past by SQL); single use; concurrent use succeeds once; short password keeps the link usable; unlock of a locked user then sign-in; access/refresh/hub session revoked; sixth request → 429; GraphQL has no `iamForgotPasswordUser`/`iamResetPasswordUser`; `rememberToken` filter via API → 403. The user launches it (`pnpm --filter aurora-back test:e2e test/acceptance/iam/password-reset.e2e-spec.ts`, shared database); verify it passes.
- [x] 6.2 Run the scoped backend suite `pnpm --filter aurora-back test src/@app/iam/` and `pnpm --filter aurora-back test src/@api/iam/`; verify green.

## 7. Frontend (test-first)

- [x] 7.1 RED: extend `authentication-aurora-adapter.service.spec.ts`: `forgotPassword(email)` posts `{ email }` to `${environment.api.rest}/iam/user/forgot-password`; `resetPassword(password, token)` posts `{ token, password }` to `/iam/user/reset-password`; both map to `true`. Verify it fails with `pnpm --filter aurora-front exec ng test --include src/@aurora/modules/authentication/shared/adapters/authentication-aurora-adapter.service.spec.ts`.
- [x] 7.2 GREEN: drop the `origin` parameter from `AuthenticationService.forgotPassword`, implement both methods in the Aurora adapter over `HttpClient`, align the disabled adapter, and remove the stale note in `data-access/authentication.graphql.ts`. Verify the spec passes.
- [x] 7.3 RED: specs for the forgot-password form (required/valid email, calls the port, same confirmation after success) and the reset-password form (token from the route param, min 8, mismatch disables submit and sends nothing, inline translated error from `error.translation`, navigates to `/auth/sign-in` on success); and a login-form assertion that "Forgot password?" links to `/auth/forgot-password`. Verify they fail with scoped `ng test --include`.
- [x] 7.4 GREEN: add `forgot-password/` and `reset-password/` (page + form, Signal Forms, Spartan, Transloco scopes `auth` and `iam`) under `frontend/src/app/domains/auth/`, register `forgot-password` and `reset-password/:token` in `routes.ts`, fix the login link, and add `auth.forgotPassword.*` / `auth.resetPassword.*` keys to `frontend/public/i18n/auth/{en,es}.json`. Verify the specs pass and `pnpm --filter aurora-front build` succeeds.

## 8. Documentation

- [x] 8.1 Rewrite the password-reset flow in `blueprint/iam/CONTEXT.md` (Main Flows #5, the `user` module row) to the implemented flow, present tense only. Verify by reading it against the spec.

## 9. Verification gates

- [x] 9.1 SPEC CONFORMITY — fresh context, read-only verifier (not the implementer): walk every requirement and scenario of `specs/iam-password-reset/spec.md`, classify each as implemented / partial / missing with file:line and the covering test; checked boxes are not evidence. Send any partial/missing item back to implementation before 9.2.
- [x] 9.2 `/security-review` over the change's diff in fresh context (new public endpoints, token handling, masked-property exemption, session revocation, rate limiting); fix confirmed findings before 9.3.
- [x] 9.3 `judgment-day` (Complex: two blind judges → orchestrator verifies every severe finding → fix → one scoped re-judge), judging test quality ("would this test fail if the logic broke?"). Verify the final verdict is clean.

## 10. After archive

- [x] 10.1 After `/opsx:archive`, run `/business-rules:promote` to crystallize the three new `iam/user` rules and the `extiende` actions on BR-IAM-USER-002 and BR-IAM-USER-003; then `pnpm br:generate && pnpm br:validate` passes.
