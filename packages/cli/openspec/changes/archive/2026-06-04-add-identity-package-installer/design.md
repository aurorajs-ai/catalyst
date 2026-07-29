## Context

`catalyst add backend` has two execution engines, both in
`src/generator/handlers/back.handler.ts`:

1. **Copy step** — `addBackPackage(packageFolder)` calls
   `copyDirRecursive(getBaseTemplatesDir()/backend/packages/<packageFolder>, '.')`.
   The package tree is laid out as `packages/<pkg>/src/@api/...`, `.../@app/...`,
   `.../@bridges/...`, `.../postman/...`, `.../test/...`, so the contents land at
   `./src/@api`, `./src/@app`, `./src/@bridges`, etc. The cwd MUST be the backend
   workspace root.
2. **Installer step** — `runPackageInstaller(packageFolder, 'backend', 'aurora-back')`
   dynamically imports `dist/generator/packages/installers/<packageFolder>.js` and runs
   its default export with a `PackageInstallerContext` (`exec`, `install`, `project`,
   `sourceFile`). `sourceFile(...segments)` is `project.addSourceFileAtPath(join(cwd,'src',...segments))`
   and **throws if the path does not exist**. The installer cwd is
   `join(process.cwd(), 'backend')`.

**Verified current state of the templates and golden reference:**

- The `iam` package template ships `@bridges/iam/{account,user,client,bounded-context,permission}`
  (adapters + ports + a barrel `@bridges/iam/index.ts` that re-exports the three tokens).
  The `o-auth` package template ships `@bridges/o-auth/client/adapters/o-auth-client-reader.adapter.ts`.
  The o-auth adapter imports `IamClientWithApplications, IIamClientReader` from
  `@bridges/iam/client/ports` — **proven cross-BC coupling**: o-auth cannot be installed
  without iam present.
- NEITHER package ships `@bridges/providers/*.bridge.ts` nor a wired `bridges.module.ts`.
  The application scaffold ships an **empty** `@bridges/bridges.module.ts`
  (`imports: []`, `providers: []`, `exports: []`). This is the GAP.
- `iam.module.ts` lives at `@api/iam/iam.module`; `o-auth.module.ts` at
  `@api/o-auth/o-auth.module`. The stale installers reference `@app/modules/...` — dead.
- `authentication.module.ts` binds `{ provide: ACCOUNT_LOADER, useExisting: AnonymousAccountLoaderAdapter }`
  by default so a no-IAM scaffold boots. The cross-BC `accountLoaderBridge`
  (`ACCOUNT_LOADER → IamAccountLoaderAdapter`) registered in `BridgesModule` is `@Global()`
  and overrides that anonymous binding at composition time — the installer does NOT edit
  `authentication.module.ts`.
- Golden reference (`aurora-catalyst/backend/src/@bridges`): `bridges.module.ts` is
  `@Global()`, `imports: [OAuthModule, IamModule]`,
  `providers: [iamClientReaderBridge, credentialVerifierBridge, accountLoaderBridge,
  iamBoundedContextSeederBridge, iamPermissionSeederBridge]`,
  `exports: [IAM_CLIENT_READER, CREDENTIAL_VERIFIER, ACCOUNT_LOADER,
  IAM_BOUNDED_CONTEXT_SEEDER, IAM_PERMISSION_SEEDER]`. Six provider files live under
  `@bridges/providers/` with an `index.ts` barrel.

## Goals / Non-Goals

**Goals:**

- A single `BACK_PACKAGES` entry "Identity (IAM + OAuth)" installs iam + o-auth in
  local-provider mode into a clean Aurora install and leaves it building.
- The `@bridges` composition root ends in the exact golden-reference shape (HR-BRIDGES-001
  compliant: tokens-only exports).
- Bridge `Provider` files are STATIC template files carried by the copy step; the
  installer's ts-morph work is limited to editing `bridges.module.ts` and `.env`,
  idempotently.
- The stale `iam.ts` / `o-auth.ts` installers stop existing.

**Non-Goals:**

- **Frontend** — no `FRONT_PACKAGES` entry, no Angular wiring. Separate future change.
- **Standalone iam or o-auth entries** — local-provider is indivisible; not offered.
- **Auto-running seeders or `catalyst keys`** — documented as post-install steps only.
- **aurora-hub strategy** (`OAUTH_STRATEGY=aurora-hub`) — out of scope; this installer
  targets local-provider. (The `none` and `aurora-hub` modes already work via the scaffold.)
