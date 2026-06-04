## 1. Template additions — ship `@bridges/providers` bridge files (copy step)

- [x] 1.1 Create `src/templates/backend/packages/iam/src/@bridges/providers/account-loader.bridge.ts` copied verbatim from the golden reference (`ACCOUNT_LOADER` from `@aurora/modules/authentication/domain/ports` → `IamAccountLoaderAdapter` from `@bridges/iam/account/adapters/iam-account-loader.adapter`, `useExisting`).
- [x] 1.2 Create `src/templates/backend/packages/iam/src/@bridges/providers/credential-verifier.bridge.ts` (`CREDENTIAL_VERIFIER` → `IamCredentialVerifierAdapter` from `@bridges/iam/user/adapters/iam-credential-verifier.adapter`).
- [x] 1.3 Create `src/templates/backend/packages/iam/src/@bridges/providers/iam-bounded-context-seeder.bridge.ts` (`IAM_BOUNDED_CONTEXT_SEEDER` from `@bridges/iam/bounded-context/ports/...token` → `IamBoundedContextSeederAdapter`).
- [x] 1.4 Create `src/templates/backend/packages/iam/src/@bridges/providers/iam-permission-seeder.bridge.ts` (`IAM_PERMISSION_SEEDER` → `IamPermissionSeederAdapter`).
- [x] 1.5 Create `src/templates/backend/packages/o-auth/src/@bridges/providers/iam-client-reader.bridge.ts` (`IAM_CLIENT_READER` from `@bridges/iam/client/ports/iam-client-reader.token` → `OAuthClientReaderAdapter` from `@bridges/o-auth/client/adapters/o-auth-client-reader.adapter`). NOTE: cross-BC — token from iam, adapter from o-auth.
- [x] 1.6 Verify each new bridge file is byte-equivalent (modulo header) to its golden-reference counterpart in `aurora-catalyst/backend/src/@bridges/providers/`. All 5 diffs: MATCH.

## 2. Config registration — combined Identity entry + meta-package field

- [x] 2.1 In `src/generator/domain/config.ts`, extend `PackageDefinition` with an optional `members?: string[]` field (documented as: member template dirs copied before the meta-package installer runs).
- [x] 2.2 Add the combined entry `{ name: 'Identity (IAM + OAuth)', packageFolder: 'identity', members: ['iam', 'o-auth'] }` to `BACK_PACKAGES`, ALONGSIDE the existing `{ name: 'Authorization Code', packageFolder: 'authorization-code' }` entry. Keep AC — it is the satellite (aurora-hub) installer for apps that delegate auth to a remote hub, a distinct deployment role, not dead code.

## 3. Back handler — meta-package dispatch

- [x] 3.1 In `src/generator/handlers/back.handler.ts::addBackPackage`, resolve the selected `packageFolder` to its `PackageDefinition`. If `members` is present, `copyDirRecursive` each `packages/<member>` tree into the target; otherwise keep the single-tree copy.
- [x] 3.2 Reconcile the copy target and the installer cwd to the SAME directory (resolves design O2). Fix: resolve `resolvedWorkspaceDir = join(process.cwd(), 'backend')` and use it for BOTH `copyDirRecursive` destination and `runPackageInstaller` workspaceDir. Both functions accept absolute paths. Live run from monorepo root confirmed.
- [x] 3.3 Run `runPackageInstaller('identity', ...)` exactly once after all member copies complete.

## 4. Installer context — access to non-`src/` files (resolves design O1)

- [x] 4.1 Extend `PackageInstallerContext` (`src/generator/packages/package-installer.ts`) with a resolved `cwd: string` (the backend workspace dir), and populate it in `runPackageInstaller`.
- [x] 4.2 Confirm `.env` and `docs/` reads/writes can be done via the new `cwd` without `ctx.sourceFile` (which is `src/`-scoped and throws on missing paths). `setEnvValue(ctx.cwd, ...)` uses `fs` directly.

## 5. Package helpers — idempotent bridges-module + `.env` edits

- [x] 5.1 Add a helper in `src/generator/packages/package-helpers.ts` to wire `bridges.module.ts`: idempotently add named imports (`IamModule`, `OAuthModule`, the five bridge consts, the five tokens) and append unique elements to the `@Module` `imports`/`providers`/`exports` arrays (skip-if-present by `getText()` compare).
- [x] 5.2 Add a helper to author `@bridges/providers/index.ts` re-exporting the five bridge consts (`account-loader`, `credential-verifier`, `iam-bounded-context-seeder`, `iam-client-reader`, `iam-permission-seeder`).
- [x] 5.3 Add `setEnvValue(ctx, key, value)` helper: replace an existing `KEY = value` line in `<cwd>/.env` preserving any inline `# comment`, or append if absent; idempotent. Plain `fs` read-modify-write (not ts-morph).
- [x] 5.4 Not needed. O3 resolved: `aurora-hub/backend/src/app.module.ts` already imports `BridgesModule` in the clean scaffold (verified). No installer action required.

## 6. Identity installer

