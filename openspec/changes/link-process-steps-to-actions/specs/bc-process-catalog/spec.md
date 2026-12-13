## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: Every reference of a process is checked

**Reason**: A step no longer names a screen of the navigation tree; it references a guided action. The
reference check moves to the action catalog of the bounded context, in the requirement «Every reference of
a process is checked against the action catalog».

**Migration**: Replace every `screen: <bc>.<module>` step with `action: <id>`, the id of the action of
`blueprint/<bc>/actions.yaml` whose route is `/<bc>/<module>`; declare an `open` action when none exists.

## ADDED Requirements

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
