# Design

## Context

See proposal.md, "Why", for the failure. The state that shapes the approach:

- **Packager.** `publishPackage` (`scripts/packager/lib/package-pipeline.mjs`) publishes each manifest package. Inside `if (manifest.backend.paths.length > 0)` it loops over `ownedBoundedContexts(manifest)` (the `@api/<bc>` / `@app/<bc>` paths of the manifest) and writes two sidecars per bounded context: `writeBusinessRulesSidecar` (`business-rules-sidecar.mjs`) and `writeManualSidecar` (`manual-sidecar.mjs`). Each writer has a default out root under `packages/cli/src/templates/backend/<sidecar>`, exports a `*_SOURCE_GLOB` constant that the drift workflow lists, and removes `<out>/<bc>` before writing. The out root is `templatesRoot` for a `framework` package and `solutionRoot` for a `framework-solution` (`package-pipeline.mjs:101-107`).
- **Render.** `renderProject` (`packages/cli/src/generator/handlers/render-project.ts`) calls `copySidecars(rootOf(manifest), dest, manifest)` for every rendered manifest. `rootOf` is the fetched clone for a solution and the CLI templates otherwise. `copySidecars` walks the `SIDECARS` table: for each entry it reads `templates/backend/<folder>/<bc>/` and copies each entry to `blueprint/<bc>/<destination>/`, except names in `rootFiles`, which land in `blueprint/<bc>/` itself.
- **Generator.** Three readers need the target's YAML at `blueprint/<bc>/<module>.module.yaml`: `assertRelationshipModulePathsExist` (`schema-loader.ts:609`, called from `commands/generate/index.ts:123`), `getI18nTableRelations` (`cross-schema-resolver.ts:290`, 16 backend templates) and `getTargetDisplayFieldInfo` (`cross-schema-resolver.ts:167`, frontend columns template).
- **Drift gate.** `.github/workflows/cli-template-drift-check.yml` regenerates `packages/cli/src/templates/{backend,frontend,monorepo}` and fails on any difference; `scripts/packager/drift-check-paths.test.mjs` asserts its `paths:` list carries each sidecar source glob.

## Goals / Non-Goals

**Goals:**

- The YAML of every package bounded context exists in an installed project, written by the render, so the three generator readers find it with no change to the generator.
- The new mirror follows the shape of the two existing sidecars, so a reader who knows one knows all three.

**Non-Goals:**

- Changing the relation generator, `cross-schema-resolver.ts` or `assertRelationshipModulePathsExist`.
- Shipping `.locks/` or `*-lock.json` of package modules.
- Guarding the shipped YAMLs against `sheets pull` or `catalyst generate --force` on a package module (no incident behind it).

## Decisions

### D1 — Ship the YAML instead of relaxing the validation

Alternatives considered:

- **Pass `packageOwnedBoundedContexts` to `assertRelationshipModulePathsExist` and skip package targets.** Rejected: measured in session, the next readers (`getI18nTableRelations`, `getTargetDisplayFieldInfo`) then throw `Schema file not found: .../blueprint/iam/account.module.yaml` in mid-render. The failure only moves.
- **Infer the target's display field and i18n strategy without the YAML** (from the package manifest or a convention). Rejected: the target's `displayField` and its data-i18n strategy are declarations of its YAML; guessing them makes the framework infer what the YAML declares (project golden rule 1).
- **Ship the YAML (chosen).** The generator keeps reading what the YAML declares, unchanged. The monorepo already runs this way: it holds every package YAML, locks every package, and `code-writer.ts:1838-1846` keeps a package-owned relation out of `project.composition.ts`.

### D2 — A third sidecar, `module-definitions`, not an extension of an existing one

Alternatives considered:

- **Add `*.module.yaml` to the manual's `SIDECAR_ROOT_FILES`.** Rejected: it ties module definitions to the manual's writer and folder, and `manual-sidecar-mirror.test.mjs` pins the manual sidecar to the manual tree plus three named root files; a glob of YAMLs there breaks that contract and couples two unrelated concerns.
- **Put the YAMLs under `backend/packages/<pkg>/`.** Rejected: `readTemplateManifestSources` (`package-manifest-loader.ts`) treats every folder there as a package tree, and the declared paths of a manifest are `backend/` paths, not `blueprint/` paths.
- **New sidecar beside the other two (chosen).** `scripts/packager/lib/module-definitions-sidecar.mjs` exports `MODULE_DEFINITIONS_SOURCE_GLOB = 'blueprint/*/*.module.yaml'` and `writeModuleDefinitionsSidecar({ boundedContext, sourceRoot = 'blueprint', outRoot = 'packages/cli/src/templates/backend/module-definitions' })`. It removes `<outRoot>/<bc>` first, copies only the top-level `blueprint/<bc>/*.module.yaml` files byte-identical (no subfolders, no `.locks/`), and writes no folder when there is none. It is re-exported from `scripts/packager/lib/index.mjs` and called in the same `ownedBoundedContexts` loop of `publishPackage`, after the manual sidecar, with `outRoot: \`${outRoot}/backend/module-definitions\``; a framework solution therefore gets it in `solutionRoot` with no extra branch.

### D3 — The render expresses "files at the bounded-context root" with `destination: '.'`

`SIDECARS` gains `{ destination: '.', folder: 'module-definitions', rootFiles: new Set() }`. `join(boundedContextDir, '.')` is `boundedContextDir`, so every file lands in `blueprint/<bc>/` through the loop that already exists; `rootOf(manifest)` already gives the solution's own clone. The `destination` doc comment changes from "Destination under `blueprint/<bc>/`" to say that `'.'` is the bounded-context folder itself.

