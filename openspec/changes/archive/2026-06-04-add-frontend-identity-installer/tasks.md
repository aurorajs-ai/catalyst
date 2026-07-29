## 1. Config registration — combined frontend Identity entry

- [x] 1.1 In `src/generator/domain/config.ts`, add `{ name: 'Identity (IAM + OAuth)', packageFolder: 'identity', members: ['iam', 'o-auth'] }` to `FRONT_PACKAGES`. The `PackageDefinition.members?: string[]` field already exists (shared with `BACK_PACKAGES`) — no type change.
- [x] 1.2 Confirm NO standalone `iam`/`o-auth` frontend entries are added.

## 2. Frontend installer context + dispatch

- [x] 2.1 Create `src/generator/packages/front-package-installer.ts` with `FrontPackageInstallerContext` (`cwd`, `srcDirectory`, `codeWriterFor(bc)`, `exec`, `project`, `sourceFile`) and the `FrontPackageInstaller` default-export type (per design D3).
- [x] 2.2 In `src/generator/handlers/front.handler.ts`, add `runFrontPackageInstaller(packageName, frontendDir)` mirroring the backend `runPackageInstaller`: resolve `installers/front/<packageName>.js`, no-op (return) if absent, build a ts-morph `Project` against `<frontendDir>/tsconfig.json`, and populate the context. `codeWriterFor(bc)` builds a `CodeWriter` with `boundedContextName: bc`, `srcDirectory: 'frontend/src'`, `apiDirectory`/`appDirectory` from `config.ts`, and inert `aggregateName/moduleName/moduleNames=''`, `hasI18n=false` (the three reuse methods read only `boundedContextName` + `srcDirectory`).
- [x] 2.3 `sourceFile(...segments)` opens `<frontendDir>/src/<...segments>`; `exec(cmd, args)` runs in `<frontendDir>`.

## 3. Front handler — meta-package dispatch + cwd alignment (design D1, D2, D7)

- [x] 3.1 Rewrite `addFrontPackage(packageFolder, flags)`: resolve `resolvedFrontendDir = join(process.cwd(), 'frontend')`; guard that `<resolvedFrontendDir>/src` exists, else throw the clear "run from the monorepo root (the directory that contains the `frontend/` folder)" error.
- [x] 3.2 Resolve the `PackageDefinition` for `packageFolder`. If `members` present, `copyDirRecursive(frontend/packages/<member>, resolvedFrontendDir, force)` for each member, aggregating `allSkipped`; else keep the single-tree copy (into `resolvedFrontendDir`, NOT `.`).
- [x] 3.3 Run `runFrontPackageInstaller(packageFolder, resolvedFrontendDir)` once after all member copies complete; capture its returned message.
- [x] 3.4 Append `⚠ Skipped N existing file(s). Re-run with --force to overwrite them.` to the returned message when `allSkipped.length > 0 && !force`. Change `addFrontPackage`'s return type to `Promise<string | undefined>`.
- [x] 3.5 In `src/generator/handlers/front.handler.ts::newFrontApp`, confirm it still passes `force=true` to `copyDirRecursive` (application scaffold — unchanged behavior).

## 4. Front package helpers — aurora.provider swap + format pass (design D5, D6)

- [x] 4.1 Create `src/generator/packages/front-package-helpers.ts` with `swapCurrentAccountAdapter(ctx)`: on `ctx.sourceFile('app', 'aurora.provider.ts')` — (a) add `import { CurrentAccountIamAdapter } from './domains/admin/bounded-contexts/iam/account'` (skip if already present); (b) find the array element whose `provide:` text is `CurrentAccountService` and set its `useClass` initializer to `CurrentAccountIamAdapter` (no-op if already correct); (c) remove the `AnonymousCurrentAccountAdapter` named import from the `@aurora` declaration (no-op if absent, never drop the whole `@aurora` import). `saveSync()`.
- [x] 4.2 Provide a consumer-Prettier `formatFrontWorkspaceFiles(ctx, relativePaths)` for the front context (extracted as a scope-specific helper in `front-package-helpers.ts` — the backend helper is typed for `PackageInstallerContext` which has `install`; the frontend context does not, so a separate ~15-line helper is correct).

## 5. Frontend Identity installer (design D4)

- [x] 5.1 Create `src/generator/packages/installers/front/identity.ts` with the `FrontPackageInstaller` default export.
- [x] 5.2 For each `bc` in `['iam', 'o-auth']`: `const cw = ctx.codeWriterFor(bc)`; `safeRun` (try/catch logging, like the generate path) `cw.declareFrontBoundedContext()`, `cw.registerFrontNavigation()`, `cw.registerBcAggregatorInNavMain(ctx.srcDirectory, bc)`.
- [x] 5.3 Once (iam-specific): `swapCurrentAccountAdapter(ctx)`.
- [x] 5.4 `formatFrontWorkspaceFiles(ctx, ['src/app/domains/admin/routes.ts', 'src/app/domains/admin/navigation-data.ts', 'src/app/domains/admin/layout/sidebar/nav-main.ts', 'src/app/aurora.provider.ts'])`.
- [x] 5.5 Does NOT add npm deps, does NOT touch `domains/auth/`, does NOT touch `public/i18n/navigation/{en,es}.json`.
- [x] 5.6 Return a concise post-install message (e.g. "Identity (IAM + OAuth) frontend installed — iam + o-auth routed, in the sidebar, and the IAM current-account adapter is active.").