- Reworking the `addBackPackage` cwd/workspace-dir handling beyond what the meta-package
  needs (see Risks — the `backend` vs `aurora-back` mismatch is recorded, not fixed here
  unless verification proves it blocks the happy path).

## Decisions

### D1 — Meta-package as an explicit manifest, dispatched by the back handler

**Decision.** Model `identity` as a **meta-package** whose member template directories
are declared in a manifest, and teach `addBackPackage` to expand it: copy each member
tree, then run the single `identity` installer once.

Shape (in `config.ts`):

```ts
export interface PackageDefinition {
  name: string;
  packageFolder: string;
  /** When set, packageFolder is a meta-package: these member template dirs are copied
   *  (in order) before the meta-package installer runs. */
  members?: string[];
}

export const BACK_PACKAGES: PackageDefinition[] = [
  { name: 'Identity (IAM + OAuth)', packageFolder: 'identity', members: ['iam', 'o-auth'] },
];
```

`addBackPackage` resolves the `PackageDefinition` for the selected `packageFolder`. If
`members` is present, it copies each member dir (`packages/iam`, `packages/o-auth`) into
`.`; otherwise it copies `packages/<packageFolder>` as today. Then it runs
`runPackageInstaller('identity', ...)` once. The `identity` template dir itself contains
**no `src/`** — it exists only to host the installer name (or, equally valid, `identity`
needs no template dir at all because the installer is resolved by name; the copy is
entirely driven by `members`). We will NOT create an empty `packages/identity/` tree.

**Why over alternatives:**

- *Installer copies both trees imperatively* (rejected as the sole mechanism): mixes
  "what to copy" with "how to wire", and `copyDirRecursive` lives in handler-utils, not
  in the installer context. Keeping the copy in the handler keeps the installer focused on
  ts-morph wiring + dependency install, matching the existing single-package contract.
- *Three real catalog entries (iam, o-auth, identity)* (rejected): re-introduces the
  standalone-install footgun the LOCKED DECISION forbids. Only the combined entry ships.

`addBackPackage` signature stays `(packageFolder, flags)`; the meta expansion is internal.
`select` in `commands/add/index.ts` already maps `PackageDefinition` → `{name, value}`,
so the combined entry surfaces with zero command-layer change.

### D2 — Bridge files are static template files; installer only edits `bridges.module.ts`

**Decision.** Ship `@bridges/providers/*.bridge.ts` + `index.ts` as static files in the
package templates (copied verbatim). The installer's ts-morph job on the composition root
is limited to populating the three arrays of the EXISTING (empty) `bridges.module.ts`:
`imports`, `providers`, `exports`, plus the required import statements and `@Global()`
preservation (already present in the scaffold).

**Bridge-file ownership** (which package tree carries which file):

| Bridge file | Token imported from | Adapter imported from | Owner package |
| --- | --- | --- | --- |
| `account-loader.bridge.ts` | `@aurora/...authentication/domain/ports` (ACCOUNT_LOADER) | `@bridges/iam/account/adapters` (IamAccountLoaderAdapter) | **iam** |
| `credential-verifier.bridge.ts` | `@aurora/...authentication/domain/ports` (CREDENTIAL_VERIFIER) | `@bridges/iam/user/adapters` (IamCredentialVerifierAdapter) | **iam** |
| `iam-bounded-context-seeder.bridge.ts` | `@bridges/iam/bounded-context/ports` | `@bridges/iam/bounded-context/adapters` | **iam** |
| `iam-permission-seeder.bridge.ts` | `@bridges/iam/permission/ports` | `@bridges/iam/permission/adapters` | **iam** |
| `iam-client-reader.bridge.ts` | `@bridges/iam/client/ports` (IAM_CLIENT_READER) | `@bridges/o-auth/client/adapters` (**OAuthClientReaderAdapter**) | **o-auth** |

Rule: a bridge file is owned by the package that owns the **adapter** it references (the
adapter is the file most likely to drift with that package). Four bridges reference iam
adapters → live in `packages/iam/src/@bridges/providers/`. `iam-client-reader.bridge.ts`
references the **o-auth** adapter → lives in `packages/o-auth/src/@bridges/providers/`.

