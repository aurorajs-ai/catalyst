`catalyst upgrade`
==============

Merge the current scaffold into an installed project through its "aurora/scaffold" branch.

* [`catalyst upgrade`](#catalyst-upgrade)

## `catalyst upgrade`

Merge the current scaffold into an installed project through its "aurora/scaffold" branch.

```
USAGE
  $ catalyst upgrade [-v]

FLAGS
  -v, --verbose  Report all steps on screen.

DESCRIPTION
  Merge the current scaffold into an installed project through its
  "aurora/scaffold" branch.

EXAMPLES
  $ catalyst upgrade

  $ catalyst upgrade --verbose
```

_See code: [src/commands/upgrade/index.ts](https://github.com/avvale/aurora-catalyst/blob/main/packages/cli/src/commands/upgrade/index.ts)_

## How it works

Run it from the root of the project, on the branch that should receive the upgrade. `git` must be on the PATH.

1. It renders the scaffold of the running CLI into a temporary directory, with the same copy `catalyst new` performs. The install, the `backend/.env` copy and the GraphQL codegen are not part of that copy, so `pnpm-lock.yaml`, `backend/.env` and `backend/src/@api/graphql.ts` never enter the rendering.
2. It commits that rendering on the `aurora/scaffold` branch as a child of its tip, without switching branches or touching the working tree. When the rendering equals the tip, it creates no commit; it reports that the scaffold is already up to date only when the tip is already contained in the checked-out branch, and otherwise runs the merge.
3. It runs `git merge --no-edit aurora/scaffold` on the checked-out branch.

Git's three-way merge resolves ownership. A file the project never changed (for example under `backend/src/@aurora/`) takes the new scaffold's content. A file the project changed (wiring, custom module declarations, `aurora.yaml`) keeps its changes and receives only the scaffold's own delta. A file the scaffold removed and the project never changed is deleted.

## Conflicts

When the project and the scaffold change the same lines, the command exits non-zero, lists the conflicted files and leaves the merge in progress. Resolve the markers, then `git add` the files and `git commit`, or discard the upgrade with `git merge --abort`; the next run merges the same scaffold again.

## Requirements

The `aurora/scaffold` branch must exist: `catalyst new` creates it (see [`catalyst new`](new.md)). Without it the command stops, names the branch and changes nothing. The branch lives in the clone that ran `catalyst new` until it is pushed: after each upgrade, `git push origin aurora/scaffold` together with the merged branch, and a fresh clone gets it with `git fetch origin aurora/scaffold:aurora/scaffold`. Packages installed with `catalyst add` and the framework npm packages (`@aurorajs.dev/core-back`, `@aurorajs.dev/core-front`) are not part of the scaffold; they update with `catalyst add <package> --force` and through npm.
