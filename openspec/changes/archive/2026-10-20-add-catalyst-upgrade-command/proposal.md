## Why

What `catalyst new` assembles (monorepo root, `backend/` and `frontend/` application templates, `@aurora`,
configuration, wiring) has no update path: an installed project keeps the template of the day it was
created. Measured 2026-10-20: `tradichem-pp-aurora` was assembled from catalyst `b801c9dd3` and no
command can bring it the template changes made since. Packages (`catalyst add <pkg> --force`) and the
framework (`@aurorajs.dev/core-back` / `core-front` via npm) already have one; the scaffold is the
missing channel.

Backlog task: T-300.

## What Changes

- `catalyst new` initializes a git repository, commits the pristine template to a dedicated branch
  `aurora/scaffold`, and creates `main` from it. That commit is the merge base every later upgrade
  needs (vendor-branch pattern).
- New command `catalyst upgrade`, run from the root of an installed project:
  - renders the CLI's current scaffold into a temporary directory with the SAME copy routine
    `catalyst new` uses, so renames (`gitignore` -> `.gitignore`, `npmrc` -> `.npmrc`) match by
    construction;
  - leaves out, by construction, the files produced at install time rather than shipped
    (`pnpm-lock.yaml`, `backend/.env`, the GraphQL codegen output): the rendering runs only the
    copy, never the install or the codegen;
  - commits that rendering on `aurora/scaffold`;
  - runs `git merge aurora/scaffold` on the current branch and stops on conflicts, leaving them to
    the developer with the standard git flow.
- Ownership is resolved by the merge, not by a list: a file the project never touched (for example
  `@aurora`) takes the new template; a file the project changed (wiring, custom module declarations,
  `aurora.yaml`) keeps its changes and receives only the template's own delta.
- Out of scope: packages (`catalyst add --force`), the framework npm packages, and projects created
  before this change. Adapting a legacy project (today only `tradichem-pp-aurora`) is a manual,
  one-off operation outside this change.

## Capabilities

### New Capabilities

- `cli-scaffold-upgrade`: `catalyst new` records the pristine scaffold on `aurora/scaffold`, and
  `catalyst upgrade` merges the current scaffold into an installed project through that branch.

### Modified Capabilities

None.

## Business rules affected

None.

## Harness rules applicable

None.

## Impact

- `packages/cli/src/commands/upgrade/` (new command), `packages/cli/src/commands/new/index.ts`, and
  `packages/cli/src/generator/handlers/` (`monorepo.handler.ts` gains the git bootstrap; the copy
  routine is shared with the upgrade).
- New runtime requirement: `git` on the developer's PATH for `new` and `upgrade`.
- Every project created after this change carries one extra branch, `aurora/scaffold`.
- `packages/cli/` is on the soft review list: the PR is read by a person before merge.
