# business-rules-catalog Specification

## Purpose

Defines how the business-rules catalog keeps a derogated rule: out of its aggregate file, as a tombstone
that reserves its identifier, resolves its citations and points to its successors in the generated index.

## Requirements

### Requirement: A derogated rule is stored as a tombstone, not in its aggregate file

A rule in state `derogated` SHALL NOT appear as a section of any `blueprint/<bc>/business-rules/<aggregate>.md`.
It SHALL be one row of `blueprint/<bc>/business-rules/_tombstones.md`, where `<bc>` is the directory of
the aggregate file the rule lived in. The full text of the rule is recovered from git history and from
its derogating change, not from the catalog.

#### Scenario: A derogated rule lives only in the tombstone file

- **WHEN** `BR-HUB-APP-009` is derogated and the catalog is inspected
- **THEN** no file under `blueprint/hub/business-rules/` other than `_tombstones.md` contains a
  `## BR-HUB-APP-009 —` heading
- **AND** `blueprint/hub/business-rules/_tombstones.md` holds exactly one row whose id is `BR-HUB-APP-009`

#### Scenario: A cross-BC rule's tombstone follows the file it lived in

- **WHEN** a rule whose frontmatter lists two bounded contexts lived in
  `blueprint/iam/business-rules/account.md` and is derogated
- **THEN** its tombstone row is in `blueprint/iam/business-rules/_tombstones.md`

### Requirement: Tombstone file format

`_tombstones.md` SHALL hold one Markdown table with the columns `ID`, `Título`, `Derogada`, `Cambio` and
`Sucesoras`, one row per derogated rule. `Derogada` is an ISO date. `Cambio` is an archived change path
`openspec/changes/archive/<name>/`, a Backlog task id `T-<n>`, or a commit `` `<sha>` ``. `Sucesoras` is a
comma-separated list of rule ids, or `—` when the rule was retired without a successor.

#### Scenario: A rule replaced by two successors

- **WHEN** a tombstone row has `Sucesoras` = `BR-AUTOMATION-STATE-MACHINE-009, BR-AUTOMATION-STATE-MACHINE-010`
- **THEN** the index entry of that rule lists both ids as successors, in that order

#### Scenario: A retired rule without successor

- **WHEN** a tombstone row has `Sucesoras` = `—`
- **THEN** the index entry of that rule has an empty successor list

#### Scenario: A title containing a pipe

- **WHEN** a derogated rule's title contains `|` and is written in its row as `\|`
- **THEN** the index entry's title contains the unescaped `|` and the row still parses into five cells

### Requirement: The index carries every tombstone in byId

`pnpm br:generate` SHALL emit one `byId` entry per tombstone row with `state: "derogated"`, `filePath`
pointing to its `_tombstones.md`, `bounded_contexts` holding the `<bc>` of that directory,
`last_updated` equal to the derogation date, and a `tombstone` object with `derogatedOn`, `change` and
`successors`. A tombstone governs nothing, so its `aggregates`, `paths` and `keywords` are empty.

#### Scenario: Tombstone entry shape

- **WHEN** `pnpm br:generate` runs over a catalog whose `blueprint/hub/business-rules/_tombstones.md`
  has a row with id `BR-HUB-APP-009`, date `2026-06-12`, change commit `b3655edbb` and successor
  `BR-HUB-APP-014`
- **THEN** `byId["BR-HUB-APP-009"]` has `state` `derogated`, `filePath`
  `blueprint/hub/business-rules/_tombstones.md`, `bounded_contexts` `["hub"]`, `last_updated`
  `2026-06-12` and `tombstone` `{ "derogatedOn": "2026-06-12", "change": "b3655edbb", "successors": ["BR-HUB-APP-014"] }`

#### Scenario: A live rule never carries a tombstone object

- **WHEN** the index is generated
- **THEN** no entry whose `state` is `active` or `proposed` has a `tombstone` key

### Requirement: Tombstones stay out of the lookup maps

