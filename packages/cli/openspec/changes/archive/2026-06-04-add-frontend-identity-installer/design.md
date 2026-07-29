## Context

`catalyst add` has two scopes. The backend scope was reworked in the sibling change
`add-identity-package-installer` (archived `2026-06-04`): `addBackPackage` resolves a single
`<root>/backend` workspace dir, expands a meta-package's `members[]`, copies each member tree,
then runs a named installer once via `runPackageInstaller`. The frontend scope is still the
original copy-only shape and is the GAP this change closes.

**Verified current state (read the real files; do not re-litigate):**

- `addFrontPackage(packageFolder, flags)` (`src/generator/handlers/front.handler.ts:89-108`) is
  copy-only: `copyDirRecursive(src, '.', flags.force ?? false)`. There is NO frontend installer
  dispatch (no analog of `runPackageInstaller`). `FRONT_PACKAGES` is `[]`
  (`src/generator/domain/config.ts:342`). The `add` command's `frontend` branch
  (`src/commands/add/index.ts:65-79`) does NOT surface a post-install message (the backend branch
  does, line 54).
- `copyDirRecursive(src, dest, force=false)` (`handler-utils.ts:33`) SKIPS existing files by
  default and returns the skipped paths. So the four SHARED scaffold files
  (`routes.ts`, `navigation-data.ts`, `nav-main.ts`, `aurora.provider.ts`) are never overwritten
  by the copy — they MUST be merged via ts-morph.
- The frontend templates already ship the per-BC trees and lazy i18n:
  `src/templates/frontend/packages/{iam,o-auth}/src/app/domains/admin/bounded-contexts/<bc>/**`
  (routes, navigation, `<bc>-icons.providers.ts`, features, data-access, index barrels) +
  `public/i18n/<bc>/{en,es}.json`. No template additions are needed.
- The iam tree ships `account/data-access/current-account.adapter.ts` exporting
  `@Injectable() class CurrentAccountIamAdapter extends CurrentAccountService`, re-exported by
  `account/index.ts` (`export * from './data-access/current-account.adapter'`). So the import path
  `./domains/admin/bounded-contexts/iam/account` resolves `CurrentAccountIamAdapter` after copy.
- **Three reusable, idempotent `CodeWriter` methods** already exist (used by `catalyst generate
  front` via `safeRun(...)` in `addReferences`, `front.handler.ts:337-356`):
  - `declareFrontBoundedContext()` — NO args. Reads `this.boundedContextName` + `this.srcDirectory`;
    targets `<srcDirectory>/app/domains/admin/routes.ts`; appends a `{ path, loadChildren }` child;
    **idempotent** (returns early if `path: '<bc>'` already present, code-writer.ts:317).
  - `registerFrontNavigation()` — NO args. Reads `this.boundedContextName` + `this.srcDirectory`;
    targets `<srcDirectory>/app/domains/admin/navigation-data.ts`; adds the `<bc>Navigation` import
    + the `...<bc>Navigation` spread before `] satisfies`; **idempotent** (code-writer.ts:937,947).
  - `registerBcAggregatorInNavMain(srcDirectory, boundedContextName)` — TAKES args; targets
    `<srcDirectory>/app/domains/admin/layout/sidebar/nav-main.ts`; imports `<bc>Icons` from the
    copied `<bc>-icons.providers` and spreads `...<bc>Icons` into `provideIcons({})`; **idempotent**
    (code-writer.ts:720).
- The `CodeWriter` constructor (code-writer.ts:64-89) resolves its ts-morph `tsConfigFilePath` as
  `join(process.cwd(), opts.srcDirectory, '..', 'tsconfig.json')`, and every front method joins
  `process.cwd()` + `this.srcDirectory` + the relative target. So a `CodeWriter` built with
  `srcDirectory: 'frontend/src'` and run from the monorepo root resolves routes at
  `<root>/frontend/src/app/domains/admin/routes.ts` and tsconfig at `<root>/frontend/tsconfig.json`.
- Golden reference (`aurora-catalyst/frontend/`) confirms the post-install target shape of all four
  files. The scaffold baseline (`src/templates/frontend/application/`) ships the dashboard-only
  versions of the same four files, with the anchors the CodeWriter methods expect
  (`export default [...] satisfies Routes` with a layout-route `children[]`; `navMain: [...]
  satisfies NavItem[]`; inline `provideIcons({...})`; and the Anonymous `CurrentAccountService`
  provider as the last array element). The frontend workspace package name is `aurora-front`.
