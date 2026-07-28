## Context

`@aurorajs.dev/core-back` is a library published to npm with its own semver, developed in a separate repository and consumed here through `link:../../aurora-core-back`. It is edited in the same sessions as this repo — the two move together — but every shared change has to be landed, published and ordered by hand across repositories.

The current state, measured rather than assumed:

```
aurora-catalyst/                          aurora-core-back/
├── node_modules/.pnpm/                   ├── node_modules/.pnpm/
│   └── @nestjs+common@11.1.19  ◄─┐       │   └── @nestjs+common@11.1.23 ◄─┐
├── backend/  ────────────────────┘       └── dist/  ─────────────────────┘
└── frontend/
        2 installs · 2 lockfiles · 15 duplicated peers · 2 ConfigService classes
```

pnpm keys its store by *resolved peers*, so two independent installs cannot share a copy even when versions match — 9 of the 15 duplicated peers are already at identical versions and still duplicated. Aligning versions is therefore not a fix; unifying the install is.

Constraints that shape the design:

- The npm artifact and its version line must not change. Other projects consume core-back from the registry and are not part of this migration.
- This repository is never deployed. It is the framework's development environment; real projects are scaffolded by the CLI as an app monorepo of `backend/` + `frontend/` that consumes core-back from npm. See D7.
- The product version line (root + backend + frontend, tagged `vX.Y.Z`, never published) is distinct from core-back's library version line (published, currently `2.1.2`).
- Of the five peers the consumer never declares, three (`exif-reader`, `lodash`, `sharp`) resolve inside the package because it also declares them as `devDependencies`; only `uuid` and `uuid-validate` are there because `.npmrc` sets `auto-install-peers=true`.

## Goals / Non-Goals

**Goals:**

- One install, one lockfile, one physical copy of every dependency core-back declares as a peer.
- Remove the cross-repository release train for changes that span the backend and the framework library.
- Convert the framework/solution boundary from a physical separation into a lint-enforced one, before the physical one disappears.
- Keep the published npm artifact, its shape and its version line exactly as they are.
- Leave live development at least as ergonomic as today, ideally better.

**Non-Goals:**

- `core-front` (phase 2), `aurora-catalyst-cli` and `aurora-json-schema` (deferred, no commitment), `aurora-core-common` (verified unused).
- Consuming core-back's sources instead of its build. Considered and rejected below; it stays available as a later ergonomic change.
- Reclassifying the five peers that are really plain dependencies (`sharp`, `lodash`, `uuid`, `uuid-validate`, `exif-reader`). Recorded as a follow-up.
- Fixing the exception-status defect by any means other than unification. If the acceptance test comes back red, unification is the fix; no filter or shim is introduced.

## Decisions

### D1 — Consume the built `dist` through `workspace:*`

`backend/package.json` moves from `link:../../aurora-core-back` to `workspace:*`; `pnpm-workspace.yaml` gains `packages/*`. Everything about how core-back is built and published stays as it is: `main`, `types`, `exports` and `files: ["dist"]` are untouched.

*Alternative considered — consume sources via tsconfig `paths`.* It removes the build step from the inner loop and makes cross-boundary refactors instant. Rejected for this change: core-back's code would be compiled by the backend's tsconfig, and NestJS dependency injection depends on the package's own `emitDecoratorMetadata` and target settings. It would also require a Jest `moduleNameMapper` in the backend and a separate `tsc` for publishing anyway. It changes the runtime shape to buy ergonomics, which is the wrong trade in a migration whose whole point is that the runtime becomes *more* predictable.

*Alternative considered — `yalc` or a local registry.* Resolves peers correctly by simulating a real install, but reintroduces a publish step into the inner loop for two packages developed in lockstep.

