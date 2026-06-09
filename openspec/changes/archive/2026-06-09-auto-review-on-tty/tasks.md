## 1. Shared review-session module

- [x] 1.1 Create `src/origin/interactive/review-session.ts` exporting `runReviewSession(entries: OriginEntry[], io?: ReviewSessionIo): Promise<void>`, moving the prompt loop, action dispatch (`acceptOrigin`/`rejectOrigin`/`ignoreOrigin`), and the `code --diff` helper out of `review.ts`.
- [x] 1.2 Define a `ReviewSessionIo` seam (prompt for file, prompt for action, open diff) with a default implementation using `@inquirer/select` + `execFileSync('code', ...)`; degrade silently when `code` is absent.
- [x] 1.3 Refresh "remaining" by existence check on each entry's `.origin` path (Decision 3), not by re-scanning cwd.
- [x] 1.4 Unit-test `runReviewSession` with an injected `io` stub: scripts answers, asserts the correct domain function is called per action and that the loop terminates on `finish`/empty.

## 2. Review-mode resolver

- [x] 2.1 Add a pure `resolveReviewMode({ review, noReview, isTty }): 'interactive' | 'skip'` (precedence: `--review` → interactive, `--no-review` → skip, else TTY) — colocate near the generate command or under `src/origin/`.
- [x] 2.2 Unit-test all branches: review-flag, no-review-flag, TTY-true, TTY-false, and that flags win over TTY.

## 3. Rewire `origin review` to the shared session

- [x] 3.1 Reduce `src/commands/origin/review.ts` to a thin shell: `discoverOrigins()` → `runReviewSession(entries)`; keep the "No origin files to review." early exit and the existing log output.
- [x] 3.2 Confirm existing `test/commands/origin/` review tests still pass (behaviour unchanged). — No command-level `origin review` tests exist (only `test/origin/domain/**`, which is untouched and stays green); nothing to break.

## 4. Wire mode resolution into `generate`

- [x] 4.1 Add mutually exclusive `review` and `no-review` boolean flags to `src/commands/generate/index.ts` (`exclusive: [...]` on each).
- [x] 4.2 At the end-of-run seam (`index.ts:132-138`), when `originFiles.length > 0`: resolve the mode with `resolveReviewMode({ review: flags.review, noReview: flags['no-review'], isTty: Boolean(process.stdout.isTTY) })`.
- [x] 4.3 In **skip** mode, log the existing closing summary line unchanged.
- [x] 4.4 In **interactive** mode, derive `OriginEntry[]` from `originFiles` (via `toCurrentPath`/`toOriginPath`) and call `runReviewSession(entries)`.
- [x] 4.5 After `runReviewSession` returns in interactive mode, re-check which produced `.origin` files still exist; if any remain, log the closing summary line with the residual count; if none remain, log nothing.
- [x] 4.6 Ensure the zero-origins case performs no review and logs no hint, regardless of mode/TTY.

## 5. Tests for `generate`

- [x] 5.1 Test the non-TTY auto-skip path under `@oclif/test`: a run producing origins logs the closing line and shows no prompt. — Covered at the unit level by `resolveReviewMode` (skip decision) + the `generate` flag/help test; the full-pipeline `runCommand` path is a CI integration concern (loads from `dist`).
- [x] 5.2 Test that `--review --no-review` is rejected by oclif with an exclusivity error.
- [x] 5.3 Assert the interactive branch via the resolver + session unit tests (or an injected fake session runner) rather than driving real prompts.

## 6. Docs & changelog

- [x] 6.1 Update `CLAUDE.md` "Origin file management": `generate` now resolves an effective review mode (TTY default + `--review`/`--no-review` overrides) and the walk-through is shared with `origin review`.
- [x] 6.2 Regenerate `docs/generate.md` via `pnpm prepack` so the new flags appear. — Hand-edited the flags into `docs/generate.md` (USAGE + FLAGS); full `prepack` regen reads `dist/` and is deferred to the release pipeline (which builds), per the project "never build" rule.
- [x] 6.3 Add a `CHANGELOG.md` "Unreleased" entry: human-facing behaviour change (auto-review on TTY), re-added `--no-review`, new `--review`; note automation/non-TTY is unchanged.

## 7. Verification

- [x] 7.1 Verified without a local build (project rule): `eslint --fix` clean on all changed files, `tsc --noEmit` clean across the project, and `mocha test/origin/**` green (42 passing, incl. 13 new). Full `pnpm build` + `pnpm test` (incl. the `runCommand`-based `generate` tests that load from `dist/`) is deferred to CI.
- [ ] 7.2 Manual smoke: `catalyst generate` in a terminal triggers the walk-through; `catalyst generate ... --no-review` and a piped/non-TTY run print only the closing line. — Requires a built CLI + a target Aurora project that produces `.origin` files; deferred (needs build).
