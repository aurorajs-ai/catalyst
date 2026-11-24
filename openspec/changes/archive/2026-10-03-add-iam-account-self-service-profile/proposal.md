## Why

An authenticated user has no way to see or change their own data: the "Account" item of the user
menu is a dead button, `iamUpdateMeAccount` is an empty scaffold that returns `true`, and
`iamCheckPasswordMeAccount` returns `[]`. Worse, the scaffolded `iamUpdateMeAccount` accepts the
admin input `IamUpdateAccountByIdInput` (roles, permissions, tenants, scopes, `isActive`, an `id`),
so finishing it as generated would open a privilege-escalation path; and the legacy flow checked the
current password only in a client-side async validator, so a direct API call could change the
password without it. Backlog task T-229 (milestone m-25) closes this gap.

## What Changes

- **Self-service profile API (backend).** Account-level operations that always act on the account of
  the presented token (`@CurrentAccount()`), never on an id from the payload, and require
  authentication but no permission (`@Auth()`):
  - `iamUpdateMeAccount(payload: IamUpdateMeAccountInput!): IamAccount!` — narrow input: `email`,
    `username`, `user { name, surname, mobile, langId, avatar }`, where `avatar` is a validated image
    data URI or `null` (remove the photo). No `id`, password, roles, tenants, scopes, `isActive`,
    `managedBy` or derived column can reach the write. **BREAKING** (unused scaffold): the input type
    and the return type change, and the `constraint` argument disappears.
  - `iamChangePasswordMeAccount(currentPassword: String!, newPassword: String!): Boolean!` (+ REST
    `POST iam/account/change-password-me`) — the server verifies the current password with the login
    verifier and writes the new hash in the same operation; then every token and session of the
    account is revoked, the current one included.
  - `iamMeAvatarAccount: String` (+ REST `GET iam/account/me-avatar`) — returns the token's own photo,
    read from the database, so the cached principal stays lean.
- **Avatar validation (server).** `user.avatar` in `iamUpdateMeAccount` accepts only
  `data:image/png|jpeg|webp;base64,…`: SVG and every other type are refused, the decoded bytes' magic
  number must match the declared type, the decoded size is at most 64 KB, and malformed base64 is
  refused — each with its own translated error.
- **Removed:** the `iam/account/check-password-me` additionalApi and every scaffolded artefact it
  produced (handler, resolver, controller, GraphQL operation, frontend document). **BREAKING**
  (scaffold returning `[]`, no consumer).
- **`IamUser.avatar` becomes `text`** holding the data URI (schema-first: YAML + `catalyst generate`),
  with a hand-written migration that turns any existing value that is not a valid data URI into
  `NULL`. **BREAKING** for data only in theory: the old values were URLs or paths with no write path
  in the application (measured: 0 of 8 users in the dev database have one).
- **Listings stay light:** the photo is removed from the generated `IamUserFields` and
  `IamAccountFields` fragments, and from the rows that the user and account paginations return.
- **Profile available to the account owner even when `managedBy` is set.** The IAM admin CRUD stays
  blocked for managed accounts; the owner's own profile is not.
- **Current-account principal** carries the user's `mobile` (not the photo); `iamUpdateMeAccount`
  evicts the cached principal.
- **Translated errors** for the new refusals (`iam.error.wrongCurrentPassword` and the avatar ones),
  on both backend and frontend catalogs, with `statusCode` and `params` in the body.
- **Frontend profile dialog** opened from the "Account" item of the user menu, with two sections:
  "Account" (photo with crop, name, surname, username, email, mobile, language) and "Security"
  (current password, new password with strength/generator/visibility toggle, repeat). The cropped
  photo is encoded as a 256 × 256 WebP data URI and saved through `iamUpdateMeAccount`. After a profile
  save the session surface reloads; after a password change the user sees a notice and goes through
  sign-out to the login.
- **Initials avatar:** without a photo, the user menu and the dialog show the initials of name and
  surname on a background colour derived deterministically from the account id.
- **Reusable image cropper** `au-image-cropper` in `@aurora/components`, built on `cropperjs@2.2.0`
  (new frontend dependency, MIT), with its story.

## Capabilities

### New Capabilities

- `iam-account-self-service`: the self-service operations — scope bound to the token's account,
  narrow update input, avatar data-URI validation and storage, the own-photo query, password change
  with server-side verification and account-wide revocation, the `managedBy` owner exception, light
  listings, and the removal of `check-password-me`.
- `frontend-account-profile`: the profile dialog, how it opens from the user menu, its two sections,
  the post-save session reload and the post-password-change sign-out.
- `frontend-image-cropper`: the reusable `au-image-cropper` component and its Blob output contract.

### Modified Capabilities

- `iam-me-account`: the principal returned from the request context also exposes the user's `mobile`
  (never the photo) and is refreshed after a self-service write.
- `iam-managed-records`: update-by-id stays reserved to the managing module, and the account owner's
  self-service profile operations are explicitly outside that reservation.
- `iam-login-protection`: a failed current-password check in the self-service password change counts
  toward the lock exactly like a failed sign-in, and a locked account is refused there too.
- `oauth-token-revocation`: the self-service password change is one of the writes that revoke every
  token and session of the account, the caller's own included.
- `frontend-current-user-display`: the sidebar shows the photo or the initials avatar, the session
  surface exposes what the avatar needs and the action that opens the profile, and the anonymous
  adapter covers the new members.

## Business rules affected

### Existentes

