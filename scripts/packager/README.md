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
| `monorepo.mjs` | the monorepo root (`.claude/`, `CLAUDE.md`, `cliter/harness-rules/`, `scripts/`, ...) | `monorepo/` |
| `backend/application.mjs` | `backend/`, without its bounded contexts | `backend/application/` |
| `frontend/application.mjs` | `frontend/`, without its bounded contexts | `frontend/application/` |
| `publishPackage` (`lib/package-pipeline.mjs`), once per name in `MANIFEST_PACKAGES` of `publish.mjs` | `cliter/packages/<package>.yaml` | `{backend,frontend}/packages/<package>/`, `backend/{business-rules,manual}/<bc>/`, `frontend/navigation-i18n/<package>/` |

## How a package is published

A package is whatever its manifest declares, and nothing else:

1. The manifest set is validated by the CLI's own validator (`packages/cli/src/generator/domain/package-manifest.ts`); the packager imports it instead of restating the rules.
2. A bounded context declared by two manifests, or a declared path inside a bounded context the package does not own, stops the run naming the manifest and the path.
3. Each declared path of each half must exist; a missing one is an error. The manifest is copied into the tree as `package.yaml`.
4. The business rules and the manual (with the `CONTEXT.md`, `processes.yaml` and `actions.yaml` of `cliter/<bc>/` at its root when present; `SIDECAR_ROOT_FILES` in `lib/manual-sidecar.mjs`) of the package's own bounded contexts, and the navigation i18n fragment, are written beside the tree.

No path is published unless a manifest declares it. What a manifest may and may not contain is in
`packages/cli/src/generator/domain/README.md`.

## Rules

- Never edit a file under `packages/cli/src/templates/{backend,frontend,monorepo}` by hand: the next run overwrites it. Edit the source and run the packager.
- `packages/cli/src/templates/codegen/` is hand-written CLI source, not packager output.
- `npm pack` drops `.gitignore` and `.npmrc`, so the mirror stores them as `gitignore` and `npmrc` (`lib/scaffold-dotfiles.mjs`).
- Publisher scripts run as isolated processes that share the `publish/` scratch directory: never in parallel.
