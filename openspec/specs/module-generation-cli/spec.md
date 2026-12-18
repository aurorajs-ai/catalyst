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

### Requirement: In-place code-writer patchers honor the ignored-file marker and log every mutation

Every one of the eighteen `CodeWriter` methods that patches an existing file in place — fifteen via ts-morph, two via direct JSON rewrite, one via a comment-preserving YAML document edit — SHALL honor the extension-aware `ignored file` sentinel, the same first-line marker `catalyst origin ignore` writes and `file-writer.ts` already checks. These patchers currently bypass it because the check lives only in the template-rendering path (`handleExistingFile`), so a file the developer has explicitly opted out of is still mutated on every regeneration, with no way to stop it.

What honoring the sentinel MEANS is decided by the target file, in exactly two shapes. The discriminator is not the write shape but the consequence of a missing entry:

**FULL-REWRITE targets** — a module still WORKS without the entry (a missing route is a dead link, a missing translation key renders as the key), so "this file is fully hand-maintained now" is a coherent opt-out. Eleven patchers: `generateFrontRoutes`, `declareFrontBoundedContext`, `generateFrontNavigation`, `registerFrontNavigation`, `generateFrontIconsProviders`, `registerBcAggregatorInNavMain`, `generateFrontTranslations`, `generateFrontNavigationTranslation`, `declareFrontComponents`, `generateBackTestingForeignReferences`, `appendCreateGuidedAction` (the bounded context's `blueprint/<bc>/actions.yaml`; a missing action means the screen offers no guided creation, the module still works). The last one appends and never rewrites, but it is classified by the consequence of a missing entry, not by its write shape. On the marker they SHALL skip the file entirely, leaving it byte-identical and reporting the skip.

**REQUIRED-APPEND targets** — the module cannot function without the entry, so a silent skip ships a broken module. Seven patchers, with what a missing entry costs:

| Patcher | Target | Missing entry means |
| --- | --- | --- |
| `addSeedPermissions` | `@app/<bc>/<bc>.seed.ts` | every `@Auth`-guarded endpoint of the module is unreachable |
| `declareBackSchemaInBcRelations` | `@app/<bc>/<bc>.relations.ts` | the module's table is outside the bounded context's relations graph |
| `registerBcInDrizzleAggregation` | `@config/drizzle/aurora-drizzle-schema.ts` | the bounded context never joins the ORM schema |
| `registerModuleInFieldSchemaRegistry` | `@config/drizzle/aurora-field-schemas.ts` | `masked-property-query-guard` fails OPEN for the aggregate |
| `declareBackApplicationItemsInModule` | `@api/<bc>/<bc>.module.ts` | the module's resolvers and controllers are never registered — the app boots fine and every endpoint is simply absent |
| `declareBackBoundedContextModuleInApplicationModule` | `app.module.ts` | `<Bc>Module` is never imported by `AppModule` |
| `generateBackAppBoundedContextReferences` | `@app/<bc>/index.ts` | handlers, services and repository never enter the bounded context's arrays — NestJS DI fails at boot |

On the marker these SHALL abort the run with an actionable error naming the file, what it needed to append, and the remedy — never a silent skip.

The hard stop SHALL fire only when the generator ACTUALLY has something to append. A required-append patcher SHALL evaluate its own idempotency FIRST: when its entry is already present and byte-correct, the run SHALL continue silently against the ignored file, with no error and no write. "The file is an append target" is not the trigger; "an append is due" is. Otherwise a consumer who adopted one of the seven with `catalyst origin ignore` — a documented, supported action — could no longer generate ANY module of that bounded context, and the error would claim an append was needed when none was.

The error message SHALL NOT promise a protection the target does not have. Three of the seven are in `AVOID_OVERWRITING_FILES` and the other four are rendered by no template at all, so NONE of them can ever produce an `.origin`: `.origin` is written only by the template path, which never reaches these files. The module lock is a separate matter and DOES cover several of them — a run without `--force` records a lock entry for `<bc>.seed.ts`, `@app/<bc>/index.ts` and `@api/<bc>/<bc>.module.ts`, and 27 of this repository's 53 back lock files carry the seed entry today. What a lock entry buys here is detection, not protection: with no template rendering over the file there is nothing for the integrity check to gate, so what actually keeps hand edits is that nothing rewrites these files wholesale.

Every in-place mutation that actually changes a file SHALL be logged with the patcher's name and the file's path (gated by `--verbose`), and the run's closing summary SHALL report how many files were patched in place (always, regardless of `--verbose`). A run that finds nothing to change SHALL NOT write to disk and SHALL NOT log a mutation for that file. Today these writes are silent (`safeCodeWriterRun` logs only failures), which is how a `--force` sweep resurrected deliberately-deleted routes in two bounded-context route files without anyone noticing until the diff was read.

The generator SHALL NOT attempt to infer that a missing generated artifact was deliberately deleted: reconciliation stays declarative. The schema-first remedy for "this route must not exist" is `excludedOperations` in the aggregate's YAML (already honored by `generateFrontRoutes`); the whole-file remedy is the `ignored file` sentinel, valid on a FULL-REWRITE target. No heuristic third mode is introduced.

#### Scenario: A route file marked as ignored is never patched

- **GIVEN** `frontend/src/app/domains/admin/apps/iam/iam.routes.ts` starts with the `// ignored file` marker
- **WHEN** `catalyst generate front module --name=iam/user --force` runs
- **THEN** the routes file is left byte-identical
- **AND** the run reports the file as ignored
- **AND** no route is inserted, removed, or reordered in it

#### Scenario: An effective in-place patch is logged and counted

- **GIVEN** a bounded-context routes file without the ignored marker and without this module's list route
- **WHEN** the frontend module codegen runs
- **THEN** the run logs the patch naming the patcher and the file path
- **AND** the closing summary counts the file among those patched in place

#### Scenario: A no-op reconciliation writes nothing and logs no mutation

- **GIVEN** a bounded-context routes file already containing exactly the routes this module expects
- **WHEN** the frontend module codegen runs
- **THEN** the file's mtime and content are unchanged
- **AND** no in-place mutation is logged for it

#### Scenario: An ignored required-append target with the entry MISSING aborts the run

- **GIVEN** `backend/src/@app/o-auth/o-auth.seed.ts` starts with the `// ignored file` marker and carries no permission block for `o-auth/access-token`
- **WHEN** `catalyst generate back module --name=o-auth/access-token` runs
- **THEN** the run aborts with an error naming the file, the permission block it needed to append, and the remedy
- **AND** the ignored file is left byte-identical

#### Scenario: An ignored required-append target with the entry ALREADY PRESENT is a silent no-op

- **GIVEN** `backend/src/@app/o-auth/o-auth.seed.ts` starts with the `// ignored file` marker and already carries a byte-correct permission block for `o-auth/access-token`
- **WHEN** `catalyst generate back module --name=o-auth/access-token` runs
- **THEN** the run does NOT abort
- **AND** the ignored file is left byte-identical
- **AND** no mutation is logged for it

#### Scenario: A run aborted by the hard stop leaves a consistent lock and says what landed

- **GIVEN** a generation whose required-append hard stop fires after the `@app` and `@api` files have already been written
- **WHEN** the run aborts
- **THEN** the module lock is persisted for every file already written
- **AND** the run reports how many files it had already emitted before aborting
- **AND** the next `--force` regeneration does NOT report those files as user-modified

#### Scenario: An action catalog marked as ignored is never appended to

- **GIVEN** `blueprint/alpha/actions.yaml` starts with the `# ignored file` marker and has no entry `create-order`
- **WHEN** `catalyst generate front module --name=alpha/order` runs
- **THEN** the catalog is left byte-identical
- **AND** the run reports the file as ignored and does not abort

### Requirement: The generator registers each generated aggregate in the masked-property field-schema registry

Every `catalyst generate back module` run SHALL upsert the generated module's AGGREGATE into the application's masked-property field-schema registry (`backend/src/@config/drizzle/aurora-field-schemas.ts`), importing the aggregate's field schema from the module's public `domain` sub-barrel (`@app/<bc>/<module>/domain`, never the module's root barrel) when it is absent and leaving an already-present entry untouched. It fires from the same call site as the ORM schema aggregation but writes a DIFFERENT shape: `registerBcInDrizzleAggregation` writes one spread per BOUNDED CONTEXT, while this one writes one named property per AGGREGATE, because the runtime guard looks an aggregate up by the exact `aggregateName` its repository assigns. A pivot registers under its own aggregate name too. Without this, a module generated after that registry was written joins the ORM schema automatically and never joins the guard's registry, so `masked-property-query-guard` fails open for it — the registry lookup returns nothing and the query proceeds. Closes residual 4 of `BR-OAUTH-ACCESSTOKEN-002`.

The `domain` sub-barrel is mandated for the same reason it is mandated of the field schemas themselves: this registry is loaded from `app.module.ts` at boot and names EVERY aggregate in the application, so a root-barrel specifier reaches every module's services, handlers and repository from a single `@config` file before any NestJS module is constructed. Importing the bounded surface is the form `HR-BARRELS-004` case 2 sanctions and the isolation `HR-MODGRAPH-001` exists to protect.

The upsert SHALL be idempotent across runs — a second generation of the same module adds no duplicate import and no duplicate entry — and SHALL be additive only: it SHALL NOT prune, reorder, or repair entries it did not write. Reconciling the registry a scaffolded project inherits from the packager (which ships it referencing bounded contexts the scaffold does not contain, exactly as its sibling `aurora-drizzle-schema.ts` does) is NOT closed by this requirement and belongs to the packager.

#### Scenario: A newly generated bounded context joins the registry

- **GIVEN** an application whose `aurora-field-schemas.ts` has no entry for the bounded context `foo`
- **WHEN** `catalyst generate back module --name=foo/bar` runs
- **THEN** the file imports from `foo/bar`'s `domain` sub-barrel and not from its module root barrel
- **AND** `foo`'s aggregate field-schemas are present in the exported registry

#### Scenario: Regenerating the same module changes nothing

- **GIVEN** the registry already contains the generated module's bounded context
- **WHEN** the same module is generated again
- **THEN** the file gains no duplicate import and no duplicate registry entry

#### Scenario: Entries the run did not write are left alone

- **GIVEN** a registry containing entries for bounded contexts unrelated to the module being generated
- **WHEN** the module codegen runs
- **THEN** those entries are unchanged, neither pruned nor reordered

### Requirement: An emitted import of a surface the run excluded is reported, never silent

The generator SHALL report every emitted import of an `@api/graphql` type whose sole declaring artifact was excluded from this run by the aggregate's `excludedFiles`, naming the `<bc>/<module>`, the excluded artifact, the importing file and the imported type. Today the create service/handler templates import `<Bc>Create<Mod>Input` unconditionally while `excludedFiles` can remove both the create DTO/resolver/controller and the module's SDL file — the exact state of `o-auth/credential`, which is why `OAuthCreateCredentialInput` had to be hand-added to a hand-maintained SDL before the emitted code compiled. The generator already decides per path whether the declaring artifact is emitted (`isFilePathAllowed` / `isPathAllowedByExclusions`); it simply never asks that question on the import side.

The generator SHALL NOT abort on this condition and SHALL NOT omit the import. `excludedFiles` over an SDL declares that the consumer maintains that file, so the type MAY legitimately exist in the hand-maintained replacement — which the generator cannot read. Emitting the import and naming the obligation is therefore correct; omitting it would break the compile for a reason further from the cause. The count SHALL appear in the run's closing summary and the per-occurrence detail under `--verbose`, matching the visibility contract of the in-place patchers.

#### Scenario: An excluded declaring artifact is reported at generation time

- **GIVEN** an aggregate whose `excludedFiles` removes both its create DTO/resolver/controller and its `graphql/<bc>-<module>.graphql` SDL file
- **WHEN** the backend module codegen runs
- **THEN** generation completes and the create service still imports `<Bc>Create<Mod>Input` from `@api/graphql`
- **AND** the run reports the module, the excluded SDL artifact, the importing file and the imported type
- **AND** the closing summary counts the occurrence

#### Scenario: No exclusion, no report

- **GIVEN** an aggregate that excludes none of the artifacts declaring the types its emitted files import
- **WHEN** the backend module codegen runs
- **THEN** no such report is emitted

### Requirement: The module lock preserves the entries of tracked files the run did not render

`saveLockFiles` SHALL merge the run's rendered entries into the lock it loaded, preserving verbatim the entry of every tracked path this run did not render, instead of replacing the whole `files` array with what the template renderer happened to write. Only `writeFile` pushes to `result.lockFiles`, so today two paths silently lose their entry: a path removed by `excludedOperations` (the file walker skips it before `writeFile` is ever called) and a bounded-context file only ever patched in place by the `CodeWriter` (`addSeedPermissions` receives no result object and never pushes). Measured on 2026-09-02: a forced regeneration of `o-auth/access-token` and `o-auth/refresh-token` dropped five entries across their two back lock files — the two `create` handler/service paths and `o-auth.seed.ts` in both locks — and the hand restoration did not survive the next run.

A dropped entry is not inert: the existing-file path treats a missing lock entry as "unmodified" and overwrites the file with NO `.origin` and NO warning, which uninstalls the reconciliation protection for that file. An entry whose file no longer exists on disk SHALL be dropped, so a rename or a deletion does not make the lock grow forever. This requirement complements, and does not replace, the in-place-patcher requirement above: that one makes the `CodeWriter`'s writes visible and opt-out-able, this one makes the lock survive a run that legitimately rendered nothing for a tracked path.

#### Scenario: An operation excluded by the schema keeps its lock entry

- **GIVEN** a module lock containing an entry for `application/create/<bc>-create-<module>.service.ts`
- **AND** the aggregate's `excludedOperations` includes `create`
- **WHEN** the backend module codegen runs
- **THEN** the entry is still present in the saved lock, with its integrity unchanged

#### Scenario: A bounded-context file patched only in place keeps its lock entry

- **GIVEN** a module lock containing an entry for `<bc>.seed.ts`, a file only the in-place patchers touch
- **WHEN** the backend module codegen runs
- **THEN** the entry is still present in the saved lock

#### Scenario: A rendered file's entry is refreshed

- **GIVEN** a module lock containing an entry for a file the run renders
- **WHEN** the codegen runs
- **THEN** that entry's integrity is replaced by the hash of the newly rendered content

#### Scenario: An entry whose file is gone is dropped

- **GIVEN** a module lock containing an entry for a path that no longer exists on disk
- **WHEN** the codegen runs
- **THEN** the saved lock no longer contains that entry

### Requirement: Generated module output is a pure function of the module schema

`catalyst generate` SHALL produce output that depends ONLY on the module's `*.module.yaml` schema (and
the schemas of its relation targets), never on the content of previously generated files. Running the
generator over a module that already exists on disk SHALL produce, for every rendered file, the same
content a first generation of the same schema produces.

There SHALL be no cache, no re-derivation of properties from emitted files, and no step whose output
differs between the first and a subsequent run of the same schema. Consequently a regeneration
SHALL NOT introduce any difference that the schema did not ask for: a diff the developer has to
reject by hand on every run is a defect of this requirement, not a reconciliation chore.

This requirement governs the generator's SOURCE. It makes no claim about a build artifact that is
out of date with respect to that source; a `dist/` older than `src/` executes an older contract and
is outside the scope of what this requirement can guarantee.

#### Scenario: Rendering the same module twice is byte-identical

- **WHEN** the generator renders a module's files from a given schema, and then renders the same
  files from the same schema again
- **THEN** every rendered file SHALL be byte-identical between the two renders

#### Scenario: A pre-existing property is not treated differently from a new one

- **WHEN** the same schema is rendered twice, the second render standing in for the regeneration of a
  module whose properties the first render already emitted
- **THEN** every property SHALL be emitted identically by both renders on every surface it reaches, so
  a property emitted once receives no treatment that a first emission would not

### Requirement: A `readOnly` property keeps its mark on every write-side surface, on every run

A property declaring `readOnly: true` SHALL be honored on ALL of the write-side surfaces below,
identically on a first generation and on every regeneration:

- the emitted `*.field-schema.ts` entry SHALL declare `readOnly: true`;
- the GraphQL SDL input types SHALL omit the property;
- the three write DTOs — create, update-by-id and update-many — SHALL omit the property;
- the generated frontend form SHALL emit nothing for the property: no control, no model entry, no
  default, no validator.

These four surfaces SHALL agree with one another within a single run: it SHALL NOT be possible for
the field schema to carry the mark while a write DTO re-admits the column, or vice versa.

This requirement restates, as a regeneration invariant, the cross-surface contract owned by
`readonly-property-semantics`. It adds no new semantics for the flag; it pins that the semantics
survive a second run.

#### Scenario: All four surfaces agree for a readOnly property

- **WHEN** a module schema declares a property with `readOnly: true` and every write-side surface is
  emitted from that single schema
- **THEN** the field-schema entry declares `readOnly: true`
- **AND** the GraphQL SDL input types do not contain the property
- **AND** none of the create, update-by-id and update-many DTOs contains the property
- **AND** the generated form contains no control, model entry, default or validator for the property

#### Scenario: The mark survives a second render

- **WHEN** the four write-side surfaces are rendered twice from the same schema declaring a
  `readOnly: true` property
- **THEN** the second render SHALL carry the mark on all four surfaces, identically to the first

#### Scenario: A property whose readOnly flag is absent is unaffected

- **WHEN** a module schema declares a property without the `readOnly` flag
- **THEN** that property SHALL appear in the GraphQL SDL input types, in the three write DTOs and in
  the generated form, on every run

### Requirement: Internal write services stay typed against the module-local payload types

When a module declares at least one `readOnly` property, every generated internal write service —
create-one, create-many, update-by-id, update-many, update-and-increment-many and upsert — SHALL be
typed against the module-local payload type that widens the public input with the readOnly fields,
NOT against the public `@api/graphql` input type. This SHALL hold on a first generation and on every
regeneration.

Falling back to the public input type removes the backend's own ability to write a readOnly column
through its generated service, which is the write path the `readonly-property-semantics` capability
explicitly keeps open. The fallback is correct ONLY when the module declares no readOnly property at
all.

#### Scenario: A module with readOnly properties types its write services locally

- **WHEN** the six internal write services are generated for a module whose schema declares at least
  one `readOnly: true` property
- **THEN** each of them SHALL reference the module-local payload type for its write argument
- **AND** none of them SHALL reference the public `@api/graphql` input type for that argument

#### Scenario: A module with no readOnly property keeps the public input type

- **WHEN** the six internal write services are generated for a module whose schema declares no
  `readOnly` property
- **THEN** each of them SHALL reference the public `@api/graphql` input type for its write argument

#### Scenario: The payload typing survives a second render

- **WHEN** the six internal write services are rendered twice from the same schema declaring a
  `readOnly: true` property
- **THEN** the second render SHALL reference the module-local payload types, identically to the first

### Requirement: Each emission site keeps its own decided import specifier shape across runs

Cross-module import specifiers are decided PER EMISSION SITE, and a regeneration SHALL NOT migrate a
site from the shape its own capability decided to a different one. The three decided shapes are:

- **Backend field-schema relation imports** SHALL use the target module's public `domain` sub-barrel,
  `@app/<bc>/<module>/domain`, and SHALL NEVER use the target's root module barrel
  `@app/<bc>/<module>`. The root barrel executes the whole target module at runtime and closes a
  barrel-to-barrel edge in the module graph.
- **The per-bounded-context Drizzle relations file** SHALL register each module through that
  module's OWN ROOT barrel, `@app/<bc>/<module>` — the entry is built from the owning schema, not
  from a relation target — because the root barrel is the public surface a sibling
  bounded-context-root file consumes.
- **Frontend cross-module imports** in the generated resolvers and detail components SHALL use the
  target module's barrel — `../../<targetModule>` within the same bounded context, and
  `../../../<targetBc>/<targetModule>` across bounded contexts — never a deep data-access path.

Because these shapes DIFFER by design, a regeneration SHALL NOT normalize them to a single shape in
either direction. In particular, converting the backend field-schema import to the root barrel is a
defect even though the root barrel is the correct shape at the Drizzle relations site, and converting
a frontend barrel import to a deep path is a defect even though the deep `domain` sub-barrel is the
correct shape on the backend.

Every one of the three shapes is a module barrel or a public sub-barrel, never a deep path, as
HR-BARRELS-004 requires.

#### Scenario: Backend field-schema relation import uses the domain sub-barrel

- **WHEN** a module's field schema is emitted and it carries at least one `relation` entry
- **THEN** the emitted import for the relation target SHALL end in `/domain`
- **AND** no emitted import SHALL have the bare form `@app/<bc>/<module>` without that suffix

#### Scenario: Drizzle relations file uses the root module barrel

- **WHEN** the per-bounded-context Drizzle relations file is emitted for a module
- **THEN** the module entry's import path SHALL be `@app/<bc>/<module>`, with no sub-barrel suffix
  and no relative reach-in to the module's `infrastructure/drizzle/` directory

#### Scenario: Frontend cross-module import uses the target module barrel

- **WHEN** a generated frontend resolver references a relation target in the SAME bounded context
- **THEN** the emitted specifier SHALL be `../../<targetModule>`, the target's module barrel
- **AND** it SHALL NOT be a deep path into the target's `data-access/` directory

#### Scenario: Import shapes survive a second render unchanged

- **WHEN** the three sites above are rendered twice from the same schema
- **THEN** each site's specifier SHALL be identical between the two renders, and each SHALL keep its
  own shape — no site SHALL adopt another site's shape

### Requirement: The generator test suite fails if any of the three pinned regressions returns

The generator's own test suite SHALL carry an executable guard for the three invariants above, so
that a future change reintroducing any of them fails before it is merged rather than at the next
regeneration of a real module.

The guard SHALL run under the package's declared test command, `pnpm cli:test` from the repository
root, and SHALL exercise the REAL templates and the REAL schema loader against an in-memory fixture —
not a golden-file snapshot and not a stub of the loader. A test that passes regardless of whether the
invariant holds does not satisfy this requirement.

#### Scenario: Losing the readOnly mark fails the suite

- **WHEN** a change makes any of the four write-side surfaces stop honoring a `readOnly: true`
  property
- **THEN** `pnpm cli:test` SHALL fail, naming the surface that lost the mark

#### Scenario: Rewriting an import specifier fails the suite

- **WHEN** a change alters any of the three emission sites to a specifier shape other than the one
  decided for that site
- **THEN** `pnpm cli:test` SHALL fail, naming the site and the shape it emitted

#### Scenario: Falling back to the public input type fails the suite

- **WHEN** a change makes an internal write service of a module with `readOnly` properties reference
  the public `@api/graphql` input type instead of the module-local payload type
- **THEN** `pnpm cli:test` SHALL fail, naming the service

#### Scenario: A non-deterministic second render fails the suite

- **WHEN** a change makes any rendered surface differ between a first and a second render of the same
  schema
- **THEN** `pnpm cli:test` SHALL fail, naming the surface that differed

### Requirement: `excludedOperations` accepts a layer-qualified entry

Each item of a module's `excludedOperations` SHALL be either a plain operation name (the existing form) or a layer-qualified entry `{ operation: <operation name>, layers: [<layer>, ...] }`. The layer vocabulary SHALL be exactly `api`, `rest`, `graphql`, `app` and `ui`:

- `rest` — the operation's REST controller files and its REST DTO files, and every emission gated by them (their `@api` barrel entries and module registration).
- `graphql` — the operation's resolver files and its query or mutation field in the module SDL, and every emission gated by them (their `@api` barrel entries and module registration).
- `api` — shorthand that resolves to `rest` plus `graphql`. Listing `api` together with `rest` or `graphql` SHALL resolve to the union, without an error.
- `app` — the operation's `@app` handler AND service files, and their `@app` barrel entries.
- `ui` — every frontend emission of the operation: route, list affordance, GraphQL document, detail-config mutation object, resolver options, dialog wiring.

A plain operation name SHALL mean "every layer the operation has". Both forms MAY appear in the same list. The generator SHALL validate the declared list when the schema is loaded, so a malformed entry fails before anything is written. Every reader of the list SHALL resolve it through one pure function into the set of excluded layers per operation, and nothing derived SHALL be stored on the schema, so no two emission sites can interpret the same entry differently. Two entries for the same operation SHALL combine as the union of their layers.

The YAML declares; the generator does not infer. Excluding one layer SHALL NOT exclude any other layer of the same operation, nor any layer of another operation, and the generator SHALL NOT reject a combination of layers because it looks incoherent (for example `[app]` alone, which leaves an emitted resolver importing a missing handler, `[api]` without `ui`, which leaves the frontend calling a missing mutation, or `[graphql]` without `ui`, which leaves the frontend document pointing at a missing SDL field). Those combinations are visible at the consumer's type check and build, and are the developer's declaration to fix.

#### Scenario: A qualified entry excludes only the listed layers

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [api, ui] }`
- **WHEN** the module is generated
- **THEN** the `create` operation is excluded from the `rest`, `graphql` and `ui` layers
- **AND** it is not excluded from the `app` layer

#### Scenario: `api` is the shorthand of `rest` and `graphql`

- **GIVEN** two copies of a module, one declaring `{ operation: create, layers: [api] }` and the other `{ operation: create, layers: [rest, graphql] }`
- **WHEN** both are generated
- **THEN** the two outputs are byte-identical

#### Scenario: `rest` alone excludes only the REST transport

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [rest] }`
- **WHEN** the module is generated
- **THEN** the `create` operation is excluded from the `rest` layer only
- **AND** its resolver and SDL field, its `@app` handler and service and its frontend emission are still generated

