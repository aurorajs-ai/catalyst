## MODIFIED Requirements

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

## ADDED Requirements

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
