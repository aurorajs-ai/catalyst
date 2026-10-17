# patches/

Patches applied by `pnpm install` through `patchedDependencies` in `pnpm-workspace.yaml`
(`pnpm patch` + `pnpm patch-commit`). One `.patch` file per patched package version.

## What belongs here

Only a fix for a **measured defect in a dependency** that we cannot work around in our own code.
Every patch needs:

- the measurement (what was seen, where), written in the commit and the PR that add it;
- a link to the upstream issue or pull request, in the table below.

## What does not belong here

Features, styling, behaviour we merely prefer, or anything we can fix in our own code. Vendored
Helm code under `frontend/libs/ui/` is edited in place, not patched.

## Current patches

| Patch                            | Fixes                                                                                                                                                                                                                                                                                                                | Upstream                  |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| `@spartan-ng__brain@1.5.0.patch` | `BrnDialogService._isTopmostOutsideTarget`: an outside click on the backdrop of a dialog stacked above another one also closes the dialog below. `_isNested` only recognises connected-position origins, never a centred dialog, so every overlay below the top one was dismissed. Now, when the topmost attached overlay has a backdrop (a stacked dialog), an outside click no longer dismisses the overlays below it. Limit: if a backdrop-less overlay (select, combobox, popover, tooltip) is open on top, the click still reaches Brain's original `_isNested` check and can dismiss the dialog below. | [spartan-ng/spartan#1812](https://github.com/spartan-ng/spartan/issues/1812) |

## Dropping a patch

When upstream ships the fix: delete the `.patch` file, delete its entry under `patchedDependencies`
in `pnpm-workspace.yaml`, bump the dependency if needed, and run `pnpm install` so the lockfile
drops the `patch_hash`. Remove its row from the table above.

When a patched dependency is bumped, re-create the patch for the new version
(`pnpm patch <pkg>@<new>`) or drop it if upstream already fixed the defect.

## Scaffolded apps

`au-string-list` and every other `@aurora` component ships to scaffolded apps, so the patch must
travel with them: `scripts/packager/monorepo.mjs` copies `patches/` into the published monorepo
template and keeps `patchedDependencies` in the emitted `pnpm-workspace.yaml`. Regenerate the
mirror with `node scripts/packager/publish.mjs`; `pnpm test:packager` fails when a declared patch
is missing from the template.