#### Scenario: `graphql` alone excludes only the GraphQL transport

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [graphql] }`
- **WHEN** the module is generated
- **THEN** the `create` operation is excluded from the `graphql` layer only
- **AND** its REST controller and REST DTO, its `@app` handler and service and its frontend emission are still generated

#### Scenario: `api` together with `rest` resolves to the union

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [api, rest] }`
- **WHEN** the module is generated
- **THEN** generation completes without an error
- **AND** the operation is excluded from `rest` and `graphql`

#### Scenario: A plain string excludes every layer

- **GIVEN** a module whose `excludedOperations` contains `create`
- **WHEN** the module is generated
- **THEN** the `create` operation is excluded from `rest`, `graphql`, `app` and `ui`

#### Scenario: Plain and qualified entries coexist

- **GIVEN** a module whose `excludedOperations` is `[deleteById, { operation: create, layers: [api, ui] }]`
- **WHEN** the module is generated
- **THEN** `deleteById` is excluded from every layer it has and `create` only from `rest`, `graphql` and `ui`

#### Scenario: An incoherent but valid combination is generated as declared

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [app] }`
- **WHEN** the module is generated
- **THEN** generation completes without a warning or error about the combination
- **AND** the `@api` create controller and resolver are emitted while the `@app` create handler and service are not

### Requirement: An invalid layer-qualified entry fails at schema load

The generator SHALL abort at schema load, before any file is written, when an `excludedOperations` item is malformed or declares a layer the operation does not have. The error SHALL name the `<bc>/<module>`, the offending item and, for a layer error, the layers the operation supports. The following SHALL be errors:

- an object item without `operation` or without `layers`, with a key other than those two, with an empty `layers` list, or with a `layers` value that is not a list of strings;
- a layer name outside `api`, `rest`, `graphql`, `app`, `ui`;
- a layer the operation has no emission for — for example `{ operation: count, layers: [ui] }` (the operation has no frontend emission).

The supported layers of each operation SHALL be derived from the generator's own declaration of which artifacts belong to which operation, not from a second hand-maintained table, so the two cannot drift. An unknown operation name keeps today's behavior for plain strings; for a qualified entry it SHALL be an error, because no layer can be supported.

This validation repairs the declaration where it is born: without it, `{ operation: count, layers: [ui] }` would generate silently as if it were absent.

#### Scenario: A layer the operation does not have is rejected

- **GIVEN** a module whose `excludedOperations` contains `{ operation: count, layers: [ui] }`
- **WHEN** the schema is loaded
- **THEN** loading fails with an error naming the module, the entry and the layers `count` supports
- **AND** no file is written

#### Scenario: An unknown layer name is rejected

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [handler] }`
- **WHEN** the schema is loaded
- **THEN** loading fails with an error naming the module, the entry and the valid layer names `api`, `rest`, `graphql`, `app` and `ui`

