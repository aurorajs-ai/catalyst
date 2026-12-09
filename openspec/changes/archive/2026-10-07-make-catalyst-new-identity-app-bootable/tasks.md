## 1. Identity installer — authentication defaults (D1)

- [x] 1.1 Write failing tests in `packages/cli/test/generator/packages/back-installers-tools-identity.test.ts`: after the backend identity install, `auth.decorator.ts` applies `AuthenticationJwtGuard` + `AuthorizationPermissionsGuard` and imports no disabled guard; a second run leaves it byte-identical; a decorator with no `UseGuards` call or with unknown guards makes the install fail naming the file. Verify with `pnpm cli:test` that the new tests fail for the expected reason.
- [x] 1.2 Implement the `auth.decorator.ts` rewrite in `packages/cli/src/generator/packages/installers/identity.ts` (or a helper in `package-helpers.ts`) with the existing AST drivers; verify the 1.1 tests pass.
- [x] 1.3 Write failing tests: after the install, `AuthenticationModule` registers neither `AnonymousAccountLoaderAdapter` nor `NullAccessTokenStateReaderAdapter`, binds neither `ACCOUNT_LOADER` nor `ACCESS_TOKEN_STATE_READER`, has no unused import left and no new import; a second run is byte-identical. Verify they fail with `pnpm cli:test`.
- [x] 1.4 Implement the removal of the two local bindings, their class registrations and their imports; verify the 1.3 tests pass.

## 2. Identity installer — bridges and aggregators (D2, D3)

- [x] 2.1 Write failing tests in `package-helpers.bridges.test.ts` / `package-helpers.barrel.test.ts`: `wireBridgesModule` adds `accountCacheInvalidatorBridge`, `iamAccountSessionRevokerBridge`, `accessTokenStateReaderBridge` to `providers`, `ACCOUNT_CACHE_INVALIDATOR`, `IAM_ACCOUNT_SESSION_REVOKER`, `ACCESS_TOKEN_STATE_READER` to `exports` (imported as the golden reference does), and the barrel re-exports the six identity bridges; a second run duplicates nothing. Verify they fail with `pnpm cli:test`.
- [x] 2.2 Extend `wireBridgesModule` and the identity installer's `ensureBridgesProvidersExports` list; verify the 2.1 tests pass.
- [x] 2.3 Write failing tests: after the identity install, `aurora-drizzle-schema.ts` spreads the iam and o-auth schemas and relations, and `aurora-field-schemas.ts` holds one entry per iam and o-auth aggregate keyed by its repository's aggregate name; a second run duplicates nothing. Verify they fail with `pnpm cli:test`.
- [x] 2.4 Call `registerBcInDrizzleAggregation` and `registerModuleInFieldSchemaRegistry` for iam and o-auth from the identity installer, and add both files to the formatted-file list; verify the 2.3 tests pass.

## 3. Packager — bridge files and template content (D2, D4)

- [x] 3.1 Write failing `node --test` tests under `scripts/packager/`: the o-auth package tree contains `account-cache-invalidator.bridge.ts`, `iam-account-session-revoker.bridge.ts` and `access-token-state-reader.bridge.ts`; the application template contains no file under `src/database/migrations/` nor `src/database/procedures/`. Verify they fail with `pnpm test:packager`.
- [x] 3.2 Copy the three bridge files in `scripts/packager/backend/o-auth.mjs` and exclude `src/database/migrations/**` and `src/database/procedures/**` in `copyApplication()` (`scripts/packager/backend/application.mjs`); measure whether the backend boots without those directories and keep a placeholder only if it does not. Verify the 3.1 tests pass.

## 4. Data contracts at their source (D5)

