# module-generation-cli Specification

## Purpose
TBD - created by archiving change rename-load-command-to-generate. Update Purpose after archive.
## Requirements
### Requirement: Canonical command verb is `generate`

The Aurora CLI SHALL expose module code generation through the verb
`generate`. The canonical invocation form is:

```
catalyst generate <scope> module --name=<bounded-context>/<module>
```

The positional argument `<scope>` SHALL accept the values `back` and
`front`. The positional argument `module` is the element type; it is
required and its only valid value in this capability is the literal
`module`. The `--name` (`-n`) flag is required and SHALL follow the
`<bounded-context>/<module>` shape with both segments non-empty.

The oclif command class implementing this verb SHALL be named
`Generate` and live at `src/commands/generate/index.ts`. Directory
nesting under `src/commands/` MUST mirror the command topic name so
that future siblings (for example, `src/commands/origin/`) follow the
same convention.

After emitting files, the `Generate` command resolves an **effective
review mode** for any `.origin` files produced during the run, as
defined by the requirement "`generate` resolves its end-of-run review
mode from flags and TTY". The command SHALL accept two mutually
exclusive boolean flags, `--review` and `--no-review`, that force the
mode on or off respectively. When neither flag is present the mode is
auto-detected from the output stream.

#### Scenario: User invokes the canonical verb

- **WHEN** the user runs `catalyst generate back module --name=iam/account`
- **THEN** the CLI resolves the command to the `Generate` class
- **AND** the canonical execution path runs (`loadSchema`,
  `loadLockFiles`, `generateBackModule`)
- **AND** no deprecation warning is emitted to stderr

#### Scenario: Invalid scope is rejected

- **WHEN** the user runs `catalyst generate sideways module --name=iam/account`
- **THEN** oclif rejects the invocation before `run()` runs
- **AND** the error names the offending value and lists the allowed
  options (`back`, `front`)

#### Scenario: Missing `--name` is rejected

- **WHEN** the user runs `catalyst generate back module` without the
  `--name` flag
- **THEN** oclif rejects the invocation before `run()` runs
- **AND** the error names the missing flag

#### Scenario: Malformed `--name` is rejected

- **WHEN** the user runs `catalyst generate back module --name=iam`
  (one segment only) or `--name=iam/` (empty second segment)
- **THEN** the command exits with a non-zero status and the error
  message describes the required `<bounded-context>/<module>` shape

### Requirement: The legacy `load` verb SHALL NOT resolve to any command

The CLI MUST NOT register any oclif command, topic, or alias for the
verb `load`. After this change is applied, invoking `catalyst load` (or
`catalyst load <anything>`) SHALL fall through to oclif's default
"command not found" handler and exit with a non-zero status. No
backwards-compatible shim, no alias, and no runtime deprecation warning
is provided — the verb is removed outright.

The `src/commands/load/` directory MUST NOT exist in the repository
after this change.

#### Scenario: `catalyst load` is unknown to the CLI

- **WHEN** the user runs `catalyst load back module --name=iam/account`
- **THEN** oclif exits with a non-zero status and the error identifies
  `load` as an unknown command
- **AND** none of the previously generated files are touched

#### Scenario: `src/commands/load/` is absent

- **WHEN** a reader inspects `src/commands/` after this change is
  applied
- **THEN** the directory `src/commands/load/` does not exist
- **AND** no file under `src/` exports a class registered as the
  `load` oclif command

### Requirement: Generator-emitted help strings reference the canonical verb

The generator SHALL emit every user-facing string that instructs the
user to re-invoke the CLI using the canonical `generate` verb, not the
deprecated `load` alias. This applies to error messages, warnings, log
lines, and template-emitted prose inside generated code or documentation
that points the reader at a re-run command.

This explicitly includes the cross-aggregate guidance emitted from
`src/generator/handlers/front.handler.ts` when a `grid-elements-manager`
widget targets a module that has not declared
`front.embedSupport: true`.

#### Scenario: Cross-aggregate guidance uses `generate`

- **WHEN** the front-end generator encounters a `grid-elements-manager`
  widget whose target module has not declared
  `front.embedSupport: true`
- **THEN** the emitted error message instructs the user to run
  `aurora generate front module --name=<target-bc>/<target-module>`
- **AND** the message does NOT reference `aurora load`

### Requirement: Documentation surfaces reference the canonical verb

The repository documentation that describes the command SHALL use
`generate` as the canonical form. Specifically:

