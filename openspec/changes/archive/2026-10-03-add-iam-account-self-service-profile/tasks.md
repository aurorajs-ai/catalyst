> TDD IS ACTIVE for this change (tier Complex). Every implementation task below is preceded by its
> failing-test task (red → green → refactor, `superpowers:test-driven-development`). Runners:
> backend `pnpm --filter aurora-back test src/@app/iam/` (scope it to the file under test), frontend
> `pnpm --filter aurora-front test --include=<path>/**/*.spec.ts --watch=false` (never `--`),
> contracts `pnpm test:contracts`. CLI-generated output is not TDD'd.
>
> **[interactive]** marks a task that must run in the interactive session with the owner (dependency
> install, writes to the shared database, e2e against it, owner answers).

## 1. Spike: cropperjs v2 under Angular 22

- [x] 1.1 **[interactive]** Add `cropperjs@2.2.0` to `frontend/package.json` and run `pnpm install`; verify `pnpm-lock.yaml` resolves 2.2.0 and `pnpm --filter aurora-front build` still succeeds.
- [x] 1.2 Spike a throw-away standalone component with `CUSTOM_ELEMENTS_SCHEMA` that renders `<cropper-canvas>`/`<cropper-image>`/`<cropper-selection>` with a 1:1 circular selection and exports `$toCanvas({ width: 256, height: 256 })` → `toBlob('image/webp')`; verify the production build compiles and, in the running app, the Blob decodes to a 256 × 256 WebP well under 64 KB. If either fails, STOP and escalate (design D14). Delete the spike afterwards.

## 2. Schema first: YAML, regeneration and reconciliation

- [x] 2.1 In `blueprint/iam/account.aurora.yaml` add `additionalApis` `iam/account/change-password-me` (mutation, post) and `iam/account/me-avatar` (query, get), and remove `iam/account/check-password-me`; verify the YAML validates against the Aurora schema.
- [x] 2.2 In `blueprint/iam/user.aurora.yaml` change `avatar` to `type: text` (nullable) with a description of the data-URI contract (design D6, D15); verify the YAML validates.
- [x] 2.3 Run `pnpm cli:build`, then `catalyst generate back module --name=iam/user --force` and `catalyst generate back module --name=iam/account --force`; verify the `change-password-me` and `me-avatar` scaffolds exist and the user Drizzle schema declares `text('avatar')`.
- [x] 2.4 Run `catalyst generate front module --name=iam/user --force` and `catalyst generate front module --name=iam/account --force`; verify the new documents appear in `account.graphql.ts`.
- [x] 2.5 Reconcile every `.origin` one file at a time (`catalyst origin diff <file>`, relevance first, never a directory accept) and revert `iam.seed.ts`, `iam.navigation.ts` and `iam-icons.providers.ts` unless a hunk belongs to this change; verify `catalyst origin list` is empty and `git status` shows only intended files.
- [x] 2.6 Delete the `check-password-me` scaffolds the regen leaves behind (handler, resolver, controller, barrel entries, GraphQL operation, `checkPasswordMeAccountQuery`) and their lock entries if the CLI keeps them; verify `rg -n "CheckPasswordMe|checkPasswordMe" backend/src frontend/src blueprint` returns nothing and a second `catalyst generate ... --force` does not bring them back.
- [x] 2.7 Remove `avatar` from the `IamUserFields` fragment (`apps/iam/user/data-access/user.graphql.ts`) and from the `user { }` block of `IamAccountFields` (`apps/iam/account/data-access/account.graphql.ts`) (design D9); verify `rg -n "avatar" frontend/src/app/domains/admin/apps/iam/*/data-access/*.graphql.ts` only matches the self-service documents.
- [x] 2.8 Regenerate the GraphQL types (`pnpm back:graphql:types` and `pnpm --filter aurora-front graphql:types`); verify both type checks pass.

## 3. Migration: `iam_user.avatar` varchar → text

- [x] 3.1 Run `pnpm db:generate --name iam-user-avatar-data-uri`, then add to the generated `ALTER COLUMN` the clause `USING CASE WHEN avatar ~ '^data:image/(png|jpeg|webp);base64,' THEN avatar ELSE NULL END` (design D15); verify `pnpm db:check` reports no drift and the folder holds the generated `snapshot.json` untouched.
- [x] 3.2 **[interactive]** Apply the migration to the shared dev database (`pnpm db:migrate`); verify with `pnpm db:query "SELECT count(*) FILTER (WHERE avatar IS NOT NULL AND avatar NOT LIKE 'data:image/%') AS bad FROM iam_user"` that `bad` is `0`.

