# cli-scaffold-upgrade Specification

## Purpose

Gives an installed Aurora project an update path for what `catalyst new` assembles, by keeping the
pristine scaffold on its own git branch and merging each newer scaffold through it.

## Requirements

### Requirement: `catalyst new` records the pristine scaffold on `aurora/scaffold`

`catalyst new <app>` MUST initialize a git repository in `<app>` and commit exactly the files its
scaffold copy produces — before any install or code generation runs — on a branch named
`aurora/scaffold`. It MUST then create the branch `main` at that commit and leave `main` checked out.
Files produced afterwards by the install, the `.env` copy or the code generation MUST NOT be part of
that commit.

#### Scenario: A new project starts with the scaffold branch as its base

- **WHEN** `catalyst new <app>` finishes
- **THEN** `<app>` is a git repository whose branches `aurora/scaffold` and `main` point to the same
  single commit, and `main` is the checked-out branch

#### Scenario: Install-time artifacts stay out of the scaffold commit

- **WHEN** `catalyst new <app>` finishes
- **THEN** the `aurora/scaffold` commit contains no `pnpm-lock.yaml`, no `backend/.env` and no GraphQL
  code generation output, and those files exist in the working tree of `main`

### Requirement: `catalyst upgrade` commits the current scaffold on `aurora/scaffold`

`catalyst upgrade`, run from the root of an installed project, MUST render the scaffold of the running
CLI with the same copy `catalyst new` performs and commit it on `aurora/scaffold` as a child of that
branch's current tip, without changing the checked-out branch or the working tree. When the rendering
is identical to the tip of `aurora/scaffold`, it MUST create no commit. It MUST report that the
scaffold is already up to date only when that tip is already contained in the checked-out branch;
otherwise it MUST run the merge, so an aborted or refused merge is offered again.

#### Scenario: A newer scaffold becomes a new commit on the scaffold branch

- **WHEN** `catalyst upgrade` runs with a CLI whose scaffold differs from the tip of `aurora/scaffold`
- **THEN** `aurora/scaffold` gains one commit whose tree is the rendered scaffold and whose message
  names the CLI version

#### Scenario: An unchanged scaffold is a no-op

- **WHEN** `catalyst upgrade` runs with a CLI whose scaffold equals the tip of `aurora/scaffold` and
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
branch, and its error MUST name that branch — the expected case for a project created before this
capability, whose adaptation is manual.

#### Scenario: Project without the scaffold branch

- **WHEN** `catalyst upgrade` runs in a repository with no `aurora/scaffold` branch
- **THEN** the command exits non-zero, states that the `aurora/scaffold` branch is missing, and creates
  no commit
