# documentation-conventions Specification

## Purpose

Governs where the project's documentation lives and what each document may say, so a reader finds
the answer in one place and no two documents can drift apart while both claim to be authoritative.

## Requirements
### Requirement: CLAUDE.md describes only present-state invariants

`CLAUDE.md` (project root, auto-loaded into Claude Code sessions) SHALL contain only durable, present-state content: architectural conventions, command references, project structure, non-obvious invariants, and pointers to other documentation. It MUST NOT contain transient migration prose tied to a specific SPEC number or change — entries shaped like "regenerated modules will see a diff", "the X region moved from A to B in SPEC-N", or "modules upgraded from pre-SPEC-N will trigger a `.origin` review" belong elsewhere.

A SPEC-N tag in a heading is a signal that the entry is changelog-flavored and likely belongs in an archive memo. The exception is when the SPEC-N reference is a load-bearing pointer (e.g. "see `openspec/changes/archive/<spec-N-name>/` for design rationale") — those pointers are allowed but the entry's own prose must read as present-state.

#### Scenario: A new convention is documented after a change ships

- **WHEN** a contributor finishes implementing and archiving an OpenSpec change that establishes a new convention (e.g. a new partial dispatch rule)
- **THEN** they MAY add a description of the new present-state convention to `CLAUDE.md` without referencing the SPEC-N change name
- **AND** they MUST NOT include time-bound prose like "modules regenerated after this SPEC will see X"

#### Scenario: A convention's underlying mechanism is reworked

- **WHEN** an existing CLAUDE.md entry is invalidated by a new change (e.g. an old dispatch rule no longer applies)
- **THEN** the contributor SHALL update the CLAUDE.md entry to reflect the new present state
- **AND** SHALL NOT leave the old prose as historical record — that record lives in the change's `archive-memo.md` and `design.md`

### Requirement: Migration notes live in the change's archive memo

When an OpenSpec change introduces a non-obvious migration step that contributors will encounter exactly once during regen, upgrade, or rollout, that note SHALL be authored in `openspec/changes/<change-name>/archive-memo.md` (or `openspec/changes/archive/<date>-<change-name>/archive-memo.md` once archived) — NOT in `CLAUDE.md`.

The archive memo is the canonical, time-bound location for:
- One-shot regeneration warnings ("regen will produce a diff in file X").
- Transition guides ("if you had a custom body in the old region, recover from git").
- Rollback hints specific to the change.
- Pointers to follow-up work that the change deferred.

Archive memos MAY be created at any point during the change's lifecycle (proposal, design, apply) but MUST be finalized before the archive workflow (`/openspec-archive-change`) is invoked.

#### Scenario: A change introduces a regen-triggering template edit

- **WHEN** a change modifies a template that will produce a diff against existing generated files
- **THEN** the change's `archive-memo.md` SHALL include a "Migration note" section describing what diff to expect and the recommended remediation
- **AND** that note SHALL NOT be duplicated into `CLAUDE.md`

#### Scenario: An archived change's migration note is later relevant again

- **WHEN** a contributor needs to revisit a historical migration's context
- **THEN** they SHALL look in `openspec/changes/archive/<date>-<change-name>/archive-memo.md`
- **AND** SHALL NOT expect to find that historical context in `CLAUDE.md`

### Requirement: Active deferrals are framed as present-state, with a tracking pointer

Codegen widgets, schema features, or behaviors that are currently disabled or stubbed pending a future change SHALL be documented in `CLAUDE.md` as present-state invariants ("widget X is currently disabled at codegen — schemas may declare it, but the form skips it") rather than as past-tense migrations ("widget X was deferred in SPEC-N").

The entry MAY include a tracking pointer to the active or future change that owns the rewrite ("Tracking: `openspec/changes/<change-name>/` or follow-up SPEC-N proposal pending").

#### Scenario: A widget is filtered out of codegen pending a rewrite

- **WHEN** a change converts a partial into a stub and filters its widget out of `form-body.eta::isRenderableField` until a future rewrite lands
- **THEN** the CLAUDE.md entry SHALL describe the present-state behavior ("the widget is currently disabled — schemas may declare it but the form skips it")
- **AND** MAY append a "Tracking" line pointing to the future change's directory or spec

#### Scenario: A deferral is resolved by a future change

- **WHEN** the future change (e.g. SPEC-19) ships and the previously-disabled widget becomes usable again
- **THEN** the CLAUDE.md entry SHALL be rewritten to describe the new present-state (e.g. "widget X is dispatched via partial Y using composable Z")
- **AND** the archived deferral change retains the historical "deferred" framing in its own archive memo

### Requirement: Rule-catalog documentation is placed by its reader

Every document belonging to a rule catalog (Business Rules or Harness Rules) SHALL live in the home determined by who reads it, and symmetry between the two catalogs SHALL NOT be used as a placement argument.

The placement criterion is:

| Reader | Home |
| --- | --- |
| The agent, at the moment of writing a rule | `.claude/skills/<catalog>-guard/references/` |
| A human, at the moment of touching the mechanism in `scripts/` | `docs/<x>-rules/ARCHITECTURE.md` |
| A script, at a path it hardcodes | the path the script reads — unmoved |
| Nobody (generated output) | the path the generator writes — unmoved |
| A human arriving at the system for the first time | `docs/<x>-rules/README.md` |

A piece of content that has two readers is placed by its PRIMARY reader and referenced by pointer
from the other home; it is never copied.

#### Scenario: A catalog gains a new document

- **WHEN** a contributor adds documentation for a rule catalog
- **THEN** they SHALL place it by naming its reader against the table above
- **AND** they SHALL NOT place it in `docs/<x>-rules/` merely because the sibling catalog has an
  equivalent file there