- `README.md` SHALL link to `docs/generate.md` (not `docs/load.md`).
- `docs/generate.md` SHALL exist and be the regenerated oclif topic
  documentation produced by `pnpm prepack`.
- `docs/load.md` SHALL NOT exist in the repository after this change
  (it is removed manually because oclif does not prune removed topic
  doc files).
- `CHANGELOG.md` SHALL contain an "Unreleased" entry that documents
  the rename, flags it as a **BREAKING CHANGE**, states that the next
  release is a major version bump (1.0.0 → 2.0.0 per SemVer), and
  provides the one-line migration command for downstream consumers
  (`sed -i 's/catalyst load/catalyst generate/g' <files>` or
  equivalent).

Historical archive memos under `openspec/changes/archive/**` that
reference `aurora load` as a past fact SHALL NOT be edited. Those are
historical records.

#### Scenario: README points to the new docs file

- **WHEN** a reader opens `README.md`
- **THEN** the command index entry links to `docs/generate.md`
- **AND** no entry links to `docs/load.md`

#### Scenario: docs/load.md is absent

- **WHEN** a reader lists the `docs/` directory after this change is
  applied
- **THEN** `docs/load.md` is not present
- **AND** `docs/generate.md` is present and describes the canonical
  command

#### Scenario: CHANGELOG documents the breaking rename

- **WHEN** a reader opens `CHANGELOG.md`
- **THEN** the "Unreleased" section contains an entry that names the
  rename, is flagged as **BREAKING CHANGE**, states the SemVer major
  bump (1.0.0 → 2.0.0), and includes a one-line migration command
  suitable for downstream consumers

### Requirement: The `origin` topic SHALL expose six commands

The CLI SHALL register a new command topic `origin` under
`src/commands/origin/` whose subcommands map exactly to the following
verbs:

- `catalyst origin list [<pathspec>] [--json]` — enumerates `.origin`
  files under the pathspec.
- `catalyst origin diff [<pathspec>] [--json]` — prints a unified
  diff of `.origin` against the corresponding current file.
- `catalyst origin accept [<pathspec>]` — adopts the codegen
  proposal by replacing the current file with the `.origin` content
  and deleting the `.origin` file.
- `catalyst origin reject [<pathspec>]` — rejects the codegen
  proposal by deleting the `.origin` file; the current file is
  untouched.
- `catalyst origin ignore [<pathspec>]` — rejects the codegen
  proposal AND prepends an extension-aware "ignored file" marker to
  the current file so that future regenerations skip it; the
  `.origin` file is then deleted.
- `catalyst origin review` — opens an interactive walk-through using
  inquirer prompts; optionally opens VS Code's diff viewer
  (`code --diff`) when `code` is on PATH.

Each command class MUST live in its own file under
`src/commands/origin/` (`list.ts`, `diff.ts`, `accept.ts`, `reject.ts`,
`ignore.ts`, `review.ts`). The directory `src/commands/origin/` MUST
exist after this change.

#### Scenario: All six subcommands are registered

- **WHEN** a user runs `catalyst origin --help`
- **THEN** the help output lists the six subcommands `list`, `diff`,
  `accept`, `reject`, `ignore`, `review` under the `origin` topic
- **AND** each subcommand has its own help available via
  `catalyst origin <subcommand> --help`

#### Scenario: Each command file lives in its expected location

- **WHEN** a reader inspects `src/commands/origin/`
- **THEN** the directory contains exactly six files:
  `list.ts`, `diff.ts`, `accept.ts`, `reject.ts`, `ignore.ts`,
  `review.ts`
- **AND** each file exports a default class extending oclif's
  `Command` that implements one of the six verbs

### Requirement: `origin` commands SHALL accept a flexible pathspec

Every non-`review` `origin` subcommand SHALL accept a single optional positional argument `pathspec`. The five affected commands are `list`, `diff`, `accept`, `reject`, and `ignore`. The pathspec has the following semantics:

- **Absent** — the command starts from `process.cwd()` and recurses.
- **File path pointing at a current file** (e.g. `backend/foo.ts`) —
  the command acts on `backend/foo.ts.origin.ts` if it exists.
- **File path pointing at a `.origin` file** (e.g.
  `backend/foo.ts.origin.ts`) — the path is normalised to the current
  file path; the command then acts as in the previous case.
- **Directory path** — the command recurses under the directory and
  acts on every `.origin` it finds.

The CLI MUST NOT expose an `--all` flag. The no-arg form already
expresses "everything under cwd".