## 4. Backend: principal and own-photo query

- [x] 4.1 Write failing specs in `iam-account-loader.adapter.spec.ts`: `mapToAuthenticatedAccount` carries `user.mobile` (`null` when absent) and no avatar even when the user has one; verify they fail.
- [x] 4.2 Add `mobile` to `AuthenticatedAccountUser` and map it in `mapToAuthenticatedAccount`, leaving the aurora-hub consumer query unchanged (design D8); verify the specs pass and `pnpm --filter aurora-back build` type-checks.
- [x] 4.3 Write failing specs for `IamMeAvatarAccountHandler`: it reads the user by the principal's `user.id` and returns its `avatar`, `null` without avatar or without user, and ignores any argument; verify they fail.
- [x] 4.4 Implement the handler, resolver `iamMeAvatarAccount: String` and REST GET controller with `@Auth()` and `@CurrentAccount()`; verify the specs pass.

## 5. Backend: avatar validation

- [x] 5.1 Write failing specs for `iamAssertValidAvatarDataUri` in `@app/iam/shared/functions/` with real PNG, JPEG and WebP fixtures (design D6, D16): valid types pass; SVG, GIF and unknown types → `iam.error.avatarInvalidType` with `params.mimetype`; PNG label on JPEG bytes → `iam.error.avatarContentMismatch`; 65 536 decoded bytes pass, 65 537 → `iam.error.avatarTooLarge` with `params.maxBytes`; a URL, bad characters and bad padding → `iam.error.avatarMalformed`; an oversized string is refused without decoding; every refusal is 400 with `statusCode`, `message`, `translation`, `params`; verify they fail.
- [x] 5.2 Implement the function and export it from the `@app/iam/shared` barrel; verify the specs pass.

## 6. Backend: `iamChangePasswordMeAccount`

- [x] 6.1 Write failing specs for `IamChangePasswordMeAccountHandler` wiring the REAL `IamUpdateUserByIdHandler` with mocked services (design D16): the verifier receives the stored username of the JWT account; a `null` result throws 400 with `statusCode`, `message` and `translation: 'iam.error.wrongCurrentPassword'` and calls neither update nor revoker; success hands the user update service a bcrypt hash that `bcrypt.compare(newPassword, hash)` accepts; the revoker is called with `[jwtAccountId]`; a `managedBy` account succeeds; verify they fail.
- [x] 6.2 Implement the handler (design D3, D4), the resolver/controller with `@Auth()` and `@CurrentAccount()`, the REST DTO and the GraphQL signature `iamChangePasswordMeAccount(currentPassword: String!, newPassword: String!): Boolean!`; verify the specs pass.

## 7. Backend: `iamUpdateMeAccount`

- [x] 7.1 Write failing specs for `IamUpdateMeAccountHandler`: the JWT account is the target; `id`, `roleIds`, `tenantIds`, `scopes`, `isActive` and `user.password` in the payload never reach the update services and trigger no revocation; email/username collisions throw 409 with `statusCode`, `translation` and `params`; keeping one's own email passes; an invalid `user.avatar` is a 400 from the avatar rule with nothing written; a valid data URI is written as received; `user.avatar: null` writes `null`; a `managedBy` account succeeds; the handler returns an account with its id; an over-length username is rejected by the schema; verify they fail.
- [x] 7.2 Implement the hand-written `IamUpdateMeAccountInput`/`IamUpdateMeUserInput` GraphQL inputs and REST DTO, the mutation `iamUpdateMeAccount(payload: IamUpdateMeAccountInput!): IamAccount!`, the handler (pick, avatar rule, uniqueness, `Obj.diffAtomic`, user block through `IamUpdateUserByIdHandler`, `@ApplySchema`, `@EmitEvent('iam.account.updated')`) and the resolver/controller with `@Auth()` (design D5); verify the specs pass.

## 8. Backend: light listings

- [x] 8.1 Write failing specs for the row-trimming helper and for `IamPaginateUsersHandler` (rows lose `avatar`) and `IamPaginateAccountsHandler` (rows lose `user.avatar`), other fields intact (design D9); verify they fail.
- [x] 8.2 Implement the helper in `@app/iam/shared/functions/` and apply it in both paginate handlers; verify the specs pass.

## 9. Backend: translations, acceptance and citations