#### Scenario: A malformed entry is rejected

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create }` or `{ operation: create, layers: [] }`
- **WHEN** the schema is loaded
- **THEN** loading fails with an error naming the module and the entry

### Requirement: Plain-string `excludedOperations` generate byte-identical output

Introducing the layer-qualified form SHALL NOT change the output of any schema whose `excludedOperations` contains only plain strings, for every operation whose generated artifact set is unchanged by this change. For such a schema every emitted backend and frontend file, every in-place patch (routes, barrels, SDL) and every module lock entry SHALL be byte-identical to the output of the generator before the change. A layer-qualified entry that declares `api` SHALL produce the same output as before `api` was split into `rest` and `graphql`. The guarantee SHALL be pinned by a test that generates a module through the backend and frontend emission paths and compares the result against the output of the same module expressed with the fully qualified equivalent `{ operation: <operation>, layers: [api, app, ui] }` and against a stored expectation of the pre-change output.

The operations `create`, `updateById`, `deleteById`, `find`, `findById`, `get` and `paginate` are the deliberate exception: a plain string naming one of them SHALL now remove every artifact the generator declares for that operation, including its `@app` handler and service and, for `create`, its REST DTO. This is a breaking change of the generator, taken on purpose so that a plain string means "every layer the operation has" for every operation that has layers. A schema that needs the `@app` artifact of such an operation SHALL declare the layer-qualified form that keeps `app`.

#### Scenario: A plain `create` exclusion generates what it generated before

- **GIVEN** a module whose `excludedOperations` contains the plain string `create`
- **WHEN** the backend and frontend module codegen run
- **THEN** every emitted file is byte-identical to the pre-change output of the same schema, except that the `create` REST DTO is no longer emitted

#### Scenario: A plain exclusion of an operation with an unchanged artifact set generates what it generated before

- **GIVEN** a module whose `excludedOperations` contains a plain string naming an operation outside the exception list (for example `count`)
- **WHEN** the backend and frontend module codegen run
- **THEN** every emitted file is byte-identical to the pre-change output of the same schema

#### Scenario: A qualified `api` entry generates what it generated before the split, except the `create` REST DTO

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [api, ui] }`
- **WHEN** the backend and frontend module codegen run
- **THEN** the controller, resolver, SDL field and `@api` barrel entries of `create` are not emitted
- **AND** its REST DTO is not emitted either, because `api` includes `rest` and the `create` entry now maps its DTO to `rest`
- **AND** every other emitted file is byte-identical to the output of the generator before `api` was split

