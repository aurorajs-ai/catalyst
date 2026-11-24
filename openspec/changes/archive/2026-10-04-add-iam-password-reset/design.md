## Context

See `proposal.md` (Why) and `specs/iam-password-reset/spec.md` for the required behaviour. The
facts below were measured in this worktree and constrain the approach.

- `blueprint/iam/user.aurora.yaml:124-130` declares `forgot-password` and `reset-password` as
  `additionalApis`. The generator produced stub handlers that return `true`
  (`backend/src/@app/iam/user/application/{forgot-password,reset-password}/`), `@Auth('iam.user.update')`
  controllers and resolvers typed with `IamUpdateUserByIdDto` / `IamUpdateUserByIdInput`, and two SDL
  mutations (`backend/src/@api/iam/user/graphql/iam-user.graphql:150,152`).
- `IamUser.rememberToken` is `type: secret`, `maxLength: 255`, masked on read (BR-IAM-USER-001) and
  guarded in the query DSL (BR-IAM-USER-002). There is no expiry column today.
- `failedLoginAttempts` and `lockedUntil` are `readOnly: true`; the write pipeline REJECTS a payload
  that carries them (`packages/core-back/src/modules/type-handlers/functions/sanitize-record.function.ts:143`),
  so `IamUpdateUserByIdHandler` cannot write the unlock. The login flow writes them through
  hand-maintained repository methods (`reserveLoginAttempt`, `resetFailedLogins` in
  `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts:52-92`).
- Session revocation is the port `IAM_ACCOUNT_SESSION_REVOKER` (`@bridges/iam/account-session`),
  called synchronously after a password write by
  `backend/src/@app/iam/user/application/update/iam-update-user-by-id.handler.ts:55-58`
  (BR-IAM-ACCOUNT-006).
- The self-service password change validates the new password as: non-empty in the handler
  (`backend/src/@app/iam/account/application/change-password-me/iam-change-password-me-account.handler.ts:45-50`),
  then `PasswordTypeHandler.validate` — a string of at least `rules.minLength ?? 8` characters — and
  `sanitize` — `bcrypt.hashSync` cost 10
  (`packages/core-back/src/modules/type-handlers/handlers/password.type-handler.ts:7-26`), reached
  through the schema decorator of `IamUpdateUserByIdHandler`. `IamUserFieldSchema` declares no
  `rules` for `password`, so the effective minimum is 8. `maxLength: 255` is NOT checked by that
  handler.
- The mailer (`MailerService`, `I18nService`) is global when `MAILER_ENABLED=true`
  (`backend/src/@aurora/core.module.ts:46`); `BusinessPartnerPortalNoticeNotificationService` is a
  provider of the always-mounted `BusinessPartnerPortalModule`
  (`backend/src/@api/business-partner-portal/business-partner-portal.module.ts:122`), so every boot
  already requires the mailer.
- `ThrottlerModule` is `@Global()` (`backend/node_modules/@nestjs/throttler/dist/throttler.module.js:61`)
  and `forRoot` is registered by `OAuthModule` (`backend/src/@api/o-auth/o-auth.module.ts:52`) and by
  the always-mounted `HealthModule` (`backend/src/@aurora/modules/health/health.module.ts:16`).

## Goals / Non-Goals

**Goals:**

- Every acceptance criterion of T-230 maps to a requirement in the spec and to a test written first.
- Token consumption and the unlock are race-free by construction (one conditional statement), not by
  a read-then-write.
- No new runtime capability, port, module or convention: the change fills the aggregate's existing
  `additionalApis` and repository.

**Non-Goals:**

- Invalidating a pending reset link when the password changes by another path (self-service or
  administrator). One live link per user plus the expiry is the declared scope.
- The "remember me" use of `rememberToken` mentioned in its old description: it does not exist and
  is not built.
- Changing the generator so a REST-only `additionalApi` emits no SDL (see D9).

## Decisions

### D1 — Token: 256 random bits, stored as a SHA-256 hex digest

The token is `randomBytes(32).toString('base64url')` (43 URL-safe characters). The stored value is
`sha256(token)` in lowercase hex (64 characters, fits `maxLength: 255`). A fast unsalted digest is
enough: the input has 256 bits of entropy, so there is nothing to brute-force, and the digest allows
an exact lookup. Bcrypt was rejected — it cannot be looked up, which would force a scan.

