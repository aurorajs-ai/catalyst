# harness-rules-catalog Specification

## Purpose
TBD - created by archiving change add-harness-rules-catalog. Update Purpose after archive.

## Requirements

### Requirement: Catalog file location

The system SHALL store Harness Rules at `blueprint/harness-rules/<topic>.md` (core scope) or `blueprint/<bc>/harness-rules/<topic>.md` (bc-bound or multi-bc scope), and SHALL discover them by globbing both locations during indexing.

#### Scenario: Core harness rule discovered

- **WHEN** a file `blueprint/harness-rules/modules.md` exists with valid frontmatter and at least one `## HR-MODULES-001 — …` heading
- **THEN** `pnpm hr:generate` includes its rules in `blueprint/harness-rules-index.json`

#### Scenario: Bc-bound harness rule discovered when BC is installed

- **WHEN** the directory `blueprint/tools/` exists and contains a file `blueprint/tools/harness-rules/migrations.md` with valid frontmatter
- **THEN** `pnpm hr:generate` includes its rules in the index

#### Scenario: Bc-bound harness rule absent when BC is not installed

- **WHEN** the directory `blueprint/tools/` does not exist (the `tools` BC is not installed in this project)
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

The system SHALL provide `pnpm hr:generate` which MUST produce `blueprint/harness-rules-index.json` (machine-readable) and `docs/harness-rules/INDEX.md` (human-readable) in a single invocation, exiting with status 1 on duplicate IDs or invalid frontmatter.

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

The pre-commit hook MUST regenerate and validate the HR catalog when files matching `blueprint/harness-rules/**/*.md` or `blueprint/*/harness-rules/**/*.md` are staged, aborting the commit if generation or validation fails with status 1.

#### Scenario: HR catalog change triggers regen

- **WHEN** the user stages a modification to `blueprint/harness-rules/modules.md` and runs `git commit`
- **THEN** the hook runs `pnpm hr:generate && pnpm hr:validate` and adds the regenerated `blueprint/harness-rules-index.json` and `docs/harness-rules/INDEX.md` to the same commit

#### Scenario: HR validation failure aborts commit

- **WHEN** the staged HR change introduces a structural error (e.g., missing Estado row)
- **THEN** `pnpm hr:validate` exits 1, the hook prints the error, and the commit is aborted

#### Scenario: BR-only change does not trigger HR regen

- **WHEN** the user stages a change only in `blueprint/<bc>/business-rules/<agg>.md` (no HR files)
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

The refactor of `scripts/business-rules/` to consume `scripts/_catalog-runtime/` SHALL NOT change the byte content of `blueprint/business-rules-index.json` produced by `pnpm br:generate`.

#### Scenario: BR index byte-equal after refactor

- **WHEN** the snapshot test captures `blueprint/business-rules-index.json` before the refactor, applies the refactor, and runs `pnpm br:generate` again
- **THEN** the two index files are byte-equal (identical SHA-256)

### Requirement: Multi-BC scope semantics

A harness rule with `scope: multi-bc` and multiple entries in `bounded_contexts` MUST only appear in the generated index when ALL declared bounded contexts are installed (their `blueprint/<bc>/` directories exist).

#### Scenario: All declared BCs installed

- **WHEN** a rule declares `scope: multi-bc, bounded_contexts: [iam, o-auth]` and both `blueprint/iam/` and `blueprint/o-auth/` exist
- **THEN** the rule is included in the index

#### Scenario: Partial BCs installed

- **WHEN** a rule declares `scope: multi-bc, bounded_contexts: [iam, o-auth]` but `blueprint/o-auth/` does not exist
- **THEN** the rule is excluded from the index without generating an error

### Requirement: Seed rules present after install

This change MUST land six seed rules in the catalog, each in its own topic file under `blueprint/harness-rules/`, all with `scope: project` and `state: active`.

#### Scenario: All seed rules indexed

- **WHEN** `pnpm hr:generate` runs immediately after this change merges and before any further edits
- **THEN** the generated index contains exactly the six identifiers `HR-MODULES-001`, `HR-BRIDGES-001`, `HR-CODEGEN-001`, `HR-PORTS-001`, `HR-MODES-001`, `HR-ACL-001`, each with `state: active`

#### Scenario: Each seed rule cites a verifiable source

- **WHEN** a reader opens any seed rule file
- **THEN** the rule's `Origen` row points to an auto-memory feedback file or to an existing OpenSpec capability spec (`openspec/specs/cross-bc-ports/spec.md` for HR-BRIDGES-001)

### Requirement: Harness-rules-guard skill

