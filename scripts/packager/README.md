# Packager

Publishes the CLI's scaffold and package trees from this monorepo into `packages/cli/src/templates/`.
`.github/workflows/cli-template-drift-check.yml` regenerates them on every pull request and fails when
the committed mirror differs. On a Dependabot pull request, `.github/workflows/dependabot-mirror-sync.yml`
regenerates the mirror and pushes it to the branch first; its header lists the GitHub App and the two
Dependabot secrets it needs.

```sh
node scripts/packager/publish.mjs            # regenerate the mirror
node scripts/packager/publish.mjs --dry-run  # list what would run
pnpm test:packager                           # this folder's tests
```

## What runs, in order

| Step | Source | Output under `packages/cli/src/templates/` |
| --- | --- | --- |
| `monorepo.mjs` | the monorepo root (`.claude/`, `CLAUDE.md`, `blueprint/harness-rules/`, `scripts/`, ...) | `monorepo/`, and `mobile/monorepo/` (see "The mobile template") |
| `backend/application.mjs` | `backend/`, without its bounded contexts | `backend/application/` |
| `frontend/application.mjs` | `frontend/`, without its bounded contexts | `frontend/application/` |
| `mobile/application.mjs` | `mobile/`, without its example process | `mobile/application/` |
| `publishPackage` (`lib/package-pipeline.mjs`), once per name in `MANIFEST_PACKAGES` of `publish.mjs` (`kind: framework` only) | `blueprint/packages/<package>.yaml` | `{backend,frontend}/packages/<package>/`, `backend/{business-rules,manual,module-definitions,agents}/<bc>/`, `frontend/navigation-i18n/<package>/` |

## The mobile template

`catalyst new --mobile` copies `templates/mobile/` over the base scaffold, so a project without the option is
byte-identical to what it was before the template existed. Two trees, each with one source:

- `mobile/application/` becomes `<project>/mobile/`. It is `mobile/` of this repository, and nothing under
  `templates/mobile/` is edited by hand.
- `mobile/monorepo/` becomes the project root. It holds only the root files that differ from the base template
  or exist only with mobile: `package.json`, `pnpm-workspace.yaml`, `CLAUDE.md`, `.claude/skills/REGISTRY.md`,
  the `catalyst-mobile` skill, `scripts/mobile-dev.ts` and `scripts/theme/{mobile-palettes,color}.ts` with the
  palette drift, contrast and style tests. The four shared files come out of the same edit functions as the base ones, run with
  `mobile: true` (which skips the mobile removal), so a change to a shared file appears in both trees.

What belongs in `mobile/application/`: everything that builds, tests and runs the application.

What does not, and where it is dropped (`IGNORED` in `mobile/application.mjs`):

- The example process (`src/app/processes/operator/`) and `aurora.types.ts`: the project generates its types
  from its own backend (`graphql:types` runs before start, build and test). A project registers its processes in
  `src/app/processes/project-processes.ts`, which the template ships empty; `app.config.ts` and `app.routes.ts`
  read it and never name a process.
- The `fixture` and `automation` translation blocks, which belong to the example process.
- What a developer may have locally and git ignores: `node_modules`, `dist`, `.angular`, the Android and iOS
  build output and the files `cap sync` copies in, and the symlink `ios/App/CapApp-SPM/symlinks/capacitor-ios`
  (it points into `node_modules`, so the glob would add every dependency file and a copy would dangle).

The identity of the application is written as tokens, `__MOBILE_APP_ID__` and `__MOBILE_APP_NAME__`, in the files
of `IDENTITY_FILES`; the CLI replaces them per project. Only the Android `applicationId` takes the identifier: the
`namespace` and the Java package keep `dev.aurorajs.mobile`. `applicationCode` stays `aurora-mobile`: a project
registers that public application, because the `aurora` that `identity` seeds is confidential. `@aurorajs.dev/core-front`
takes the same range as the frontend template (`lib/core-front-version.mjs`).

Each removal aborts naming the file and the element when it finds nothing to remove, and the run ends by failing
on any symlink, any reference to the example process and any framework identity outside the declared places. A
new file with the identity in it, or a new reference to the example, therefore stops the run: declare it or remove
it. The tests are `mobile/application.test.mjs` and `monorepo-mobile.test.mjs`.

To regenerate, run `node scripts/packager/publish.mjs`, which runs both steps, and commit `templates/mobile/`.
`cli-template-drift-check.yml` runs it on every pull request that touches `mobile/**`, `scripts/theme/**` or
`scripts/mobile-dev.ts`, and fails when the committed tree differs.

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
4. The business rules, the manual (with the `CONTEXT.md`, `processes.yaml` and `actions.yaml` of `blueprint/<bc>/` at its root when present; `SIDECAR_ROOT_FILES` in `lib/manual-sidecar.mjs`), the module definitions (the top-level `blueprint/<bc>/*.module.yaml`, byte-identical; `lib/module-definitions-sidecar.mjs`) and the agent definitions (`blueprint/<bc>/agents/*.agent`, byte-identical; `lib/agents-sidecar.mjs`) of the package's own bounded contexts, and the navigation i18n fragment, are written beside the tree.

## Routing by `kind`

The manifest's `kind` decides the destination, and nothing defaults it:

- `framework` goes to the CLI template mirror (`templatesRoot`, `packages/cli/src/templates/`).
- `framework-solution` never reaches the mirror, so it never reaches the public tarball.
  `publishPackage({ name, solutionRoot })` writes it, with the same layout (`backend/packages/<name>/`
  with `package.yaml`, `frontend/packages/<name>/`, `backend/{business-rules,manual,module-definitions,agents}/<bc>/`,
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

- Never edit a file under `packages/cli/src/templates/{backend,frontend,mobile,monorepo}` by hand: the next run overwrites it. Edit the source and run the packager.
- `packages/cli/src/templates/codegen/` is hand-written CLI source, not packager output.
- `npm pack` drops `.gitignore` and `.npmrc`, so the mirror stores them as `gitignore` and `npmrc` (`lib/scaffold-dotfiles.mjs`).
- Publisher scripts run as isolated processes that share the `publish/` scratch directory: never in parallel.
