## Why

`@aurorajs.dev/core-back` is developed in lockstep with this repo but lives in a separate one, consumed via `link:../../aurora-core-back`. That split costs us twice. It forces a hand-coordinated release train — retiring the `encrypted` property type took four repos, four cycles and a documented mandatory ordering ("core-back FIRST, the CLI templates are gated on this symbol"), and the coordination already failed (commits left hanging off an already-merged branch, a publish accumulating three changes). And because pnpm keys its store by resolved peers, two independent installs can never share a copy: of the 20 peers core-back declares, **zero** are shared with the backend, 15 are duplicated (6 at different versions), and 5 are not declared by the consumer at all.

The duplication is not theoretical. Measured on the current tree:

- Two distinct `ConfigService` classes at runtime (`A === B` → `false`). DI survives only because `DrizzleConfigModule` imports its own `ConfigModule`, which leaves **two configuration instances**: core-back's has an empty `internalConfig` and works purely by falling through to `process.env`. Any future `load: [registerAs(...)]` or coercing `validationSchema` would be invisible to core-back.
- `backend/src/main.ts:85` does not typecheck (TS2345, *"Types have separate declarations of a private property `internalConfig`"*) — the last remaining typecheck error in the backend.
- An exception constructed inside core-back is **not** `instanceof` the consumer's `HttpException`, and exposes no `statusCode`, so the installed `BaseExceptionFilter` would route it through `handleUnknownError` and degrade it to a generic 500. core-back throws 49 Nest exceptions; for the aggregate repositories the throw sites are `drizzle-catalyst.repository.ts:396` and `:603`, on the **update** and **delete** by-id paths.

## What Changes

- `aurora-core-back` is integrated into this monorepo as the workspace package `packages/core-back/`, with history preserved via `git subtree add`. The original repo is archived (read-only) on GitHub afterwards.
- `backend/package.json` switches `"@aurorajs.dev/core-back": "link:../../aurora-core-back"` to `"workspace:*"`; `pnpm-workspace.yaml` gains the `packages/*` entry. One install, one lockfile, one physical copy of every peer.
- Consumption stays on the **built `dist`** (`main`/`types`/`exports`/`files` unchanged), so the npm artifact is byte-for-byte the same shape. Consuming sources via tsconfig paths was considered and rejected: it would recompile core-back with the backend's tsconfig, and NestJS DI depends on its own `emitDecoratorMetadata` settings.
- `pnpm dev` gains core-back's `tsc --watch` via the existing `concurrently` setup. Today that watcher has to be started by hand in the other repo, so live development gets **better**, not worse.
- `packages/core-back/package.json` drops `husky` from its `prepare` script (the root already runs it; in a workspace a subpackage `prepare` runs on every install and would try to initialise husky from a subdirectory).
- A `no-restricted-imports` rule in the package's own ESLint config forbids `packages/core-back/**` from importing `backend/src/@app/**`, converting the framework/solution boundary from a physical separation into a lint-enforced one before the physical one disappears.
- `scripts/worktree-link.sh` is slimmed down: its stated reason for existing ("core-back declares `@nestjs/*` as peerDependencies and anchors that peer to a single consumer's store") no longer applies. It keeps only the `.keys` / `.env` linking.
- An explicit guard is added to `scripts/bump-version.test.ts`: the product version line (root + backend + frontend, tagged `vX.Y.Z`, never published) must never sweep in a publishable package. core-back keeps its own library semver.
- A CI job runs core-back's suite, path-filtered, following the existing `schema-drift-check.yml` pattern.
- **First task, before any migration step**: an acceptance test that triggers a `NotFoundException` from core-back's Drizzle repository (an update-by-id and a delete-by-id against a nonexistent UUID) and asserts the resulting status over **both** REST and GraphQL. The mechanism is verified for REST's `BaseExceptionFilter`; the GraphQL pipeline goes through the Apollo driver and has not been executed. A green result is a legitimate outcome and narrows the blast radius; a red result confirms a production bug and the test becomes the regression guard.

Not in scope: `core-front` (phase 2), `aurora-catalyst-cli` and `aurora-json-schema` (deferred, no commitment), `aurora-core-common` (verified unused — zero references in `backend/src`, `frontend/src` and every `package.json`).

## Capabilities

### New Capabilities

- `core-back-workspace-package`: core-back as a first-class workspace package — single dependency resolution for every declared peer, the dev/build/watch flow, npm publication from a subdirectory, and the separation between the product version line and the library version line.
- `framework-solution-boundary`: the lint-enforced import boundary that keeps framework code (`packages/core-back/`) from depending on solution code (`backend/src/@app/`) once they share a repository.

### Modified Capabilities

None. No existing capability's requirements change — this is a build-topology and dependency-resolution change.

## Business rules affected

- `BR-PROD-POSITION-005` — **mantiene**. Documents `404 NotFound` for a nonexistent position on manual close. Referenced, not modified: the acceptance test determines whether any documented 404 is currently being degraded to 500 by the duplicated `HttpException` class. If it is, this change restores the documented behaviour rather than altering the rule.
- `BR-BPP-SUPPLIER-DOCUMENT-003` — **mantiene**. Same reasoning: documents `404 NotFound` for a soft-deleted document.
- `BR-HUB-APP-001` / `BR-HUB-APP-002` — **mantiene**. Document `NotFoundException` before opening the transaction on delete. These are thrown by handlers under `backend/src/@app/**`, which import from the consumer's own `@nestjs/common`, so they are expected to be unaffected; listed because the acceptance test may prove otherwise.

No rule is contradicted, derogated or extended. No new rules are declared.

## Harness rules applicable

None. No active Harness Rule's `byPath` pattern matches the paths this change touches: `packages/core-back/**` (new), `pnpm-workspace.yaml`, root and `backend/package.json`, `backend/eslint.config.mjs`, `backend/test/acceptance/**`, `scripts/**` and `.github/workflows/**`. The catalog's patterns cover `backend/src/@api|@app|@bridges|@aurora/**` and `frontend/src/**`, none of which change: the import specifier `@aurorajs.dev/core-back` is identical before and after, so no source file under a governed path is modified.

## Impact

**Repositories.** `aurora-core-back` stops being a development target and is archived; its history moves into `packages/core-back/` via subtree. Anyone installing `@aurorajs.dev/core-back` from npm is unaffected — the published artifact and its version line are unchanged. That covers every real consumer: this repository is never deployed, and CLI-scaffolded apps declare registry ranges rather than a workspace protocol.

**Dependency tree.** One install replaces two. Every one of the 15 declared peers the backend can resolve collapses to a single physical copy — `pnpm test:peer-singleton` reports 15 SHARED, 0 DUPLICATED. The 5 peers the consumer never declared (`sharp`, `lodash`, `uuid`, `uuid-validate`, `exif-reader`) do not resolve from the backend at all: their only copies sit inside `packages/core-back/node_modules` — `sharp`, `lodash` and `exif-reader` because the package also declares them as `devDependencies`, `uuid` and `uuid-validate` because `auto-install-peers=true` installed them. Whether they should be `dependencies` rather than `peerDependencies` is noted but out of scope here.

**Developer workflow.** `pnpm install` at the root now builds core-back (its `prepare`). `pnpm dev` starts its watcher alongside back and front. Worktrees keep working with a much smaller `worktree-link.sh`.

**Verification surface.** Backend typecheck must reach 0 errors (from 1). core-back's 725 tests (51 suites) must stay green from inside the monorepo. Success is measured with the same method used in the investigation, now committed as `pnpm test:peer-singleton`: every peer both sides can resolve must resolve to the same file.