The digest function is a two-line iam-local helper in `backend/src/@app/iam/shared/functions/`
exported through that barrel. Reusing `oAuthHashRefreshToken`
(`backend/src/@app/o-auth/shared/functions/o-auth-hash-refresh-token.function.ts`) was rejected: it
is an `o-auth` internal, and importing it from `iam` would be a cross-BC dependency outside
`@bridges` (HR-BRIDGES-002) to save two lines.

### D2 — Expiry: new column `rememberTokenExpiresAt`, database clock

`blueprint/iam/user.aurora.yaml` gains `rememberTokenExpiresAt` (`dateTime`, `nullable: true`,
`readOnly: true`, placed after `rememberToken`). `readOnly` mirrors `lockedUntil`: only the backend
writes it, through the repository, and the spec forbids client writes. Both the write
(`now() + make_interval(mins => ttl)`) and the check (`> now()`) use the database clock, as
`reserveLoginAttempt` already does, so application and database clock skew cannot open or shorten
the window. TTL comes from `IAM_PASSWORD_RESET_TOKEN_TTL_MINUTES` (default 60) via `ConfigService`;
the email shows `validHours = ttlMinutes / 60`.

The description of `rememberToken` in the YAML is rewritten to the implemented meaning (digest of the
password-reset token, one live link, cleared on use); the "remember me" text goes.

### D3 — Measurement 2: the masked-property guard, and a nominated exemption for the lookup

**Measured.** The guard does not run in the field-schema decorators. It runs in the repository: every
`composeStatement*Hook` of the drizzle repositories calls
`assertQueryAvoidsMaskedProperties(queryStatement, exemption)`
(`packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.ts:111-130`,
call sites in `drizzle.repository.ts`), and `executeAggregate` re-runs it on the final statement
(`drizzle-base.repository.ts:543-560`). It walks only DSL `QueryStatement`s. A hand-written drizzle
predicate (`eq(iamUserTable.rememberToken, …)`) never reaches it. The only way to pass is
`unsafeAllowMaskedPropertyQuery({ aggregate, properties, reason })`
(`packages/core-back/src/modules/type-handlers/masked-properties/masked-property-exemption.ts:46`),
whose call sites are pinned by a reviewed allowlist in
`scripts/contracts/masked-property-guard.test.ts:45` (empty today: `backend/src` has no call site).

**Decision.** The consumption filters by `rememberToken`, so it is exactly the case BR-IAM-USER-002
case 8 forbids without an exemption. The repository method composes its predicate as a DSL statement
(`where: { rememberToken: { eq: digest } }`), runs it through `assertQueryAvoidsMaskedProperties`
with an exemption it receives as a parameter, translates it with the repository's own criteria
(`translateStatement` + `compileWhereSql`), and ANDs the database-clock expiry predicate. The
exemption is built once, as a literal call in the reset handler, naming `IamUser` and
`['rememberToken']` with the reason; the reset handler file is added to
`REVIEWED_EXEMPTION_ALLOWLIST`.

**Alternative rejected — raw drizzle predicate (as `consumeCode` does).** It works mechanically but
bypasses the guard in silence: the trusted call site would be missing from the one-grep audit the
exemption mechanism exists to provide, and it contradicts BR-IAM-USER-002 ("being server-side code is
not authorization by itself"). **Alternative rejected — a non-secret `tokenHash` column** (the
`OAuthRefreshToken` shape): binding decision (A) keeps the digest in `rememberToken`.

Rule trade-off: this is an extension of BR-IAM-USER-002, not a derogation — the rule already admits a
nominated exemption and no case of its table changes. The new sibling rule on the reset link records
the exemption (proposal, `Business rules affected`).

### D4 — Two hand-maintained repository methods, one statement each

Both live in `IamDrizzleUserRepository`, beside `reserveLoginAttempt` / `resetFailedLogins`, marked
"Manually maintained" like them (the file is generated; edits survive regeneration through the
`.origin` merge, HR-CODEGEN-001).

- `storePasswordResetToken(email, digest, ttlMinutes)` — one `UPDATE iam_user SET remember_token,
  remember_token_expires_at = now() + ttl` whose WHERE is the DSL predicate
  `{ account: { email: { eq }, isActive: { eq: true } } }` (a relation filter, compiled to `EXISTS`;
  no masked property, so no exemption), `RETURNING` the user's `id`, `accountId` and
  `langId`. It returns the row or `null`. The lookup and the write are the same statement, which is
  what D6 relies on.