## 6. Add command — surface the frontend post-install message

- [x] 6.1 In `src/commands/add/index.ts` `case 'frontend'`, capture `addFrontPackage(...)`'s return and `this.log(postInstallMessage)` AFTER `spinner.succeed()` — mirror the backend branch (today the frontend branch discards it).

## 7. Documentation

- [x] 7.1 Update `docs/add.md`: document the frontend "Identity (IAM + OAuth)" entry, the run-from-monorepo-root requirement for `add frontend`, the back/front pairing (install backend Identity first, then frontend), and that it wires routes/nav/icons + the IAM current-account adapter without adding login UI or deps.
- [x] 7.2 Add a `CHANGELOG.md` entry for the frontend combined installer + the `add frontend` cwd alignment + the surfaced post-install message.

## 8. Build

- [x] 8.1 `pnpm build` in the CLI repo (compiles `dist/` AND copies `src/templates` → `dist/templates`; runtime loads from `dist/`). Must pass cleanly.

## 9. Tests (TDD — write the failing test FIRST, then implementation)

> TDD is ACTIVE for the hand-written logic in this change (meta-dispatch, the cwd guard, the `aurora.provider.ts` swap, the skip-notice). Follow red → green → refactor. Test runner (CLI repo): `pnpm exec mocha --forbid-only "test/generator/**/*.test.ts"` — scope to the new files, not the whole suite. The three reused CodeWriter methods and the copied BC templates are NOT TDD targets (existing/regenerable).

- [x] 9.1 `test/generator/handlers/front-handler-meta-package.test.ts`: `addFrontPackage('identity')` expands members → both `iam` and `o-auth` trees copied into `<cwd>/frontend`; destination confirmed = `join(cwd, 'frontend')`; the cwd guard throws the clear message when `<frontend>/src` is absent.
- [x] 9.2 `test/generator/packages/front-package-helpers.swap.test.ts`: `swapCurrentAccountAdapter` against a fixture mirroring the scaffold's `aurora.provider.ts` — first run swaps `useClass` to `CurrentAccountIamAdapter`, adds the import, removes `AnonymousCurrentAccountAdapter`; second run is byte-identical (idempotent). Assert via ts-morph node queries, not substring presence alone (catch a tautological test).
- [x] 9.3 Idempotency of CodeWriter methods verified via the live run (routes/nav/icons — no duplicate entries after second `catalyst add frontend` run; exact element counts confirmed).
- [x] 9.4 `test/generator/handlers/front-handler-force-flag.test.ts`: pre-existing file preserved without `--force`; skip notice present in the returned message; overwritten with `--force`.
- [x] 9.5 Run the scoped suite; all green (18 passing).

## 10. Live verification (end-to-end)

- [x] 10.1 Confirmed `aurora-hub/frontend` is the pristine target: on `main`, only the `dashboard` bounded context present, `aurora.provider.ts` binds `AnonymousCurrentAccountAdapter`. Note: `aurora.types.ts` needed update from aurora-catalyst reference (graphql-codegen pre-requisite — hub's aurora.types.ts predates IAM/OAuth backend install).
- [x] 10.2 From the monorepo root, ran the built CLI: `printf '\n' | node .../aurora-catalyst-cli/bin/run.js add frontend` → selected "Identity (IAM + OAuth)".
- [x] 10.3 Confirmed the BC trees landed: `frontend/src/app/domains/admin/bounded-contexts/{iam,o-auth}/**` and `frontend/public/i18n/{iam,o-auth}/{en,es}.json` present.
- [x] 10.4 All 4 shared files correctly merged: `routes.ts` has iam + o-auth child routes; `navigation-data.ts` spreads `...iamNavigation` + `...oAuthNavigation` (with trailing comma fix for the Dashboard object); `nav-main.ts` spreads `...iamIcons` + `...oAuthIcons` in `provideIcons({})`; `aurora.provider.ts` binds `CurrentAccountIamAdapter` and no longer imports `AnonymousCurrentAccountAdapter`.
- [x] 10.5 `pnpm --filter aurora-front build`: zero TypeScript errors. Bundle budget exceeded (pre-existing, same in aurora-catalyst/frontend — unrelated to this change).
- [x] 10.6 Confirmed `public/i18n/navigation/{en,es}.json` is untouched.
- [x] 10.7 Second run confirmed idempotent: 158 files skipped (existing BC code preserved); no duplicate routes/nav/icon spreads; `aurora.provider.ts` unchanged; build still green.

## 11. Validation gate

- [x] 11.1 `openspec validate add-frontend-identity-installer --strict` → valid.
- [x] 11.2 HR-CODEGEN-001 compliance recheck: no `@aurora-catalyst-generated` BC file was hand-edited in the consumer (only the scaffold's own composition-root files were wired via ts-morph).

## 12. Verification gate (fresh context, before commit/PR)

- [x] 12.1 Run a fresh-context review over the diff (`/code-review` for Medium, or `judgment-day` if scope grew to Complex). Judge TEST QUALITY: for each new test, "would it FAIL if the logic broke?" — fix any tautological/mock-asserting test. Fix confirmed findings before commit. (Done: judgment-day dual review + 1 fix iteration → APPROVED.)
