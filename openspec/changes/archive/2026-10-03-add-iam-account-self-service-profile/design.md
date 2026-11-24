## Context

See proposal.md (Why) for the motivation. The measured starting point:

- `blueprint/iam/account.aurora.yaml:272-290` declares `me`, `update-me`, `check-password-me`,
  `check-unique-username`, `check-unique-email` and `paginate-with-tenant-constraint` as
  `additionalApis`. `update-me` and `check-password-me` are untouched scaffolds:
  `IamUpdateMeAccountHandler` returns `true`, the check handler returns `[]`, and both resolvers carry
  `@Auth('iam.account.update' | 'iam.account.get')`. `iamMeAccount` is real and returns the principal
  from the request context without a database read (archived change `add-iam-me-account`, D1).
- Password hashing lives in `PasswordTypeHandler` and runs only through `@ApplySchema`/`@Sanitize`:
  `IamUpdateUserByIdHandler` applies it (`iam-update-user-by-id.handler.ts:28`) and already calls the
  session revoker when the payload carries a password (`:58-60`). Calling `IamUpdateUserByIdService`
  directly would store the new password in plain text.
- The login verifier `IamFindUserByUsernamePasswordService` takes `(username, password)`, reserves an
  attempt atomically before one asynchronous bcrypt comparison, and returns `null` for every failure
  (BR-IAM-USER-003/004).
- The managed-record guard is `iamAssertManagedRecordWritable`, invoked by
  `IamUpdateAccountByIdHandler` (`iam-update-account-by-id.handler.ts:88`) before every other check.
- The principal (`AuthenticatedAccount`, `@aurora/modules/authentication/domain/ports/account-loader.port.ts`)
  carries `user { id, name, surname, langId, meta }`, is built by `mapToAuthenticatedAccount`
  (`@bridges/iam/account/adapters/iam-account-loader.adapter.ts`) on every cache miss and cached per
  account; the cache is evicted by `IamAccountUpdatedCacheInvalidatorSubscriber` on
  `iam.account.updated`, and `@EmitEvent` emits the handler's RETURN value as the event payload.
- The existing uniqueness errors of the admin update send `placeholders` and no `statusCode`
  (`iam-update-account-by-id.handler.ts:96-137`), so the Apollo driver drops them before the frontend
  can translate them (open change `systematize-translated-errors`, design steps 3-4). The frontend IAM
  catalog has no `error` subtree at all.
- Payload weight, measured: each aggregate has ONE generated fragment (`IamUserFields`,
  `user.graphql.ts:31-52`; `IamAccountFields`, `account.graphql.ts:42-94`, whose `user { }` block
  selects `avatar`), shared by get, find, find-by-id, create, update and delete. **No fragment feeds
  pagination**: `iamPaginateUsers`/`iamPaginateAccounts` return `rows` as a JSON scalar built server
  side, holding full rows of every relation the list asks for (the account list loads `user` through
  `getRelationsNode`, `account-list.component.ts:180`). The Query DSL has no projection
  (`catalyst-query-dsl`: "no `attributes`"), and the generator drops a field from the fragment only by
  type (`isMaskedReadProperty`: `secret`/`password`/`encrypted`, `property-predicates.ts:69`); no YAML
  flag excludes a field from it.
- Frontend: the shell (`layout/sidebar/nav-user.ts`, `aurora.provider.ts`) and `@aurora` ship in the
  CLI **application** template, while `apps/iam` ships as a separate package; `catalyst add iam` only
  swaps the `CurrentAccountService` adapter (`packages/cli/src/generator/packages/front-package-helpers.ts`).
  The account admin form uses Signal Forms, and `aurora-password-input` requires a Signal Forms
  `FieldTree` (`password-input.component.ts:120`). Apollo's default `fetchPolicy` is `no-cache`
  (`apollo.factory.ts:244-250`).

## Goals / Non-Goals

**Goals:**

- Every self-service write is bound to the token's account by construction (no id in any input) and
  reaches persistence only through the existing schema-applying paths.
- The password write reuses the one path that hashes and revokes; the verification reuses the one
  verifier that counts attempts.
- The photo has exactly one write point (`iamUpdateMeAccount`) and one read point per side
  (`iamMeAvatarAccount`; the avatar `src`), and never rides in the principal or in listings.