Glob patterns (`**/*.ts`) are NOT supported in this iteration; the
shell expands them before they reach the CLI, which is acceptable.

#### Scenario: No-argument form acts on cwd recursively

- **WHEN** the user runs `catalyst origin list` from a directory
  containing two `.origin` files in different subdirectories
- **THEN** the output enumerates both files

#### Scenario: File argument acts on a single file

- **WHEN** the user runs `catalyst origin accept backend/foo.ts` and
  a `backend/foo.ts.origin.ts` file exists
- **THEN** only that file is acted on
- **AND** no other `.origin` files are touched

#### Scenario: `.origin` path is accepted as input

- **WHEN** the user runs `catalyst origin accept
  backend/foo.ts.origin.ts`
- **THEN** the command behaves identically to passing the current
  file path `backend/foo.ts`

#### Scenario: Directory argument recurses

- **WHEN** the user runs `catalyst origin reject backend/iam/`
- **THEN** every `.origin` file under `backend/iam/` (at any depth)
  is rejected
- **AND** files outside that subtree are not touched

#### Scenario: No `--all` flag exists

- **WHEN** the user runs `catalyst origin accept --all`
- **THEN** oclif rejects the invocation with an "unknown flag" error

### Requirement: Action verbs SHALL be atomic and idempotent

The three mutating commands (`accept`, `reject`, `ignore`) SHALL be:

- **Atomic** — each per-file operation completes fully or leaves the
  filesystem in its pre-operation state. `accept` uses `fs.renameSync`
  on POSIX (which is atomic); on Windows the implementation MAY fall
  back to `unlink` + `rename` and SHALL document the non-atomic
  window in code comments.
- **Idempotent on missing `.origin`** — invoking the command on a
  path that has no corresponding `.origin` file SHALL exit 0 and
  emit a "noop" entry. In `--json` output the entry takes the form
  `{"status":"noop","path":"<resolved-path>","reason":"no origin file"}`.
  In text output a single line `[NOOP] <path> — no origin file` is
  logged. This applies per file when a directory pathspec is used:
  empty subdirectories yield an empty result, not an error.

The contract guarantees that AI agents and shell scripts can retry
any of these verbs safely without checking existence first.

#### Scenario: Accept is atomic on POSIX

- **GIVEN** a `backend/foo.ts.origin.ts` exists alongside
  `backend/foo.ts`
- **WHEN** the user runs `catalyst origin accept backend/foo.ts` on
  Linux or macOS
- **THEN** the implementation uses `fs.renameSync(origin, current)`
- **AND** at no point during the operation does the filesystem
  contain only the `.origin` file with the current file missing

#### Scenario: Idempotent accept on already-accepted file

- **GIVEN** `backend/foo.ts.origin.ts` does not exist
- **WHEN** the user runs `catalyst origin accept backend/foo.ts`
- **THEN** the command exits 0
- **AND** in `--json` mode the output contains a `noop` entry naming
  the path
- **AND** the current file `backend/foo.ts` is not modified

#### Scenario: Idempotent reject on already-rejected file

- **GIVEN** `backend/foo.ts.origin.ts` does not exist
- **WHEN** the user runs `catalyst origin reject backend/foo.ts`
- **THEN** the command exits 0 with a noop entry

#### Scenario: Idempotent ignore re-runs without doubling the marker

- **GIVEN** `backend/foo.ts` already begins with `// ignored file`
  and `backend/foo.ts.origin.ts` exists
- **WHEN** the user runs `catalyst origin ignore backend/foo.ts`
- **THEN** the `.origin` file is deleted
- **AND** the current file is left with exactly one `// ignored file`
  marker at the top (no doubling)

### Requirement: Origin domain SHALL live under `src/origin/` (ports-and-adapters)

The CLI SHALL implement origin-file logic as a pure domain under
`src/origin/domain/`:

- `src/origin/domain/origin-file.ts` SHALL export `discoverOrigins`
  (returns `OriginEntry[]` for a pathspec), `toCurrentPath`, and
  `toOriginPath`.
- `src/origin/domain/actions.ts` SHALL export `acceptOrigin`,
  `rejectOrigin`, and `ignoreOrigin` as pure synchronous functions
  taking a resolved path and returning an `ActionResult` of the form
  `{ status: 'applied' | 'noop'; path: string; reason?: string }`.
- `src/origin/domain/diff.ts` SHALL export `unifiedDiff` that takes
  an origin path and returns a plain-text unified diff using the npm
  `diff` package (`createTwoFilesPatch`). The function MUST NOT
  spawn an external subprocess.