- [x] 6.1 Create `src/generator/packages/installers/identity.ts` with the default `PackageInstaller` export.
- [x] 6.2 Install the union of runtime deps: `ctx.install(['nestjs-i18n', '@nestjs/jwt', '@nestjs/passport', 'passport', 'passport-jwt'])`.
- [x] 6.3 Wire `@bridges/bridges.module.ts` via the §5.1 helper to the golden-reference shape (`imports: [OAuthModule, IamModule]`, the five bridge providers, the five token exports), preserving `@Global()`.
- [x] 6.4 Author `@bridges/providers/index.ts` via the §5.2 helper.
- [x] 6.5 Set `OAUTH_STRATEGY=local-provider` in `.env` via the §5.3 helper.
- [x] 6.6 Not needed (per §5.4 — BridgesModule already in app.module.ts).
- [x] 6.7 Does NOT edit `auth.decorator.ts`; does NOT run `catalyst keys`; does NOT run seeders.
- [x] 6.8 Prints a concise "Next steps" message (run `catalyst keys`, run `iam`/`o-auth` seeders, set key paths in .env).
- [x] 6.9 Calls `runGraphqlTypes(ctx)` LAST (after copies, after wiring).

## 7. Remove stale installers

- [x] 7.1 Delete `src/generator/packages/installers/iam.ts`.
- [x] 7.2 Delete `src/generator/packages/installers/o-auth.ts`.
- [x] 7.3 Grep confirmed no remaining import/reference to the deleted installers.

## 8. Documentation

- [x] 8.1 Update `docs/add.md`: document the "Identity (IAM + OAuth)" entry, that it installs iam + o-auth in local-provider mode, and the required post-install steps (`catalyst keys`, seeders, restart).
- [x] 8.2 Add a `CHANGELOG.md` entry for the new combined installer and the removal of the standalone iam/o-auth installers.

## 9. Build

- [x] 9.1 Run `pnpm build` in the CLI repo (compiles `dist/` AND copies `src/templates` → `dist/templates`; the runtime loads from `dist/`). Passes cleanly.

## 10. Tests (TDD where logic is hand-written)

- [x] 10.1 Unit-test the meta-package dispatch in `addBackPackage` (members expanded → both member dirs copied; cwd-guard throws with clear message when monorepo structure absent). `back-handler-meta-package.test.ts`.
- [x] 10.2 Unit-test the idempotent `bridges.module.ts` wiring helper against a fixture mirroring the scaffold's empty module: first run produces the golden shape; second run is a no-op (exact element count per @Module array). `package-helpers.bridges.test.ts`.
- [x] 10.3 Unit-test `setEnvValue`: existing line rewritten (comment preserved), absent line appended, second run byte-identical. `package-helpers.env.test.ts`.
- [x] 10.4 Unit-test the `@bridges/providers/index.ts` barrel author (five re-exports present). `package-helpers.barrel.test.ts`.
- [x] 10.5 All 27 tests pass. Scoped run: `npx mocha --forbid-only "test/generator/packages/**/*.test.ts"`.

## 11. Live verification (end-to-end)

- [x] 11.1 `aurora-hub` on `main` and clean (verified: `git status` → clean; no @api/iam etc).
- [x] 11.2 From monorepo root, ran built CLI: `catalyst add backend` → selected "Identity (IAM + OAuth)". Completed successfully.
- [x] 11.3 Confirmed: `@api/iam`, `@api/o-auth`, `@app/iam`, `@app/o-auth`, `@bridges/iam`, `@bridges/o-auth`, `@bridges/providers/*` all present in `backend/src/`.
- [x] 11.4 Confirmed: `@bridges/bridges.module.ts` matches golden-reference shape; `.env` has `OAUTH_STRATEGY = local-provider # options: none | aurora-hub | local-provider`.
- [x] 11.5 `pnpm build` in aurora-hub/backend: `$ nest build` — passes with zero TypeScript errors.
- [ ] 11.6 Post-install steps skipped (RSA keys would modify environment; seeders require live DB — both documented as required next steps).
- [x] 11.7 Re-ran `catalyst add backend` → Identity a second time: idempotency confirmed (no duplicate wiring, `.env` unchanged).

## 12. Validation gate

- [x] 12.1 `openspec validate add-identity-package-installer --strict` → `Change 'add-identity-package-installer' is valid`.
- [x] 12.2 HR-BRIDGES-001 compliance confirmed: `bridges.module.ts` exports only Symbol tokens (IAM_CLIENT_READER, CREDENTIAL_VERIFIER, ACCOUNT_LOADER, IAM_BOUNDED_CONTEXT_SEEDER, IAM_PERMISSION_SEEDER), no adapter class.

## 13. Adversarial-review remediations (post-dual-review surgical fixes)