- The shell opens an IAM-owned dialog without a static dependency on IAM.

**Non-Goals:**

- Email verification on email change, or re-login after a username change.
- Server-side password-strength rules (the admin path has none either; the rules stay a client
  concern in both forms).
- Switching the active UI language when the user saves a different `langId`.
- Validating `avatar` on the admin write paths (`iamCreateAccount`, `iamUpdateAccountById`,
  `iamUpdateUserById`); the photo is only rendered through `<img src>`, where an image cannot run
  script.
- Self-service under `OAUTH_STRATEGY=aurora-hub`: the satellite's IAM tables do not own the account,
  the hub consumer query is not extended, and the profile fields arrive empty there.
- Any special treatment of impersonated sessions.
- Syncing a business-partner-portal contact with its account (follow-up T-238).
- Touching the admin account form (owned by open change `extend-iam-account-form-with-user-and-tooltips`).

## Decisions

### D1 — A password change revokes every session, the current one included (owner decision)

After the new hash is written, the account's tokens and sessions are revoked through
`IAM_ACCOUNT_SESSION_REVOKER.revokeAllForAccounts([accountId])`, unchanged. The SPA shows a notice and
runs the sign-out flow. BR-IAM-ACCOUNT-006 already covers this write as written.

- Rejected: keep the current session. It needs the token's `jti` on the principal, an "except" variant
  of the port and an amendment of BR-IAM-ACCOUNT-006, and no incident asks for it.

### D2 — `change-password-me` replaces `check-password-me` (owner decision)

New `additionalApi` `iam/account/change-password-me`, mutation
`iamChangePasswordMeAccount(currentPassword: String!, newPassword: String!): Boolean!` plus REST
`POST`; `check-password-me` is removed from the YAML and its scaffolds deleted. The legacy flow
verified the current password only in a client-side async validator, so a direct API call could change
the password without it. Verification and write now happen in one server operation.

- Rejected: keep `check-password-me` as a UX pre-check. It is a free password oracle that bypasses the
  counter unless it also counts, and then it duplicates the mutation.

### D3 — The login verifier checks the current password and its failures count (owner decision)

`IamChangePasswordMeAccountHandler` reads the token's account (with its user) by id, calls
`IamFindUserByUsernamePasswordService.main(account.username, currentPassword)` and treats `null` as a
refusal. The refusal is a `BadRequestException` whose body is hand-built to the
`systematize-translated-errors` contract (its factory does not exist yet): `statusCode: 400`,
`message` (English, developer-facing), `translation: 'iam.error.wrongCurrentPassword'`, and `params`
when a key needs one — never `placeholders`. The same body is returned for a wrong password and a
locked account, because the verifier already collapses both into `null`.

- 400, not 401: the token is valid; a 401 reads as "not authenticated" and is the status the SPA's
  session machinery reacts to. 400 matches the sign-in's wrong-password status.
- Rejected: a side-effect-free comparison. A stolen session could then brute-force the password
  without ever tripping the lock.

### D4 — The password is written through `IamUpdateUserByIdHandler`

After a successful verification the handler calls
`IamUpdateUserByIdHandler.main({ id: user.id, password: newPassword })`. That handler applies
`@ApplySchema(IamUserFieldSchema)` (bcrypt via `PasswordTypeHandler`), writes the delta with
`Obj.diffAtomic` (HR-PERSISTENCE-001), emits `iam.user.updated`, and revokes the account's sessions
because the payload carries a password (D1). Nothing is re-implemented.

- Rejected: `IamUpdateUserByIdService` directly — it stores plain text (measured gap).
- Rejected: hashing with bcrypt inside the new handler — a second hashing path that can drift from
  `PasswordTypeHandler` (cost, algorithm).

### D5 — `update-me` takes a narrow input and writes through the existing services (owner decision)

The scaffold input `IamUpdateAccountByIdInput` is replaced by hand-written types: GraphQL
`IamUpdateMeAccountInput { email, username, user: IamUpdateMeUserInput }` and
`IamUpdateMeUserInput { name, surname, mobile, langId, avatar: GraphQLString }`, with matching REST
DTOs. The mutation becomes `iamUpdateMeAccount(payload: IamUpdateMeAccountInput!): IamAccount!` (no
`constraint`). Resolvers, controllers and handlers of the three operations use `@Auth()` with no
permission and `@CurrentAccount()`; the update handler signature is
`main(payload, currentAccount, handlerMeta)`.