The domain module MUST NOT import inquirer, chalk, oclif, or any
prompt library. Its only side-effecting dependency is `node:fs` /
`node:path`.

#### Scenario: Domain has no UI imports

- **WHEN** a reader inspects any file under `src/origin/domain/`
- **THEN** the file contains no `import` of `@inquirer/*`, `chalk`,
  `@oclif/core`, or any other UI library

#### Scenario: Diff helper does not spawn a subprocess

- **WHEN** `unifiedDiff` is invoked
- **THEN** the implementation uses the npm `diff` package directly
- **AND** does NOT invoke any helper from `node:child_process` to
  spawn an external binary

### Requirement: `origin review` SHALL orchestrate the same domain functions

The interactive `.origin` walk-through SHALL be implemented exactly
once, in a shared module under `src/origin/` (the **review session**
module), and SHALL perform its actions by directly importing and
calling the domain functions `acceptOrigin`, `rejectOrigin`, and
`ignoreOrigin` from `src/origin/domain/actions.ts`. Neither
`catalyst origin review` nor `catalyst generate`'s interactive mode
SHALL contain its own implementation of the file-manipulation logic or
the prompt loop; both SHALL delegate to the shared review session
module.

This guarantees the single-source-of-truth contract: a bug fix or
behaviour change in `acceptOrigin` (etc.) — or in the walk-through
itself — propagates identically to the human-facing `origin review`
command and to `generate`'s interactive mode.

The shared walk-through MAY use `@inquirer/select` for prompts and
MAY optionally invoke `code --diff` for the diff view, degrading
silently when `code` is not on PATH. These I/O concerns are exclusive
to the shared review session module and `src/commands/origin/review.ts`
and MUST NOT bleed into the domain.

#### Scenario: Walk-through delegates to the domain action functions

- **WHEN** a reader inspects the shared review session module
- **THEN** it imports `acceptOrigin`, `rejectOrigin`, and
  `ignoreOrigin` from `src/origin/domain/actions.js`
- **AND** neither `src/commands/origin/review.ts` nor
  `src/commands/generate/index.ts` redefines logic for renaming
  `.origin` over current, deleting `.origin`, or prepending the
  ignored marker

#### Scenario: `origin review` and `generate` interactive mode share one implementation

- **WHEN** both `catalyst origin review` and `catalyst generate` (with
  an interactive effective mode) run the walk-through
- **THEN** both invoke the same shared review session module
- **AND** a behaviour change in that module is observed identically
  from both entry points

#### Scenario: Review degrades gracefully without VS Code

- **GIVEN** the `code` binary is not on the user's PATH
- **WHEN** the user selects a file in the walk-through
- **THEN** the command continues to the action prompt without an
  error
- **AND** no uncaught exception is thrown

### Requirement: `review-overwrites.ts` SHALL NOT exist after this change

The CLI SHALL remove the file `src/generator/engine/review-overwrites.ts`
and all `import` statements that referenced it. The file's
responsibilities (action implementations, file picker loop, VS Code
diff invocation) MUST be re-homed under `src/origin/` (domain
functions) and `src/commands/origin/review.ts` (interactive
orchestration).

The `Generate` command MUST NOT import any symbol that previously
lived in `review-overwrites.ts`.

#### Scenario: The file is deleted

- **WHEN** a reader inspects `src/generator/engine/` after this
  change
- **THEN** `review-overwrites.ts` is not present

#### Scenario: No live imports remain

- **WHEN** the change is applied and the test suite runs
- **THEN** there are no `import` statements in `src/` that reference
  `review-overwrites`

### Requirement: `CHANGELOG.md` SHALL flag the breaking surface

The `CHANGELOG.md` "Unreleased" entry for this change SHALL:

- Be flagged as **BREAKING CHANGE**.
- State that the next published release is a SemVer major bump
  (current `2.0.0` → next `3.0.0`).
- Name the two breaking points explicitly: (a) the `--no-review` flag
  is removed from `generate`, and (b) `generate` no longer runs the
  interactive review at the end of the command.
- Provide migration guidance: scripts passing `--no-review` should
  drop the flag (behaviour is unchanged for them); humans who want
  the walk-through invoke `catalyst origin review` after `generate`.

#### Scenario: CHANGELOG documents the two breaking points

- **WHEN** a reader opens `CHANGELOG.md`
- **THEN** the "Unreleased" section contains an entry flagged as
  **BREAKING CHANGE**