- Navigation i18n keys (IAM, OAuth, Accounts, Roles, BoundedContexts, Tenants, Permissions, Tags,
  Scopes, Applications, Clients, AccessTokens, RefreshTokens, AuthorizationCodes) are ALL already
  present in the scaffold's `public/i18n/navigation/{en,es}.json`. The installer does NOT touch
  navigation i18n.
- The hub frontend (`/Users/carlos/Projects/aurora/hub/aurora-hub/frontend/`) is on `main` with
  only the `dashboard` bounded context — the pristine verification target. The backend Identity is
  already installed there (sibling change). Frontend build is `pnpm --filter aurora-front build`
  (`ng build`).

## Goals / Non-Goals

**Goals:**

- One `FRONT_PACKAGES` entry "Identity (IAM + OAuth)" installs iam + o-auth into a clean Aurora
  frontend, wired (routes + nav + icons + IAM current-account) and compiling.
- Build a frontend installer dispatch (`runFrontPackageInstaller` + `FrontPackageInstallerContext`)
  mirroring the backend, and a frontend `identity` installer.
- REUSE the three existing idempotent CodeWriter methods (for BOTH members); add ONLY the one
  missing op — the `aurora.provider.ts` `CurrentAccountService` swap.
- Run-from-root cwd alignment: copy target and installer wiring target are the same
  `<root>/frontend` directory.
- Idempotent + safe under `--force` re-run; consumer-Prettier format pass on the wired files.

**Non-Goals:**

- **Backend** — untouched (sibling change owns it).
- **Standalone iam or o-auth frontend entries** — indivisible; not offered.
- **Login UI / auth flow** — ships in the scaffold (`domains/auth/`, `authenticationPasswordGuard`).
  Not added.
- **Template additions** — the per-BC trees + lazy i18n already ship. Nothing new copied.
- **Navigation i18n edits** — keys already seeded; not touched.
- **Generalizing the CodeWriter to a schema-less driver beyond what the three methods need** — the
  three methods already read only `boundedContextName` + `srcDirectory`; we feed those two.

## Decisions

### D1 — Meta-package on the frontend, dispatched by `addFrontPackage` (parity with backend D1)

**Decision.** Add `{ name: 'Identity (IAM + OAuth)', packageFolder: 'identity', members: ['iam',
'o-auth'] }` to `FRONT_PACKAGES`. `PackageDefinition` already carries the optional `members?:
string[]` field (added by the backend change — shared type in `config.ts`), so no type change is
needed. `addFrontPackage` resolves the selected `packageFolder` to its definition; if `members` is
present, it copies each `frontend/packages/<member>` tree into the resolved frontend workspace dir,
then runs `runFrontPackageInstaller('identity', ...)` once; otherwise it keeps the single-tree copy.

The `identity` packageFolder needs NO template directory of its own — the copy is entirely driven
by `members` (same as backend). The `add` command's `selectPackageDefinition` already maps
`PackageDefinition → { name, value }`, so the combined entry surfaces with zero command-layer
change to the select.

