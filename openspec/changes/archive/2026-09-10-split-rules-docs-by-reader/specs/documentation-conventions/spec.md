## ADDED Requirements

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

The format of a rule file — frontmatter fields, the canonical section template, the identifier convention, state and severity enums, cross-pointer conventions and cascade sections — SHALL be documented in exactly one file per catalog: `.claude/skills/business-rules-guard/references/format.md` for Business Rules and `.claude/skills/harness-rules-guard/references/format.md` for Harness Rules.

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
the index generators and asserted by the packager mirror tests).

#### Scenario: Catalog validation after the documentation is reorganized

- **WHEN** `pnpm br:validate` and `pnpm hr:validate` run after the documentation reorganization
- **THEN** both resolve their schema at the same path as before and exit `0`

#### Scenario: Generated index after the documentation is reorganized

- **WHEN** `pnpm br:generate` and `pnpm hr:generate` run after the documentation reorganization
- **THEN** each writes its `INDEX.md` to the same path as before
- **AND** the packager mirror tests over the emitted `INDEX.md` still pass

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

An active Harness Rule with a `detect` contract SHALL block a write that puts rule-format content back into `docs/business-rules/README.md` or `docs/harness-rules/README.md`.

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