For every operation whose artifact set did not change, a qualified `api` entry SHALL generate output byte-identical to the output before `api` was split.

#### Scenario: A plain string equals its fully qualified form

- **GIVEN** two copies of a module, one declaring `create` and the other `{ operation: create, layers: [rest, graphql, app, ui] }`
- **WHEN** both are generated
- **THEN** the two outputs are byte-identical

#### Scenario: A plain `deleteById` now removes its backend artifacts

- **GIVEN** a module whose `excludedOperations` contains the plain string `deleteById`
- **WHEN** the backend module codegen runs
- **THEN** the `deleteById` controller, resolver, SDL field, `@app` handler and service are not emitted

#### Scenario: A plain `create` now removes its REST DTO

- **GIVEN** a module whose `excludedOperations` contains the plain string `create`
- **WHEN** the backend module codegen runs
- **THEN** the `create` REST DTO is not emitted, in addition to its controller, resolver, handler and service

#### Scenario: A schema keeps the `@app` artifact by qualifying the entry

- **GIVEN** a module whose `excludedOperations` contains `{ operation: paginate, layers: [rest, graphql, ui] }`
- **WHEN** the backend module codegen runs
- **THEN** the `paginate` `@app` handler and service are still emitted

### Requirement: The official grammar accepts the qualified entry in the latest version