*Alternative considered — pnpm `injected` dependencies.* Designed for the inverse problem (isolating a package's peers). Unnecessary once both live in one workspace.

### D2 — The package lives at `packages/core-back/`

Explicit about what is publishable versus what is product, and leaves the obvious slot for `packages/core-front/` in phase 2. A root-level `core-back/` would be flatter but would blur that distinction with `backend/` and `frontend/`.

### D3 — History moves with `git subtree add`

Old commits are cited constantly when diagnosing (`c6f1dca`, `2293e06d`, `00e28026` were all consulted this week). A copy-paste import would lose that. Submodules were not considered: they reproduce the two-install problem this change exists to remove.

### D4 — The boundary rule lives in the PACKAGE's ESLint config

> **Corrected during apply.** This decision originally placed the rule in `backend/eslint.config.mjs`, reasoning that it describes a relation *between* backend and package. That was wrong on a mechanical detail: the backend's lint script globs `{src,apps,libs,test}/**/*.ts` **relative to `backend/`**, so it never visits `packages/core-back/**`. A rule declared there would evaluate nothing — it would have shipped as decoration. The rule must live where the constrained files are actually linted.

The rule is a `no-restricted-imports` block in `packages/core-back/eslint.config.mjs`, forbidding `**/backend/src/**` plus the solution's path aliases (`@app/*`, `@api/*`, `@bridges/*`, `@config/*`), with a message that names the constraint and points at the fix (declare a port, let the solution supply the adapter).

`eslint-plugin-boundaries` is *not* used here, for two reasons: it is not a dependency of the package (it is the backend's), and it would add nothing — the package declares no path aliases, so the only way to reach solution code is a relative path escaping the package, which a pattern expresses directly. The backend's existing cross-BC `boundaries` block stays untouched.

Verified by `scripts/framework-boundary.test.ts` (`pnpm test:boundary`), which writes a fixture into the package's `src/` and spawns ESLint from the package directory. It spawns rather than using the Node API deliberately: the config chain ends in `eslint-plugin-prettier`, and Prettier resolves *its* plugins relative to `process.cwd()`, so an in-process API run from the repo root fails on a plugin unrelated to the rule under test.

This is the same dependency direction `HR-PORTS-001` establishes for `@aurora ↔ app`, applied one level up at the package boundary. No Harness Rule is derogated or violated: the catalog's path patterns do not cover any file this change touches, because the import specifier `@aurorajs.dev/core-back` is identical before and after and no source file under a governed path changes.

### D5 — The two version lines stay separate, with an explicit guard

`scripts/bump-version.ts` hardcodes the three product `package.json` paths, so core-back is excluded by omission today. Omission is not a contract: a guard is added to `scripts/bump-version.test.ts` asserting that the bump list contains no publishable package. The failure message states why, so whoever trips it understands that publishing core-back with the product version would silently break its semver line.

### D6 — CI follows the existing path-filtered pattern

core-back ships no workflows of its own, so nothing is migrated — a job is added. It is filtered with `on: pull_request: paths:` exactly like `schema-drift-check.yml`, so unrelated pull requests do not run it.

### D7 — There is no deploy to adapt

> **Corrected during apply.** This decision originally treated the deploy as the change's biggest risk, on the assumption that `workspace:*` would break the server-side `pnpm install --prod --filter aurora-back`. The premise was wrong.

**This repository is never deployed.** It is the development environment for the framework and its standard modules. Real projects are scaffolded by the CLI as an app monorepo containing only `backend/` and `frontend/`, and those are what ship. Corroborated in the tree: `deploy-unified.yml` triggers only on `push` to `environments/**`, and `gh run list` reports it has never executed — an inherited template, not a live pipeline. It is left untouched.

The `link:../../aurora-core-back` specifier was therefore a local development convenience, not a deployment mechanism, which also settles the question of how the server resolved it: it never had to.

Scaffolded apps are unaffected, and this is the property that actually matters for the migration. The CLI templates declare registry ranges — `@aurorajs.dev/core-back: ^2.0.0` in `templates/backend/application/package.json`, `@aurorajs.dev/core-front: ^1.0.9` in the frontend one — so those projects install from npm and never encounter a workspace protocol. What they depend on is the published artifact, which this change leaves byte-identical in shape.

### D8 — The acceptance test targets update and delete, not `findById`

> **Corrected during review.** Choosing update/delete was necessary but not sufficient: reaching them **through the transports** still does not reach core-back's throws. The generated `IamUpdateTagByIdHandler` / `IamDeleteTagByIdHandler` pre-check with `findByIdService` and throw their OWN `NotFoundException`, imported from the consumer's `@nestjs/common` — the copy that was never duplicated. The spec was therefore split: a **group A** that calls the container-resolved `IamDrizzleTagRepository.updateById`/`.deleteById` DIRECTLY and asserts the rejected error is `instanceof` the backend's `HttpException` (the only assertion a second physical copy can break), and a **group B** that keeps the four transport cases for what they really cover — the handler's not-found path and its mapping per transport. For the aggregate repositories the throw sites live in `drizzle-catalyst.repository.ts` (`DrizzleCatalystRepository`), not `drizzle.repository.ts`.

The initial plan was a `findById` against a nonexistent id. Reading the source corrected it: core-back throws `NotFoundException` in the **update-by-id** and **delete-by-id** paths, where the repository loads the previous state for auditing. A `findById` would not reach those throws and the test would have passed for the wrong reason.

The test exercises both transports. The REST mechanism is verified — `BaseExceptionFilter` does `exception instanceof HttpException`, and its `isHttpError` fallback reads `err.statusCode`, which `HttpException` does not expose — so a core-back exception is routed to `handleUnknownError` and answered as 500. The GraphQL path goes through the Apollo driver and has **not** been executed; it may well tolerate the duplication. A green test is a legitimate, informative outcome and must be recorded as such, not "fixed" until it goes red.

### D9 — Test strategy and runners

The change is verified test-first: the acceptance test lands and runs *before* any migration step, so its result is observed against the current topology.

| What | Runner |
|---|---|
| Acceptance test, both transports | `pnpm --filter aurora-back test:e2e` |
| core-back suite (725 tests, 51 suites) from inside the monorepo | `pnpm --filter @aurorajs.dev/core-back test` |
| Version-line guard | `pnpm test:bump-version` |
| Boundary rule | `pnpm test:boundary` |
| Resolution singleton | `pnpm test:peer-singleton` — the diagnosis method (resolve from both sides, compare) committed as a script plus its tests |
| Backend typecheck | `npx tsc --noEmit -p tsconfig.json` inside `backend/`, expected to go from 1 error to 0 |

### D10 — Three mechanical corrections that a workspace forces

`packages/core-back/package.json` currently declares `"prepare": "husky && pnpm run build"`. In a workspace, a subpackage's `prepare` runs on every install and would try to initialise husky from a subdirectory while the root already runs it. It is reduced to the build.

`scripts/worktree-link.sh` exists, per its own header, because "core-back declares `@nestjs/*` as peerDependencies and anchors that peer to the store of a single consumer". That reason disappears with a single install, so the script is reduced to linking the gitignored local artifacts (`.keys`, `.env`).

The root `format` script was `pnpm -r run format`. With `packages/*` in the workspace that now sweeps the framework package too, rewriting 22 files that fail `prettier --check` today. It is scoped to the product workspaces instead — `pnpm --filter aurora-back --filter aurora-front run format` — rather than normalising the package once, for two reasons. The package's Prettier config loads `prettier-plugin-organize-imports`, which reorders and drops imports: in a package compiled with `emitDecoratorMetadata`, that is not a whitespace-only rewrite and would need its 725 tests re-argued, not just re-run. And it would break the byte-for-byte property of the subtree that D7 and the security-gate assessment (task 8.1) both rest on. The package keeps its own `pnpm --filter @aurorajs.dev/core-back format`, and its Prettier drift is part of the same backlog as its lint drift — worth its own change. An inclusion filter is used rather than an exclusion one (`!./packages/*`) because pnpm prints "No projects matched the filters" for a negated selector that matches nothing, which is exactly what a CLI-scaffolded app — backend plus frontend, no `packages/` — would see on every run.

## Risks / Trade-offs

- ~~The deploy breaks~~ → **retired**. See D7: this repository is never deployed.
- ~~How the current `link:` survives on the server is unknown~~ → **answered**: it never had to. The specifier was a local development convenience; nothing deploys this repository.
- **Peer versions converge and something depended on the higher one** → core-back resolved `@nestjs/common@11.1.23`, the backend `11.1.19`; one install picks one. Mitigation: run core-back's 725 tests from inside the monorepo before merging, and boot the backend.
- **`prepare` building on install slows or reorders CI** → Verify a clean clone plus `pnpm install --frozen-lockfile` reaches a runnable state, which is what the deploy pipeline does.
- **The old repository is archived too early and a hotfix has nowhere to land** → Archive only after the pull request is merged *and* one release has been published from the monorepo.
- **The acceptance test comes back green and the change looks unjustified** → It does not: the release train and the two configuration instances stand on their own. Record the result either way; a green test narrows the blast radius, which is knowledge worth having.
- **Trade-off accepted**: keeping `dist` consumption means cross-boundary refactors still require a rebuild. Bought deliberately in exchange for an unchanged runtime shape.

## Migration Plan

1. Land the acceptance test on the current topology and record its result (red or green).
2. `git subtree add` core-back into `packages/core-back/`, preserving history.
3. Wire the workspace: `pnpm-workspace.yaml`, `backend/package.json` to `workspace:*`, single `pnpm install`, regenerate the lockfile.
4. Apply the mechanical corrections (D10) and add the watcher to `pnpm dev`.
5. Verify: resolution singleton, backend typecheck at 0, core-back suite green, backend boots, acceptance test re-run.
6. Add the boundary rule and the version-line guard.
7. Add the CI job. No deploy adaptation is required (D7).
8. Merge. Publish one release from the monorepo. Only then archive `aurora-core-back` on GitHub.

**Rollback:** until step 8, reverting the branch restores the previous topology completely — the old repository is still live and its history is intact in both places. After step 8, rollback means unarchiving the repository, which is reversible but manual.

## Open Questions

- Should `sharp`, `lodash`, `uuid`, `uuid-validate` and `exif-reader` be reclassified from `peerDependencies` to `dependencies`? They have no singleton requirement and the consumer never declares them. The follow-up is not one problem but two: `sharp`, `lodash` and `exif-reader` are ALSO declared as `devDependencies` of the package, so they are double-declared and a consumer installing from npm gets neither declaration honoured as a runtime dependency; `uuid` and `uuid-validate` resolve today only because `.npmrc` sets `auto-install-peers=true`, and would vanish from the tree if that flag were dropped. Out of scope here, worth its own change.