- [x] 9.1 Add `error.wrongCurrentPassword`, `error.avatarMalformed`, `error.avatarInvalidType`, `error.avatarContentMismatch` and `error.avatarTooLarge` to `backend/src/i18n/en/iam.json` and `backend/src/i18n/es/iam.json`; verify both files parse and the specs reference exactly these keys.
- [x] 9.2 Write `backend/test/acceptance/iam/iam-account-self-service.e2e-spec.ts` covering: a REST body `id` is ignored; a principal without `iam.account.*` permissions succeeds; a wrong current password returns the 400 body and increments `failedLoginAttempts`; a successful change makes the calling access token fail with 401 `invalid_token` and the refresh token fail; a managed account updates its own profile while `iamUpdateAccountById` on itself is 409; an SVG data URI is refused; a valid WebP data URI is returned by `iamMeAvatarAccount`; `iamMeAccount` shows the new name right after `iamUpdateMeAccount`; a user page carries no `avatar`. Verify it compiles.
- [x] 9.3 **[interactive]** The user runs the acceptance spec against the shared database (`pnpm --filter aurora-back test:e2e test/acceptance/iam/iam-account-self-service.e2e-spec.ts`); verify it passes.
- [x] 9.4 (Optional) Add `@rule` JSDoc citations for BR-IAM-ACCOUNT-006 and BR-IAM-USER-003 in the new handlers; verify `pnpm br:validate:citations` reports no orphan.

## 10. Frontend: translations and the cross-side contract

- [x] 10.1 Write a failing contract test `scripts/contracts/iam-self-service-i18n.test.ts` asserting that every backend-sent self-service key (`iam.error.wrongCurrentPassword`, `iam.error.avatarMalformed`, `iam.error.avatarInvalidType`, `iam.error.avatarContentMismatch`, `iam.error.avatarTooLarge`, `iam.error.uniqueEmail`, `iam.error.uniqueUsername`) exists in `frontend/public/i18n/iam/{en,es}.json` and in `backend/src/i18n/{en,es}/iam.json`; verify `pnpm test:contracts` fails.
- [x] 10.2 Add the `error` subtree and the dialog texts (sections, fields, buttons, notices, photo messages) to `frontend/public/i18n/iam/{en,es}.json`, and the user-menu labels "Account"/"Log out" to `frontend/public/i18n/navigation/{en,es}.json`; verify `pnpm test:contracts` passes.

## 11. Frontend: `au-image-cropper`

- [x] 11.1 Write failing specs for `@aurora/components/image-cropper/`: confirming calls the export seam with the configured width, height, type and quality and emits the returned Blob through `cropped`; cancelling emits `cancelled` and no Blob; verify they fail.
- [x] 11.2 Implement `au-image-cropper` wrapping the cropperjs v2 elements with `CUSTOM_ELEMENTS_SCHEMA`, inputs `src`, `aspectRatio`, `shape`, `outputWidth`, `outputHeight`, `outputType`, `outputQuality` and labels, outputs `cropped` and `cancelled`, exported from the `@aurora` barrel (design D14); verify the specs pass.
- [x] 11.3 **[interactive]** Author `image-cropper.stories.ts` with `catalyst-component-story-composer` (Phase B answers from the owner) with `Default` and a `RectangleShape` variant; verify `pnpm --filter aurora-front exec tsc --noEmit -p tsconfig.app.json` passes.

## 12. Frontend: avatar helpers, session surface and user menu

- [x] 12.1 Write failing specs for `avatarInitials` and `avatarColorClass` in `@aurora/lib` (name+surname → "AL", no surname → one letter, blank input → blank; the same seed always maps to the same class; the palette only holds AA-contrast classes); verify they fail.
- [x] 12.2 Implement both helpers (design D12); verify the specs pass.
- [x] 12.3 Write failing specs for the `CurrentAccountService` members: the IAM adapter loads `iamMeAccount` and `iamMeAvatarAccount` in one document and exposes `accountId`, `avatarSrc` (the data URI, `null` when absent) and `initials`, and `openProfile()` opens the profile dialog; the anonymous adapter exposes `null`/blank values, issues no query and has a no-op `openProfile()`; verify they fail.
- [x] 12.4 Extend the port, both adapters and `meAccountQuery` (adding `id`, `user { id mobile langId }` and `iamMeAvatarAccount`) (design D8, D11); verify the specs pass.
- [x] 12.5 Write failing specs for `nav-user`/`app-sidebar`: the photo renders as the avatar image from `avatarSrc`; without photo the initials render on the colour class of the account id; "Account" calls `openProfile()`; "Account"/"Log out" are translated; no `/assets/avatar.png` remains; verify they fail.
- [x] 12.6 Implement the user-menu changes and update the sidebar `NavUser` type; verify the specs pass.