#### Scenario: One catalog has a document the other lacks

- **WHEN** one catalog's skill has a reference file (for example an audit-interpretation guide) that
  the other catalog's skill does not
- **THEN** that asymmetry SHALL NOT by itself justify creating the missing file
- **AND** the missing file is created only when its reader and its content are identified
  independently

### Requirement: Rule format documentation has exactly one home

The format of a rule file — frontmatter fields, the canonical section template, the identifier convention, state and severity enums, cross-pointer conventions and cascade sections — SHALL be documented in exactly one file per catalog: `.claude/skills/catalyst-business-rules-guard/references/format.md` for Business Rules and `.claude/skills/catalyst-harness-rules-guard/references/format.md` for Harness Rules.

Any other document that needs to talk about rule format SHALL link to that file instead of restating
it. In particular, `docs/<x>-rules/README.md` contains no format content and no procedure content:
it is an orientation map (what the system is, a table of the files and what each one is, the
operational command table, and pointers to the format, the workflow and the architecture documents).

Relocating content SHALL NOT lose it: content that exists today only in a `docs/` README is folded
into its correct home rather than deleted.

#### Scenario: An agent needs the canonical rule template

- **WHEN** an agent or a developer needs the canonical section list for a rule file
- **THEN** exactly one file states it, and reading any other catalog document leads there by pointer
- **AND** no second copy of the section list exists that could disagree with it

#### Scenario: A first-time reader opens the catalog README

- **WHEN** a human opens `docs/business-rules/README.md` or `docs/harness-rules/README.md`
- **THEN** they find what the system is, what each file in the system is for, how to operate it
  (`br:generate` / `br:validate` / `br:check` and the Harness equivalents), and where to go next
- **AND** they do not find the frontmatter reference, the rule template, or the create/derogate
  procedure inline

#### Scenario: A unique paragraph is encountered while shrinking a README

- **WHEN** the README being shrunk contains a paragraph that exists nowhere else
- **THEN** that paragraph SHALL be moved into the home its reader implies (the skill reference or
  `ARCHITECTURE.md`)
- **AND** it SHALL NOT be dropped as part of the simplification

### Requirement: Files read by a script or written by a generator keep their path

A catalog file whose path is hardcoded by a script, or that is produced by a generator, SHALL remain at that path regardless of who its human reader is.

This fixes `docs/business-rules/_schema.json` and `docs/harness-rules/_schema.json` (read by the
catalog validators) and `docs/business-rules/INDEX.md` and `docs/harness-rules/INDEX.md` (written by
the index generators; the harness one is also asserted by the packager mirror tests, while the
business-rules one is not emitted into the scaffold mirror and is generated in each project).

#### Scenario: Catalog validation after the documentation is reorganized

- **WHEN** `pnpm br:validate` and `pnpm hr:validate` run after the documentation reorganization
- **THEN** both resolve their schema at the same path as before and exit `0`

#### Scenario: Generated index after the documentation is reorganized

- **WHEN** `pnpm br:generate` and `pnpm hr:generate` run after the documentation reorganization
- **THEN** each writes its `INDEX.md` to the same path as before
- **AND** the packager mirror tests over the emitted harness-rules `INDEX.md` still pass

### Requirement: `docs/` carries only documentation a generated project should inherit

Everything under `docs/` SHALL be framework documentation that a project scaffolded by the CLI is meant to receive, because the packager copies `docs/**` wholesale into the scaffold template.

A document scoped to this repository's own work — a PRD, a defect report, an investigation tied to
one client or one bounded context — belongs outside `docs/`, next to the work that owns it.

#### Scenario: A project-specific document is found under `docs/`

- **WHEN** a document under `docs/` describes work specific to this repository rather than the
  framework
- **THEN** it SHALL be moved to a location the packager does not copy
- **AND** every live citation of its path SHALL be updated in the same change

#### Scenario: A newly scaffolded project is inspected

- **WHEN** a project is generated from the CLI scaffold template
- **THEN** its `docs/` directory contains no document scoped to this repository's own projects

### Requirement: Re-duplicating rule format into a catalog README is mechanically blocked

An active Harness Rule with a `detect` contract SHALL block a write that puts rule-format content back into `docs/business-rules/README.md` or `docs/harness-rules/README.md` (implements `HR-DOCS-001`).

The rule is a catalog entry, not hook code: it declares `paths` scoping it to those two files and a
`detect` pattern matching the format content, and the existing catalog-driven `PreToolUse`
content-guard enforces it once the index is regenerated.

The guard covers the most likely duplicator, not every one: it observes only the AI's
`Write`/`Edit`/`MultiEdit` tools, so a human editing in an IDE, or content written through a shell
heredoc, is not blocked.

#### Scenario: An agent writes rule-format content into a catalog README

- **WHEN** an agent writes or edits `docs/business-rules/README.md` or `docs/harness-rules/README.md`
  with content containing the rule-format section marker
- **THEN** the write is blocked with a message citing the rule identifier and naming the skill's
  `format.md` as the correct home

#### Scenario: An agent edits a catalog README for an allowed reason

- **WHEN** an agent updates the orientation map — the file table, the command table, or a pointer —
  without introducing rule-format content
- **THEN** the write proceeds

#### Scenario: The rule is added without touching hook logic

- **WHEN** the new rule's `.md` is added under `blueprint/harness-rules/` and `pnpm hr:generate` runs
- **THEN** the content-guard enforces it from the index
- **AND** no executable line under `.claude/hooks/` changes: the hook hardcodes no rule, so giving a
  rule blocking teeth is a catalog edit. A docstring there may still need correcting when it names
  the rules that declare `detect`, and that correction changes no behavior