The layer-qualified entry SHALL be part of `aurora-2.0.json` in the `aurora-json-schema` repository. A new grammar version is earned only by a backward-incompatible change, and the qualified entry is backward-compatible: every plain string stays valid, and `api` stays a valid layer. In `aurora-2.0.json` each item of `excludedOperationDefinition` SHALL be one of: a member of the operation enum, or an object with exactly the required keys `operation` (a member of the operation enum) and `layers` (a non-empty list of unique members of `api`, `rest`, `graphql`, `app`, `ui`), with no additional properties. The grammar SHALL ship with a positive fixture that uses both item forms and the `rest` and `graphql` layers, and negative fixtures for an unknown layer, an empty `layers` list, a missing key and an additional key. The grammar cannot express which layers each operation supports; that check stays in the generator's load-time validation.

#### Scenario: The positive fixture validates

- **GIVEN** `aurora-2.0.json` and a fixture whose `excludedOperations` mixes `deleteById`, `{ operation: create, layers: [api, ui] }` and `{ operation: paginate, layers: [rest, graphql, ui] }`
- **WHEN** the fixture is validated against the schema
- **THEN** validation passes

#### Scenario: An unknown layer fails validation

- **GIVEN** a fixture whose `excludedOperations` contains `{ operation: create, layers: [handler] }`
- **WHEN** the fixture is validated against `aurora-2.0.json`
- **THEN** validation fails

