## Context

`catalyst new` (`packages/cli/src/generator/handlers/monorepo.handler.ts`) copies three template
trees with `copyDirRecursive` — `templates/monorepo` to the root, `templates/backend/application` to
`backend/`, `templates/frontend/application` to `frontend/` — then runs `pnpm install`, copies
`templates/backend/env/.env` to `backend/.env`, and runs the GraphQL codegen. It does not run
`git init`; the developer does.

Measured on `tradichem-pp-aurora` (2026-10-20): its first commit equals the three trees of catalyst
`b801c9dd3` file for file, except `.gitignore`/`.npmrc` (renamed by the copy), `pnpm-lock.yaml` (the
install), `backend/src/@api/graphql.ts` (the codegen) and one stray runtime lock. The project was
created with a globally linked CLI (`pnpm link`) whose `package.json` says 2.0.0 while 249 template
commits separate it from the published 2.0.0 — so a CLI version number does not identify what a
project was assembled from.

## Goals / Non-Goals

**Goals:**

- Every project created from now on carries its own merge base for the scaffold.
- `catalyst upgrade` brings a newer scaffold in through git's own three-way merge, so project wiring
  and custom module declarations survive and untouched files (such as `@aurora`) are replaced.

**Non-Goals:**

- Packages installed with `catalyst add` (they update with `--force`) and the framework npm packages.
- Projects created before this change: their adaptation is manual and outside this change.
- Pinning a target version: `upgrade` always renders the scaffold of the CLI that runs it.

## Decisions

### D1 — The merge base lives in the project, on `aurora/scaffold` (vendor branch)

The pristine scaffold is committed on a branch of its own; each upgrade adds the newer scaffold on top
of it and merges that branch. Git computes the base (the last scaffold commit already merged) and does
the three-way merge, including deletions and conflicts.

Alternatives considered:

- *Base from npm* (record the CLI version in `aurora.yaml`, fetch that version's templates with
  `npm pack`, merge each file with `git merge-file`): rejected. The base is only as true as the
  recorded version, and the measurement above shows a linked CLI records a version that is 249 commits
  away from the real content. It also needs our own per-file merge, deletion and rename logic.
- *`.origin` reconciliation*: two-way, no base, so every difference becomes a human decision; the
  scaffold's thousand-plus files make that a review of the whole tree on every upgrade.

### D2 — One rendering routine, shared by `new` and `upgrade`; no exclusion list

The three `copyDirRecursive` calls are extracted into a single function that renders the scaffold into
a given directory. `new` calls it on the project directory; `upgrade` calls it on a temporary
directory. Because the install, the `.env` copy and the codegen stay outside that function, their
outputs never reach `aurora/scaffold` — the exclusion is by construction, not a list to maintain. The
dotfile renames come from the same `SCAFFOLD_DOTFILES` map in both paths.

### D3 — `upgrade` commits with plumbing, never switching branches

The rendering is committed without checking `aurora/scaffold` out: a temporary index
(`GIT_INDEX_FILE`), `git --work-tree=<tmp> add -A`, `git write-tree`, `git commit-tree -p
aurora/scaffold`, `git update-ref refs/heads/aurora/scaffold`. The checked-out branch and its working
tree are untouched until the merge. The `.gitignore` files inside the rendering apply to that `add`,
exactly as they did in the project. If `write-tree` returns the tree of the current tip, no commit is
created; the scaffold is up to date only when that tip is also an ancestor of `HEAD` (`git merge-base
--is-ancestor`). Otherwise the merge runs again, because the ref moves before the merge and an
aborted or refused merge would else never be offered again.

The commit message is `chore(scaffold): catalyst-cli <version>`. It is informative only: nothing reads
it back, so a linked CLI's misleading version (Context) misleads no logic.

### D4 — The merge is plain `git merge`

`git merge --no-edit aurora/scaffold` on the checked-out branch. On conflict the command exits
non-zero, lists the unmerged paths (`git diff --name-only --diff-filter=U`) and leaves the merge in
progress for the standard git flow (resolve, `git add`, `git commit`, or `git merge --abort`).
Merging into the current branch, not a branch the command creates, keeps the developer in charge of
where the upgrade lands.

### D5 — `new` bootstraps git before the install

Order in `catalyst new`: render → `git init -b aurora/scaffold` → `git add -A` + commit → `git switch
-c main` → `pnpm install` → `.env` copy → codegen. The scaffold commit is taken before anything can
add install-time files. A side effect: `pnpm install` now runs inside a git repository, so the
scaffold's Husky `prepare` script installs the hooks on the first install instead of after a manual
`git init`.

### D6 — No defensive checks beyond the missing branch

`upgrade` checks one precondition: that `aurora/scaffold` exists, because a legacy project hits it and
git's own message (`unknown revision`) would not tell the developer why. It does not check that `git`
is installed (the spawn fails visibly), that a git identity is configured (the commit fails visibly),
or that the working tree is clean (`git merge` itself refuses when local changes would be
overwritten). Each of those failures is already visible at its source.

### D7 — Test strategy

Hand-written logic, so TDD with the CLI's Mocha suite: `pnpm --dir packages/cli test` (scoped with a
file argument while iterating). The tests run real `git` in `mkdtempSync` repositories, with the
rendering routine pointed at small fixture template trees, so each spec scenario maps to one test:
bootstrap branches and their content, up-to-date no-op, untouched file replaced, wiring preserved,
removed file deleted, conflict exit plus listed paths, missing branch error. `newMonorepo` itself is
not tested end to end (it runs `pnpm install`); its git bootstrap is a separate function under test.

## Risks / Trade-offs

- [One extra branch per project] → It is the price of a true merge base; it is never checked out and
  is only advanced by `upgrade`.
- [The merge commit's message and commitlint] → Measured: `@commitlint/is-ignored` ignores
  `Merge branch …` by default and the scaffold's `commitlint.config.js` keeps the defaults, so the
  default merge message passes the `commit-msg` hook unchanged.
- [Upgrade size] → The first upgrade after a long gap brings every template change at once; conflicts
  concentrate in the wiring files, which is exactly where a person must decide.
- [`git` becomes a hard requirement of `new`] → Every supported workflow already uses git (Husky,
  deploy branches); the failure is immediate and explicit.