The project SHALL provide a `catalyst-harness-rules-guard` skill at `.claude/skills/catalyst-harness-rules-guard/` (SKILL.md + references) that guides an agent to consult active Harness Rules with CONSTRAINT framing (not the post-implementation "memory" framing of catalyst-business-rules-guard), references `blueprint/harness-rules-index.json` by `byPath`/`byKeyword`, documents the `HR-<TOPIC>-<NNN>` identifier convention, and explains the COMPLY/VIOLATE semantics.

#### Scenario: Skill auto-invokes on harness-topic work

- **WHEN** an agent is about to modify code under a path covered by an active HR rule, or the user references an HR identifier (e.g. `HR-BRIDGES-001`)
- **THEN** the `catalyst-harness-rules-guard` skill's triggers cover that situation and its SKILL.md points to the index lookup and the relevant reference file

#### Scenario: Skill frames rules as constraints, not post-hoc memory

- **WHEN** a reader opens `.claude/skills/catalyst-harness-rules-guard/SKILL.md`
- **THEN** it describes HR as enforce-able architectural/framework constraints to honor (COMPLY) or deliberately change (DEROGATE via an architectural decision), and does NOT describe an HR `/promote` post-archive crystallization lifecycle (that is BR-specific)

### Requirement: Prompt-time harness-rule injection

The `UserPromptSubmit` hook (`.claude/hooks/inject-prompt-context.ts`) MUST, in addition to its existing Business Rules injection, load `blueprint/harness-rules-index.json` and inject the most relevant active Harness Rules as a SEPARATE labeled block with constraint framing, using its own top-N budget so HR and BR do not compete for slots.

#### Scenario: Relevant HR injected alongside BR

- **WHEN** a prompt contains a keyword matching an active HR rule (e.g. "shadow module", "cross-BC", "ports")
- **THEN** the hook injects a distinct Harness Rules block (framed as governing constraints) in addition to any Business Rules block, each with its own budget

#### Scenario: BR injection behavior preserved

- **WHEN** the HR index is absent or empty
- **THEN** the hook produces exactly the Business Rules injection output it produced before this change (no regression)

#### Scenario: Single hook process

- **WHEN** a prompt is submitted
- **THEN** HR injection happens within the same `inject-prompt-context.ts` invocation (no second hook process is spawned for HR)

### Requirement: Write-time rule-aware checkpoint messaging

When the existing `architecture-checkpoint.ts` `PreToolUse` hook blocks a Write under its current structural conditions, its message MUST additionally (a) list the active HR identifiers whose `byPath` patterns match the target file, and (b) surface any content-detectable violation in the same first message — i.e. when a governing active rule declares a `detect.pattern` and the to-be-written content contains it, the checkpoint names that rule and its `detect.message` alongside the structural section. Both lookups resolve via the shared `rulesByPath`/`globToRegex`/`loadCatalogIndex` from `scripts/_catalog-runtime/`. The hook MUST NOT introduce any new blocking condition: its `exit(2)` stays governed solely by the structural gate, and both the HR-id and content-violation sections are produced by isolated lookups that degrade to omission on any error.

#### Scenario: Block message cites governing HR

- **WHEN** the checkpoint already blocks a new file at `backend/src/@bridges/foo/x.ts` (structural gate)
- **THEN** the block message additionally names the HR rules whose paths cover that file (e.g. `HR-BRIDGES-001`)

#### Scenario: Block message surfaces a content violation in one shot

- **WHEN** the checkpoint blocks a NEW file under `backend/src/@app/**` (structural gate) whose to-be-written content contains a governing active rule's `detect.pattern` (e.g. `as unknown as` for `HR-ACL-002`)
- **THEN** the same first block message names that rule and its `detect.message`, so the model sees the structural objection AND the content objection together (no second round-trip needed to discover the content violation)

#### Scenario: No new blocks introduced

- **WHEN** a Write would NOT have been blocked by the checkpoint's structural gate before this change
- **THEN** it is still NOT blocked by the checkpoint after this change (the HR-id and content-violation awareness only enrich messages on already-structurally-blocked writes)

#### Scenario: Content lookup degrades on error

- **WHEN** the HR index is missing/corrupt, or the content lookup throws for any reason
- **THEN** the checkpoint omits the content-violation section and still emits its structural block (`exit(2)`) with, at most, the HR-id section it could resolve

#### Scenario: Degrades when HR index missing

- **WHEN** `blueprint/harness-rules-index.json` does not exist
- **THEN** the checkpoint emits its prior structural message (no HR-id section, no content section) without error

### Requirement: Content-based enforcement of mechanical rules

