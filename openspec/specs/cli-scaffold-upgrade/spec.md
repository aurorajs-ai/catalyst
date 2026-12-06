# cli-scaffold-upgrade Specification

## Purpose

Gives an installed Aurora project an update path for what `catalyst new` assembles, by keeping the
pristine scaffold on its own git branch and merging each newer scaffold through it.

## Requirements

### Requirement: `catalyst new` records the pristine scaffold on `aurora/scaffold`

`catalyst new <app>` MUST initialize a git repository in `<app>` and commit exactly the files its
scaffold copy produces — before any install or code generation runs — on a branch named
`aurora/scaffold`. That copy MUST include the package lockfile with an empty package list and the
running CLI version, the composition files generated for an empty package set, and the
developer-owned composition files. It MUST then create the branch `main` at that commit and leave
`main` checked out. Files produced afterwards by the install, the `.env` copy or the code generation
MUST NOT be part of that commit.

#### Scenario: A new project starts with the scaffold branch as its base

- **WHEN** `catalyst new <app>` finishes
- **THEN** `<app>` is a git repository whose branches `aurora/scaffold` and `main` point to the same
  single commit, and `main` is the checked-out branch

#### Scenario: Install-time artifacts stay out of the scaffold commit

- **WHEN** `catalyst new <app>` finishes
- **THEN** the `aurora/scaffold` commit contains no `pnpm-lock.yaml`, no `backend/.env` and no GraphQL
  code generation output, and those files exist in the working tree of `main`

#### Scenario: The scaffold commit carries an empty package lockfile

- **WHEN** `catalyst new <app>` finishes
- **THEN** the `aurora/scaffold` commit contains the package lockfile, listing no package and naming
  the CLI version that ran

### Requirement: `catalyst upgrade` commits the current scaffold on `aurora/scaffold`

`catalyst upgrade`, run from the root of an installed project, MUST render the scaffold of the running
CLI with the same copy `catalyst new` performs, plus every package listed in the lockfile of the
checked-out branch at the running CLI version, with the composition files generated for that package
set and the lockfile updated to the running CLI version. It MUST commit that rendering on
`aurora/scaffold` as a child of that branch's current tip, without changing the checked-out branch or
the working tree. When the rendering is identical to the tip of `aurora/scaffold`, it MUST create no
commit. It MUST report that the scaffold is already up to date only when that tip is already contained
in the checked-out branch; otherwise it MUST run the merge, so an aborted or refused merge is offered
again.

#### Scenario: A newer scaffold becomes a new commit on the scaffold branch

- **WHEN** `catalyst upgrade` runs with a CLI whose scaffold differs from the tip of `aurora/scaffold`
- **THEN** `aurora/scaffold` gains one commit whose tree is the rendered scaffold and whose message
  names the CLI version

#### Scenario: Installed packages are upgraded with the scaffold

- **WHEN** the lockfile lists `identity` and `reporting` and `catalyst upgrade` runs with a newer CLI
- **THEN** the new `aurora/scaffold` commit contains the newer scaffold, the newer `identity` and
  `reporting` packages, their regenerated composition files, and a lockfile naming the newer CLI version

#### Scenario: An unchanged scaffold is a no-op

- **WHEN** `catalyst upgrade` runs with a CLI whose rendering equals the tip of `aurora/scaffold` and
  that tip is already merged into the checked-out branch
- **THEN** no commit is created, no merge runs, and the command reports that the scaffold is up to date

#### Scenario: An unmerged scaffold tip is merged again

- **WHEN** a previous `catalyst upgrade` advanced `aurora/scaffold` but its merge was aborted, and
  `catalyst upgrade` runs again with the same CLI
- **THEN** no new commit is created on `aurora/scaffold` and the merge runs again

### Requirement: `catalyst upgrade` merges the scaffold into the current branch

After committing the new scaffold, `catalyst upgrade` MUST merge `aurora/scaffold` into the
checked-out branch with git's own merge. A file the project never changed MUST take the new
scaffold's content; a file the project changed MUST keep the project's changes and receive only the
scaffold's own delta; a file the scaffold removed and the project never changed MUST be removed. On a
conflict the command MUST stop with the merge in progress and list the conflicted files, leaving the
resolution to the developer.

#### Scenario: Untouched files take the new scaffold