The handler:

1. Builds the write by **picking** the accepted keys from the payload, so anything else a REST body
   carries never reaches persistence.
2. Validates a non-null `user.avatar` with the avatar rule (D6) before anything is written.
3. Checks email/username uniqueness against other accounts (excluding itself) and throws `409` with
   `statusCode`, `message`, `translation: 'iam.error.uniqueEmail' | 'iam.error.uniqueUsername'` and
   `params: { email } | { username }`. The admin handler's `placeholders` bodies are not reused; the
   `systematize-translated-errors` change will converge both on the factory.
4. Writes the account delta with `IamUpdateAccountByIdService` and `Obj.diffAtomic`
   (HR-PERSISTENCE-001), and the user block, when the account has a user, through
   `IamUpdateUserByIdHandler` (schema applied; no password ever passed, so no revocation).
5. Returns the re-read account; `@EmitEvent('iam.account.updated')` makes the existing subscriber evict
   the cached principal (D8). `@ApplySchema({ schema: IamAccountFieldSchema, operation: 'update' })`
   validates `email`/`username` lengths before `main()` and formats the result.

- Rejected: delegate to `IamUpdateAccountByIdHandler`. It enforces the `managedBy` guard (contradicts
  D7), the role/tenant escalation checks and the admin semantics; reusing it would need bypass flags.

### D6 — The photo is a validated data URI in a `text` column (owner decision; replaces the storage design)

`IamUser.avatar` becomes `text` holding `data:<mimetype>;base64,<payload>`. It travels as a string in
`iamUpdateMeAccount` (`null` removes it); there is no upload endpoint, no storage-account dependency,
no `@bridges/storage-account` import and no CLI distribution work. Validation lives in one pure
function `iamAssertValidAvatarDataUri` in `@app/iam/shared/functions/` (with its spec), called by the
update-me handler, in this order:

1. Shape: the string matches `^data:([a-z0-9.+-]+/[a-z0-9.+-]+);base64,(.+)$`, and its length does not
   exceed the base64 length of the size limit plus the prefix (checked before decoding, so a huge
   string is never decoded) → otherwise `iam.error.avatarMalformed` (or `avatarTooLarge` when only
   the length is excessive).
2. Allowlist: `image/png`, `image/jpeg`, `image/webp` → otherwise `iam.error.avatarInvalidType` with
   `params: { mimetype }`. `image/svg+xml` is refused on purpose: SVG can carry script.
3. Strict base64: the payload uses only the base64 alphabet with correct padding and round-trips →
   otherwise `iam.error.avatarMalformed`.
4. Size: decoded length ≤ 65 536 bytes → otherwise `iam.error.avatarTooLarge` with
   `params: { maxBytes: 65536 }`.
5. Magic number of the decoded bytes matches the declared type (PNG `89 50 4E 47 0D 0A 1A 0A`; JPEG
   `FF D8 FF`; WebP `RIFF` at 0 and `WEBP` at 8) → otherwise `iam.error.avatarContentMismatch`.

Every refusal is a `BadRequestException` with `statusCode: 400`, `message`, `translation`, `params`.
An accepted value is stored as received. 64 KB decoded is ample for the 256 × 256 WebP the dialog
produces (typically 10-30 KB).

- Rejected: storage-account file + `jsonb` descriptor (former D6) — makes the distributed IAM package
  depend on a bounded context the CLI does not distribute (former D15), for a ≤ 64 KB image.
- Rejected: `bytea` — needs encoding on every read for `<img src>` and gains nothing at this size.
- Rejected: trusting the declared mimetype — a PNG label on other bytes would pass; the magic check
  ties the label to the content.

### D7 — The account owner is not blocked by `managedBy` (owner decision; BR-IAM-ACCOUNT-005 succession)

The self-service handlers never call `iamAssertManagedRecordWritable`. The admin CRUD keeps it. In the
catalog this is a semantic change of BR-IAM-ACCOUNT-005's case table, so the proposal declares
`deroga BR-IAM-ACCOUNT-005` plus a successor rule with the owner case, instead of editing the rule in
place (catalog convention: modify = derogate + create). A portal contact may now diverge from its
account data; T-238 owns that.