The project SHALL provide a `PreToolUse` hook (`.claude/hooks/harness-rules-content-guard.ts`, matching `Write`, `Edit`, and `MultiEdit`) that BLOCKS (exit code 2, citing the rule) when the tool's content matches a mechanically-detectable pattern declared by an active HR rule. The patterns MUST be read from the HR index (catalog-driven), not hardcoded in the hook.

#### Scenario: Blocks an unambiguous mechanical violation

- **WHEN** a Write/Edit targeting a path governed by `HR-ACL-002` contains the substring `as unknown as`
- **THEN** the hook exits with code 2 and the message cites `HR-ACL-002` with that rule's `detect.message`

#### Scenario: Catalog-driven, not hardcoded

- **WHEN** a maintainer inspects `harness-rules-content-guard.ts`
- **THEN** the set of detection patterns is derived from the active rules' `detect` fields in `blueprint/harness-rules-index.json`, with no rule-specific pattern literal embedded in the hook

#### Scenario: Semantic rules are not content-blocked

- **WHEN** a Write creates a new `*.module.ts` or a file under `@bridges/`
- **THEN** the content-guard does NOT block it on account of HR-MODULES-001 / HR-BRIDGES-001 (those have no `detect` field; they are advisory)

#### Scenario: Only active rules with a detect field participate

- **WHEN** an HR rule is `derogated` or lacks a `detect` field
- **THEN** the content-guard ignores it

### Requirement: Detect field in the harness-rules schema and index

The harness-rules frontmatter schema (`docs/harness-rules/_schema.json`) MUST allow an OPTIONAL `detect` object (`pattern` string, `message` string), and `pnpm hr:generate` MUST propagate a present `detect` into the rule's entry in `blueprint/harness-rules-index.json`. Adding `detect` MUST NOT change the validity or count of existing rules.

#### Scenario: Rule with detect validates and indexes

- **WHEN** an HR rule declares `detect: { pattern: '...', message: '...' }` and `pnpm hr:generate && pnpm hr:validate` run
- **THEN** generate places `detect` in `byId[id]` and validate exits 0

#### Scenario: Existing rules unaffected

- **WHEN** the schema gains the optional `detect` property
- **THEN** the six existing seed rules (none of which need declare `detect` except HR-ACL-001) still validate, and `pnpm hr:generate` still reports 6 active rules

#### Scenario: Detect is optional

- **WHEN** an HR rule omits `detect`
- **THEN** it validates and indexes normally, and the content-guard simply has no pattern from it

### Requirement: Propose-time harness-rule conflict detection

`openspec/config.yaml` MUST extend the keys OpenSpec actually injects into artifact generation — the `context:` block and the `rules.proposal` list — with Harness Rules guidance (artifact generation reads only `schema`/`context`/`rules`; `operations` feeds only the apply and archive workflows, and an unknown top-level key such as `harness_rules:` is ignored and would be inert). The guidance MUST instruct that, during the propose workflow (`/openspec-propose`), the agent loads `blueprint/harness-rules-index.json`, finds active HR rules whose `byPath` matches the change's file paths, and records a `## Harness rules applicable` section in the proposal declaring COMPLY / VIOLATE / DEROGATE per rule, halting only when the approach VIOLATES a blocking HR. The Business Rules guidance that `context` and `rules` give to artifact generation MUST be preserved; the post-archive `/business-rules:promote` step lives in `operations.archive.guidance` (see the `sdd-workflow-integration` capability), not in `rules.tasks`.

#### Scenario: Proposal declares applicable HR

- **WHEN** a change touches files under paths governed by active HR rules
- **THEN** its `proposal.md` contains a `## Harness rules applicable` section listing each governing rule with COMPLY, VIOLATE, or DEROGATE

#### Scenario: Halt on violation of a blocking rule

- **WHEN** the proposed approach would VIOLATE an active HR rule of severity `blocking`
- **THEN** proposal generation halts and presents the resolution options (derogate the rule / create an exception / justify no conflict), recording the choice in the section

#### Scenario: No false promote lifecycle

- **WHEN** a proposal declares applicable HR rules
- **THEN** it does NOT use the BR `mantiene/deroga/extiende` vocabulary nor schedule a `/harness-rules:promote` task (HR rules are stable constraints, not per-change crystallized invariants)

#### Scenario: BR propose behavior preserved

- **WHEN** the Harness Rules guidance is folded into `openspec/config.yaml`'s `context`/`rules`
- **THEN** the Business Rules `context` and the `rules.proposal`, `rules.design` and `rules.specs` entries are unchanged and the `## Business rules affected` requirement still applies