- `consumePasswordResetToken(digest, passwordHash, exemption)` — one `UPDATE iam_user SET
  password = $hash, remember_token = NULL, remember_token_expires_at = NULL,
  failed_login_attempts = 0, locked_until = NULL WHERE <rememberToken = digest via the guard> AND
  remember_token_expires_at > now() RETURNING id, account_id`. Zero rows means unknown, used,
  expired or superseded: the handler cannot tell which, and the spec requires that it does not.
  Postgres row locking makes a second concurrent statement re-check the WHERE after the first commits
  and match nothing — single use without a transaction.

The unlock in the same write is binding decision (C). It is also why `IamUpdateUserByIdHandler` is
not reused for the write: the pipeline rejects `readOnly` keys (Context). The reset reuses the two
pieces of that handler that matter — the password type handler (D5) and the revocation port (D7) —
and HR-PERSISTENCE-001 is not engaged, because no delta is computed.

### D5 — Password validation and hashing through `@Sanitize`

The reset handler is decorated with `@Sanitize({ schema: IamUserFieldSchema, operation: 'update' })`
on a payload `{ token, password }`. The pipeline iterates schema fields only, so `token` passes
untouched and `password` gets the same `PasswordTypeHandler` validation and bcrypt hashing as the
self-service change (Context). It runs before `main()`, so a short password is refused (`400`) before
the token is consumed. `main()` first refuses a missing or empty `token`/`password` with `400`, as
`change-password-me` does — a missing `password` key is skipped by the pipeline and would otherwise
reach the write. `@ApplySchema` was rejected: it also applies `@Format` to the `boolean` result, which
has nothing to format.

### D6 — Equal response and equal synchronous work

`IamForgotPasswordUserHandler.main({ email })`: refuse a missing/empty email (`400`); generate a
token; compute its digest; call `storePasswordResetToken` once; if a row came back, start the email
WITHOUT awaiting it (`void this.sendEmail(...)`, the promise's rejection caught and logged); return
`true`. Every path does one random generation, one SHA-256 and one `UPDATE` round trip; only the
matched row count differs, which is not observable. The existing equal-time precedent
(`DUMMY_HASH`, BR-IAM-USER-004) pays a dummy bcrypt; here nothing expensive is conditional, so no
dummy work is needed.

The email is built by a dedicated application service beside the handler
(`application/forgot-password/`), modelled on
`backend/src/@app/business-partner-portal/shared/services/business-partner-portal-notice-notification.service.ts:61-89`:
it reads the account's `username` (same BC, `IamFindAccountByIdService`), resolves the language from
the user's `langId` with `CoreGetLangsService` / `CoreGetFallbackLangService` (`iso6392`, which
matches the `en`/`es` i18n folders), and calls `MailerService.sendMail` with
`template: 'forgot-password.mjml'` (explicit extension), subject `iam.PasswordRecovery`, and context
`{ lang, resetLink, username, email, validHours }`. A failure is logged with the user id only; the
token and the link never reach a log. The mailer is a hard dependency with no fallback (Context).

### D7 — Revocation after the write

After `consumePasswordResetToken` returns a row, the handler awaits
`IAM_ACCOUNT_SESSION_REVOKER.revokeAllForAccounts([accountId])` — the port token imported from the
`@bridges/iam/account-session` barrel, never the adapter (HR-BARRELS-002, HR-BRIDGES-002). A failure
propagates, with the password already stored (BR-IAM-ACCOUNT-006).

### D8 — Measurement 1: `@Auditing` is dropped from both controllers

**Measured.** `@Auditing()` copies `request.body` into `AuditingMeta.body`
(`packages/core-back/src/domain/decorators/auditing.decorator.ts:31`). The generated controllers pass
it on as `handlerMeta.repositoryOptions.auditing`
(`backend/src/@api/iam/user/controllers/iam-reset-password-user.controller.ts:29-33`). The
generic repository writes hand it to `AuditingRunner.create(...)`
(`drizzle.repository.ts:569,591,808`, and the same in the other write methods). The runner bound today is
`AuditingRunnerDisabledImplementationService`, a no-op
(`backend/src/@aurora/shared.module.ts:33-36`;
`packages/core-back/src/domain/persistence/auditing-runner-disabled-implementation.service.ts:7-18`),
so nothing is persisted today. `@EmitEvent` emits the handler's result or input, never the auditing
meta (`packages/core-back/src/domain/decorators/emit-event.decorator.ts:39-42`).