- Rejected: `extiende` with a sibling exception rule. Two active rules would describe one guard, and a
  reader of 005 alone would miss the exception.

### D8 — The principal stays lean; the photo has its own query

`AuthenticatedAccountUser` gains only `mobile: string | null` (an IAM-free string, so HR-PORTS-001
holds), copied by `mapToAuthenticatedAccount`. The photo is NOT loaded into the principal: the loader
runs on every cache miss and the cache would hold up to ~87 KB of base64 per account.

The photo is read by a new `additionalApi` `iam/account/me-avatar` (query, GET):
`iamMeAvatarAccount: String`. Its handler reads the user of the token's account by the principal's
`user.id` with `IamFindUserByIdService` and returns `avatar` (or `null`). The SPA requests it in the
same GraphQL document as `iamMeAccount`, so the session load stays one HTTP request.

Eviction reuses `iam.account.updated`: `update-me` returns the account and carries
`@EmitEvent('iam.account.updated')`, so `IamAccountUpdatedCacheInvalidatorSubscriber` evicts that id.
`change-password-me` needs no eviction: its tokens are revoked and fail the per-request liveness check.
The aurora-hub consumer query is NOT extended: asking an older hub for fields it lacks would fail
every hub authentication.

- Rejected: put `avatar` in the principal — cache weight on every account, every cache miss.
- Rejected: make `iamMeAccount` read the user row — breaks its "no local database read" contract
  (`add-iam-me-account` D1) and would add a database read to every hub-consumer cache miss.
- Rejected: a `@ResolveField` on `IamUser.avatar` — it would also fire for the admin reads that the
  fragment trim (D9) deliberately keeps light, and couples a field resolver to "me" semantics.

### D9 — Listings do not carry the photo

Measured (Context): the instruction to "drop `avatar` from the list fragments" does not reach the
listings, because no fragment feeds pagination. Two separate trims are therefore needed:

- **Fragments.** `avatar` is removed from `IamUserFields` (`user.graphql.ts:52`) and from the
  `user { }` block of `IamAccountFields` (`account.graphql.ts:94`). No admin screen shows the photo,
  and both fragments feed `iamGetAccounts`/`iamGetUsers`, which return whole collections. There is no
  YAML flag for this (the generator excludes fields only by masked type), so the generated files are
  edited by hand and every future regen of `iam/user`/`iam/account` front proposes the line back as an
  `.origin` hunk to reject (HR-CODEGEN-001).
- **Pagination rows.** `IamPaginateUsersHandler` omits `avatar` from every row and
  `IamPaginateAccountsHandler` omits `user.avatar` from every row, through one pure helper in
  `@app/iam/shared/functions/` (with its spec). This is the only point where a page could carry the
  images: the DSL has no projection, and the account list loads the `user` relation.

- Rejected: leave pagination as is — a page of 100 accounts with photos would carry 1-3 MB of base64.
- Rejected: a projection key in the Query DSL — a framework change (`packages/core-back`) for one
  column.

### D10 — No HTTP-cache endpoint for now (deferred) and reversibility