**Why over alternatives:** *Two standalone frontend entries* re-introduces the broken
account-less-shell footgun (o-auth without iam's adapter). *Installer copies both trees itself*
mixes "what to copy" with "how to wire" and duplicates `copyDirRecursive`; keep the copy in the
handler, the wiring in the installer — exactly the backend contract.

### D2 — Run-from-root cwd alignment (resolves the frontend analog of backend O2)

**Decision.** `addFrontPackage` resolves a single `resolvedFrontendDir = join(process.cwd(),
'frontend')` and uses it for BOTH the copy destination AND the installer's `srcDirectory`
(`join(resolvedFrontendDir, 'src')`). It guards that `<frontend>/src` exists and throws a clear
"run from the monorepo root (the directory that contains the `frontend/` folder)" error otherwise.

**Why.** The legacy `copyDirRecursive(src, '.')` assumed cwd == `frontend/`, but the CodeWriter
methods join `process.cwd()` + `srcDirectory`. If we kept copy-to-`.` while building the CodeWriter
with `srcDirectory: 'frontend/src'`, the copy would land relative to `process.cwd()` and the wiring
would resolve `<cwd>/frontend/src` — the exact copy-vs-cwd split the backend hit as O2. Aligning
both to `<root>/frontend` makes a single `catalyst add frontend` from the monorepo root correct for
copy AND wiring, and matches the backend UX ("run from the monorepo root"). This is a small,
deliberate behavior change to `add frontend`; it is recorded in `docs/add.md`.

**Note on `process.cwd()` coupling.** The three CodeWriter methods and the constructor read
`process.cwd()` directly (not an injected root). Since the command already runs at the monorepo
root, building the CodeWriter with `srcDirectory: 'frontend/src'` resolves every path correctly
with NO change to the CodeWriter. We do NOT refactor the CodeWriter's `process.cwd()` usage in this
change (out of scope, and the three methods are shared with `generate front`).

### D3 — Frontend installer context: a thin `CodeWriter`-driven contract, NOT a copy of the backend ts-morph context

**Decision.** Introduce `FrontPackageInstallerContext` (`src/generator/packages/
front-package-installer.ts`) and `runFrontPackageInstaller` (in `front.handler.ts`, mirroring the
backend `runPackageInstaller` location). The frontend wiring is driven by `CodeWriter`, not by raw
`ctx.sourceFile`, because the three reuse methods live on `CodeWriter`. The context shape:

```ts
export interface FrontPackageInstallerContext {
  /** Absolute frontend workspace dir (<root>/frontend) — for non-src files & prettier cwd. */
  cwd: string;
  /** srcDirectory relative token the CodeWriter expects, e.g. 'frontend/src'. */
  srcDirectory: string;
  /** Factory: build a CodeWriter bound to a given member bounded context. */
  codeWriterFor: (boundedContextName: string) => CodeWriter;
  /** Run a shell command in the frontend workspace dir (e.g. prettier). */
  exec: (cmd: string, args: string[]) => Promise<void>;
  /** ts-morph Project pre-configured with the frontend tsconfig (for the aurora.provider swap). */
  project: Project;
  /** Open a source file under <frontend>/src/<...segments>. */
  sourceFile: (...segments: string[]) => SourceFile;
}
export type FrontPackageInstaller =
  (ctx: FrontPackageInstallerContext) => Promise<string | undefined>;
```

`codeWriterFor(bc)` constructs a `CodeWriter` with the minimal options the three methods read —
`boundedContextName: bc`, `srcDirectory: 'frontend/src'`, and inert placeholders for the
schema-derived fields the three methods never touch (`aggregateName: ''`, `moduleName: ''`,
`moduleNames: ''`, `hasI18n: false`, `apiDirectory`/`appDirectory` from `config.ts`). This is the
crux of "driving the no-arg CodeWriter methods for the `add` path": the methods resolve the BC from
`this.boundedContextName`, which the factory sets — no module schema is required.

**Why a factory over a single CodeWriter:** `declareFrontBoundedContext()` /
`registerFrontNavigation()` resolve the BC from `this.boundedContextName`, so each member needs its
own CodeWriter instance bound to that BC. `registerBcAggregatorInNavMain` takes the BC as an
argument but is called on the same per-BC instance for symmetry. One factory call per member keeps
each instance single-purpose.

**Why not reuse the backend `PackageInstallerContext`:** it exposes `install`/`runGraphqlTypes`
semantics the frontend installer never uses and lacks the `codeWriterFor` surface. A separate, thin
front context is clearer than overloading the backend one.

**Installer file location.** `src/generator/packages/installers/front/identity.ts`, namespaced
under `front/` so it does not collide with the backend `installers/identity.ts`.
`runFrontPackageInstaller` resolves `installers/front/<packageFolder>.js`.

### D4 — The four shared files: three via CodeWriter (per member), one new op (iam only)

**Decision.** The frontend `identity` installer wires, in order:

1. For `bc` in `['iam', 'o-auth']` — `const cw = ctx.codeWriterFor(bc)`, then `safeRun`:
   `cw.declareFrontBoundedContext()`, `cw.registerFrontNavigation()`,
   `cw.registerBcAggregatorInNavMain(ctx.srcDirectory, bc)`. (Wrap in the same `safeRun` try/catch
   the generate path uses, so a single method's failure logs and continues rather than aborting the
   whole install.)
2. Once (iam-specific) — `swapCurrentAccountAdapter(ctx)`: the NEW op (D5).
3. `formatWorkspaceFiles(ctx, ['src/app/domains/admin/routes.ts', 'src/app/domains/admin/
   navigation-data.ts', 'src/app/domains/admin/layout/sidebar/nav-main.ts',
   'src/app/aurora.provider.ts'])`.

Routes/nav/icons reuse is verbatim — the three methods are already idempotent and already used by
`generate front`. The installer is just a different driver for them.

### D5 — `aurora.provider.ts` `CurrentAccountService` swap (the one NEW ts-morph op)

**Decision.** New helper `swapCurrentAccountAdapter(ctx)` in `front-package-helpers.ts`, operating
on `ctx.sourceFile('app', 'aurora.provider.ts')`:

1. **Add the import** `import { CurrentAccountIamAdapter } from
   './domains/admin/bounded-contexts/iam/account'` (idempotent: skip if a declaration for that
   module specifier already names `CurrentAccountIamAdapter`).
2. **Swap the provider `useClass`.** Locate the array element object literal whose `provide`
   property text is `CurrentAccountService` and set its `useClass` initializer to
   `CurrentAccountIamAdapter` (idempotent: no-op if already `CurrentAccountIamAdapter`). This
   targets the binding semantically by `provide:`, so it works whether the scaffold places the
   provider first or last in the array.
3. **Remove the dead `AnonymousCurrentAccountAdapter` named import** from the `@aurora` import
   declaration (idempotent: no-op if absent). Removing only the named import, never the whole
   `@aurora` declaration (the other named imports stay).

Position in the array is cosmetic and left as-is; the consumer-Prettier pass (D6) normalizes
formatting. The golden reference places the swapped provider right after the `AuthenticationService`
provider, but the binding works in any position — we do NOT move it (moving risks disturbing
unrelated array elements; semantic `provide:`-targeting is enough).

**Why ts-morph over regex:** the provider object spans multiple lines and the import list is
order-sensitive; ts-morph's `ObjectLiteralExpression`/`ImportDeclaration` APIs target the exact
nodes without brittle string matching, matching the backend `wireBridgesModule` approach.

### D6 — Consumer-Prettier format pass (reuse, do not reinvent)

**Decision.** Reuse the backend `formatWorkspaceFiles(ctx, relativePaths)` pattern: after the
ts-morph edits `saveSync`, run `ctx.exec('npx', ['prettier', '--write', ...the four files])` in the
frontend workspace cwd, wrapped so a Prettier failure warns and continues (cosmetic, must not abort
a correct install). The CodeWriter already has its own `formatSavedFiles()` (Prettier via
`prettier-engine`), but it formats with the CLI's bundled Prettier, not the consumer's
`prettier-plugin-organize-imports` + trailing-comma config — so a final consumer-Prettier pass over
all four files (including `aurora.provider.ts`, which the CodeWriter never touches) is the single
source of formatting truth. `front-package-helpers.ts` can re-export or duplicate the small helper;
prefer extracting the shared helper to a scope-agnostic module if trivial, else duplicate (it is
~8 lines).

### D7 — `--force` semantics + post-install message surfaced on the front branch

**Decision.** `addFrontPackage` reads `flags.force ?? false`, passes it to each member
`copyDirRecursive`, aggregates `allSkipped`, and appends the same
`⚠ Skipped N existing file(s). Re-run with --force to overwrite them.` notice to the installer's
returned message when `allSkipped.length > 0 && !force`. The idempotent wiring (the four shared
files) ALWAYS runs regardless of `--force`, so a no-`--force` re-run still re-asserts correct wiring
while preserving customized BC code. The `add` command's `frontend` branch is updated to capture and
`this.log(postInstallMessage)` AFTER `spinner.succeed()` — mirroring the backend branch, which today
the frontend branch does not do. `addFrontPackage`'s return type becomes `Promise<string |
undefined>` (was `Promise<void>`).

### D8 — Idempotency is inherited, not re-engineered

**Decision.** All three CodeWriter methods are already skip-if-present (verified line numbers in
Context). The new `swapCurrentAccountAdapter` op is written idempotent by construction (import-add
de-duped by module specifier + name; `useClass` swap is a set-to-target no-op when already correct;
Anonymous-import removal is a no-op when absent). No new idempotency machinery is needed; the spec
pins a second-run-is-a-no-op scenario for each surface.

## Risks / Trade-offs

- **[CodeWriter `process.cwd()` coupling]** → the three methods + the constructor read
  `process.cwd()` directly; if a future caller runs `add frontend` from somewhere other than the
  monorepo root, paths break. → Mitigation: the D2 guard validates `<frontend>/src` exists and
  throws a clear run-from-root error before any wiring; `docs/add.md` documents the requirement.
- **[`aurora.provider.ts` scaffold shape drift]** → the swap targets the provider by `provide:
  CurrentAccountService` and the Anonymous import by name; if a future scaffold renames the adapter
  or restructures the provider array, the swap silently no-ops. → Mitigation: a spec scenario pins
  the exact post-swap shape; the live verification (typecheck) catches a missed swap (the app would
  fail to resolve `CurrentAccountIamAdapter` or keep the anonymous account). If the scaffold no
  longer ships `AnonymousCurrentAccountAdapter`, the removal step is a harmless no-op.
- **[`safeRun` swallows a genuine wiring failure]** → reusing the generate-path `safeRun` try/catch
  means a CodeWriter method that throws is logged and skipped, potentially leaving a half-wired
  shell. → Mitigation: the live verification (typecheck/build) is the backstop; for a more
  defensive variant, the installer MAY collect skipped-method labels into the returned banner so the
  operator sees them (decided during apply — keep parity with generate's behavior unless verification
  shows a silent half-wire).
- **[Member copy order vs swap]** → the iam tree MUST be copied before `swapCurrentAccountAdapter`
  runs (the import path resolves a copied file) — guaranteed because the handler copies ALL members
  before invoking the installer (D1). A spec scenario asserts copy-then-install ordering.
- **[Prettier not installed / offline]** → `npx prettier` may hit the network or fail; → Mitigation:
  D6 wraps it as warn-and-continue; files are correct, only formatting may lag.
- **[Two `identity` installers (back + front)]** → name collision risk if both lived in
  `installers/`. → Mitigation: D3 namespaces the frontend installer under `installers/front/`.

## Migration Plan

1. Land the `FRONT_PACKAGES` entry + the `runFrontPackageInstaller` dispatch + the
   `FrontPackageInstallerContext` + `installers/front/identity.ts` +
   `front-package-helpers.ts` (`swapCurrentAccountAdapter`, format helper). Inert until selected.
2. Update `addFrontPackage` (meta dispatch, cwd alignment, force, return message) and the `add`
   command frontend branch (surface the post-install message).
3. `pnpm build` in the CLI repo (required — runtime loads from `dist/`; templates copied to
   `dist/templates`).
4. Live verification (see tasks): `catalyst add frontend` → "Identity (IAM + OAuth)" into the
   pristine `aurora-hub/frontend`, then `pnpm --filter aurora-front build`, then diff the four
   shared files vs the golden reference (`aurora-catalyst/frontend/`). Note: the interactive select
   needs a piped newline. Re-run to confirm idempotency.

**Rollback**: revert the `config.ts` entry (the meta-package disappears from the prompt). The new
installer/context/helper files are inert if left; the change is a single revertable commit set.

## Open Questions

- **O1 (apply)** — Should `swapCurrentAccountAdapter` move the provider to the golden-reference
  position (right after `AuthenticationService`) or leave it in place? Lean: leave in place
  (position is cosmetic; Prettier normalizes formatting; moving risks disturbing siblings). Confirm
  the diff-vs-golden during verification reads cleanly either way.
- **O2 (apply)** — Extract the `formatWorkspaceFiles` helper to a scope-agnostic module shared by
  back + front, or duplicate the ~8-line helper in `front-package-helpers.ts`? Lean: extract if the
  backend helper has no backend-only coupling (it takes `ctx.exec` + paths — looks scope-agnostic);
  else duplicate. Decide during apply against the real signatures.
- **O3 (apply)** — Does the live `aurora-hub/frontend` scaffold's `aurora.provider.ts` match the CLI
  application-template shape exactly (Anonymous import + last-element provider)? Verified against the
  CLI template; confirm against the actual hub file during the live run before trusting the swap.
