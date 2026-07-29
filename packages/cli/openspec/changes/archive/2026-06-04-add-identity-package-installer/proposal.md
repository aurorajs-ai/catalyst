## Why

`catalyst add backend` is the only path a developer has to drop a pre-built bounded
context into an existing Aurora install, yet today it offers only the satellite
"Authorization Code" installer (for apps that delegate auth to a remote hub) and ships
**zero working local identity** (iam/o-auth). The two installers that
should wire authentication — `installers/iam.ts` and `installers/o-auth.ts` — were
written against a pre-`auth-restructure` layout (`@app/modules/iam/...`,
`@app/shared.module.ts`, guards under `@app/modules/{iam,o-auth}/shared/guards/...`)
that no longer exists. Because `ctx.sourceFile()` throws on a missing path, those
installers **crash on the first call**. A fresh Aurora scaffold therefore boots with an
anonymous `ACCOUNT_LOADER` and no way to obtain a real, IAM-backed, local-provider
login. We want `catalyst add backend` to install **iam + o-auth together in
local-provider mode** and leave the install working end-to-end.

## What Changes

- **New combined catalog entry "Identity (IAM + OAuth)"** registered in `BACK_PACKAGES`
  (`src/generator/domain/config.ts`), backed by a new meta-package `packageFolder`
  (`identity`). local-provider is **indivisible**: the cross-BC `iam-client-reader`
  bridge binds an iam-owned token to an o-auth adapter, so a standalone iam or o-auth
  install would leave dangling cross-BC imports. **No standalone `iam`/`o-auth` entries
  are added** in this change.
- **Meta-package dispatch**: the `identity` installer copies BOTH the `iam` and `o-auth`
  template trees and then wires the composition root once. The back handler
  (`addBackPackage`) gains the ability to resolve a meta-package to its member template
  directories.
- **Templates extended** to ship the `@bridges/providers/*.bridge.ts` files + barrel
  (the static `Provider` consts) so the copy step carries them. The installer's only
  ts-morph job is to **edit** `@bridges/bridges.module.ts` (imports / providers /
  exports) and the `.env`. Bridge files are NOT generated imperatively.
- **`installers/iam.ts` and `installers/o-auth.ts` are retired** (deleted) — they target
  a dead layout and crash. The user-facing local-provider path is the single `identity`
  installer.
- **`.env` wiring**: the installer sets `OAUTH_STRATEGY=local-provider` idempotently.
  RSA key generation (`catalyst keys`) and the IAM/OAuth seeders (`iam.seeder`,
  `o-auth.seeder`) are documented as explicit post-install steps, NOT auto-run by `add`.
- **GraphQL types regen** (`runGraphqlTypes`) runs after the schemas are copied so
  `@api/graphql` resolves for the new adapters.
- The installer MUST NOT touch `@aurora/decorators/auth.decorator.ts` — guards are now
  resolved by the authentication strategy-factory, not by the package installer.

## Capabilities

### New Capabilities

- `package-installer-cli`: the `catalyst add backend` package-installation surface — the
  `BACK_PACKAGES` catalog, the meta-package dispatch that copies multiple template trees,
  the installer contract (copy step + ts-morph wiring step), and the Identity (IAM +
  OAuth) local-provider installer that wires the `@bridges` composition root and `.env`.

### Modified Capabilities

<!-- None. `module-generation-cli` covers only the `generate` and `origin` verbs; package
     installation via `catalyst add` has no existing spec. -->

## Impact

- **CLI source**: `src/generator/domain/config.ts` (`BACK_PACKAGES`),
  `src/generator/handlers/back.handler.ts` (`addBackPackage` meta-package dispatch),
  `src/generator/packages/installers/` (new `identity.ts`; delete `iam.ts`, `o-auth.ts`),
  `src/generator/packages/package-helpers.ts` (bridges-module + `.env` edit helpers).
- **Templates**: `src/templates/backend/packages/iam/` and `.../o-auth/` gain
  `@bridges/providers/*.bridge.ts` + `index.ts`.
- **Generated install (consumer repo)**: `src/@bridges/bridges.module.ts` (wired),
  `src/@bridges/providers/` (new), `.env` (`OAUTH_STRATEGY=local-provider`), the full
  `@api/iam`, `@api/o-auth`, `@app/iam`, `@app/o-auth`, `@bridges/iam`, `@bridges/o-auth`
  trees, and `app.module.ts` (IamModule + OAuthModule registered).
- **Dependencies installed into the consumer**: `nestjs-i18n`, `@nestjs/jwt`,
  `@nestjs/passport`, `passport`, `passport-jwt` (union of what iam + o-auth need).
- **Docs**: `docs/add.md` (Identity entry + post-install steps), `CHANGELOG.md`.

## Harness rules applicable

- **HR-BRIDGES-001** (`blocking`) — COMPLY. The change touches `@bridges/**` in the
  emitted install. All cross-BC ports/adapters stay under `@bridges/<bc>/`; the wired
  `bridges.module.ts` exports **only** Symbol tokens (`IAM_CLIENT_READER`,
  `CREDENTIAL_VERIFIER`, `ACCOUNT_LOADER`, `IAM_BOUNDED_CONTEXT_SEEDER`,
  `IAM_PERMISSION_SEEDER`), never concrete adapter classes. The bridge `Provider` consts
  shipped by the templates and the installer's `bridges.module.ts` edit both preserve the
  golden-reference shape verbatim. No `@app/` cross-BC placement is introduced.