Apollo's in-memory cache and the single session load cover the SPA. A public
`GET /iam/avatar/:userId?v=<hash>` with a long-lived `Cache-Control` is deferred: it is addable later
without any data migration if listings ever show many avatars. Reversibility: moving the photos to
external storage later is one script that uploads each data URI and rewrites the column, plus a
column type change; the change points are one write point (`iamUpdateMeAccount`) and one frontend
read point (the avatar component's `src`).

### D11 — The shell opens the profile through the `CurrentAccountService` port

`nav-user.ts` belongs to the application template and must compile without IAM, so it cannot import
the IAM dialog. Following HR-PORTS-001 (port in `@aurora`, adapter in app), the existing
`CurrentAccountService` port gains `openProfile(): void` together with the avatar members
(`accountId`, `avatarSrc`, `initials`). `CurrentAccountIamAdapter` loads `iamMeAccount` and
`iamMeAvatarAccount` in one document, implements `openProfile()` by opening the dialog with the
Spartan dialog service and a lazy `import()` of the dialog component, so the dialog stays out of the
initial bundle; `AnonymousCurrentAccountAdapter` makes it a no-op. `catalyst add iam` already swaps
this adapter, so no generator change is needed.

- Rejected: import the dialog in `nav-user.ts` — breaks the no-IAM scaffold build.
- Rejected: a new dedicated launcher port — needs a second provider patch in
  `front-package-helpers.ts` (generator change) for one method on the same menu.
- Rejected: a routed page — the owner chose a dialog.

### D11-bis — The profile language is a preference; the header selector is a temporary switch

`IamUser.langId` is the user's preferred language. `CurrentAccountIamAdapter` applies it
(`TranslocoService.setActiveLang` with the panel language `iso6392`, the same field `site-header.ts`
passes) on the first session load and when a load carries a `langId` different from the last one
seen; every other reload leaves the active language alone, so a quick switch from the header
selector survives a photo change or an unchanged save. A `langId` that is empty or not in
`LangService.panel` changes nothing. If the panel langs arrive after the account, the adapter keeps
the id pending and an effect applies it when they do.

- Rejected: the header selector persisting to the profile — a quick, temporary switch would silently
  overwrite the user's preference.
- Rejected: re-applying the profile language on every `load()` — it would undo the header switch
  after unrelated reloads.

### D12 — Initials avatar from pure helpers and the existing Spartan avatar

Two pure helpers in `@aurora/lib` (each with a spec): `avatarInitials(name, surname, fallback)` and
`avatarColorClass(seed)` — a 32-bit FNV-1a hash of the account id modulo a fixed palette of background
classes chosen so white initials meet WCAG AA. The IAM adapter computes `initials`, exposes
`accountId`, and exposes the data URI as `avatarSrc` (it is a source, not a URL). `nav-user` and the
dialog render `HlmAvatar` + `HlmAvatarImage` (`[src]="avatarSrc"`) + `HlmAvatarFallback`
(`libs/ui/avatar`); the hardcoded `/assets/avatar.png` and the `avatar` member of the sidebar
`NavUser` type are replaced by these values. Angular's URL sanitizer allows `data:image/png|jpeg|webp`
in `<img src>`.

- Rejected: a new `@aurora/components` avatar component — two pure functions cover the logic and the
  markup is three Spartan elements; a component would add a story and an API for no gain.

### D13 — Dialog structure, forms and data access

- Placement (frontend structure skill): `apps/iam/account/features/account-profile-dialog.component.ts`
  with the two sections as child components in the same folder;
  `apps/iam/account/data-access/account-profile.fetcher.ts` for the non-CRUD operations (Apollo
  injected directly); `apps/iam/account/data-access/account-profile.derive.ts` for pure logic
  (payload building, password-rule evaluation, file-type allowlist, Blob → data URI encoding).
- GraphQL documents live in the generated `account.graphql.ts`: `meAccountQuery` additionally selects
  `id`, `user { id mobile langId }` and the `iamMeAvatarAccount` field; the regenerated `update-me`,
  `change-password-me` and `me-avatar` documents are edited to the real signatures;
  `checkPasswordMeAccountQuery` disappears with the regen.
- The cropper emits a 256 × 256 WebP `Blob`; the dialog turns it into a data URI with `FileReader`
  and sends it as `user.avatar`. A server refusal shows its translated error.
- Forms are Signal Forms: `aurora-password-input` only accepts a `FieldTree`, and the account form next
  door already uses them. `@aurora/validators` (`passwordRulesValidator`, `matchOther`) are Reactive
  Forms `ValidatorFn`s and cannot be plugged in; the dialog reuses `AuroraPasswordInput`,
  `HlmPasswordStrength` and the same rule set through `validate()` callbacks backed by the derive file.
  The rule constant is not extracted out of `account-form.component.ts:61` because that file belongs to
  the open change `extend-iam-account-form-with-user-and-tooltips`.
- After a successful save the dialog calls `CurrentAccountService.load()`; with the `no-cache` default
  this re-queries the server, which answers from the freshly evicted principal and the database photo.
- After a successful password change the dialog shows a translated toast, closes, and navigates to
  `/sign-out`; that flow clears local credentials and ends at the login even though the server already
  revoked the tokens (token revocation is idempotent).
- i18n: dialog texts in the `iam` scope, which the dialog provides with `provideTranslocoScope('iam')`
  so the backend-sent `iam.error.*` keys resolve while it is open; the user menu's "Account" and
  "Log out" labels in the eagerly loaded `navigation` scope. The frontend IAM catalog gains an `error`
  subtree (`wrongCurrentPassword`, `avatarMalformed`, `avatarInvalidType`, `avatarContentMismatch`,
  `avatarTooLarge`, `uniqueEmail`, `uniqueUsername`), mirrored in `backend/src/i18n/{en,es}/iam.json`,
  and a contract test in `scripts/contracts/` asserts every backend-sent self-service key exists in
  both frontend catalogs.

### D14 — `au-image-cropper` wraps cropperjs v2 web components

`cropperjs@2.2.0` (MIT, published 2026-08-23) exposes `<cropper-canvas>`, `<cropper-image>`,
`<cropper-selection>` and `<cropper-shade>`; its v2 API differs from v1 (no `Cropper` instance with
`getCroppedCanvas`; the selection's `$toCanvas({ width, height })` produces the canvas, then
`canvas.toBlob(type, quality)`). The wrapper lives in `@aurora/components/image-cropper/`, declares
`CUSTOM_ELEMENTS_SCHEMA`, takes `src`, `aspectRatio`, `shape`, `outputWidth`, `outputHeight`,
`outputType`, `outputQuality` and the button labels as inputs, and emits `cropped: Blob` and
`cancelled`. The circle is a visual mask on the selection; the exported image stays square (the avatar
is rendered round by `HlmAvatar`). The component knows nothing about data URIs. The first
implementation task is a spike that proves the package compiles under the Angular 22 build and that a
circular crop exports a correct Blob; if it fails, work stops and escalates. Adding the dependency to
`frontend/package.json` happens in the interactive session.

- Rejected: `ngx-image-cropper` — an Angular-version-coupled wrapper; cropperjs's framework-free web
  components do not break on Angular major upgrades.

### D15 — Schema first, then a hand-adjusted migration

`avatar` changes in `blueprint/iam/user.aurora.yaml` to `type: text` (nullable), with a description of the
data-URI contract. `pnpm cli:build`, then `catalyst generate back module --name=iam/user --force` and
the same for `iam/account` (new `additionalApis`) and for the frontend; every `.origin` is reconciled
file by file, and the three BC-scope files (`iam.seed.ts`, `iam.navigation.ts`,
`iam-icons.providers.ts`) are reverted unless the change needs them.
`pnpm db:generate --name iam-user-avatar-data-uri` produces the `ALTER COLUMN ... SET DATA TYPE text`;
a `USING` clause is then added:
`CASE WHEN avatar ~ '^data:image/(png|jpeg|webp);base64,' THEN avatar ELSE NULL END`. Why: the old
values were URLs or paths that no screen ever wrote (no admin form has an avatar field, the seeder
writes `null`, and only the raw API passes a client value through), and a URL is not something the new reader can
render as a data URI. Measured: the dev database has 0 of 8 users with an avatar. Editing only the
`USING` clause is safe: the end state (column type) is what the generated `snapshot.json` records, so
`pnpm db:check` stays clean.

### D16 — Test strategy (TDD, tier Complex)

Every hand-written handler, helper and component is built red → green → refactor
(`superpowers:test-driven-development`). Runners:

- Backend: `pnpm --filter aurora-back test src/@app/iam/` (scope further to the file under test).
- Frontend: `pnpm --filter aurora-front test --include=<path>/**/*.spec.ts --watch=false` (never `--`).
- Contracts: `pnpm test:contracts`.
- E2E (`backend/test/acceptance/iam/`): written by the implementer, run by the user in the interactive
  session (shared database).

Load-bearing assertions, each able to fail if the logic breaks:

- `iamAssertValidAvatarDataUri`: real PNG, JPEG and WebP fixtures pass; SVG, GIF and an unknown type
  fail with `avatarInvalidType`; a PNG label on JPEG bytes fails with `avatarContentMismatch`; 65 536
  decoded bytes pass and 65 537 fail; a non-data-URI string, bad characters and bad padding fail with
  `avatarMalformed`; an oversized string is refused without decoding.
- `change-password-me`: the handler spec wires the REAL `IamUpdateUserByIdHandler` with mocked
  services, and asserts the value handed to the user update service is a bcrypt hash that
  `bcrypt.compare(newPassword, hash)` accepts (a plain-text write fails it); the revoker mock is called
  with `[jwtAccountId]`; a `null` verifier result yields the 400 body with
  `translation: 'iam.error.wrongCurrentPassword'` and no update/revoke call; the verifier receives the
  stored username, not anything from the payload; a managed account succeeds.
- `update-me`: an `id`, `roleIds`, `isActive` or `user.password` in the payload never reach the update
  services; email/username collisions produce the 409 bodies with `statusCode` and `params`; an invalid
  avatar is a 400 with nothing written; `avatar: null` writes `null`; a managed account succeeds; the
  handler returns an account (so `iam.account.updated` carries an id).
- `me-avatar`: returns the avatar of the principal's user, `null` without one, and never reads another
  user.
- Paginate handlers: rows with an avatar come back without it (`avatar`, `user.avatar`), other fields
  intact.
- Loader: `mapToAuthenticatedAccount` carries `mobile` and no avatar.
- Frontend: the derive helpers (initials, colour determinism, rules, file allowlist, payload without
  id, Blob → data URI), the fetcher variables, the dialog (save → `load()`; password success →
  navigation to `/sign-out`; server error keeps the dialog), `nav-user` (Account → `openProfile()`;
  initials fallback), both adapters' new members, and the cropper's export seam.

### Adjacent fixes approved by the owner during the manual check

Found while testing the profile in the running app; each one was surfaced and approved before it was
made, and none changes an acceptance criterion of T-229.

- **Dead root Transloco scope.** `@aurora/modules/graphql/apollo.provider.ts` declared a root
  `TRANSLOCO_SCOPE` `'error'` with no `public/i18n/error/` catalog and no `error.*` key anywhere. Any
  `*transloco` without its own scope inherited it, requested `i18n/error/<lang>.json`, got a 404 and
  rendered nothing: that is why the user menu opened empty. The provider is removed at its source;
  `nav-user` also declares its own `navigation` scope, as `site-header` does.
- **`managedBy` column cut in the IAM lists.** In `account.columns.ts` and `tenant.columns.ts` the
  column was elastic (`minSize: 120`) and shrank below its header and `business-partner-portal`; it
  is now rigid at `size: 200`. A future regen of those modules proposes `minSize` back as an `.origin`
  hunk; reject it.
- **Secondary navigation.** "Support" and "Feedback" pointed to `/support` and `/feedback`, routes
  that do not exist; both entries and their `navigation` keys are removed, and `app-sidebar` renders
  the secondary group only when it has items.
- **Harness status line.** `.claude/scripts/status-line.sh` ran a plain `git status` on every refresh,
  which takes `index.lock` and made `git add`/`git commit` fail in this worktree; it now uses
  `git --no-optional-locks`.

## Risks / Trade-offs

- [The fragment trim is undone by every future regen of the IAM front modules] → each regen proposes
  the `avatar` line as an `.origin` hunk; reject it (no YAML flag exists).
- [The `.origin` reconciliation of `iam/account` is mostly drift] → reconcile file by file, keep only
  the hunks this change needs, reject the rest (catalyst-cli "relevance first").
- [A hand-edited `USING` clause diverges from what `drizzle-kit` would emit] → only the clause is
  added, the snapshot is the generated one, `pnpm db:check` must report no drift.
- [Booting the worktree applies the migration to the shared dev database] → apply it from the
  interactive session, after review.
- [Five wrong current passwords lock the user out of sign-in too] → intended (owner decision D3): the
  check is a login attempt; the lock expires on its own.
- [A user changing `email`/`username` on a portal-managed account diverges from the portal contact] →
  accepted; T-238.
- [cropperjs v2 custom elements may not render under the Angular 22 build or under the unit-test DOM]
  → the spike runs first and stops the change if it fails; the component's logic is tested through a
  seam around the export call.
- [The photo is re-sent on every session load (no HTTP cache)] → one ≤ 87 KB string per session load;
  D10 records the cacheable endpoint for when it matters.

## Migration Plan

1. Deploy: the Drizzle migration runs at boot (or `pnpm db:migrate` where
   `DATABASE_MIGRATE_ON_BOOT=false`), changing the column to `text` and nulling every value that is not
   an allowed image data URI.
2. No data backfill; photos are created by users from the profile.
3. Rollback: a reverse migration back to `varchar(255)` that sets every value to `NULL` (a data URI
   does not fit), with the code revert.
