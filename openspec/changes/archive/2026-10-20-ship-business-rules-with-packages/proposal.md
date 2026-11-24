## Why

The scaffold mirror copies this repository's generated business-rules catalog into every project:
`scripts/packager/monorepo.mjs:27` ships `blueprint/business-rules-index.json` and the `docs/**` glob
ships `docs/business-rules/INDEX.md`, both built from aurora-catalyst's own `blueprint/*/business-rules/*.md`.
A project receives the index of 12 bounded contexts and 255 rules while it holds none of those `.md`
files. Measured 2026-10-20 on `tradichem-pp-aurora` (4 bounded contexts installed, 0 rule files): the
prompt hook injects `BR-AUTOMATION-RULES-ENGINE-001..003` for a bounded context the project does not
have, and `catalyst upgrade` (T-300) now keeps that foreign index current on every run.

A derived file must describe the content it is derived from. The index is derived from the `.md` on
disk, so its only owner is the project; packages contribute `.md`, never an index.

Backlog task: T-301.

## What Changes

- The scaffold mirror no longer carries `blueprint/business-rules-index.json` nor
  `docs/business-rules/INDEX.md`, so neither ever enters `aurora/scaffold`: `catalyst upgrade` can
  neither overwrite, conflict on nor hybridize a generated file. The packager stops copying them and
  stops normalizing their timestamps.
- `catalyst new` runs `pnpm br:generate` after `pnpm install`, like the codegen: the project is born
  with a valid empty index of its own, outside the scaffold commit, so the scripts that fail closed
  without one (`br:check`, `br:audit`, `br:validate:citations`) work from the first moment.
- A package ships the business-rule `.md` files of its bounded contexts — `members ?? [packageFolder]`,
  the same set the navigation-i18n fragment uses — as a sidecar next to its templates, built by the
  packager from `blueprint/<bc>/business-rules/*.md`.
- `catalyst add <package>` copies those files into the project's `blueprint/<bc>/business-rules/`
  (overwriting with `--force`, skipping existing files without it, like the rest of the package) and
  then regenerates the project's index from the `.md` on disk.
- `catalyst upgrade` carries no business-rule content at all: neither the index nor any rule file is
  in the scaffold, so the merge never touches them. The one exception is a project scaffolded before
  this change: its first upgrade removes the two files from `aurora/scaffold`, so the merge deletes them
  where the project never regenerated them and reports a modify/delete conflict where it did;
  `pnpm br:generate` restores the project's own index.
- Out of scope: bounded contexts with rules but no package (`hub`, `common`, `dashboard`, `automation`,
  `business-partner-portal`, `lacrem`, `sap-integration`) ship nothing — a rule travels only with the
  package that installs its bounded context, by directory, never inferred from frontmatter. Adapting
  `tradichem-pp-aurora` is manual and outside this change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `package-installer-cli`: a package ships the business-rule files of its bounded contexts, and
  `catalyst add` installs them and regenerates the project's index.
- `scaffold-harness-runtime`: the emitted template carries no business-rules index nor `INDEX.md`, and
  `catalyst new` generates them in the project after the install.
- `documentation-conventions`: `docs/business-rules/INDEX.md` keeps its path but is no longer emitted
  into the scaffold mirror, so the packager mirror tests assert only the harness-rules `INDEX.md`.

## Business rules affected

None.

## Harness rules applicable

- `HR-ARTIFACTS-001` (informational) — COMPLY. The new package sidecar is a generated mirror an external
  consumer reads; it is placed where `cli-template-drift-check.yml` already regenerates and gates it.
  The two business-rules catalog files leave the mirror, and the drift gate's `paths:` drops them.

## Impact

- `packages/cli/src/generator/handlers/monorepo.handler.ts` (`catalyst new` runs `br:generate`).
- `scripts/packager/monorepo.mjs` (index and `INDEX.md` no longer emitted), the backend and frontend package
  publishers or a shared helper for the rules sidecar, and their tests under `scripts/packager/`.
- `packages/cli/src/generator/handlers/` (`add-package.handler.ts` gains the copy and the regeneration
  step at the monorepo root) and `packages/cli/src/templates/` (the committed mirror).
- `.github/workflows/cli-template-drift-check.yml` paths and `scripts/packager/drift-check-paths.test.mjs`.
- `scripts/packager/` is on the dispatcher's hard list, so the task runs supervised.
