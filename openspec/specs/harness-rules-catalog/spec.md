# harness-rules-catalog Specification

## Purpose
TBD - created by archiving change add-harness-rules-catalog. Update Purpose after archive.

## Requirements

### Requirement: Catalog file location

The system SHALL store Harness Rules at `cliter/harness-rules/<topic>.md` (core scope) or `cliter/<bc>/harness-rules/<topic>.md` (bc-bound or multi-bc scope), and SHALL discover them by globbing both locations during indexing.

#### Scenario: Core harness rule discovered

- **WHEN** a file `cliter/harness-rules/modules.md` exists with valid frontmatter and at least one `## HR-MODULES-001 — …` heading
- **THEN** `pnpm hr:generate` includes its rules in `cliter/harness-rules-index.json`

#### Scenario: Bc-bound harness rule discovered when BC is installed

- **WHEN** the directory `cliter/tools/` exists and contains a file `cliter/tools/harness-rules/migrations.md` with valid frontmatter
- **THEN** `pnpm hr:generate` includes its rules in the index

#### Scenario: Bc-bound harness rule absent when BC is not installed

- **WHEN** the directory `cliter/tools/` does not exist (the `tools` BC is not installed in this project)
- **THEN** `pnpm hr:generate` does not include any HR-TOOLS-* rules and exits successfully (no error)

### Requirement: Rule identifier format

The system SHALL require rule identifiers to match `HR-<TOPIC>-<NNN>` (core scope, all uppercase) or `HR-<BC>-<TOPIC>-<NNN>` (bc-bound or multi-bc scope), where `<NNN>` is a zero-padded three-digit sequential number unique within its topic prefix.

#### Scenario: Valid core ID accepted

- **WHEN** a rule heading is `## HR-MODULES-001 — Shadow Module Antipattern`
- **THEN** the parser extracts `id: "HR-MODULES-001"` and `title: "Shadow Module Antipattern"`

#### Scenario: Valid bc-bound ID accepted

- **WHEN** a rule heading is `## HR-TOOLS-MIGRATIONS-001 — Migraciones en tools`
- **THEN** the parser extracts the ID without conflating the BC and topic segments

#### Scenario: Duplicate identifier across the catalog fails

- **WHEN** two files declare the same `HR-XXX-NNN` heading
- **THEN** `pnpm hr:generate` exits with status 1 and reports both file paths

### Requirement: Frontmatter schema validation

The system MUST validate every harness-rules file against `docs/harness-rules/_schema.json`, which differs from the BR schema by allowing `bounded_contexts.minItems: 0`, making `aggregates` optional, and adding a required `scope` field with enum `project | bc-bound | multi-bc`.

#### Scenario: Core rule with empty bounded_contexts validates

- **WHEN** a file declares `scope: project` and `bounded_contexts: []` in its frontmatter
- **THEN** `pnpm hr:validate` accepts it as valid

#### Scenario: Missing scope field fails validation

- **WHEN** a file's frontmatter omits the `scope` field
- **THEN** `pnpm hr:validate` exits with status 1 and reports the missing field

#### Scenario: Invalid scope value fails validation

- **WHEN** a file declares `scope: global` (not in the enum)
- **THEN** `pnpm hr:validate` exits with status 1 and reports the invalid value

### Requirement: Rule body structure

The system SHALL require every rule to contain a metadata table with `Estado` and `Severidad` rows immediately after its `##` heading, and SHALL treat `### Enunciado`, `### Casos exhaustivos`, `### Anchor patterns`, `### Implementa`, `### Tests`, and `### Reglas relacionadas` as recognized sections (with `Implementa` and `Tests` optional, unlike BR).

#### Scenario: Rule with minimal body parses

- **WHEN** a rule has heading, metadata table (Estado=active, Severidad=blocking), and `### Enunciado` section only (no Implementa, no Tests)
- **THEN** `pnpm hr:generate` includes the rule with `state: active` and `severity: blocking`

#### Scenario: Rule without metadata table fails validation

- **WHEN** a rule heading is followed directly by prose without the `| Campo | Valor |` table
- **THEN** `pnpm hr:validate` exits with status 1 and reports the missing Estado/Severidad

### Requirement: Generate command produces index and human-readable report

The system SHALL provide `pnpm hr:generate` which MUST produce `cliter/harness-rules-index.json` (machine-readable) and `docs/harness-rules/INDEX.md` (human-readable) in a single invocation, exiting with status 1 on duplicate IDs or invalid frontmatter.

#### Scenario: Clean generation

- **WHEN** the HR catalog contains 6 valid seed rules and no duplicates
- **THEN** `pnpm hr:generate` writes both output files, exits with status 0, and prints a summary line with rule counts

#### Scenario: Generation fails on duplicate ID

- **WHEN** two files contain rules with identifier `HR-MODULES-001`
- **THEN** `pnpm hr:generate` exits with status 1 without writing the index, reporting both files

### Requirement: Validate command exit codes

The system SHALL provide `pnpm hr:validate` exiting with status 0 when the catalog is clean, status 1 on structural errors (invalid frontmatter, missing required fields, unknown enum values), and status 2 when only warnings exist (e.g., paths in `Implementa` that no longer resolve).

#### Scenario: Clean catalog exits 0

- **WHEN** all rule files pass schema validation, every rule has Estado and Severidad, and no Implementa paths are missing
- **THEN** `pnpm hr:validate` exits with status 0