**Decision.** Neither controller declares `@Auditing()`, `@Timezone()` or `@Body('constraint')`, and
neither handler takes a `HandlerMeta`. This is not a guard against the swappable runner: both
endpoints have no authenticated account to attribute, and their writes are the two repository
methods of D4, which take no auditing options. Without the parameter there is no path by which the
token or the password could reach audit data.

### D9 — Transport: public REST, dedicated DTOs, GraphQL removed

- Controllers lose `@Auth`, gain `@UseGuards(ThrottlerGuard)` +
  `@Throttle({ default: { limit, ttl } })` read from `THROTTLE_IAM_PASSWORD_RESET_LIMIT` /
  `THROTTLE_IAM_PASSWORD_RESET_TTL_MS` (defaults 5 / 60 000) at module load, exactly as
  `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in.controller.ts:8-9,33-34`. No
  `ThrottlerModule` import is added to `IamModule`: the module is global and already registered
  (Context). Each controller forwards only its declared keys, as
  `iam-change-password-me-account.controller.ts:35-40` does, and answers `200` (`@HttpCode`).
- New DTOs `IamForgotPasswordUserDto { email }` and `IamResetPasswordUserDto { token, password }` in
  `backend/src/@api/iam/user/dto/`, exported from the module barrels, replacing
  `IamUpdateUserByIdDto` (precedent `iam-change-password-me-account.dto.ts`). Handler payload types
  are plain interfaces next to each handler (precedent `IamChangePasswordMePayload`).
- The two resolver files are deleted and listed in `excludedFiles` of `blueprint/iam/user.aurora.yaml`
  (`src/@api/iam/user/resolvers/iam-{forgot,reset}-password-user.resolver.ts`); the barrel template
  honours `excludedFiles`, so regeneration stops emitting and exporting them.
- **Measured limit of `excludedFiles`.** The SDL template iterates `additionalApis` without consulting
  `excludedFiles`
  (`packages/cli/src/templates/codegen/backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta:279,351-354,419-422`),
  and the frontend module's `data-access/user.graphql.ts` carries both mutation documents
  (`frontend/src/app/domains/admin/apps/iam/user/data-access/user.graphql.ts:160-181`), validated by
  `graphql-codegen` against the backend SDL (`frontend/codegen.ts`). Both files are edited by hand to
  drop the two mutations; `backend/src/@api/graphql.ts` and `frontend/src/app/aurora.types.ts` are
  regenerated from the edited SDL (`pnpm back:graphql:types`, `pnpm front:graphql:types`). Each later
  `--force` regeneration of `iam/user` proposes the mutations again in those two `.origin` files; the
  hunk is rejected — the same parked drift `iam-account.graphql` already carries for
  `iamChangePasswordMeAccount`. A generator option for REST-only `additionalApis` would remove it,
  but it changes the generation contract (architectural, needs its own decision); it is recorded as a
  deferred follow-up, not built.

### D10 — Frontend

- Routes `forgot-password` and `reset-password/:token` beside `sign-in` in
  `frontend/src/app/domains/auth/routes.ts`, lazy components in
  `frontend/src/app/domains/auth/{forgot-password,reset-password}/`, each a page wrapper plus a form,
  copying the shape of `sign-in/sign-in.component.ts` + `sign-in/login-form.ts` (Signal Forms
  `form()`, Spartan `hlm-field`, Transloco scope `auth`; the reset form also provides scope `iam` for
  the backend error key). The reset form adds a confirmation field with a client-side equality
  validator; it is never sent.
- `login-form.ts`: the placeholder `routerLink="."` becomes `routerLink="/auth/forgot-password"`.
- `AuthenticationService.forgotPassword(email)` drops the `origin` parameter (the link is built
  server-side); `resetPassword(password, token)` keeps its signature. The Aurora adapter posts to
  `${environment.api.rest}/iam/user/forgot-password` and `/iam/user/reset-password` with
  `HttpClient` and maps the body to `boolean`; the disabled adapter keeps returning `of(true)`.
  Consumers keep injecting the port (HR-PORTS-001); the adapter imports nothing from the app's
  `iam/user` data-access.