**The `index.ts` barrel problem.** `@bridges/providers/index.ts` must `export *` from all
six files, but neither package alone owns all six. Two static barrels (one per package)
would collide on copy (last-writer-wins clobbers the other's exports). Resolution:
**the installer writes `@bridges/providers/index.ts`** as a generated barrel after both
member trees are copied (it re-exports the five bridge consts it knows it just wired).
This is the one bridge-related file the installer authors — and it authors a barrel of
re-exports, not the `Provider` logic, so the LOCKED DECISION ("do not generate the bridge
files imperatively") is honored. Each package still ships its own `*.bridge.ts` statically.

> Alternative considered: have each package ship a partial `index.ts` and have the
> installer **append** missing re-export lines idempotently. Rejected — appending to a
> copied-over file is more fragile than authoring the known-complete barrel once. The set
> of five exports is fixed and known to the installer.

### D3 — Idempotent edit of `bridges.module.ts` + mandatory consumer-Prettier format pass

The scaffold ships the empty module. The installer uses the existing code-writer drivers
(`ImportDriver`, `DecoratorDriver`, `ArrayDriver`) via small helpers in
`package-helpers.ts`. Idempotency is mandatory because `catalyst add backend` may be
re-run (e.g. after a partial failure):

- **Imports**: `ImportDriver.createImportItems` is additive-by-named-import; calling it
  twice for the same module+names must not duplicate. We rely on the driver's
  named-import de-dup (verify in apply; if absent, guard with a "named import already
  present" check before adding).
- **`@Module` array properties** (`imports`, `providers`, `exports`):
  `DecoratorDriver.addModuleDecoratorProperty` appends an element. Before appending each
  element the helper checks whether the array literal already contains an element whose
  text equals the target (string compare on `element.getText()`), and skips if so. This
  makes the whole wiring re-runnable.

Concretely the installer wires:

- `imports`: `OAuthModule` (`@api/o-auth/o-auth.module`), `IamModule` (`@api/iam/iam.module`).
- `providers`: `iamClientReaderBridge`, `credentialVerifierBridge`, `accountLoaderBridge`,
  `iamBoundedContextSeederBridge`, `iamPermissionSeederBridge` (imported from
  `@bridges/providers`).
- `exports`: `IAM_CLIENT_READER`, `CREDENTIAL_VERIFIER`, `ACCOUNT_LOADER`,
  `IAM_BOUNDED_CONTEXT_SEEDER`, `IAM_PERMISSION_SEEDER`. `ACCOUNT_LOADER` and
  `CREDENTIAL_VERIFIER` come from `@aurora/modules/authentication/domain/ports`; the
  three iam tokens come from the `@bridges/iam` barrel (matching the golden reference's
  `import { IAM_BOUNDED_CONTEXT_SEEDER, IAM_CLIENT_READER, IAM_PERMISSION_SEEDER } from '@bridges/iam'`).

**Format pass is REQUIRED — not optional.** The ts-morph `Project` is configured with
`useTrailingCommas: false` (among other settings) and its import-ordering algorithm
differs from `prettier-plugin-organize-imports`. A consumer repo that uses
`eslint-plugin-prettier/recommended` with `prettier/prettier: 'error'` (which is the
standard Aurora hub setup) WILL fail `pnpm lint` on the ts-morph-emitted
`bridges.module.ts` without an explicit format pass.

**Fix applied (identity installer, step 4):** after `wireBridgesModule` + `authBridgesProvidersBarrel`
save their files via `saveSync()`, the installer calls
`formatWorkspaceFiles(ctx, ['src/@bridges/bridges.module.ts', 'src/@bridges/providers/index.ts'])`
which executes `npx prettier --write <files>` in the consumer's workspace cwd. This uses
the consumer's own Prettier binary and config (including `prettier-plugin-organize-imports`
and trailing-comma settings), so the output is byte-for-byte equivalent to what the
consumer's `pnpm lint` would produce.

**Required cwd for `addBackPackage`:** `catalyst add backend` MUST be run from the
**monorepo root** — the directory containing the `backend/` workspace folder. The
function validates that `join(process.cwd(), 'backend', 'src')` exists before attempting
any copy or installer operation. If the directory is absent, a clear error message is
thrown: "Run `catalyst add backend` from the monorepo root (the directory that contains
the `backend/` folder)."

`declareBackPackageModule` is NOT used for `IamModule`/`OAuthModule` here — those go into
`BridgesModule` (the composition root), not `app.module.ts`. `app.module.ts` imports
`BridgesModule` already (scaffold invariant — verify in apply; if the scaffold does not
yet import `BridgesModule` in `app.module.ts`, the installer adds it idempotently).

### D4 — `.env` handling: `OAUTH_STRATEGY=local-provider`, idempotent line rewrite

The consumer `.env` already contains an `OAUTH_STRATEGY = ...` line (scaffold default
`none`; the CLI's `env/.env` template ships `none`). The installer rewrites that single
line in place to `local-provider`, preserving the trailing `# options: ...` comment and
surrounding lines. `.env` is NOT a TypeScript file, so it is handled with a plain
read-modify-write (regex on the `OAUTH_STRATEGY` key), NOT ts-morph. New helper
`setEnvValue(ctx, key, value)` in `package-helpers.ts` (or a small `env` util):

- If the key line exists → replace its value, keep any inline comment.
- If absent → append `OAUTH_STRATEGY = local-provider` at EOF.
- Idempotent: re-running yields the same file.

The `.env` lives at the installer cwd root (`<cwd>/.env`), reachable without `src/`.
`ctx.sourceFile` cannot open it; the helper reads the file via `fs` using `project`'s base
or an explicit path derived from the installer cwd. **Open question O1** records the
cleanest way to hand the installer the cwd for non-`src` files.

### D5 — RSA keys and seeders are documented post-install steps (not auto-run)

local-provider needs an RSA keypair (`OAUTH_PRIVATE_KEY_PATH`, `OAUTH_PUBLIC_KEY_PATH`)
and seeded bounded contexts / permissions / an initial account to actually log in. Per the
LOCKED DECISIONS these are NOT auto-run by `add`:

- **Keys**: the installer prints (and `docs/add.md` documents) `catalyst keys` as a
  required next step. We do NOT shell out to it from the installer — key generation is a
  deliberate, environment-specific act, and running it silently inside `add` would
  surprise CI and overwrite existing keys.
- **Seeders**: `docs/add.md` documents running `iam.seeder` and `o-auth.seeder` (e.g.
  `pnpm --filter aurora-back seeder` per the project's seeder entrypoint) as a post-install
  step. The installer does not run them — seeding mutates the database and belongs to the
  operator, not the scaffolding tool.

A concise "Next steps" block is printed by the installer (via `ctx.exec` echo or a
returned message surfaced by the spinner) AND written to `docs/add.md`.

### D6 — GraphQL types regen ordering

`runGraphqlTypes(ctx)` (`npx ts-node generate-typings`) runs **last**, after both member
trees are copied and after `bridges.module.ts` / `.env` are wired. The new `@api/iam` and
`@api/o-auth` GraphQL schemas must be on disk before the typings generator runs, otherwise
the adapters that import from `@api/graphql` (e.g. `IamAccount` in
`iam-account-loader.adapter.ts`) will not type-check. Running it last also means the
generator sees the complete schema set in one pass.

### D7 — Fate of the stale installers: delete

`src/generator/packages/installers/iam.ts` and `o-auth.ts` are **deleted**. They target a
dead layout, crash on `sourceFile()`, and there is no standalone iam/o-auth entry to drive
them. Keeping them as "repurposed" stubs would invite a future `BACK_PACKAGES` entry to
re-enable a broken standalone path. Their useful logic (dependency lists, `runGraphqlTypes`
ordering) is absorbed into `identity.ts`. The combined dependency install is the union:
`nestjs-i18n`, `@nestjs/jwt`, `@nestjs/passport`, `passport`, `passport-jwt`.

### D8 — Skip-existing by default + `--force` reintroduction (safe re-run of `add`)

**Decision.** `copyDirRecursive` gains an optional `force` parameter (default `false`).
When `force=false` and a destination file already exists, the file is SKIPPED (not copied)
and its path is collected in a returned `string[]`. When `force=true`, the previous
unconditional overwrite behaviour is preserved. `addBackPackage` and `addFrontPackage`
pass `flags.force` to each `copyDirRecursive` call; `newBackApp` / `newFrontApp`
(application-scaffold copies into a fresh `catalyst new` dir) pass `force=true`
unconditionally so their existing behaviour is unchanged.

**Why.** Unlike `catalyst generate`, `catalyst add` has NO `.origin` reconciliation
safety net. Before this decision, re-running `add` blindly clobbed any user
customizations in the copied BC source (`@app/iam/**`, `@app/o-auth/**`,
`@bridges/{iam,o-auth}/**`, DTOs, handlers, services). The idempotent wiring
(`bridges.module.ts`, `.env`, `@bridges/providers/index.ts`) is UNAFFECTED by the
`force` flag — it always runs, so a no-`--force` re-run still re-asserts correct
wiring while preserving customized BC code.

**Skip report.** When `allSkipped.length > 0 && !force`, `addBackPackage` appends a
visible warning to the installer's post-install banner:
`⚠ Skipped N existing file(s). Re-run with --force to overwrite them.`
This prevents silent partial installs.

**`--force` / `-f` flag.** Re-added to `src/commands/add/index.ts`
(`Flags.boolean({ char: 'f', default: false, description: 'Overwrite files that
already exist (default: skip existing files).' })`). It was previously removed in
remediation 13.8 (the old flag had no real semantics; this re-addition gives it
real semantics via the copy-step `force` parameter).

## Risks / Trade-offs

- **[Workspace-dir mismatch: `backend` vs `aurora-back`]** → `addBackPackage` hardcodes
  `runPackageInstaller(packageFolder, 'backend', 'aurora-back')`: installer cwd is
  `<root>/backend`, pnpm filter is `aurora-back`. The verified live target
  (`aurora-hub`) has its backend workspace folder named `backend/` with package name
  `aurora-back` — so the hardcoded pair happens to match. But `copyDirRecursive(src, '.')`
  copies to `process.cwd()`, NOT to `<root>/backend`. So the COPY lands wherever the user
  ran the command, while the INSTALLER operates on `<root>/backend`. If the user runs
  `catalyst add backend` from the monorepo root, the copy lands at `./src/...` (root, wrong)
  but the installer reads `<root>/backend/src/...` (right, but empty → `sourceFile` throws).
  **Mitigation**: the verification task runs from `aurora-hub/backend/` (cwd = backend
  workspace root) so both copy and installer resolve to the same place — `process.cwd()` is
  `.../backend`, copy → `.../backend/src`, installer cwd → `.../backend/backend` ❌. This
  exposes a latent inconsistency. **The apply phase MUST reconcile the copy target and the
  installer cwd to the same directory** (simplest: copy to the same `workspaceDir` the
  installer uses, or run both relative to `process.cwd()` and drop the extra `backend`
  join). Recorded as O2 — must be resolved during apply with a live run, not guessed.
- **[`@bridges/providers/index.ts` barrel authored by installer]** → if a future bridge is
  added to a package as a static file, the installer's hand-authored barrel won't re-export
  it until the installer is updated. → Mitigation: the barrel content is a small, explicit,
  reviewed list co-located with the wiring; a spec scenario pins the five expected exports.
- **[Re-run / `--force` duplicates wiring]** → mitigated by D3 idempotency (skip-if-present
  on every import and array element). A spec scenario asserts a second run is a no-op.
- **[Templates drift from golden reference]** → the `@bridges/providers/*.bridge.ts` files
  are copied verbatim from the verified golden reference; a spec scenario asserts each
  shipped bridge file matches the golden import/`useExisting` shape (token, adapter path).
- **[`generate-typings` failure mid-install]** → if typings regen fails the install is
  left partially wired. → Mitigation: typings run LAST (D6), so all source is already on
  disk; a failed typings run can be re-run manually (`npx ts-node generate-typings`) and the
  rest of the install is idempotent.
- **[i18n / passport dependency install hits network]** → `ctx.install` shells `pnpm add`;
  offline or registry-down environments fail. → Mitigation: documented prerequisite;
  out of this change's control.

## Migration Plan

1. Land template additions (`@bridges/providers/*.bridge.ts` + per-package files) — inert
   until referenced.
2. Add the `Identity (IAM + OAuth)` entry + `members` field; rewrite `addBackPackage` for
   meta-package dispatch; add `identity.ts`; delete `iam.ts`/`o-auth.ts`.
3. `pnpm build` (required — `dist/` is what the runtime loads; templates are copied into
   `dist/templates`).
4. Live verification: run `catalyst add backend` → "Identity (IAM + OAuth)" into a clean
   `aurora-hub` (on `main`), then `pnpm build`/typecheck the consumer backend. Run the
   documented post-install steps (`catalyst keys`, seeders) and a smoke login if feasible.

**Rollback**: revert the `config.ts` entry (the meta-package disappears from the prompt);
the template `@bridges/providers` files and the deleted stale installers are harmless if
left, but the change is a single revertable commit set.

## Open Questions

- **O1** — Cleanest way to give the installer access to non-`src/` files (`.env`,
  `docs/`): extend `PackageInstallerContext` with a `cwd: string` (the resolved workspace
  dir) and/or a `rootFile(...segments)` helper, OR keep `.env` handling in the handler
  (outside the installer) right after the installer returns. Lean: add `cwd` to the
  context — minimal, and the `.env` edit clearly belongs to the installer's responsibility.
- **O2** — Reconcile the copy-target vs installer-cwd inconsistency (see Risks). Decide
  during apply with a live run: most likely copy into the same `workspaceDir` the installer
  resolves, so a single `catalyst add backend` from the monorepo root works for both steps.
- **O3** — Does the scaffold's `app.module.ts` already import `BridgesModule`? If not, the
  installer must add it idempotently. Confirm against a fresh scaffold during apply.