#### Scenario: A plain-string list stays valid

- **GIVEN** a fixture whose `excludedOperations` contains only plain operation names
- **WHEN** the fixture is validated against `aurora-2.0.json`
- **THEN** validation passes

### Requirement: An `additionalApis` entry accepts `excludedLayers`

Each item of a module's `additionalApis` SHALL accept an optional key `excludedLayers`: a non-empty list of layers drawn from the SAME vocabulary as the layer-qualified `excludedOperations` entry — `api`, `rest`, `graphql`, `app` and `ui` — with the same `api` shorthand for `rest` plus `graphql`. For an additional API the layers mean:

- `rest` — the entry's REST controller, and its `@api` barrel entry and module registration.
- `graphql` — the entry's resolver, its `@api` barrel entry and module registration, and its query or mutation field in the module SDL.
- `api` — shorthand that resolves to `rest` plus `graphql`. Listing `api` together with `rest` or `graphql` SHALL resolve to the union, without an error.
- `app` — the entry's `@app` handler and its `@app` barrel entries.
- `ui` — the entry's frontend GraphQL document.

Every additional API has all four resolved layers, so no layer is ever rejected as "a layer the entry does not have". An entry without `excludedLayers` SHALL be emitted in every layer, exactly as before this change. The generator SHALL resolve `excludedLayers` through the same vocabulary and expansion the `excludedOperations` grammar uses — one definition of the layer names and of `api`, read by both — so the two keys cannot drift apart. Nothing derived SHALL be stored on the schema.

The YAML declares; the generator does not infer. Excluding one layer SHALL NOT exclude any other layer of the same entry, nor any layer of another entry or operation, and the generator SHALL NOT reject a combination because it looks incoherent (for example `[app]` alone, which leaves the controller and resolver importing a missing handler, or `[graphql]` without `ui`, which leaves the frontend document pointing at a missing SDL field). Those combinations surface at the consumer's type check and build. `excludedFiles` SHALL keep applying to additional-API files unchanged, on top of `excludedLayers`.

#### Scenario: A REST-only entry keeps its controller and handler

- **GIVEN** a module whose `additionalApis` contains `{ path: iam/user/forgot-password, resolverType: mutation, httpMethod: post, excludedLayers: [graphql, ui] }`
- **WHEN** the module is generated
- **THEN** the entry is excluded from the `graphql` and `ui` layers
- **AND** it is still emitted in the `rest` and `app` layers

#### Scenario: `api` is the shorthand of `rest` and `graphql`

- **GIVEN** two copies of a module, one declaring an additional API with `excludedLayers: [api]` and the other the same entry with `excludedLayers: [rest, graphql]`
- **WHEN** both are generated
- **THEN** the two outputs are byte-identical

#### Scenario: `api` together with `rest` resolves to the union

- **GIVEN** an additional API declaring `excludedLayers: [api, rest]`
- **WHEN** the module is generated
- **THEN** generation completes without an error
- **AND** the entry is excluded from `rest` and `graphql`

#### Scenario: An incoherent but valid combination is generated as declared

- **GIVEN** an additional API declaring `excludedLayers: [app]`
- **WHEN** the module is generated
- **THEN** generation completes without a warning or error about the combination
- **AND** the controller and resolver are emitted while the `@app` handler is not

#### Scenario: `excludedFiles` still applies alongside

- **GIVEN** an additional API with no `excludedLayers` whose resolver file is listed in the module's `excludedFiles`
- **WHEN** the module is generated
- **THEN** the resolver file is not written, exactly as before this change

### Requirement: An invalid `excludedLayers` fails at schema load

The generator SHALL abort at schema load, before any file is written, when an `additionalApis` item declares an `excludedLayers` value that is not a non-empty list of strings, or that lists a layer name outside `api`, `rest`, `graphql`, `app`, `ui`. The error SHALL name the `<bc>/<module>`, the offending additional API (by its `path`) and, for an unknown layer, the valid layer names, in the same style as the `excludedOperations` entry errors.

#### Scenario: An unknown layer name is rejected

- **GIVEN** a module whose additional API `iam/user/forgot-password` declares `excludedLayers: [handler]`
- **WHEN** the schema is loaded
- **THEN** loading fails with an error naming the module, the additional API `iam/user/forgot-password`, the unknown layer `handler` and the valid layer names `api`, `rest`, `graphql`, `app` and `ui`
- **AND** no file is written

#### Scenario: An empty list is rejected

- **GIVEN** a module whose additional API declares `excludedLayers: []`
- **WHEN** the schema is loaded
- **THEN** loading fails with an error naming the module and the additional API

#### Scenario: A non-list value is rejected

- **GIVEN** a module whose additional API declares `excludedLayers: graphql`
- **WHEN** the schema is loaded
- **THEN** loading fails with an error naming the module and the additional API

### Requirement: The official grammar accepts `excludedLayers` in the latest version

`excludedLayers` SHALL be part of `aurora-2.0.json` in the `aurora-json-schema` repository; it is backward-compatible (an optional key), so it goes into the latest version and no new version is opened. The list of layers SHALL be declared once, as a reusable definition, and referenced both by `excludedOperations[].layers` and by `additionalApisDefinition.excludedLayers`, so the two grammars cannot drift: a non-empty list of unique members of `api`, `rest`, `graphql`, `app`, `ui`. Existing YAMLs, including every `excludedOperations` qualified entry, SHALL stay valid. The grammar SHALL ship with a positive fixture that declares `excludedLayers` on an additional API and negative fixtures for an unknown layer, an empty list and a duplicated layer. The schema SHALL keep passing SchemaStore's strict mode.

#### Scenario: The positive fixture validates

- **GIVEN** `aurora-2.0.json` and a fixture whose additional API declares `excludedLayers: [graphql, ui]`
- **WHEN** the fixture is validated against the schema
- **THEN** validation passes

#### Scenario: An unknown layer fails validation

- **GIVEN** a fixture whose additional API declares `excludedLayers: [handler]`
- **WHEN** the fixture is validated against `aurora-2.0.json`
- **THEN** validation fails

