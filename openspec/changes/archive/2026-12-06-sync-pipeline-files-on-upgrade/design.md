# Design

## Context

See proposal.md (Why) for the two incidents. Current state that shapes the approach:

- `catalyst pipeline` (`packages/cli/src/commands/pipeline/index.ts`) lists the files of `templates/pipeline/<from>/<to>/` and writes them into the working tree; any existing destination stops it unless `--force`. Nothing records which set a project chose.
- `catalyst add` and `catalyst upgrade` share one tail, `renderAndMergeProject` (`upgrade.handler.ts`): `renderProject` (`render-project.ts`) renders the scaffold, the package set, the composition files and the lockfile into a temporary directory as a pure function of its inputs; `commitAndMergeRendering` commits that tree on `aurora/scaffold` and runs `git merge --no-edit aurora/scaffold`. The rendering is the WHOLE tree: a file absent from it and present on the previous `aurora/scaffold` tip is deleted by the merge if the project never changed it.
- `aurora.lock.yaml` (`project-lockfile.ts`) holds `cliVersion` and `packages`; `parseProjectLockfile` rejects any other top-level field. `renderProject` writes the lockfile from its inputs, so a field not threaded through the render is lost on the next `add` or `upgrade`.
- The pipeline sets live under `templates/pipeline/`, a sibling of the scaffold and package trees under the same `getBaseTemplatesDir()` root the render already reads. The scaffold itself carries no Dockerfile and no workflow, so a set's paths never collide with scaffold paths.
- The `changes` job's `Detect changed paths` script is already exercised by `test/commands/pipeline/coolify-set.test.ts` (`change detection`), which runs the script with `bash` in a temporary two-commit git repository and reads `GITHUB_OUTPUT`.

## Goals / Non-Goals

**Goals:**

- A force push to `environments/<env>` deploys both halves instead of failing.
- A pipeline set reaches installed projects through the same three-way merge as the scaffold and the packages, so template fixes propagate and project edits survive.
- The lockfile is the only declaration of whether a project has a pipeline set.

**Non-Goals:**

- No adoption command or script: adoption is one documented run of `catalyst pipeline`.
- No migration between pipeline sets (only `github/coolify` exists).
- No change to the deploy, build or SSH jobs of the workflow.
- No change to the post-merge steps themselves.

## Decisions

### D1. Missing `BEFORE` deploys both halves

The `Detect changed paths` script treats `BEFORE` as unusable when it is the null SHA (existing) OR when `git cat-file -e "$BEFORE^{commit}"` fails, and in both cases writes `backend=true` and `frontend=true` and exits 0, printing why. After a force push the old tip is unreachable from any fetched ref, so even with `fetch-depth: 0` the checkout does not hold it; a full redeploy is the only safe answer because the set of changed paths is unknown.

- Alternative: fetch `BEFORE` explicitly (`git fetch origin $BEFORE`). Rejected: GitHub may have garbage-collected the object, and even when it exists, a diff against a rewritten history is not the set of changes the environment lacks.
- Alternative: diff against the merge base. Rejected: the environment's deployed state is the old tip, not the merge base; a full redeploy is correct and cheap.

Test: a new case in the `change detection` block of `coolify-set.test.ts` runs the script with a `BEFORE` that is a well-formed SHA absent from the repository and expects both halves `true` and exit 0 (today it fails with `bad object`, which is the red step).

### D2. `pipeline: <from>/<to>` in `aurora.lock.yaml`

`ProjectLockfile` gains `pipeline?: string`. `parseProjectLockfile` accepts it only as a non-empty string of two non-empty `/`-separated segments and keeps rejecting every other unknown field. `serializeProjectLockfile` writes it only when present, after `packages`, so a lockfile without it keeps its current bytes (no churn in projects that never ran `catalyst pipeline`). Absent field = no pipeline set. The human consented to this generation-contract change.

- Alternative: declare the set in `aurora.yaml` (`deployment` block). Rejected: `aurora.yaml` is the project's own configuration and is not part of the render; the lockfile is the record the render reads and writes, which is what upgrade needs.
- Alternative: a list of files. Rejected: the set is the unit; its file list belongs to the CLI version.

Whether the declared set exists is checked against the running CLI's templates at render time (D4), not by the parser, because the parser is pure and knows no templates.

### D3. `catalyst pipeline` goes through render + commit + merge

The command keeps its two prompts. Then it follows exactly what `catalyst add` does:

1. Read the lockfile; refuse with `PROJECT_LOCKFILE_NOT_FOUND` without it.
2. Refuse when the running CLI differs from `cliVersion`, naming both versions and `catalyst upgrade` (same message shape as `add`): rendering the scaffold at another version would upgrade the whole project as a side effect.
3. Fetch the lockfile's `source` entries at `cliVersion` (as `add` does), because the render is the whole package set.
4. Call `renderAndMergeProject` with the locked packages unchanged, the chosen set as the lockfile's `pipeline`, `envPackages: []` (no package is newly installed, so no `.env` key is written), and the default post-merge steps. The missing `aurora/scaffold` branch is refused by `commitScaffold` before any write, as for `add`.
5. Report `up-to-date`, conflicts (non-zero exit, conflicted paths, `git merge --abort`), or merged, with the same wording pattern as `add`.

`--force` is removed. With a merge, an existing file is never overwritten, so the flag has nothing left to force; restoring a pristine file is `git checkout aurora/scaffold -- <path>`, as for packages. The "existing files, nothing written" refusal disappears for the same reason. No clean-tree assertion is added: `add` has none, and git's own merge refuses when local changes would be overwritten (golden rule 2: no extra net over a failure git already makes visible).

