## Why

`catalyst generate` is unconditionally non-interactive: after writing files it
prints a closing line pointing at `catalyst origin list` / `catalyst origin
review`, then exits. That default was chosen to keep automation safe (an agent
or CI runner can never hang on a prompt), but it imposes a permanent tax on the
human on a terminal — they must remember and type a *second* command to act on
every `.origin` proposal. The safe default and the convenient default are not
the same audience, and a single hard-coded behaviour cannot serve both.

The standard Unix resolution is to branch on the output stream: behave
interactively when attached to a TTY, behave like a pipe otherwise (cf. `git`
paginating only on a TTY, `ls` colouring only on a TTY). This gives the human
auto-review and the agent/CI a guaranteed-non-interactive run, with no flag to
remember on either side — while keeping explicit override flags for the cases
where detection guesses wrong.

## What Changes

- `catalyst generate` resolves an **effective review mode** at the end of a run
  that produced one or more `.origin` files:
  - `--review` flag present → run the interactive walk-through (force on).
  - `--no-review` flag present → skip and print the closing line (force off).
  - neither flag → **auto-detect**: interactive when `stdout` is a TTY, skip
    otherwise.
- Re-introduce the `--no-review` boolean flag on `generate` (previously removed;
  it currently errors as an unknown flag). Add a new `--review` boolean flag.
  The two are mutually exclusive (`exclusive` in oclif).
- When the effective mode is interactive, `generate` invokes the **same**
  interactive walk-through used by `catalyst origin review`, which calls the
  shared domain functions `acceptOrigin` / `rejectOrigin` / `ignoreOrigin`. No
  review/action logic is reimplemented inside the `Generate` command — the
  orchestration is extracted to a shared module so both entry points call it.
- When the effective mode is skip (the current behaviour), the existing closing
  summary line is printed unchanged.
- The "MUST NOT trigger an interactive review flow" requirement and its
  `--no-review`-is-rejected scenario in `module-generation-cli` are replaced by
  the mode-resolution contract above.

## Capabilities

### New Capabilities
<!-- none — this reshapes existing generate behaviour and reuses the existing origin domain -->

### Modified Capabilities
- `module-generation-cli`: the `Generate` command's end-of-run behaviour changes
  from "never interactive; `--no-review` rejected" to "interactive mode resolved
  from `--review` / `--no-review` / TTY auto-detection, reusing the `origin
  review` orchestration." The non-interactive guarantee is preserved for
  non-TTY runs and for `--no-review`.

## Impact

- **Code:**
  - `src/commands/generate/index.ts` — add `--review` / `--no-review` flags,
    resolve effective mode, and call the shared interactive orchestration when
    interactive.
  - `src/commands/origin/review.ts` — extract its prompt+diff+action loop into a
    shared function (e.g. `src/origin/interactive/review-session.ts` or similar)
    so `generate` and `origin review` share one implementation. `review.ts`
    becomes a thin caller; the domain layer (`src/origin/domain/*`) is untouched.
  - Tests under `test/commands/generate/` and `test/commands/origin/` — cover
    the three mode-resolution branches with injected/stubbed TTY and a
    non-interactive review runner.
- **Behaviour:** humans on a TTY now get the walk-through automatically after a
  `generate` that produced origins; automation/CI/agents (non-TTY) and explicit
  `--no-review` are unchanged. This is a human-facing behaviour change, not a
  break of the automation contract.
- **Docs:** `CLAUDE.md` "Origin file management" section and `docs/generate.md`
  (regenerated via `pnpm prepack`) describe the new flags and TTY default;
  `CHANGELOG.md` "Unreleased" notes the behaviour change and the re-added flag.
- **Dependencies:** none added — reuses existing `@inquirer/*` (already used by
  `origin review`) and the `diff` package.
