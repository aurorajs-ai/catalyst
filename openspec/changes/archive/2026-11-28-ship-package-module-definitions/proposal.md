# Proposal

Backlog task: **T-456** — El generador rechaza relaciones hacia BC de paquetes instalados.

## Why

In an installed project, `catalyst generate` cannot generate a module that relates to a bounded context of an installed package. Measured in `tradichem-production-planning` (CLI 5.1.1, packages identity, reporting, tools): `catalyst generate back module --name=production-planning/production-order-position-event` fails with `relationship.modulePath "iam/account" does not name an existing schema`. A package never ships the `blueprint/<bc>/*.module.yaml` of its bounded contexts (`packages/cli/README.md`, "Leave a package the CLI no longer ships"), and the generator reads the target's YAML in three places: `assertRelationshipModulePathsExist` (`schema-loader.ts`), `getI18nTableRelations` (16 backend templates) and `getTargetDisplayFieldInfo` (frontend columns), both in `cross-schema-resolver.ts`. Relaxing the validation only moves the failure into mid-render (measured: both resolvers throw `Schema file not found`), and deriving the target's display field or i18n strategy without its YAML would make the framework infer what the YAML must declare.

## What Changes

- Each package ships the `*.module.yaml` files of the bounded contexts it owns as a new sidecar, `module-definitions`, beside the business-rules and manual sidecars: the packager writes `blueprint/<bc>/*.module.yaml` byte-identical into `packages/cli/src/templates/backend/module-definitions/<bc>/` for a `framework` package, and into the solution tree for a `framework-solution`.
- `catalyst add` and `catalyst upgrade` copy that sidecar into `blueprint/<bc>/` of the rendering, for the rendered packages only, reading a framework solution's sidecar from its own fetched clone. The files reach the project through `aurora/scaffold` and the git three-way merge like any package file.
- The CLI template drift gate triggers on a pull request that changes only a `blueprint/*/*.module.yaml`.
- `assertRelationshipModulePathsExist` is unchanged: a relation to a target that neither the project nor a rendered package provides keeps failing with the current error.
- Docs: `packages/cli/README.md`, `packages/cli/CLAUDE.md` and `scripts/packager/README.md` stop saying that packages ship no module definitions and describe the new sidecar.
- Release: CLI 5.2.0 (minor). An installed project receives the YAMLs with `catalyst upgrade`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `package-installer-cli`: adds the requirement that the render installs the module-definitions sidecar of every rendered package into `blueprint/<bc>/`, so `catalyst generate` resolves a relation to a package bounded context.
- `bc-package-manifest`: the generic packaging pipeline and the framework-solution tree also carry the module-definitions sidecar, and the drift gate runs on a module-definition-only pull request.

## Processes affected

None.

## Business rules affected

None. The change touches the CLI and the packager only; no bounded context named `cli` has rules in `blueprint/business-rules-index.json`, and the copied YAMLs are shipped verbatim without changing the behavior of the bounded contexts they describe.

## Harness rules applicable

- HR-ARTIFACTS-001 COMPLY — the new mirror `packages/cli/src/templates/backend/module-definitions/` is a tracked artifact an external consumer (the published CLI) reads, so it sits under the template root that `cli-template-drift-check.yml` regenerates and compares, and the gate's `paths:` gains the sidecar's source glob, guarded by `drift-check-paths.test.mjs`.

## Impact

- Packager: new `scripts/packager/lib/module-definitions-sidecar.mjs` (+ test), re-exported from `scripts/packager/lib/index.mjs`, called from `scripts/packager/lib/package-pipeline.mjs`; new mirror test beside `manual-sidecar-mirror.test.mjs`; `package-pipeline.test.mjs` and `drift-check-paths.test.mjs` extended.
- CLI: one entry in `SIDECARS` of `packages/cli/src/generator/handlers/render-project.ts`; tests in `render-project.test.ts` and `generate-project-composition.test.ts` (the latter stops hand-copying `iam/account` and `tools/key-value`).
- Generated mirror: `packages/cli/src/templates/backend/module-definitions/<bc>/` for the 11 packaged bounded contexts that hold YAMLs (70 files); `business-partner-portal` ships its 17 through its solution tree.
- CI: `.github/workflows/cli-template-drift-check.yml` `paths:`.
- Installed projects: after `catalyst upgrade` to 5.2.0, `blueprint/<bc>/*.module.yaml` of every installed package appears in the working tree; `catalyst generate` loads them during cross-BC discovery.
- Docs: `packages/cli/README.md`, `packages/cli/CLAUDE.md`, `scripts/packager/README.md`.