Post-merge steps run as in `add` rather than being skipped: they are correct when the `aurora/scaffold` tip was not yet merged (the merge then brings more than the pipeline files), and reusing them adds no code. Their banner lists no package for a pipeline-only merge, because `packagesWithChangedBackend` matches only manifest-declared paths.

- Alternative: keep a direct copy for new projects and a merge only for upgrade. Rejected: `aurora/scaffold` would never hold the files, so the first upgrade would be an add/add merge on every project, and the declaration would not be written by the command that makes the choice.

### D4. The render adds the declared set; upgrade and add pass it through

`renderProject` takes the lockfile's `pipeline` (optional) and, when present, copies `<templatesDir>/pipeline/<from>/<to>/` into the rendering at the project root (the set's files are laid out as they land), then writes the lockfile with the field. A declared set whose directory does not exist throws, naming the set, before the commit. `upgradeProject` passes `lockfile.pipeline`; `installPackage` passes it too, because `add` renders the whole tree: without it, the next `add` after `catalyst pipeline` would render no pipeline file and the merge would delete them (and drop the field). This is not inference: both read the declaration from the lockfile. Nothing ever looks at `.github/workflows/deploy.yml` in the project (golden rule 1).

The copy reuses `copyDirRecursive` (`handler-utils.ts`), which restores dotfile names through `SCAFFOLD_DOTFILES`; the pipeline set stores `.github/` with its real name, and the tests assert the five paths in the rendering, dot-directory included. `pipeline/README.md` sits above the set directory, so it is never copied.

### D5. Adoption of existing projects

A project that already holds the files adopts by running `catalyst upgrade` (if its lockfile is behind) and then `catalyst pipeline` once. Since `aurora/scaffold` has no base for these files, git performs an add/add merge: identical content merges cleanly (iag7, measured 2026-12-05: `deploy.yml` and `frontend/Dockerfile` byte-identical to the current template; its runner lives in the GitHub variable `<ENV>_DEPLOY_RUNNER`, not in the file), differing content conflicts once (tradichem: 50 lines in `deploy.yml`, 5 in `backend/Dockerfile`). After that commit, `aurora/scaffold` holds the base and every later upgrade is a true three-way merge. This is documented in `packages/cli/README.md` (a section beside "Adopt an installed project") and in the `pipeline` command description; no tooling is added (YAGNI).

### D6. Documentation sources

The `pipeline` and `upgrade` command `description` strings are the sources of `docs/pipeline.md` and `docs/upgrade.md` (oclif readme on prepack): tasks edit the descriptions, never the generated docs. `packages/cli/CLAUDE.md` ("Pipeline sets", "Packages: manifest, lockfile and vendor-branch install"), `src/templates/pipeline/README.md` and the `catalyst-cli` skill's packages table describe present state and are updated in the same group as the code they describe.

### D7. Test strategy

Runner: `pnpm cli:test` from the repo root (`packages/cli` is not a workspace member); scoped runs with `pnpm --dir packages/cli exec mocha --forbid-only "<file>"`. Every behavior is driven test-first:

- `test/generator/domain/project-lockfile.test.ts`: parse/serialize of `pipeline` (accepted, malformed rejected naming the field, absent keeps current bytes, other unknown fields still rejected).
- `test/generator/handlers/render-project.test.ts`: declared set copied at project paths with `.github/` intact; no field → no pipeline file; unknown set throws naming it; lockfile keeps the field.
- `test/generator/handlers/upgrade-project.test.ts`: on a real temp git project with fixture templates holding a `pipeline/github/coolify` tree: a changed template file reaches an untouched project file; a project edit and a template edit in different hunks both survive; a lockfile without the field yields no pipeline file even when the project commits a `deploy.yml`.
- `test/generator/handlers/install-package.test.ts`: `add` after a declared set keeps the files and the field.
- `test/commands/pipeline/index.test.ts`: rewritten on a real project (fixture helpers from `test/generator/handlers/scaffold-fixtures.ts`): records the field and merges the five files; refuses without lockfile and on a version mismatch; add/add with identical bytes merges cleanly; a differing committed file is reported as a conflict; `--force` no longer exists.
- `test/commands/pipeline/coolify-set.test.ts`: the missing-`BEFORE` case (D1).

Each new test must fail when the logic it covers is removed (for example, deleting the `cat-file` branch, or not passing `pipeline` from `installPackage`).

## Risks / Trade-offs

- [`catalyst pipeline` now needs a lockfile, `aurora/scaffold` and a matching CLI version] → it is the same precondition as `add`, and every project that deploys today already satisfies it or adopts with the documented guide; the refusals name the missing piece.
- [Removing `--force` breaks a scripted call] → no caller in the repository uses it; the command is interactive by design (two prompts).
- [A force push now redeploys both halves even when only one changed] → a redeploy of an unchanged image is harmless and cheap; a failed run deploys nothing, which is worse.
- [tradichem's first `catalyst pipeline` conflicts] → expected and documented once; afterwards upgrades are three-way.
- [A future second set for the same project] → out of scope (one field, one set); declaring another set is a lockfile change the developer makes, and the render follows it.

## Migration Plan

1. Release the CLI with this change.
2. Per installed project: `catalyst upgrade` to the released version, then `catalyst pipeline` once (D5), resolve any conflict, commit, push `aurora/scaffold` with the branch.
3. Rollback: `git reset --hard ORIG_HEAD` after a completed merge, `git merge --abort` during a conflict; removing the `pipeline` field from the lockfile stops future renders from carrying the set (the next render then deletes the untouched pipeline files, which is what removing the declaration means).