#### Scenario: Structural error exits 1

- **WHEN** any rule file violates the HR schema or omits required body fields
- **THEN** `pnpm hr:validate` exits with status 1

#### Scenario: Warnings-only exits 2

- **WHEN** the catalog is structurally valid but at least one rule cites an `Implementa` path that no longer exists on disk
- **THEN** `pnpm hr:validate` exits with status 2 and lists the missing paths

### Requirement: Path-based check command

The system MUST provide `pnpm hr:check` accepting the same argument shapes as `pnpm br:check` (positional `<topic-prefix>`, positional `HR-<...>`, `--branch <name>`, `--pr <number>`, or no arguments for the working tree), and SHALL return harness rules whose `paths:` globs match the resolved file set.

#### Scenario: Check working tree

- **WHEN** the user runs `pnpm hr:check` with modified files including `backend/src/@app/oauth/oauth.module.ts`
- **THEN** the command prints `HR-MODULES-001` and any other rule whose `paths:` covers that file

#### Scenario: Check by rule ID

- **WHEN** the user runs `pnpm hr:check HR-BRIDGES-001`
- **THEN** the command prints the rule's metadata (state, severity, BCs, paths, file location)

#### Scenario: Check with no matching files

- **WHEN** the user runs `pnpm hr:check` with no modified files
- **THEN** the command exits with status 0 and prints "Sin archivos modificados."

### Requirement: Pre-commit integration

The pre-commit hook MUST regenerate and validate the HR catalog when files matching `cliter/harness-rules/**/*.md` or `cliter/*/harness-rules/**/*.md` are staged, aborting the commit if generation or validation fails with status 1.

#### Scenario: HR catalog change triggers regen

- **WHEN** the user stages a modification to `cliter/harness-rules/modules.md` and runs `git commit`
- **THEN** the hook runs `pnpm hr:generate && pnpm hr:validate` and adds the regenerated `cliter/harness-rules-index.json` and `docs/harness-rules/INDEX.md` to the same commit

#### Scenario: HR validation failure aborts commit

- **WHEN** the staged HR change introduces a structural error (e.g., missing Estado row)
- **THEN** `pnpm hr:validate` exits 1, the hook prints the error, and the commit is aborted

#### Scenario: BR-only change does not trigger HR regen

- **WHEN** the user stages a change only in `cliter/<bc>/business-rules/<agg>.md` (no HR files)
- **THEN** the hook regenerates the BR catalog but does not run `hr:generate` or `hr:validate`

### Requirement: Shared catalog runtime

Both the Business Rules CLIs and the Harness Rules CLIs MUST import their parser, frontmatter loader, generic types, and repo-root helper from `scripts/_catalog-runtime/` rather than defining them locally.

#### Scenario: BR scripts consume shared runtime

- **WHEN** a developer inspects `scripts/business-rules/parse-catalog.ts` after this change
- **THEN** the file imports `parse`, `normalizeFrontmatter`, and `findRepoRoot` from `../_catalog-runtime/*` and contains no duplicated parser logic

#### Scenario: HR scripts consume shared runtime

- **WHEN** a developer inspects `scripts/harness-rules/generate-index.ts`
- **THEN** the file imports the same primitives from `../_catalog-runtime/*`

### Requirement: BR refactor preserves observable behavior

The refactor of `scripts/business-rules/` to consume `scripts/_catalog-runtime/` SHALL NOT change the byte content of `cliter/business-rules-index.json` produced by `pnpm br:generate`.

#### Scenario: BR index byte-equal after refactor

- **WHEN** the snapshot test captures `cliter/business-rules-index.json` before the refactor, applies the refactor, and runs `pnpm br:generate` again
- **THEN** the two index files are byte-equal (identical SHA-256)

### Requirement: Multi-BC scope semantics

A harness rule with `scope: multi-bc` and multiple entries in `bounded_contexts` MUST only appear in the generated index when ALL declared bounded contexts are installed (their `cliter/<bc>/` directories exist).

#### Scenario: All declared BCs installed

- **WHEN** a rule declares `scope: multi-bc, bounded_contexts: [iam, o-auth]` and both `cliter/iam/` and `cliter/o-auth/` exist
- **THEN** the rule is included in the index

#### Scenario: Partial BCs installed

- **WHEN** a rule declares `scope: multi-bc, bounded_contexts: [iam, o-auth]` but `cliter/o-auth/` does not exist
- **THEN** the rule is excluded from the index without generating an error

### Requirement: Seed rules present after install

This change MUST land six seed rules in the catalog, each in its own topic file under `cliter/harness-rules/`, all with `scope: project` and `state: active`.

#### Scenario: All seed rules indexed

- **WHEN** `pnpm hr:generate` runs immediately after this change merges and before any further edits
- **THEN** the generated index contains exactly the six identifiers `HR-MODULES-001`, `HR-BRIDGES-001`, `HR-CODEGEN-001`, `HR-PORTS-001`, `HR-MODES-001`, `HR-ACL-001`, each with `state: active`

#### Scenario: Each seed rule cites a verifiable source

- **WHEN** a reader opens any seed rule file
- **THEN** the rule's `Origen` row points to an auto-memory feedback file or to an existing OpenSpec capability spec (`openspec/specs/cross-bc-ports/spec.md` for HR-BRIDGES-001)