- **WHEN** the new scaffold changes a file that the project never modified (for example under
  `backend/src/@aurora/`)
- **THEN** after the merge the file equals the new scaffold's version

#### Scenario: Project wiring survives the merge

- **WHEN** the project added declarations to a scaffold file (for example a package or custom module
  declared in `app.module.ts`) and the new scaffold changes a different part of that file
- **THEN** after the merge the file contains both the project's declarations and the scaffold's change

#### Scenario: Removed scaffold files leave the project

- **WHEN** the new scaffold no longer contains a file that the project never modified
- **THEN** after the merge the file no longer exists in the project

#### Scenario: Conflicts stop the command

- **WHEN** the project and the new scaffold change the same lines of a file
- **THEN** the command exits non-zero, the merge stays in progress with git's conflict markers in that
  file, and the output lists the conflicted files

### Requirement: `catalyst upgrade` names a missing scaffold branch

`catalyst upgrade` MUST refuse to run, changing nothing, when the repository has no `aurora/scaffold`
branch or the checked-out branch has no package lockfile, and its error MUST name what is missing — the
expected case for a project created before this capability, whose adaptation is manual. A refused
upgrade renames, rewrites and commits nothing.

#### Scenario: Project without the scaffold branch

- **WHEN** `catalyst upgrade` runs in a repository with no `aurora/scaffold` branch
- **THEN** the command exits non-zero, states that the `aurora/scaffold` branch is missing, and creates
  no commit

#### Scenario: Project without the package lockfile

- **WHEN** `catalyst upgrade` runs in a repository that has `aurora/scaffold` but whose checked-out
  branch has no package lockfile
- **THEN** the command exits non-zero, states that the package lockfile is missing, and creates no
  commit

#### Scenario: A refused upgrade does not migrate module files

- **WHEN** `catalyst upgrade` runs in a repository with no `aurora/scaffold` branch that has
  `blueprint/iam/account.aurora.yaml`
- **THEN** the command exits non-zero and `blueprint/iam/account.aurora.yaml` still exists, unrenamed

### Requirement: `catalyst upgrade` refuses a working tree with uncommitted changes

`catalyst upgrade` MUST refuse to run, changing nothing, when any tracked file of the working tree
has staged or unstaged changes. Its error MUST list the changed paths and tell the developer to
commit or stash them and run the command again. Untracked files MUST NOT count as changes.

#### Scenario: A modified tracked file stops the upgrade

- **WHEN** `catalyst upgrade` runs while a tracked file has an uncommitted modification
- **THEN** the command exits non-zero, names that file, tells the developer to commit or stash the
  changes, creates no commit, and renames no file

#### Scenario: Untracked files do not stop the upgrade

- **WHEN** `catalyst upgrade` runs in a working tree whose only changes are untracked files
- **THEN** the command proceeds as on a clean working tree

### Requirement: `catalyst upgrade` updates the declared pipeline set

When the lockfile declares a pipeline set, `catalyst upgrade` SHALL render that set from the running CLI together with the scaffold and the locked packages, so the merge brings the set's changes into the project: a pipeline file the project never changed takes the new content, and a pipeline file the project changed keeps its changes and receives only the set's own delta. When the lockfile declares no pipeline set, `catalyst upgrade` SHALL add no pipeline file to the project.

#### Scenario: A template fix reaches an untouched pipeline file

- **WHEN** the lockfile declares `pipeline: github/coolify`, the project never changed `frontend/Dockerfile`, and `catalyst upgrade` runs with a CLI whose set changes that file
- **THEN** after the merge `frontend/Dockerfile` equals the new CLI's version

#### Scenario: Project edits to a pipeline file survive

- **WHEN** the lockfile declares `pipeline: github/coolify`, the project changed one part of `.github/workflows/deploy.yml`, and the new CLI's set changes a different part of it
- **THEN** after the merge the file contains both the project's change and the set's change

#### Scenario: A project without a pipeline set receives none

- **WHEN** the lockfile has no `pipeline` field and `catalyst upgrade` runs
- **THEN** the `aurora/scaffold` commit holds no pipeline file and the project gains none of `.github/workflows/deploy.yml`, `backend/Dockerfile`, `backend/Dockerfile.dockerignore`, `frontend/Dockerfile` or `frontend/Dockerfile.dockerignore`
