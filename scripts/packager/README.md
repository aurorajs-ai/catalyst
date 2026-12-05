# Packager

Publishes the CLI's scaffold and package trees from this monorepo into `packages/cli/src/templates/`.
`.github/workflows/cli-template-drift-check.yml` regenerates them on every pull request and fails when
the committed mirror differs.

```sh
node scripts/packager/publish.mjs            # regenerate the mirror
node scripts/packager/publish.mjs --dry-run  # list what would run
pnpm test:packager                           # this folder's tests
```

## What runs, in order

| Step | Source | Output under `packages/cli/src/templates/` |
| --- | --- | --- |
| `monorepo.mjs` | the monorepo root (`.claude/`, `CLAUDE.md`, `blueprint/harness-rules/`, `scripts/`, ...) | `monorepo/` |
| `backend/application.mjs` | `backend/`, without its bounded contexts | `backend/application/` |
| `frontend/application.mjs` | `frontend/`, without its bounded contexts | `frontend/application/` |
| `publishPackage` (`lib/package-pipeline.mjs`), once per name in `MANIFEST_PACKAGES` of `publish.mjs` (`kind: framework` only) | `blueprint/packages/<package>.yaml` | `{backend,frontend}/packages/<package>/`, `backend/{business-rules,manual,module-definitions}/<bc>/`, `frontend/navigation-i18n/<package>/` |

## Which workflows reach a project

`monorepo.mjs` copies three workflows, byte-equal, because a generated project needs them as they are:

- `.github/workflows/backlog-graph.yml` refreshes the `board:graph` holder task `catalyst new` creates.
- `.github/workflows/business-rules-check.yml` validates the business rules, the process catalogs and
  the manual on every pull request.
- `.github/workflows/schema-drift-check.yml` fails a pull request that changes a `*.schema.ts` without
  its Drizzle migration (`pnpm db:check`).

All three must stay generic: an edit that points at a file only this repository has breaks every project on
its next `catalyst upgrade`. Every other workflow tests this repository's own packages and stays here.
A new mirrored workflow also goes into the `paths` of `cli-template-drift-check.yml`;
`drift-check-paths.test.mjs` fails until it does.

## How a package is published

A package is whatever its manifest declares, and nothing else:

1. The manifest set is validated by the CLI's own validator (`packages/cli/src/generator/domain/package-manifest.ts`); the packager imports it instead of restating the rules.
2. A bounded context declared by two manifests, or a declared path inside a bounded context the package does not own, stops the run naming the manifest and the path.
3. Each declared path of each half must exist; a missing one is an error. The manifest is copied into the tree as `package.yaml`.
4. The business rules, the manual (with the `CONTEXT.md`, `processes.yaml` and `actions.yaml` of `blueprint/<bc>/` at its root when present; `SIDECAR_ROOT_FILES` in `lib/manual-sidecar.mjs`) and the module definitions (the top-level `blueprint/<bc>/*.module.yaml`, byte-identical; `lib/module-definitions-sidecar.mjs`) of the package's own bounded contexts, and the navigation i18n fragment, are written beside the tree.

## Routing by `kind`

The manifest's `kind` decides the destination, and nothing defaults it:

- `framework` goes to the CLI template mirror (`templatesRoot`, `packages/cli/src/templates/`).
- `framework-solution` never reaches the mirror, so it never reaches the public tarball.
  `publishPackage({ name, solutionRoot })` writes it, with the same layout (`backend/packages/<name>/`
  with `package.yaml`, `frontend/packages/<name>/`, `backend/{business-rules,manual,module-definitions}/<bc>/`,
  `frontend/navigation-i18n/<name>/`), into the `solutionRoot` the caller passes, which is the root of
  the solution's own repository. Without `solutionRoot` it fails naming the manifest and writes nothing.
  Listing a solution in `MANIFEST_PACKAGES` therefore fails the run at the source, by design.

### Releasing framework solutions

`pnpm release:cli` publishes the solutions after the npm publish succeeds, one per `framework-solution`
manifest (`frameworkSolutions` of `releasePackage` in `scripts/release-helpers.ts`, built from the
manifests in `scripts/release-cli.ts`). For each one it clones the manifest's `repository` into a
temporary directory, replaces the clone's content (everything but `.git`) with
`publishPackage({ name, solutionRoot })`, commits `chore(release): <version>`, tags `<version>` (the
CLI version, no prefix) and pushes branch and tag. The push uses the releaser's own git credentials,
so the releaser needs write access to every solution repository. The commit is allowed to be empty:
the tag pins a CLI version even when the solution did not change. Nothing happens for solutions when
the npm publish fails.

A failed step keeps the clone directory and throws a message naming the live CLI version, the
repository and the commands that finish the push by hand; the CLI is not bumped again.

`lib/publish-solution-tree.mjs` publishes a solution into a temporary tree; the packager tests that
inspect a solution read that tree instead of the mirror.

No path is published unless a manifest declares it. What a manifest may and may not contain is in
`packages/cli/src/generator/domain/README.md`.

## Rules

- Never edit a file under `packages/cli/src/templates/{backend,frontend,monorepo}` by hand: the next run overwrites it. Edit the source and run the packager.
- `packages/cli/src/templates/codegen/` is hand-written CLI source, not packager output.
- `npm pack` drops `.gitignore` and `.npmrc`, so the mirror stores them as `gitignore` and `npmrc` (`lib/scaffold-dotfiles.mjs`).
- Publisher scripts run as isolated processes that share the `publish/` scratch directory: never in parallel.