A tombstone id SHALL NOT appear in `byBoundedContext`, `byAggregate`, `byKeyword` or `byPath`. Those maps
route a reader or a hook to the rules that govern a context, an aggregate, a keyword or a path, and a
derogated rule governs none.

#### Scenario: Path lookup ignores a tombstone

- **WHEN** `pnpm br:check` runs over a diff that touches `backend/src/@app/hub/app/**`
- **THEN** no tombstone id is listed among the potentially impacted rules

### Requirement: Index counters include tombstones

`totalRules` SHALL count live rules plus tombstones and `derogatedRules` SHALL count tombstones.
`totalFiles` SHALL keep counting only aggregate files.

#### Scenario: Migration keeps the counters

- **WHEN** the 125 derogated rules of this repository move to tombstones and the index is regenerated
- **THEN** `totalRules` is 370, `derogatedRules` is 125, and `activeRules`, `proposedRules` and
  `totalFiles` equal their values before the move

### Requirement: The index is a pure function of the Markdown catalog

`pnpm br:generate` SHALL build the index only from the aggregate files and the tombstone files on disk.
It SHALL NOT read the previous `blueprint/business-rules-index.json`, and a catalog with no rule file and
no tombstone file SHALL produce an index with `totalRules` 0.

#### Scenario: Regenerating without the previous index

- **WHEN** `blueprint/business-rules-index.json` is deleted and `pnpm br:generate` runs
- **THEN** the regenerated index equals the one generated with the file present, except `generatedAt`

#### Scenario: Empty catalog

- **WHEN** `pnpm br:generate` runs in a project with no `blueprint/*/business-rules/` directory
- **THEN** it succeeds and the index has `totalRules` 0 and `derogatedRules` 0

### Requirement: The human index lists tombstones in their own table

`docs/business-rules/INDEX.md` SHALL list live rules in its catalog table and tombstones in a separate
table with id, title, derogation date, change, successors and a link to the tombstone file. The separate
table SHALL be omitted when there are no tombstones.

#### Scenario: Tombstone table present

- **WHEN** the catalog has at least one tombstone and `pnpm br:generate` runs
- **THEN** `INDEX.md` contains the tombstone table and no tombstone id appears in the catalog table

### Requirement: A tombstone id is never reused

`pnpm br:validate` SHALL fail when a rule section in an aggregate file has the id of a tombstone, naming
the id and both files.

#### Scenario: New rule takes a tombstone id

- **WHEN** `blueprint/hub/business-rules/app.md` gains a section `## BR-HUB-APP-009 — …` while
  `BR-HUB-APP-009` is a tombstone in `blueprint/hub/business-rules/_tombstones.md`
- **THEN** `pnpm br:validate` exits 1 and reports `BR-HUB-APP-009` as a reused tombstone id

### Requirement: An aggregate file holds no derogated rule

`pnpm br:validate` SHALL fail when a rule section in an aggregate file has `Estado` `derogated`, and its
message SHALL name the migration script that moves the rule to its tombstone.

#### Scenario: Legacy derogated rule after an upgrade

- **WHEN** a project's `blueprint/production-planning/business-rules/production-order-header.md` still
  holds a section whose `Estado` is `derogated`
- **THEN** `pnpm br:validate` exits 1, names that rule, and names the migration script

### Requirement: Tombstone rows are validated

`pnpm br:validate` SHALL fail on a tombstone row whose id is not a `BR-` identifier, whose date is not an
ISO date, whose change matches none of the three accepted forms, whose successors are not rule ids or
`—`, or whose id repeats another tombstone. A tombstone file SHALL NOT be validated against the
aggregate frontmatter schema.

#### Scenario: Malformed change reference

- **WHEN** a tombstone row has `Cambio` = `the hub rename`
- **THEN** `pnpm br:validate` exits 1 and reports that row's change as invalid

#### Scenario: Tombstone file without frontmatter is valid

- **WHEN** a well-formed `_tombstones.md` has no YAML frontmatter
- **THEN** `pnpm br:validate` reports no frontmatter error for it

### Requirement: A citation to a derogated id resolves against its tombstone

