## Why

Today `catalyst generate` runs an interactive review flow over `.origin`
files at the end of every invocation: a yellow ATTENTION block, inquirer
prompts, a VS Code diff (`code --diff`), and a per-file action menu. This
flow is excellent for humans on a TTY who have VS Code, and it is a
**hard wall for non-human consumers** — automation, CI pipelines, and
especially AI agents (Claude Code, Aider, etc.) cannot drive it.

The `--no-review` flag exists as a partial mitigation: it disables the
interactive flow and leaves `.origin` files on disk for manual review.
But it is a half-measure — origins still pile up on disk, and the user
gets no tools (other than a text editor) to inspect or act on them
non-interactively. The result is that automated callers either:
(a) run with `--no-review` and ignore origins forever, or
(b) accept the prompt and break their automation.

The fix is structural: **decouple generation from review**. `generate`
produces files. A new sibling subcommand `catalyst origin` manages
`.origin` files. The interactive tree (inquirer + VS Code diff) remains
available, but as an opt-in subcommand (`catalyst origin review`) that
orchestrates over the same atomic verbs the AI uses. Single source of
truth, ports-and-adapters style — identical behaviour whether driven by
a human prompt or a script.

## What Changes

- **BREAKING** Remove the `--no-review` flag from `catalyst generate`.
  The flag becomes meaningless once review is decoupled. Callers that
  passed it should remove it; behaviour is now identical to what they
  were already getting (origins left on disk).
- **BREAKING** `catalyst generate` no longer triggers the interactive
  review flow. After emitting files, it logs a closing hint pointing
  the user at `catalyst origin list` (machine path) and
  `catalyst origin review` (interactive path), then exits. The
  yellow-asterisk "ATTENTION" block is removed.
- Dissolve `src/generator/engine/review-overwrites.ts`. Its logic is
  split into a new subdomain `src/origin/` (ports-and-adapters):
  - `src/origin/domain/` — pure functions: `discoverOrigins`,
    `acceptOrigin`, `rejectOrigin`, `ignoreOrigin`, `unifiedDiff`.
    No I/O for prompts, no chalk, no inquirer, no VS Code.
  - `src/commands/origin/` — six thin oclif command files that map
    user input to domain calls.
- Add the `catalyst origin` topic with six commands:
  - `catalyst origin list [<pathspec>] [--json]` — lists `.origin`
    files under pathspec (default: cwd recursive).
  - `catalyst origin diff [<pathspec>] [--json]` — emits a unified
    diff of `<origin>` (the proposed new content) against `<current>`
    (the user's modified file) to stdout. Uses the npm `diff` package
    for cross-platform consistency; does NOT shell out to `git diff`
    or `diff`.
  - `catalyst origin accept [<pathspec>]` — adopts the new generation
    by renaming `<file>.origin.<ext>` over `<file>`. Atomic
    (`fs.renameSync`). Idempotent (no-op exit 0 on missing
    `.origin`).
  - `catalyst origin reject [<pathspec>]` — keeps the user's current
    version by deleting `<file>.origin.<ext>`. Idempotent.
  - `catalyst origin ignore [<pathspec>]` — keeps the user's version
    AND prepends an extension-aware "ignored file" marker
    (`// ignored file`, `<!-- ignored file -->` for HTML,
    `# ignored file` for GraphQL) so that future regenerations skip
    the file entirely. Then deletes `<file>.origin.<ext>`. Idempotent
    (marker is added only if not already present).
  - `catalyst origin review` — the interactive orchestrator. Uses
    `@inquirer/select` for file picking + action selection, optionally
    opens `code --diff` if VS Code is on PATH (degrades silently
    otherwise). Calls the SAME domain functions (`acceptOrigin`,
    `rejectOrigin`, `ignoreOrigin`) as the other five commands.
- **Pathspec semantic across all five non-`review` commands:**
  - absent → cwd, recursive
  - file path (current OR `.origin`) → that single file
  - directory path → recurse under it
  - No `--all` flag — the no-arg form already means "everything in cwd".
- **Idempotency contract:** invoking `accept`/`reject`/`ignore` on a
  path that has no corresponding `.origin` file SHALL exit 0 and emit
  a "noop" entry in `--json` output. The action is logically a no-op,
  not an error. This guarantees that retries by AI agents are safe.
- Add `diff` (npm package, ~14KB minified) as a direct dependency.

## Capabilities

### New Capabilities

_None — this change extends an existing capability; it does not
introduce a new bounded contract._

### Modified Capabilities

- `module-generation-cli`: extends the CLI command surface with the
  new `origin` topic and its six subcommands; modifies the canonical
  `generate` requirement to remove `reviewOverwrites` from its
  execution path and remove the `--no-review` flag from its flag set.
  The existing scenarios for the legacy `load` verb and for the docs
  surfaces are unchanged.

## Impact

- **CLI surface:**
  - `catalyst generate` loses the `--no-review` flag and stops calling
    `reviewOverwrites`.
  - `catalyst origin <verb>` is added as a new topic with six
    subcommands.
- **SemVer:** removing `--no-review` is a breaking change to the
  documented flag surface, but `generate` already shipped in `2.0.0`
  (from the prior change). The next published version should be
  `3.0.0` to flag the flag removal and the new behaviour of `generate`
  (no more end-of-run prompt). Versioning itself is performed by the
  release workflow; this change only flags the breaking nature in
  `CHANGELOG.md`.
- **Source code:**
  - NEW: `src/origin/domain/origin-file.ts`, `src/origin/domain/actions.ts`,
    `src/origin/domain/diff.ts` (pure domain).
  - NEW: `src/commands/origin/list.ts`, `diff.ts`, `accept.ts`,
    `reject.ts`, `ignore.ts`, `review.ts`.
  - MODIFIED: `src/commands/generate/index.ts` — `--no-review` flag
    removed, `reviewOverwrites` import removed, closing-hint log added.
  - DELETED: `src/generator/engine/review-overwrites.ts` — its logic
    is fully absorbed by `src/origin/`.
- **Dependencies:** `diff` (npm package) added. Direct, lightweight.
- **Tests:** new unit tests under `test/origin/domain/` cover the
  three pure actions, the discovery helper, and the diff helper.
  Smoke tests for each command's parsing + exit-code contract.
- **Docs:** `pnpm prepack` will regenerate `docs/origin.md` and the
  per-subcommand files (`docs/origin/list.md`, etc.). `README.md` will
  gain entries for `catalyst origin` under the command topics list.
  `CHANGELOG.md` Unreleased entry flagging the breaking changes.
- **Out of scope (deferred to a separate proposal):**
  - `catalyst generate --json` (machine-readable summary of
    generation: files emitted, overwritten, origin-pending).
  - Auto-detect non-TTY / `AURORA_AI=1` to swap default outputs.
  - Chalk cleanup inside `generate`'s remaining log lines.
  - Removing inquirer from other commands (`add`, `pipeline`,
    `sheets/*`, `ai/*`). Those flows are not in this change's scope.
