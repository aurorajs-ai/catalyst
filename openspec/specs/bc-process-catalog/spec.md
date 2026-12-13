# bc-process-catalog Specification

## Purpose
Gives every bounded context one current-state catalog of its business processes — the ordered
actions that take the business to a state with value of its own — declared as identifiers, validated by a script, cited by the manual,
and kept current on every development path with a human approving each change.

## Requirements

### Requirement: Each bounded context declares its processes in one catalog file

A bounded context SHALL declare its processes in `blueprint/<bc>/processes.yaml`, whose only top-level key
SHALL be `processes`, a list. Each process SHALL have exactly these keys: `id`, `goal`, `steps`, `rules`
and `status`. `goal` SHALL be one sentence in the language of the business rules (Spanish). `steps` SHALL
be a non-empty ordered list; each step SHALL have `action`, the id of a guided action of the bounded
context, and MAY have `optional: true`, and no other key. `rules` SHALL be a list of business-rule
identifiers, possibly empty. `status` SHALL be one of `planned`, `active` or `retired`. A bounded context
without the file SHALL declare no processes.

#### Scenario: A process with an optional step

- **WHEN** `blueprint/iam/processes.yaml` declares `grant-access` with the steps `create-role` (optional),
  `create-tenant` (optional) and `create-account`
- **THEN** the catalog is valid and the process reads as: optionally create a role, optionally create
  a tenant, then create the account

#### Scenario: An unknown key

- **WHEN** a step declares `operation: create`
- **THEN** validation fails naming the file, the process id and the unknown key

#### Scenario: A step that still names a screen

- **WHEN** a step declares `screen: iam.role`
- **THEN** validation fails naming the file, the process id and the step, and the error says that
  `screen` was replaced by `action: <id>` of the bounded context `actions.yaml`

### Requirement: A process identifier is stable and unique

A process `id` SHALL be kebab-case, unique within its bounded context, and cited outside it as
`<bc>.<id>`. An `id` SHALL NOT change while the process exists, and the `id` of a `retired` process
SHALL NOT be reused for another process.

#### Scenario: Two processes with one id

- **WHEN** two processes of `iam` declare the id `grant-access`
- **THEN** validation fails naming both entries

#### Scenario: The same id in two bounded contexts

- **WHEN** `iam` and `tools` each declare a process `review-access`
- **THEN** validation passes, because they are cited as `iam.review-access` and `tools.review-access`

### Requirement: Every reference of a process is checked against the action catalog

Validation SHALL fail when a step `action` is not a kebab-case id, for a process of any status. For a
process with status `active` it SHALL also fail when the `action` is not the id of a guided action of
`blueprint/<bc>/actions.yaml` of the file's own bounded context, including when that bounded context has no
`actions.yaml`; a `planned` or `retired` process is not checked for existence. Validation SHALL fail when a
`rules` entry is not an identifier of the business-rules index, for any status, and when an `active`
process names a `derogated` rule. Validation SHALL be deterministic and SHALL run in CI where the
business-rules validation runs.

#### Scenario: An action that the bounded context does not declare

- **WHEN** an `active` process of `iam` declares `action: create-user` and `blueprint/iam/actions.yaml`
  has no action `create-user`
- **THEN** validation fails naming the process and the action

#### Scenario: An action of another bounded context

- **WHEN** an `active` process of `iam` declares `action: create-tax`, which only
  `blueprint/fiscal/actions.yaml` declares
- **THEN** validation fails naming the process and the action

#### Scenario: A planned process over an action not yet declared

- **WHEN** a `planned` process declares `action: create-user` and `blueprint/iam/actions.yaml` has no
  action `create-user`
- **THEN** validation passes

#### Scenario: A derogated rule

- **WHEN** an `active` process cites `BR-TOOLS-MAILBOX-003`, which is `derogated`
- **THEN** validation fails naming the process and the rule

### Requirement: A process cites business rules and never restates them

A process SHALL reference the laws that limit it only by rule identifier in `rules`. A business rule
SHALL NOT cite a process. A condition that changes what a user may do in a process SHALL be a business
rule cited by the process, not a step or a branch of the process.

#### Scenario: A condition inside a process

- **WHEN** an account managed by another module cannot be edited during `grant-access`
- **THEN** the condition lives in a business rule and `grant-access` lists that rule id in `rules`

### Requirement: Developer context is separate from the catalog

`blueprint/<bc>/CONTEXT.md` SHALL hold developer context only (purpose, dependencies, technical notes,
known pitfalls). It SHALL NOT list business rules or user processes. When a `CONTEXT.md` is migrated,
each business-rule statement it held SHALL either be covered by an existing rule of the catalog or be
declared as a new rule, and each user flow SHALL become a process of the catalog.

#### Scenario: A restated rule during migration

- **WHEN** the migration of `blueprint/tools/CONTEXT.md` meets «Mailbox Secrets: validated, encrypted at
  rest, masked on every read»
- **THEN** the entry is removed because rules `BR-TOOLS-MAILBOX-*` already state it, or it is declared
  as a new rule when no rule does

### Requirement: The catalog of a bounded context is drafted from its evidence

A command SHALL draft the catalog of one bounded context from its navigation tree, its manual chapters,
the PRDs of its dossier, its `CONTEXT.md` and its business rules, SHALL migrate its `CONTEXT.md`, and
SHALL leave every result for a person to review in one pull request. It SHALL NOT mark a process
`active` that no screen of the navigation tree supports.

#### Scenario: Drafting a bounded context with a manual

- **WHEN** the command runs for `iam`, whose manual narrates «Dar acceso a una persona a la aplicación»
- **THEN** it proposes an `active` process for it and adds its marker to that manual section

### Requirement: Every change to a catalog is approved by a person

A pull request whose diff changes a `blueprint/<bc>/processes.yaml` SHALL be marked for human review, and
the merge of that pull request SHALL be the approval of the change. A `planned` process SHALL be added
when a PRD that names it is decomposed, and SHALL become `active` in the pull request of the piece that
ships it.

#### Scenario: A dispatched worker changes a process

- **WHEN** a dispatched attempt edits `blueprint/iam/processes.yaml`
- **THEN** its pull request is marked for human review and the worker does not stop to ask