## 13. Frontend: the profile dialog

- [x] 13.1 Write failing specs for `account-profile.derive.ts`: the update payload holds only personal fields and never an id; the password rules match the admin form's set; the repeat must match; only PNG/JPEG/WebP pass the file allowlist; a WebP Blob becomes a `data:image/webp;base64,` string; verify they fail.
- [x] 13.2 Implement the derive helpers; verify the specs pass.
- [x] 13.3 Write failing specs for `account-profile.fetcher.ts`: `iamUpdateMeAccount` and `iamChangePasswordMeAccount` send the documented variables and no id; verify they fail.
- [x] 13.4 Implement the fetcher and edit the regenerated documents in `account.graphql.ts` to the real signatures (design D13); verify the specs pass and the frontend codegen validates every document.
- [x] 13.5 Write failing specs for the dialog: it opens on "Account" prefilled from the session; saving calls update-me and then `CurrentAccountService.load()`; removing the photo sends `user.avatar: null`; a cropped Blob is sent as a WebP data URI and the session reloaded; an unsupported file shows the message and sends nothing; a password success shows the notice, closes and navigates to `/sign-out`; a server error keeps the dialog open; verify they fail.
- [x] 13.6 Implement the dialog and its two section components with Signal Forms, `AuroraPasswordInput`, `HlmPasswordStrength`, the cropper and `provideTranslocoScope('iam')`, opened lazily by `CurrentAccountIamAdapter.openProfile()` (design D11, D13); verify the specs pass and the production build succeeds.
- [x] 13.7 **[interactive]** In the running app (`pnpm dev`), open the profile from the user menu, edit the data, crop and save a photo, remove it, change the password and land on the login; verify each step behaves as the `frontend-account-profile` spec describes, in English and Spanish, and that the account list's network response carries no photo.

## 14. Spec conformity (fresh context, read-only verifier)

- [x] 14.1 In FRESH context, NOT by the implementer, a read-only verifier (Read/Grep/Glob plus Bash for scoped tests, never editing code) walks every requirement and scenario of `specs/iam-account-self-service`, `specs/iam-me-account`, `specs/iam-managed-records`, `specs/iam-login-protection`, `specs/oauth-token-revocation`, `specs/frontend-current-user-display`, `specs/frontend-account-profile` and `specs/frontend-image-cropper`, and classifies each as implemented, partial or missing with file:line and covering-test evidence (checked boxes are not evidence); any partial or missing item goes back to implementation before task 15.

## 15. Security review (fresh context)

- [x] 15.1 In FRESH context, NOT by the implementer, run `/security-review` over the change's diff (untrusted image bytes: data-URI parsing, mimetype allowlist, magic-number check, size limit and SVG refusal; password change; self-service authorization; session revocation; `iam/` and `@Auth` wiring); fix every confirmed finding and re-run the affected specs before task 16.

## 16. Final verification (fresh context)

- [x] 16.1 In FRESH context, NOT by the implementer, run `judgment-day` (two blind judges, orchestrator-verified findings, fix, one scoped re-judge), judging test quality ("would this test fail if the logic broke?") as well as code; fix verified findings.
- [x] 16.2 Because the packager mirror under `packages/cli/src/templates/` changes, run `/code-review high` over the diff in fresh context; fix verified findings.
- [x] 16.3 Tick every acceptance criterion of T-229 with its evidence (#1 view/edit own data, #2 current password required with i18n error, #3 every token and session revoked including the current one and return to login, #4 JWT account only with payload id ignored, plus photo crop/validation/initials and managed-account profile) before opening the PR.

## 17. Close: archive, rules, mirror

- [x] 17.1 Run `/opsx:archive add-iam-account-self-service-profile`; verify the change moved under `openspec/changes/archive/` and the delta specs merged into `openspec/specs/`.
- [x] 17.2 Run `/business-rules:promote` to derogate BR-IAM-ACCOUNT-005 and scaffold the four new rules declared in the proposal, then fill their bodies with the owner; verify `pnpm br:generate && pnpm br:validate` exit 0.
- [x] 17.3 Regenerate the CLI mirror AFTER the rule promotion: `node scripts/packager/publish.mjs`, then `pnpm test:packager`; verify `git status --porcelain -- packages/cli/src/templates` shows only the expected template changes and the drift gate stays green before pushing.