#### Scenario: BR promote step reaches the archive workflow

- **WHEN** `openspec instructions archive --change <name> --json` runs
- **THEN** its `operationGuidance` carries the `/business-rules:promote` step, and `rules.tasks` carries no entry that schedules it as a task

### Requirement: Missing-index signal

When the Harness Rules index (`blueprint/harness-rules-index.json`) is absent, the catalog hooks SHALL surface a single, NON-blocking notice telling the developer to run `pnpm hr:generate`, so the otherwise-silent degradation (no HR injection, no content enforcement) becomes visible. The notice MUST NOT change any hook's exit code or block any action, and MUST NOT fire when the index is present (including present-but-empty).

#### Scenario: Notice emitted when the index is absent

- **WHEN** a user prompt is submitted and `blueprint/harness-rules-index.json` does not exist
- **THEN** the `inject-prompt-context.ts` hook emits a one-line non-blocking notice (to stderr) instructing the developer to run `pnpm hr:generate`, and exits 0 without affecting the prompt

#### Scenario: No notice when the index exists

- **WHEN** the index exists (even with zero rules)
- **THEN** no missing-index notice is emitted

#### Scenario: Notice never blocks

- **WHEN** the notice is emitted
- **THEN** no exit code changes and no tool or prompt is blocked; the hooks still degrade exactly as before (clean failsafe)

#### Scenario: Notice not spammed per tool call

- **WHEN** the index is absent during a series of Write/Edit/MultiEdit tool calls
- **THEN** the per-tool-call hooks (architecture-checkpoint, content-guard) do NOT each emit the notice; the signal comes from the once-per-prompt hook only

### Requirement: Catalog audit tool

The project SHALL provide a read-only `/harness-rules:audit` command backed by `scripts/harness-rules/audit.ts` that reports the health of and drift in the Harness Rules catalog, following the "structural script + LLM continuation" pattern: the script emits the mechanical sections and exits 0 (clean) or 2 (warnings present); the slash command then has the agent produce the semantic section by continuing the session. The script MUST be read-only (no mutation of any catalog file or index), MUST support a `--json` flag for tooling, and MUST NOT be exposed as a `pnpm` alias (consistent with the BR audit/document/promote convention).

#### Scenario: Health section

- **WHEN** `npx tsx scripts/harness-rules/audit.ts` runs against the catalog
- **THEN** it reports a health section with rule counts (active / derogated / proposed / total), total files, topics covered, and an estimated-size bucket (OK / INFO / WARN / SOFT_ERROR / REARCHITECT)

#### Scenario: Drift — dead path/anchor globs

- **WHEN** a rule's `paths` glob or a glob in its `### Anchor patterns` section matches zero files on disk
- **THEN** the audit reports it as dead/too-narrow enforcement

#### Scenario: Drift — dead detect pattern

- **WHEN** an active rule declares a `detect.pattern` that matches no file under its governed `paths`
- **THEN** the audit reports it as dead content-enforcement (the pattern never fires)

#### Scenario: Drift — bc-bound rule with uninstalled BC

- **WHEN** a `scope: bc-bound` rule names a bounded context whose `blueprint/<bc>/` directory does not exist
- **THEN** the audit reports the rule as governing an uninstalled BC

#### Scenario: Drift — scope/bounded_contexts incoherence

- **WHEN** a rule's `scope` disagrees with its `bounded_contexts` cardinality (project with non-empty; bc-bound without exactly one; multi-bc with fewer than two)
- **THEN** the audit reports the incoherence

#### Scenario: Drift — orphan and zombie citations

- **WHEN** code contains an `@rule HR-…` citation whose identifier is not in the index, or an active rule older than 30 days has no citation anywhere
- **THEN** the audit reports the orphan citation, respectively the zombie rule (and reports none when there are no HR citations)

#### Scenario: Read-only

- **WHEN** the audit runs (with or without `--json`)
- **THEN** no catalog file, `blueprint/harness-rules-index.json`, or any other tracked file is modified

#### Scenario: Exit codes

- **WHEN** the audit finds no drift
- **THEN** it exits 0; and when it finds warnings (drift/assumptions/size over threshold) it exits 2

#### Scenario: Semantic section via continuation

- **WHEN** the audit is invoked through the `/harness-rules:audit` slash command
- **THEN** after the script's mechanical sections, the agent continues the session to produce a semantic-tensions section (e.g. contradictory anchor patterns across rules on overlapping paths, contradictory decision matrices, or a `detect.pattern` too broad/narrow to judge structurally), mirroring the BR audit section E
