## 1. Test wiring

- [x] 1.1 Add the npm script `test:worktree` (`node --import tsx --test "scripts/worktree/**/*.test.ts"`) to the root `package.json` and a "Worktree prune" step to `.github/workflows/tooling-tests.yml`; verify `pnpm test:worktree` runs (no tests yet is acceptable)

## 2. Classifier (TDD)

- [x] 2.1 Write failing tests in `scripts/worktree/prune.test.ts` for the porcelain parser of `git worktree list --porcelain` (branch, detached, main checkout); verify they fail with `pnpm test:worktree`
- [x] 2.2 Implement the parser in `scripts/worktree/prune.ts`; verify 2.1 passes
- [x] 2.3 Write failing tests for `classify`, one per spec scenario: merged and clean → remove; commits after merge → keep; uncommitted changes → keep; OPEN → keep; CLOSED unmerged → keep; no pull request → keep; `dispatch-*` and detached → absent; current worktree → keep; merged orphan branch → remove; default branch and checked-out branches never listed as orphans; several pull requests per branch (an OPEN one wins, else the highest number decides). Verify they fail
- [x] 2.4 Implement `classify`; verify 2.3 passes and that each test fails when its rule is broken

## 3. I/O and command

- [x] 3.1 Write a failing test for the failure path: when the pull request reader throws, the run exits non-zero and calls no removal (inject the reader and the remover); verify it fails
- [x] 3.2 Implement the I/O layer (git and `gh` readers, remover in the order of design D4, report printing, `--yes`) and the entry point; verify 3.1 passes
- [x] 3.3 Add the npm script `worktree:prune` (`tsx scripts/worktree/prune.ts`); verify a dry run from the main checkout lists today's merged leftovers as `remove` and `T-351` as `keep`, and changes nothing (`git worktree list` identical before and after)

## 4. Harness and mirror

- [x] 4.1 Add the sentence of design D7 to the Worktree Gate "On completion" bullet of the root `CLAUDE.md`; verify by reading the bullet
- [x] 4.2 Add `scripts/worktree/**` to the mirror list in `scripts/packager/monorepo.mjs`; run `node scripts/packager/publish.mjs` and verify `packages/cli/src/templates/monorepo/scripts/worktree/prune.ts` exists and the template `package.json` declares `worktree:prune`
- [x] 4.3 Run `pnpm test:packager` (includes `monorepo-script-paths.test.mjs`) and `pnpm test:worktree`; verify both pass

## 5. Verification

- [x] 5.1 SPEC CONFORMITY: in fresh context, a read-only verifier walks every requirement and scenario of `specs/worktree-prune/spec.md` and classifies each as implemented, partial or missing with file:line and the covering test; send any partial or missing item back to implementation
- [x] 5.2 FINAL verification: `judgment-day` single blind judge in fresh context over the diff, judging test quality ("would this test fail if the logic broke?"); fix verified findings
- [x] 5.3 Tick the T-399 acceptance criteria with evidence, including «Procesos y reglas de negocio de harness revisados» (run `/processes:check` and `/business-rules:check`)
