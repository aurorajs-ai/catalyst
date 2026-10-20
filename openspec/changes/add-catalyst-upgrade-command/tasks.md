## 1. Shared scaffold rendering (D2)

- [ ] 1.1 Write a failing Mocha test: rendering fixture template trees into an empty directory produces the root, `backend/` and `frontend/` files with `gitignore`/`npmrc` restored as dotfiles, and no install or codegen output; verify it fails with `pnpm --dir packages/cli test test/generator/handlers/<file>.test.ts`
- [ ] 1.2 Extract the three `copyDirRecursive` calls of `monorepo.handler.ts` into one rendering function that takes the templates directory and the destination, make `newMonorepo` call it, and verify the 1.1 test passes

## 2. Git bootstrap in `catalyst new` (D5)

- [ ] 2.1 Write failing tests against real `git` in a `mkdtempSync` directory: after the bootstrap, `aurora/scaffold` and `main` point to one commit, `main` is checked out, and files written after the bootstrap (`pnpm-lock.yaml`, `backend/.env`, `backend/src/@api/graphql.ts`) are absent from that commit; verify they fail
- [ ] 2.2 Implement the bootstrap (`git init -b aurora/scaffold`, add, commit, `git switch -c main`) spawning git with argument arrays (no shell), call it in `newMonorepo` right after the rendering and before `pnpm install`, and verify the 2.1 tests pass

## 3. `catalyst upgrade` (D3, D4, D6)

- [ ] 3.1 Write failing tests for the scaffold commit: a changed rendering adds one commit on `aurora/scaffold` with message `chore(scaffold): catalyst-cli <version>` and leaves the checked-out branch and working tree untouched; an identical rendering creates no commit and reports up to date; a repository without `aurora/scaffold` fails naming the branch and creates nothing; verify they fail
- [ ] 3.2 Implement the scaffold commit with a temporary index (`GIT_INDEX_FILE`, `--work-tree=<tmp> add -A`, `write-tree`, `commit-tree -p`, `update-ref`) and the tree comparison for the no-op, and verify the 3.1 tests pass
- [ ] 3.3 Write failing tests for the merge: an untouched file takes the new scaffold; a wiring file with project declarations keeps them and gains the scaffold's change in another hunk; a scaffold-removed untouched file is deleted; same-line edits exit non-zero, keep the merge in progress and list the conflicted paths; verify they fail
- [ ] 3.4 Implement the merge (`git merge --no-edit aurora/scaffold`, unmerged paths from `git diff --name-only --diff-filter=U`) and verify the 3.3 tests pass
- [ ] 3.5 Add the oclif command `packages/cli/src/commands/upgrade/index.ts` (description, example, `--verbose`) that renders into a temporary directory, commits, merges and removes the temporary directory, and verify `node packages/cli/bin/run.js upgrade --help` prints it after `pnpm cli:build`

## 4. Documentation and mirror

- [ ] 4.1 Document `catalyst upgrade` in `packages/cli/docs/upgrade.md` with its line in the `packages/cli/README.md` command index (as `docs/new.md` is), describe the `aurora/scaffold` branch in `docs/new.md`, and verify both read in present tense with no legacy-project procedure
- [ ] 4.2 Run the full CLI suite with `pnpm cli:test` and verify it passes
- [ ] 4.3 Regenerate the packager mirror (`node scripts/packager/publish.mjs`), run `pnpm test:packager`, and verify `git status --porcelain -- packages/cli/src/templates` shows only expected changes

## 5. Manual end-to-end check

- [ ] 5.1 Run `catalyst new` with the built CLI into a scratch directory, commit a wiring change on `main`, change a template file in the checkout, rebuild, run `catalyst upgrade`, and verify the wiring change and the template change both appear and `@aurora` matches the template

## 6. Verification gates

- [ ] 6.1 SPEC CONFORMITY: in fresh context, a read-only verifier walks every requirement and scenario of `specs/cli-scaffold-upgrade/spec.md`, classifies each as implemented, partial or missing with file:line and covering test; any partial or missing item returns to implementation before 6.2
- [ ] 6.2 FINAL verification in fresh context: `judgment-day` (two blind judges, orchestrator-verified findings, fixes, one scoped re-judge) plus `/code-review high` because the diff touches `packages/`; every verified finding fixed before the PR