#### Scenario: An empty list fails validation

- **GIVEN** a fixture whose additional API declares `excludedLayers: []`
- **WHEN** the fixture is validated against `aurora-2.0.json`
- **THEN** validation fails

#### Scenario: Existing qualified exclusions stay valid

- **GIVEN** the existing positive fixture whose `excludedOperations` mixes plain names and `{ operation, layers }` entries
- **WHEN** it is validated against the updated `aurora-2.0.json`
- **THEN** validation passes

### Requirement: A module definition is read only from `<module>.module.yaml`

Every CLI command that reads or writes a module definition MUST name the file
`blueprint/<bc>/<module>.module.yaml`, and MUST NOT read a file named `<module>.aurora.yaml`. This
applies to `catalyst generate`, the discovery of cross-bounded-context relations, the naming of a
module's e2e spec, and `catalyst sheets push`, `pull` and `diff`. When `catalyst generate` cannot find
`<module>.module.yaml`, it MUST fail before writing any file, naming the expected path. The root
project configuration `aurora.yaml` and the package lockfile `aurora.lock.yaml` are not module
definitions and keep their names.

#### Scenario: Generation reads the new file name

- **WHEN** `blueprint/iam/account.module.yaml` exists and `catalyst generate back module --name=iam/account` runs
- **THEN** the module is generated from that file

#### Scenario: An old-named file fails visibly

- **WHEN** only `blueprint/iam/account.aurora.yaml` exists and
  `catalyst generate back module --name=iam/account` runs
- **THEN** the command fails before writing any file, and the error names
  `blueprint/iam/account.module.yaml` as missing

#### Scenario: Relation discovery ignores old-named files

- **WHEN** a bounded context folder holds `a.module.yaml` and `b.aurora.yaml`
- **THEN** cross-bounded-context relation discovery loads `a` and does not load `b`

#### Scenario: Sheets pull writes the new file name

- **WHEN** `catalyst sheets pull --bc iam` writes the module `account`
- **THEN** it writes `blueprint/iam/account.module.yaml`

#### Scenario: Sheets push and diff read the new file name

- **WHEN** `catalyst sheets push --bc iam` or `catalyst sheets diff --bc iam` runs over a folder that
  holds `account.module.yaml`
- **THEN** the module `account` is included, and a file named `*.aurora.yaml` in that folder is not

### Requirement: Generating a frontend module seeds its creation action in the bounded context catalog

`catalyst generate front module --name=<bc>/<module>` SHALL append one guided action of kind `create`
for the module to the bounded context's catalog `blueprint/<bc>/actions.yaml` when ALL of these hold: the
catalog has no entry with the id `create-<module>` and no entry of kind `create` for the route
`/<bc>/<module>`; the module does not exclude the `create` operation from its `ui` layer
(`excludedOperations`); and the bounded context has a manual, that is, at least one language directory
`blueprint/<bc>/manual/<lang>/`. When the catalog does not exist and the conditions hold, the generator
SHALL create it. The appended entry SHALL be:

- `id`: `create-<module>`;
- `route`: `/<bc>/<module>`, the same url the generator writes into the navigation tree;
- `kind`: `create`;
- `tourId`: `general.form`, omitted when the module declares `front.detailMode: dialog` (the creation
  form opens in a dialog over the list, so the URL does not change);
- `label`: one provisional text per language directory of the manual — `Crear <module>` for `es`,
  `Create <module>` for `en` and for any other language — for a person to polish later.

The generator SHALL NOT modify, reorder or remove an existing entry, and SHALL keep the comments and
formatting of the existing file. It SHALL NOT generate actions of any other kind, SHALL NOT generate an
action from `catalyst generate back module`, and SHALL NOT remove the entry of a deleted module (the
manual compile then fails on its unknown route). The catalog SHALL NOT be tracked by the module lock
and SHALL never produce an `.origin` file. A run that appends nothing SHALL NOT write the file.

#### Scenario: A new module gets its creation action

- **GIVEN** the bounded context `alpha` has `blueprint/alpha/manual/es/` and `blueprint/alpha/manual/en/`,
  and `blueprint/alpha/actions.yaml` has no entry for `/alpha/order`
- **WHEN** `catalyst generate front module --name=alpha/order` runs for a module in `view` mode
- **THEN** the catalog gains `create-order` with route `/alpha/order`, kind `create`, tour
  `general.form` and the labels `Crear order` (`es`) and `Create order` (`en`)

#### Scenario: A polished entry survives the regeneration

- **GIVEN** `blueprint/alpha/actions.yaml` declares `create-order` with the label `Crear un pedido`, and a
  comment line above it
- **WHEN** `catalyst generate front module --name=alpha/order --force` runs
- **THEN** the catalog is byte-identical

#### Scenario: An entry renamed by hand is not duplicated

- **GIVEN** `blueprint/alpha/actions.yaml` declares the `create` action `create-campaign` for the route
  `/alpha/order`
- **WHEN** `catalyst generate front module --name=alpha/order` runs
- **THEN** no entry `create-order` is appended and the file is not written

#### Scenario: A dialog-mode module gets no tour

- **WHEN** the generator appends the creation action of a module with `front.detailMode: dialog`
- **THEN** the appended entry has no `tourId`

#### Scenario: A module that excludes creation from the UI gets no action

- **WHEN** the module lists `create` in `excludedOperations` for every layer, or for the `ui` layer
- **THEN** the catalog is not created or written

#### Scenario: A module that excludes creation only from another layer still gets its action

- **WHEN** the module excludes `create` only from the `rest` layer
- **THEN** the creation action is appended

#### Scenario: A bounded context without a manual gets no catalog

- **WHEN** the bounded context has no `blueprint/<bc>/manual/<lang>/` directory
- **THEN** no `blueprint/<bc>/actions.yaml` is created

#### Scenario: A missing catalog is created

- **GIVEN** the bounded context has a manual and no `blueprint/<bc>/actions.yaml`
- **WHEN** the frontend module is generated
- **THEN** `blueprint/<bc>/actions.yaml` exists holding only the module's creation action, and the manual
  compile accepts it

### Requirement: The module schema accepts the assistant flag on the module and on a property

A module YAML SHALL accept an optional module-level `hasAssistant` that, when present, SHALL be a
literal boolean; absent SHALL mean `false`, and no existing module YAML SHALL need to declare it. A
property SHALL accept an optional `hasAssistant` that, when present, SHALL be a literal boolean, with
the same validation as `readOnly` and `createOnly`; `false` excludes the property from the fields the
assistant may fill. Loading a module YAML whose module-level or property-level `hasAssistant` is not a
literal boolean SHALL fail before any file is written, naming the module and, for a property, the
property. The flag SHALL be preserved by a Google Sheets pull, which keeps YAML keys the sheet does not
carry. A property of type `password` or `encrypted` SHALL never be fillable, whatever it declares.