- [x] 13.1 (#1) `formatWorkspaceFiles` helper added to `package-helpers.ts`; `identity.ts` calls it after `wireBridgesModule` + `authBridgesProvidersBarrel` to format both touched files with the consumer's Prettier — fixes `pnpm lint` failure in consumer repo.
- [x] 13.2 (#2) `back-handler-meta-package.test.ts` extended with real filesystem dispatch tests: both iam and o-auth files copied into `backend/`, destination confirmed = `join(cwd, 'backend')`, o-auth bridge file present.
- [x] 13.3 (#3) Idempotency tests in `package-helpers.bridges.test.ts` changed from `lessThan(4)` to exact `@Module` array element counts via ts-morph (`getElements().length`); new helper `getModuleArrayLength`. Now fail on any duplicate.
- [x] 13.4 (#4) `addBackPackage` validates `<resolvedWorkspaceDir>/src` exists before copying; throws clear error: "Run `catalyst add backend` from the monorepo root". Test added in `back-handler-meta-package.test.ts` (cwd guard suite). `docs/add.md` updated with cwd requirement.
- [x] 13.5 (#5a) `setEnvValue` escapes the `key` before building the RegExp; uses function form `replace(regex, () => newLine)` to prevent `$`-substitution in the value string.
- [x] 13.6 (#5b) `exports` array HR-BRIDGES-001 test now iterates ts-morph elements and asserts each matches `/^[A-Z][A-Z0-9_]*$/` — format-agnostic, catches a trailing-comma-less last element that the old `not.include('Adapter,')` would miss.
- [x] 13.7 (#6) REVERTED — `authorization-code` installer and template tree are KEPT, and its `BACK_PACKAGES` entry retained alongside Identity. AC is the satellite (aurora-hub) installer — a distinct deployment role from the local-provider hub (iam+oauth), and it is NOT stale (it already uses the restructured `@aurora/...` paths). An earlier draft wrongly deleted it as "dead code"; restored. Removing/superseding AC (vs the new `aurora-hub` strategy) is deferred to its own change.
- [x] 13.8 (#7) Dropped `--force` flag from `src/commands/add/index.ts` (flag and its examples/description entry removed); `addBackPackage` always overwrites.
- [x] 13.9 (#8) Spinner messages use `definition.name` ("Identity (IAM + OAuth)") instead of raw `packageFolder` ("identity"). `identity.ts` returns the "Next steps" banner as a string; `add` command prints it AFTER `spinner.succeed()`. Banner right-border aligned.
- [x] 13.10 `design.md` D3 corrected: removed false "byte-comparable / format pass not required" claim; replaced with explicit consumer-Prettier format step and required-cwd guard documentation.
- [x] 13.11 Build (`pnpm build`) passes after all changes.

## 14. Safe re-run: skip-existing default + `--force` reintroduction (D8)

- [x] 14.1 `copyDirRecursive` in `src/generator/handlers/handler-utils.ts`: added optional `force` param (default `false`); returns `string[]` of skipped dest paths. When `force=false` and dest file exists → skip and record; when `force=true` or file absent → `copyFileSync` (existing behavior). Skipped paths aggregated from recursive calls.
- [x] 14.2 Updated `newBackApp` (`back.handler.ts`) to pass `force=true` — preserves unconditional overwrite for application scaffolding (no behavior change).
- [x] 14.3 Updated `newFrontApp` (`front.handler.ts`) to pass `force=true` — same rationale.
- [x] 14.4 Updated `addBackPackage` (`back.handler.ts`): reads `flags.force ?? false`, passes it to each member `copyDirRecursive` call, aggregates `allSkipped`. After `runPackageInstaller`, if `allSkipped.length > 0 && !force`, appends `⚠ Skipped N existing file(s). Re-run with --force to overwrite them.` to the returned message.
- [x] 14.5 Updated `addFrontPackage` (`front.handler.ts`): renamed `_flags` → `flags`, passes `flags.force ?? false` to `copyDirRecursive`. Consistency with `addBackPackage`.
- [x] 14.6 Re-added `--force` / `-f` flag to `src/commands/add/index.ts` with real semantics. Added `<%= config.bin %> add backend --force` example.
- [x] 14.7 Updated `docs/add.md`: added `--force` to FLAGS; added idempotency section note about skip-existing + `--force`; added explanatory sentence about the lack of `.origin` reconciliation.
- [x] 14.8 Updated `CHANGELOG.md`: added `--force` / skip-existing entry under `### Added`.
- [x] 14.9 Updated `openspec/changes/add-identity-package-installer/design.md`: added D8 decision section documenting skip-existing-by-default + `--force` semantics and rationale.
- [x] 14.10 TDD tests written first (red → green):
  - `test/generator/handlers/copy-dir-recursive.test.ts`: 7 tests for `copyDirRecursive` copy semantics (force=false skip + skipped list; force=true overwrite; new-file copy; sub-directory aggregation; empty result when nothing skipped).
  - `test/generator/packages/back-handler-force-flag.test.ts`: 3 tests for `addBackPackage` force/skip behavior (pre-existing file preserved without force; skip notice in returned message; overwritten with force).
- [x] 14.11 Build (`pnpm build`) passes after all changes.
- [x] 14.12 Lint: 0 new errors introduced (6 pre-existing errors in `front.handler.ts` and `handler-utils.ts` remain unchanged).