- **AND** the entry mentions both `--no-review` removal and the
  end-of-`generate` prompt removal
- **AND** the entry states the SemVer bump (2.0.0 → 3.0.0)

### Requirement: `generate` resolves its end-of-run review mode from flags and TTY

A `catalyst generate` run that produces one or more `.origin` files SHALL resolve an **effective review mode** and act on it before exiting. The resolution order is:

1. If `--review` is passed, the effective mode SHALL be **interactive**,
   regardless of whether stdout is a TTY.
2. If `--no-review` is passed, the effective mode SHALL be **skip**,
   regardless of whether stdout is a TTY.
3. If neither flag is passed, the effective mode SHALL be **interactive**
   when `process.stdout.isTTY` is truthy, and **skip** otherwise.

`--review` and `--no-review` SHALL be declared mutually exclusive at the
oclif flag layer; passing both SHALL produce an exclusivity error before
the run's review step executes.

In **skip** mode the command SHALL log the closing summary line that
names the count of pending `.origin` files and references
`catalyst origin list` and `catalyst origin review`, then exit without
prompting.

In **interactive** mode the command SHALL run the shared review session
walk-through (the same one `catalyst origin review` runs) over the
`.origin` files produced during the run. After the session returns, if
one or more of those `.origin` files remain pending on disk (for example
because the user chose Finish before acting on all of them), the command
SHALL log the closing summary line naming the residual count, then exit;
if none remain, it exits without logging the hint.

When a run produces zero `.origin` files, no review is performed and no
follow-up hint about `origin` commands is logged, regardless of mode or
TTY.

#### Scenario: Auto-detect runs interactive review on a TTY

- **GIVEN** `process.stdout.isTTY` is truthy and neither `--review` nor
  `--no-review` is passed
- **WHEN** a `catalyst generate` run produces one or more `.origin`
  files
- **THEN** the effective mode is interactive
- **AND** the shared review session walk-through is started over the
  produced `.origin` files

#### Scenario: Auto-detect skips review without a TTY

- **GIVEN** `process.stdout.isTTY` is falsy (piped, CI, or agent) and
  neither `--review` nor `--no-review` is passed
- **WHEN** a `catalyst generate` run produces one or more `.origin`
  files
- **THEN** the effective mode is skip
- **AND** no interactive prompt is shown
- **AND** the closing summary line is logged

#### Scenario: `--no-review` forces skip on a TTY

- **GIVEN** `process.stdout.isTTY` is truthy
- **WHEN** the user runs `catalyst generate back module
  --name=iam/account --no-review` and the run produces `.origin` files
- **THEN** the effective mode is skip
- **AND** no interactive prompt is shown
- **AND** the closing summary line is logged

#### Scenario: `--review` forces interactive without a TTY

- **GIVEN** `process.stdout.isTTY` is falsy
- **WHEN** the user runs `catalyst generate back module
  --name=iam/account --review` and the run produces `.origin` files
- **THEN** the effective mode is interactive
- **AND** the shared review session walk-through is started

#### Scenario: `--review` and `--no-review` are mutually exclusive

- **WHEN** the user runs `catalyst generate back module
  --name=iam/account --review --no-review`
- **THEN** oclif rejects the invocation with an exclusivity error
- **AND** the run's review step does not execute

#### Scenario: Closing summary points at the origin commands (skip mode)

- **GIVEN** the effective mode is skip
- **WHEN** `catalyst generate` finishes a run that produced one or more
  `.origin` files
- **THEN** the final log line names the count of pending origins
- **AND** the message references `catalyst origin list` and
  `catalyst origin review` as the follow-up entry points

#### Scenario: Residual origins after an interactive Finish are reported

- **GIVEN** the effective mode is interactive and the run produced two
  `.origin` files
- **WHEN** the user resolves one and chooses Finish with the other still
  pending
- **THEN** the command logs the closing summary line naming the residual
  count (1)
- **AND** the message references `catalyst origin list` and
  `catalyst origin review`

#### Scenario: No closing hint when the interactive session clears every origin

- **GIVEN** the effective mode is interactive and the run produced one or
  more `.origin` files
- **WHEN** the user acts on all of them before the session returns
- **THEN** no closing summary line is logged

#### Scenario: No review and no hint when zero origins are pending

- **WHEN** `catalyst generate` finishes a run that produced zero
  `.origin` files
- **THEN** no interactive review is started regardless of mode or TTY
- **AND** no follow-up hint about `origin` commands is logged

