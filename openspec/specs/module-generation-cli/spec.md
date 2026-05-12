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

#### Scenario: User invokes the canonical verb

- **WHEN** the user runs `catalyst generate back module --name=iam/account`
- **THEN** the CLI resolves the command to the `Generate` class
- **AND** the canonical execution path runs (`loadSchema`,
  `loadLockFiles`, `generateBackModule`, `reviewOverwrites`)
- **AND** no deprecation warning is emitted to stderr

#### Scenario: Invalid scope is rejected

- **WHEN** the user runs `catalyst generate sideways module --name=iam/account`
- **THEN** oclif rejects the invocation before `run()` executes
- **AND** the error names the offending value and lists the allowed
  options (`back`, `front`)

#### Scenario: Missing `--name` is rejected

- **WHEN** the user runs `catalyst generate back module` without the
  `--name` flag
- **THEN** oclif rejects the invocation before `run()` executes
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