`pnpm br:validate:citations` SHALL NOT report as orphan an `@rule` citation whose id is a tombstone.

#### Scenario: Code still cites a derogated rule

- **WHEN** a source file contains `@rule BR-HUB-APP-009` and `BR-HUB-APP-009` is a tombstone
- **THEN** that citation is not listed among the orphan citations

#### Scenario: Unknown id stays orphan

- **WHEN** a source file contains `@rule BR-HUB-APP-999` and no rule or tombstone has that id
- **THEN** that citation is listed among the orphan citations

### Requirement: Checking a tombstone id shows its tombstone

`pnpm br:check <id>` on a tombstone id SHALL print its title, state, derogation date, change, successors
and tombstone file.

#### Scenario: br:check on a tombstone

- **WHEN** `pnpm br:check BR-HUB-APP-009` runs
- **THEN** the output shows state `derogated`, date `2026-06-12`, change `b3655edbb` and successor
  `BR-HUB-APP-014`

### Requirement: Promote derogates by writing a tombstone

For each `deroga BR-…` of an archived proposal, `/business-rules:promote` SHALL remove the rule's
section from its aggregate file and append its row to `_tombstones.md` of that directory (creating the
file when absent), with today's date, the archived change as `Cambio` and `—` as `Sucesoras` until the
continuation step fills the successor.

#### Scenario: Derogation through promote

- **WHEN** an archived proposal declares `deroga BR-HUB-APP-014` and `/business-rules:promote` runs
- **THEN** `blueprint/hub/business-rules/app.md` no longer contains the `## BR-HUB-APP-014 —` section
- **AND** `blueprint/hub/business-rules/_tombstones.md` has a row for `BR-HUB-APP-014` whose change is
  `openspec/changes/archive/<archive>/`
- **AND** the regenerated index has `byId["BR-HUB-APP-014"].state` `derogated`

#### Scenario: A new rule skips tombstone ids

- **WHEN** the highest id of prefix `BR-HUB-APP` is a tombstone `BR-HUB-APP-019` and promote creates a
  new rule with that prefix
- **THEN** the new rule's id is `BR-HUB-APP-020`

#### Scenario: Derogating an id that is already a tombstone

- **WHEN** the proposal declares `deroga` for an id that is already a tombstone
- **THEN** promote changes no file and reports the id as already derogated

### Requirement: A migration script moves derogated rules to tombstones

A shipped script SHALL move every aggregate-file rule in state `derogated` to its tombstone row, taking
the date, change and successors from its `### Derogación` note. A rule whose note yields no date or no
change SHALL be left in place and reported, and the script SHALL exit non-zero.

#### Scenario: Unresolvable derogating change

- **WHEN** a derogated rule's note names neither an archived change, a Backlog task nor a commit
- **THEN** the script leaves that rule in its aggregate file, lists it, and exits non-zero

#### Scenario: Idempotent re-run

- **WHEN** the script runs on a catalog with no derogated rule in any aggregate file
- **THEN** it changes no file and exits 0

### Requirement: Harness Rules output is unchanged

The tombstone mechanism SHALL NOT change `blueprint/harness-rules-index.json` or
`docs/harness-rules/INDEX.md`, both shared-runtime builders keeping their output for a catalog without
tombstones.

#### Scenario: HR regeneration after the change

- **WHEN** `pnpm hr:generate` runs after this change
- **THEN** both Harness Rules files are byte-identical to their previous content except the generation
  timestamp

### Requirement: A rule born from a decision cites it as its origin

When a business rule comes from a project decision, its `Origen` field SHALL name the decision id, next to the
change or task that implemented it. The format of the catalog SHALL NOT change, and the rule SHALL NOT copy the
reason that the decision holds.

#### Scenario: Promoting a rule whose task links a decision

- **WHEN** a rule is promoted from a change whose Backlog task links the decision it comes from
- **THEN** its `Origen` holds the path of the archived change and the decision id

#### Scenario: The catalog still validates

- **WHEN** a rule cites a decision in `Origen`
- **THEN** the validation of the catalog reports no error and no warning for it