Alternative considered: list every YAML in `rootFiles`, or turn `rootFiles` into a predicate. Rejected: `rootFiles` is a fixed set of names, and a predicate is a new mechanism for a case the existing `destination` field already expresses.

### D4 — The validation stays as it is

`assertRelationshipModulePathsExist` keeps throwing for a target YAML absent from `blueprint/`. After this change a package target is present because the render wrote it; a project target that the developer did not write is still an authoring error, reported before anything is written (spec: "A missing project target still fails").

### D5 — The drift gate triggers on module definitions

`.github/workflows/cli-template-drift-check.yml` `on.pull_request.paths` gains `'blueprint/*/*.module.yaml'`, and `drift-check-paths.test.mjs` asserts that `MODULE_DEFINITIONS_SOURCE_GLOB` is listed (HR-ARTIFACTS-001: a tracked mirror read by an external consumer stays behind a drift gate that runs whenever its source changes). `scaffold-build-check.yml` already triggers on `scripts/packager/**` and on `templates/{backend,frontend,monorepo}`, so it needs no change.

### D6 — Test strategy and runners

Hand-written logic in two places, each sequenced test-first:

- **Packager** (runner: `pnpm test:packager`, i.e. `node --test "scripts/packager/**/*.test.mjs"`; scoped: `node --test scripts/packager/lib/module-definitions-sidecar.test.mjs`):
  - `lib/module-definitions-sidecar.test.mjs`: copies top-level YAMLs byte-identical, ignores subfolders and non-YAML files, removes a stale file, writes no folder for a bounded context without YAMLs.
  - `lib/package-pipeline.test.mjs`: the framework-solution case (`:96-135`) expects `backend/module-definitions/alpha/<module>.module.yaml` in `solutionRoot` and nothing in the mirror.
  - `module-definitions-sidecar-mirror.test.mjs` (pattern of `manual-sidecar-mirror.test.mjs`): the committed mirror holds exactly the packaged bounded contexts that have YAMLs, byte-identical, and `business-partner-portal` is published into its solution tree through `publishSolutionTree`, never into the mirror.
  - `drift-check-paths.test.mjs`: the workflow lists `MODULE_DEFINITIONS_SOURCE_GLOB`.
- **CLI** (runner: `pnpm --dir packages/cli test`; scoped from `packages/cli`: `OCLIF_TEST_ROOT="$(pwd)" pnpm exec mocha --forbid-only <file>`):
  - `test/generator/handlers/render-project.test.ts`: a `module definitions sidecar` describe mirroring the `manual sidecar` one (`:218-290`): files land at `blueprint/<bc>/`, none under a `module-definitions/` folder, only rendered packages, and a framework solution reads its own clone.
  - `test/generator/handlers/generate-project-composition.test.ts`: the ownership describe stops hand-copying `iam/account` and `tools/key-value` (the `// Packages ship no *.module.yaml` block). New cases: a project module with a many-to-one to `iam/account` passes `assertRelationshipModulePathsExist` and generates back and front; a relation to a missing project target throws the current error.

The e2e case uses the real templates (`TEMPLATES`), so it goes green only after the mirror is regenerated; the tasks order the mirror regeneration before it.

## Risks / Trade-offs

- [Every `catalyst generate` now loads and validates every shipped YAML during `discoverDeclaredCrossBcRelations` (`cross-bc-relations-discovery.ts:47-72`)] → Accepted: the monorepo already runs with all package YAMLs; the ownership guard (`code-writer.ts:1838-1846`) keeps package-declared relations out of `project.composition.ts` and logs `[CROSS-BC RELATION SKIPPED]`.
- [`tools/assistant-usage-policy.module.yaml:38` points to `iam/role`, dangling when tools is installed without identity] → No failure path: discovery reads no target YAML, and the validation only runs for the module being generated. It fails only if a developer generates that tools module, which is a declared choice.
- [`catalyst generate` on a package module (e.g. `iam/account`) becomes possible in a project] → Accepted as the developer's declared choice (golden rule 1): without `--force` existing files are skipped, and composition registration is skipped by the ownership guards. Documented in `packages/cli/README.md`; no guard is added.
- [`scripts/manual/compile.ts` gains `prefill` / `detailMode` for the guided actions of package screens, because it now finds their module YAML] → Accepted: the project output matches the monorepo's.
- [`.claude/hooks/architecture-checkpoint.ts` switches its advisory for a package `@app/<bc>/<module>/` to the "edit the YAML" text, because the YAML now exists] → Advisory only; no change.
- [A project that already holds a hand-copied package YAML with different bytes gets an add/add conflict on the first upgrade] → Resolved by the normal merge flow; identical bytes merge cleanly.
- [A developer edits a shipped YAML] → Three-way merge keeps the edit, as for any package file (spec scenario).

## Migration Plan

1. Merge the change; release CLI 5.2.0 with `pnpm release:cli` from the repository root (the owner enters the OTP). The release also republishes the `business-partner-portal` solution tree, which now carries `backend/module-definitions/`.
2. Each installed project runs `catalyst upgrade` to 5.2.0; the merge adds `blueprint/<bc>/*.module.yaml` for every locked package.
3. Rollback: revert the change and release a patch; the next `catalyst upgrade` removes the YAMLs the project never edited.