#### Scenario: A module without the flag loads unchanged

- **WHEN** a module YAML that does not declare `hasAssistant` is loaded
- **THEN** it loads and its module-level `hasAssistant` is never `true`, so no field of the module is
  fillable (the flag stays absent, like `hasCustomFields`)

#### Scenario: A non-boolean flag fails the load

- **WHEN** a property declares `hasAssistant: "no"`
- **THEN** loading the module fails naming the module and the property, and no file is written

#### Scenario: The flag survives a sheets pull

- **GIVEN** a module YAML with `hasAssistant: true` and a property with `hasAssistant: false`
- **WHEN** `catalyst sheets pull` rewrites that module from its sheet
- **THEN** both declarations are still in the module YAML

### Requirement: The declaration folder is `blueprint/`, resolved from one constant

Every CLI command that reads or writes the project's declaration folder — module definitions, their
locks, guided actions, package manifests and sidecars — MUST resolve it from one constant valued
`blueprint`, relative to the project root. The CLI MUST NOT look for the folder under any other name.
When `blueprint/` does not exist, `catalyst generate` MUST fail before reading or writing any file,
with an error that names `blueprint/` and no other folder.

#### Scenario: Generation reads the blueprint folder

- **WHEN** `blueprint/iam/account.module.yaml` exists and `catalyst generate back module --name=iam/account` runs
- **THEN** the module is generated from that file and its lock is written to
  `blueprint/iam/.locks/back/account.lock.json`

#### Scenario: A missing blueprint folder fails plainly

- **WHEN** `catalyst generate back module --name=iam/account` runs in a directory with no `blueprint/`
  folder
- **THEN** the command exits non-zero before writing any file, and its error states that the
  `blueprint/` folder was not found

#### Scenario: The error never names another folder

- **WHEN** `catalyst generate` runs in a directory that has no `blueprint/` but has a folder holding
  `iam/account.module.yaml` under any other name
- **THEN** the command fails with the same error, and the error names no folder other than `blueprint/`

#### Scenario: Generated files name the blueprint source

- **WHEN** `catalyst generate back module --name=iam/account` writes a file that carries a `@source`
  header
- **THEN** that header reads `@source blueprint/iam/...`

### Requirement: The module schema declares auditing in an `auditing` block

A module definition and a pivot definition SHALL accept an optional `auditing` block with `isActive` (boolean, required inside the block), `excludedFields` and `maskedFields` (lists of property names, default empty). An absent block SHALL mean the module is not audited. `isActive: false` SHALL generate the same output as an absent block.

#### Scenario: A module declares auditing with field lists

- **GIVEN** a module YAML with `auditing: { isActive: true, excludedFields: [diagnosis], maskedFields: [cardNumber] }`
- **WHEN** `catalyst generate back module` runs for it
- **THEN** generation succeeds and the module is generated as audited with those lists

#### Scenario: A pivot declares auditing

- **GIVEN** a many-to-many property whose `pivot` declares `auditing: { isActive: true }`
- **WHEN** the owning module is generated
- **THEN** the pivot module is generated as audited

#### Scenario: No block means no auditing

- **GIVEN** a module YAML without an `auditing` key
- **WHEN** it is generated
- **THEN** the output is byte-identical to the same module declaring `auditing: { isActive: false }`

### Requirement: The legacy `hasAuditing` key is rejected

Loading a module or pivot definition that declares `hasAuditing` SHALL fail before any file is written, with a message naming the file, the module and the replacement shape `auditing: { isActive: <boolean> }`.

#### Scenario: A legacy module is generated

- **GIVEN** a module YAML declaring `hasAuditing: true`
- **WHEN** `catalyst generate` loads it
- **THEN** the command fails naming the YAML path, the module and `auditing: { isActive: true }`
- **AND** no file is written

#### Scenario: A legacy pivot is generated

- **GIVEN** a pivot definition declaring `hasAuditing: false`
- **WHEN** the owning module is loaded
- **THEN** the load fails naming the pivot and the replacement shape

### Requirement: The auditing field lists name existing column properties

Every entry of `excludedFields` and `maskedFields` SHALL name a property of the same definition's `aggregateProperties` that maps to a column (not a `relationship` navigation property). A property SHALL NOT appear in both lists. A violation SHALL fail the load naming the module, the list and the offending entry.

#### Scenario: An unknown field is listed

- **GIVEN** `auditing: { isActive: true, maskedFields: [cardNumbr] }` and no property `cardNumbr`
- **WHEN** the module is loaded
- **THEN** the load fails naming `maskedFields` and `cardNumbr`

#### Scenario: A navigation property is listed

- **GIVEN** `excludedFields: [permissions]` where `permissions` is a `relationship` property
- **WHEN** the module is loaded
- **THEN** the load fails stating that `permissions` has no column

#### Scenario: A field is both excluded and masked

- **GIVEN** `excludedFields: [notes]` and `maskedFields: [notes]`
- **WHEN** the module is loaded
- **THEN** the load fails naming `notes` and both lists

#### Scenario: The block is malformed

- **GIVEN** `auditing: { isActive: 'yes' }` or a non-list `maskedFields`
- **WHEN** the module is loaded
- **THEN** the load fails naming the offending key and its expected type

### Requirement: The official grammar describes the `auditing` block in a new major version

The JSON schema published for module YAMLs SHALL gain a new major version that declares the `auditing` block on modules and pivots and no longer declares `hasAuditing`, while previous versions stay published unchanged.

#### Scenario: A migrated YAML validates against the new version

- **GIVEN** a module YAML declaring the `auditing` block and no `hasAuditing`
- **WHEN** it is validated against the new major version
- **THEN** validation passes

#### Scenario: A legacy YAML fails the new version

- **GIVEN** a module YAML declaring `hasAuditing: true`
- **WHEN** it is validated against the new major version
- **THEN** validation reports `hasAuditing` as not allowed

### Requirement: Sheets sync carries the auditing block

`catalyst sheets push` and `pull` SHALL map the module and pivot `auditing.isActive` flag to the sheet's auditing column, and a `pull` SHALL keep the `excludedFields` and `maskedFields` already present in the YAML, since the sheet has no column for them.

#### Scenario: Pull keeps the field lists

- **GIVEN** a YAML with `auditing: { isActive: true, maskedFields: [cardNumber] }`
- **WHEN** `catalyst sheets pull` rewrites it from a sheet whose auditing cell is checked
- **THEN** the YAML still declares `isActive: true` and `maskedFields: [cardNumber]`
