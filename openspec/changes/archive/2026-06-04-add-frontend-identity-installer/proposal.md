## Why

`catalyst add backend` can now drop a working **Identity (IAM + OAuth)** bounded-context pair
into a clean Aurora install and wire its `@bridges` composition root (shipped in the sibling
change `add-identity-package-installer`). The frontend has **no equivalent**: `catalyst add
frontend` is copy-only (`addFrontPackage` → `copyDirRecursive(src, '.')`), `FRONT_PACKAGES` is
empty `[]`, and there is no frontend installer dispatch. Worse, `copyDirRecursive` now
skips-existing by default, so the four SHARED scaffold files an identity install must touch
(admin `routes.ts`, `navigation-data.ts`, sidebar `nav-main.ts`, `aurora.provider.ts`) are
never merged — they are skipped because they already exist. The result: even if the BC trees
copy, the admin UI is unrouted, absent from the sidebar, missing its icons, and still bound to
the anonymous `AnonymousCurrentAccountAdapter`, so the IAM-backed session never loads. We want
`catalyst add frontend` to install **iam + o-auth combined** into a clean Aurora frontend, wired
and compiling, mirroring the backend installer.

## What Changes

- **New combined catalog entry "Identity (IAM + OAuth)"** registered in `FRONT_PACKAGES`
  (`src/generator/domain/config.ts`) with `members: ['iam', 'o-auth']`, parity with the backend.
  o-auth's admin UI is inert without iam's `CurrentAccountIamAdapter`, so local-provider is
  indivisible. **No standalone `iam`/`o-auth` frontend entries are added.**
- **New frontend installer dispatch** mirroring the backend's `runPackageInstaller`: a
  `runFrontPackageInstaller` + a `FrontPackageInstallerContext` (resolving the frontend
  workspace dir + a `CodeWriter`-style wiring surface), and a frontend `identity` installer.
  `addFrontPackage` gains meta-package expansion: copy each member tree, then run the installer
  once.
- **Reuse three existing idempotent `CodeWriter` methods** for the shared wiring — these already
  exist for `catalyst generate front` and are skip-if-present:
  `declareFrontBoundedContext()` (admin `routes.ts`), `registerFrontNavigation()`
  (`navigation-data.ts`), `registerBcAggregatorInNavMain(srcDir, bcName)` (sidebar
  `nav-main.ts`). The installer drives them once per member (iam, o-auth). They are NOT
  reimplemented.
- **One NEW ts-morph wiring op — the `aurora.provider.ts` `CurrentAccountService` swap** (iam
  only): locate the provider object, change `useClass` from `AnonymousCurrentAccountAdapter` to
  `CurrentAccountIamAdapter`, add the import from
  `./domains/admin/bounded-contexts/iam/account`, and drop the now-unused Anonymous import. This
  is the critical wiring that makes the IAM-backed shell load the current account.
- **Run-from-monorepo-root cwd alignment**: `addFrontPackage` resolves `<root>/frontend` as the
  single workspace dir used for BOTH the copy destination AND the installer's `srcDirectory`
  (mirrors the backend O2 lesson; eliminates the copy-target vs installer-cwd split that the old
  `copyDirRecursive(src, '.')` left implicit).
- **Consumer-Prettier format pass** over the wired files (`aurora.provider.ts` and the three
  shared files the CodeWriter touched), reusing the backend pattern, so the consumer's
  `pnpm lint` (eslint-plugin-prettier + organize-imports) passes.
- **`--force` semantics carried to the frontend**: `addFrontPackage` already receives
  `flags.force`; the skip report (`⚠ Skipped N existing file(s).`) is surfaced consistently with
  the backend. The idempotent wiring always runs regardless of `--force`.
- **No new npm deps. No login UI added** — `domains/auth/` already ships in the scaffold and
  `AUTH_GUARD` is already `authenticationPasswordGuard` (local-provider). The installer only
  wires. **Navigation i18n is NOT touched** — every navigation key the installed BCs reference
  (IAM, OAuth, Accounts, Roles, Scopes, Applications, …) is already present in the scaffold's
  eager `public/i18n/navigation/{en,es}.json`; the BC trees ship their own lazy
  `public/i18n/<bc>/{en,es}.json`.

## Capabilities

### New Capabilities
<!-- None. -->

### Modified Capabilities

- `package-installer-cli`: extend the existing `catalyst add` package-installation capability
  (today backend-only) with the frontend surface — the `FRONT_PACKAGES` catalog, the frontend
  meta-package dispatch, the frontend installer contract (copy step + ts-morph wiring step), and
  the Identity (IAM + OAuth) frontend installer that registers routes/navigation/icons for both
  members and swaps `aurora.provider.ts` to the IAM current-account adapter. These are ADDED
  requirements; the existing backend requirements are unchanged.

## Impact

- **CLI source**: `src/generator/domain/config.ts` (`FRONT_PACKAGES`),
  `src/generator/handlers/front.handler.ts` (`addFrontPackage` meta-package dispatch +
  `runFrontPackageInstaller`), `src/generator/packages/front-package-installer.ts` (new context
  interface), `src/generator/packages/installers/front/identity.ts` (new installer; namespaced
  to avoid colliding with the backend `installers/identity.ts`),
  `src/generator/packages/front-package-helpers.ts` (new `aurora.provider.ts` swap + format
  helpers), `src/commands/add/index.ts` (front branch surfaces the post-install message, like
  the back branch).
- **Templates**: `src/templates/frontend/packages/{iam,o-auth}/` already ship the per-BC trees
  + `public/i18n/<bc>/`; no template additions required (verified). The shared wiring is done by
  the installer, not by copied files.
- **Generated install (consumer frontend)**: `src/app/domains/admin/routes.ts` (iam + o-auth
  routes), `navigation-data.ts` (iam + o-auth nav spreads), `layout/sidebar/nav-main.ts`
  (iam + o-auth icon spreads), `aurora.provider.ts` (`CurrentAccountIamAdapter`), plus the full
  `domains/admin/bounded-contexts/{iam,o-auth}/` trees and `public/i18n/{iam,o-auth}/`.
- **Docs**: `docs/add.md` (frontend Identity entry + the run-from-root note + the back/front
  pairing), `CHANGELOG.md`.

## Harness rules applicable

The touched paths are all under the CLI repo (`src/**`, `openspec/**`) and the emitted consumer
frontend (`frontend/src/app/**`). Looking up `blueprint/harness-rules-index.json`:

- **HR-CODEGEN-001** (`informational`) — COMPLY. The frontend BC files carry the
  `@aurora-catalyst-generated` header. This change does NOT hand-edit generated files in the
  consumer: the BC trees are copied verbatim, and the four SHARED files
  (`routes.ts`/`navigation-data.ts`/`nav-main.ts`/`aurora.provider.ts`) are the scaffold's own
  composition-root files (not BC-generated artifacts) — wired via idempotent ts-morph, exactly as
  `catalyst generate front` already wires three of them. No regenerable artifact is hand-patched.
- **HR-BRIDGES-001** does NOT apply — the frontend has no `@bridges/**` composition root; the
  cross-BC seam there is the iam `CurrentAccountIamAdapter` consumed by `aurora.provider.ts`, not
  a NestJS bridges module.
- No other active rule governs these paths. The CLI repo's own `openspec/` has no harness-rules
  catalog (HR lives in `aurora-catalyst`, not `aurora-catalyst-cli`); this declaration records
  compliance against the monorepo catalog that governs the emitted code.