- BR-IAM-ACCOUNT-005 — deroga (the case table gains the account owner acting from their own profile, allowed even with `managedBy`; replaced by a successor rule declared below).
- BR-IAM-ACCOUNT-006 — mantiene (the self-service password change is one more "fijar una contraseña nueva" write; the rule covers it as written and revokes the current session too).
- BR-IAM-ACCOUNT-003 — mantiene (the narrow self-service input carries none of the derived columns).
- BR-IAM-USER-001 — mantiene (the password stays masked on every read; the new hash is never returned).
- BR-IAM-USER-003 — mantiene (the verifier is reused unchanged; its counter now also sees the self-service check).
- BR-IAM-USER-004 — mantiene (one asynchronous bcrypt comparison on every path, through the same verifier).
- BR-OAUTH-ACCESSTOKEN-003 — mantiene (the revoked rows make the old access token fail on the next request).
- BR-BPP-003 — mantiene (a portal contact can now edit its own account data from the profile; keeping the contact in sync is follow-up T-238, out of scope).

### Nuevas

- en `iam/account` — Una cuenta con `managedBy` informado solo la modifica o borra el módulo que la gestiona, salvo el titular desde su propio perfil (sucesora de BR-IAM-ACCOUNT-005)
- en `iam/account` — Las operaciones de autoservicio del perfil actúan solo sobre la cuenta del token; cualquier id del payload se ignora y no admiten roles, tenants, scopes, estado ni contraseña
- en `iam/account` — Cambiar la propia contraseña exige la contraseña actual verificada en servidor; un fallo cuenta como intento de login y responde igual que una cuenta bloqueada
- en `iam/user` — La foto de perfil es un data URI PNG, JPEG o WebP (nunca SVG) cuyo contenido coincide con el tipo declarado y no supera 64 KB decodificado

## Harness rules applicable

- HR-BRIDGES-002 — COMPLY: IAM revokes sessions only through `IAM_ACCOUNT_SESSION_REVOKER`;
  `@app/iam` never imports `@app/o-auth`. No other cross-BC dependency is added.
- HR-PORTS-001 — COMPLY: the shell reaches the IAM-owned profile dialog and the avatar data through
  the existing `CurrentAccountService` port (IAM adapter + anonymous default); the backend principal
  type in `@aurora` gains only an IAM-free `mobile` string; `au-image-cropper` has no app coupling.
- HR-CODEGEN-001 — COMPLY: the YAML is edited first, `catalyst generate --force` regenerates
  `iam/account` and `iam/user`, and generated files (including the trimmed fragments) are edited in
  place and reconciled via `.origin`.
- HR-MODULES-001 — COMPLY: the new handlers, resolvers and controllers are generated into the
  existing `iam/account` module; no parallel module.
- HR-PERSISTENCE-001 — COMPLY: every update payload handed to a service is computed with
  `Obj.diffAtomic`.
- HR-ACL-001 — COMPLY: handlers type against `@api/graphql` aggregates, never `as unknown as`.
- HR-BARRELS-004 — COMPLY: cross-module imports go through module barrels or public sub-barrels.
- HR-FLOWS-001 — COMPLY: no hand-written protocol flow is added; the operations are `additionalApis`
  of the `account` aggregate.
- HR-MODGRAPH-001 — COMPLY: `authentication.module.ts` is not touched; only the principal type and its
  mapper change.
- HR-ARTIFACTS-001 — COMPLY: the CLI template mirror is regenerated by the packager after the rules
  are promoted, and its drift gate stays green.

## Impact

- **YAML:** `blueprint/iam/account.aurora.yaml` (`additionalApis`: add `change-password-me` and
  `me-avatar`; remove `check-password-me`), `blueprint/iam/user.aurora.yaml` (`avatar` → `text`).
- **Backend:** `@app/iam/account/application/{update-me,change-password-me,me-avatar}/`, their
  resolvers/controllers/DTOs and `iam-account.graphql` in `@api/iam/account/`; a shared avatar
  validation function in `@app/iam/shared/functions/`; the user and account paginate handlers;
  `@app/iam/user` schema, field schema and Drizzle schema; one Drizzle migration (`avatar` varchar →
  text); `@aurora/modules/authentication/domain/ports/account-loader.port.ts` and
  `@bridges/iam/account/adapters/iam-account-loader.adapter.ts` (`mobile`);
  `backend/src/i18n/{en,es}/iam.json`.
- **Frontend:** `apps/iam/account/` (dialog feature, fetcher, derive helpers, adapter, GraphQL
  documents), `apps/iam/user/data-access/user.graphql.ts` (fragment trim), `@aurora/modules/authentication`
  (`CurrentAccountService` port and anonymous adapter), `@aurora/components/image-cropper/` (new
  component + story), `@aurora/lib` (initials and colour helpers), `layout/sidebar/{nav-user,app-sidebar,types}.ts`,
  `public/i18n/iam/{en,es}.json`, `public/i18n/navigation/{en,es}.json`; new dependency
  `cropperjs@2.2.0`.
- **Contracts:** `scripts/contracts/` gains a test that the backend-sent self-service error keys
  exist in both frontend catalogs.
- **CLI mirror:** the shell, `@aurora` and IAM package templates under `packages/cli/src/templates/`
  are regenerated by the packager; no new bounded context is distributed.
- **Dependencies on other work:** revocation port from T-227 (reused unchanged); open change
  `systematize-translated-errors` defines the error-body contract this change follows by hand;
  open change `extend-iam-account-form-with-user-and-tooltips` owns the admin account form, which
  this change does not touch. Follow-up T-238 (portal contact sync) is out of scope.