- The reset form reads `error.translation` from the `HttpErrorResponse` body and shows it inline
  (as the login form does for `invalid_grant`); on success it navigates to `/auth/sign-in` with the
  router. REST errors do not pass through the Apollo error link, so no global toast is involved.
- The stale note in `frontend/src/@aurora/modules/authentication/data-access/authentication.graphql.ts:16-22`
  is removed.
- Keys: `auth.forgotPassword.*` and `auth.resetPassword.*` in `frontend/public/i18n/auth/{en,es}.json`;
  `error.invalidPasswordResetToken` in `frontend/public/i18n/iam/{en,es}.json` and in
  `backend/src/i18n/{en,es}/iam.json`, added to the key list of
  `scripts/contracts/iam-self-service-i18n.test.ts` so both sides are cross-checked.

### D11 — Test strategy (TDD, test-first)

- Backend unit (Vitest), runner `pnpm --filter aurora-back test src/@app/iam/` scoped to the file under
  test:
  - forgot handler: both paths call the token generator, the digest and `storePasswordResetToken`
    exactly once and resolve `true`; with a never-settling mail promise the handler still resolves;
    a rejected send is logged without the token; empty email → `400`.
  - reset handler: short password → `400` and the repository is never called; missing token →
    `400`; zero rows → `400` with `translation: 'iam.error.invalidPasswordResetToken'` and no
    revocation; one row → revocation called with that `accountId` and the value written is a bcrypt
    hash that matches the plaintext; revocation failure propagates.
  - repository: the two methods against the real criteria with a mocked connection, asserting the
    guard rejects the consume predicate without the exemption and accepts it with it.
  - email service: link = `OAUTH_SIGN_IN_FRONTEND_URL + /auth/reset-password/ + token`, template and
    `validHours`, language fallback.
  - digest function: known vector.
- Backend e2e (`backend/test/acceptance/iam/password-reset.e2e-spec.ts`, `pnpm --filter aurora-back
  test:e2e`), mailer overridden: request → stored digest ≠ token; superseded; expired (expiry set in the
  past by SQL); single use; concurrent use; unlock; revocation of access/refresh/hub session; `429` on
  the sixth request; no GraphQL field. It runs against the shared database, so the user launches it.
- Tooling contracts: `pnpm test:contracts` (exemption allowlist, i18n keys).
- Frontend (Vitest via `ng test`), scoped with
  `pnpm --filter aurora-front exec ng test --include <spec path>`: adapter posts the right URL/body;
  forgot form shows the same confirmation on success; reset form disables submit on mismatch, shows
  the translated error, navigates on success; login link target.

## Risks / Trade-offs

- [The `.origin` for `iam-user.graphql` and `user.graphql.ts` recurs on every `--force` regen of
  `iam/user`] → reject the two mutation hunks each time; the deferred generator follow-up removes it.
- [A deactivated-after-request account can still use its live link] → the reset only sets a password;
  the inactive account still cannot sign in, and every session is revoked anyway.
- [`ThrottlerModule.forRoot` is owned by other modules] → if both `OAuthModule` and `HealthModule` were
  ever removed, `ThrottlerGuard` would fail to resolve at boot — a loud failure, not a silent one.
- [Mail delivery failures are invisible to the user] → required by the non-enumeration rule; they are
  logged for operators.
- [`@Sanitize` hashes with `bcrypt.hashSync`, blocking the event loop ~tens of ms] → the same cost the
  existing password update pays; the endpoint is throttled.

## Migration Plan

1. YAML edit → `catalyst generate back module --name=iam/user --force` (and `front`) → reconcile
   `.origin` per hunk → `pnpm db:generate --name add-iam-user-remember-token-expires-at`. The migration
   only adds a nullable column; it applies at boot (`DATABASE_MIGRATE_ON_BOOT`) or with `pnpm db:migrate`.
2. Deploy needs no data step: existing `rememberToken` values are `NULL` in practice (no flow ever
   wrote them) and any non-digest value can never match a digest.
3. Rollback: revert the commit; the extra nullable column is harmless to the previous code and can be
   dropped with a later migration if desired.