- [x] 4.1 Add `.generatedByDefaultAsIdentity()` to `rowId` in the 16 `*.schema.ts` of iam, o-auth and tools listed in the proposal, matching the template output; verify that `rg` finds no `rowId` column without identity under `backend/src/@app/{iam,o-auth,tools}/*/infrastructure/drizzle/` and that `pnpm --filter aurora-back build` exits 0.
- [x] 4.2 Declare the unique index `tools_procedure_name_version_unique` on (name, version) in `blueprint/tools/procedure.aurora.yaml` (`index: unique`, `indexName`, `indexFields`) and align `tools-drizzle-procedure.schema.ts` with the template output; verify the schema contains `uniqueIndex('tools_procedure_name_version_unique')` on both columns.
- [x] 4.3 Run `pnpm db:generate` in the reference backend with explicit names, empty the SQL of each generated migration and keep its snapshot; verify `pnpm db:check` reports no drift and that the reference dev backend boots with the migrations applied. _(Executed without the boot, by instruction: the reference backend is not booted and `db:migrate` is not run against the shared dev database; `pnpm db:check` reports no drift.)_

## 5. Documentation and messages (D6)

- [x] 5.1 Give every `DATABASE_*` key in `packages/cli/src/templates/backend/env/.env` an explicit placeholder; verify a scratch `catalyst new` writes them to `backend/.env`.
- [x] 5.2 Make `catalyst new` print the next steps (database, `DATABASE_*`, a package install, `pnpm db:generate`, boot) and make the identity banner say `catalyst keys` from the project root, then `pnpm db:generate`; verify with a test on the command output or by reading the scratch run output.
- [x] 5.3 Refresh `backend/README.md` (remove the stale "NestJS 11" and `GET /api/auth/verify`, add the database steps); verify by reading the mirrored copy after 6.1.

## 6. Mirror and scoped gates

- [x] 6.1 Regenerate the template mirror with `node scripts/packager/publish.mjs`; verify `git status` shows the expected template changes and `pnpm test:packager` passes.
- [x] 6.2 Run `pnpm cli:test`, `pnpm test:packager`, Prettier and the barrels lint on the diff; verify all exit 0.

## 7. End-to-end acceptance on a scratch app

- [x] 7.1 With the built CLI, run `catalyst new` → `catalyst add identity` → `catalyst keys` from the project root → fill `DATABASE_*` for a new empty database → `pnpm db:generate` → boot on a free port; verify the migration applies, the iam and o-auth bootstrap seeders complete, the application listens, the seeded administrator gets a token through the authorization-code flow with PKCE, the token is accepted by an `@Auth` endpoint, and the same endpoint rejects a request without a token. Record the outputs as T-225 acceptance evidence, then drop the scratch database.

## 9. Scope extension after merging main (2026-10-06)

Main added two-factor sign-in and the forgot-password email (`a3c75a88d`). A scratch app booted with the merged branch fails until the items below land.

- [x] 9.1 Wire `oAuthSecondFactorBridge` (`OAUTH_SECOND_FACTOR`) in `wireBridgesModule` and ship `o-auth-second-factor.bridge.ts` in the o-auth package; verify with `pnpm cli:test` and `pnpm test:packager`.
- [x] 9.2 Ship `src/i18n/{en,es}/iam.json` and `src/assets/email/templates/{base-layout,forgot-password}.mjml` in the iam package: `IamSendPasswordResetEmailService` needs `MailerService`, and `MailerCLientModule` loads `src/i18n` and the MJML templates when `MAILER_ENABLED=true`. Verify with failing-first packager tests.
- [x] 9.3 Make the identity banner say that identity requires the mailer (`MAILER_ENABLED=true` plus the `MAILER_*` SMTP keys in `backend/.env`); verify with a test on the banner text.
- [x] 9.4 Re-run 7.1 on a fresh scratch app with the rebuilt CLI and record the evidence.

## 8. Verification gates (fresh context, not the implementer)

- [x] 8.1 SPEC CONFORMITY: a read-only verifier walks every requirement and scenario of `specs/package-installer-cli/spec.md` and `specs/scaffold-build-verification/spec.md` and classifies each as implemented, partial or missing with file:line and the covering test or 7.1 evidence; any partial or missing item returns to implementation.
- [x] 8.2 `/security-review` over the diff (`auth.decorator.ts` rewrite, `AuthenticationModule` edits, bridges, masked-property registry); fix confirmed findings.
- [x] 8.3 `judgment-day` with two blind judges plus `/code-review high` (the diff touches `packages/`); verify every severe finding against the code, fix, run one scoped re-judge.
