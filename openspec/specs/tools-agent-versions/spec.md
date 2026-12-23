# tools-agent-versions Specification

## Purpose
Lets an authorized person improve an agent from Aurora without a deploy, choose which version runs,
and know at any time which content produced an answer and who activated it.

## Requirements

### Requirement: A minor version holds all the content of the agent

A minor version SHALL hold one provider, one model, one effort, one maximum number of tokens, one
system prompt, one message template and the output field descriptions. A version SHALL NOT hold
variants.

#### Scenario: A provider change is a version

- **WHEN** a person wants the agent to use another provider
- **THEN** they create a minor version with that provider and model

### Requirement: Only a draft can be edited

A person with permission SHALL be able to create a draft from any version of the same major version,
and edit it. An active or retired version SHALL be immutable. A draft SHALL NOT change the shape of
its major version.

#### Scenario: Editing an active version

- **WHEN** a person tries to change the prompt of the active version
- **THEN** the change is refused and the version stays as it was

#### Scenario: The template of a draft names an unknown input

- **WHEN** a person saves a draft whose template uses a field the major version does not declare
- **THEN** the save is refused and the error names the field

### Requirement: One minor version is active per major version

Each major version SHALL have at most one active minor version. Activating a version SHALL retire
the previous one in the same transaction.

#### Scenario: Activation

- **WHEN** `2.4` is activated while `2.3` is active
- **THEN** `2.4` is active and `2.3` is retired

#### Scenario: Two activations at the same time

- **WHEN** two people activate `2.4` and `2.5` at the same time
- **THEN** exactly one of them is active

### Requirement: Activation needs its own permission and leaves a record

Activating a version SHALL need a permission different from the one that edits drafts. Each
activation SHALL add a record with the version, the previous version, the account, the date, the
battery run and the reason. That record SHALL NOT be editable or deletable.

#### Scenario: An editor without the permission

- **WHEN** an account that can edit drafts but cannot activate tries to activate one
- **THEN** the operation is refused

### Requirement: Activation without a passed battery needs a reason

Aurora SHALL NOT block an activation because of the battery. It SHALL demand a written reason when
no battery compared the version with the active one, or when a field got worse than the threshold.

#### Scenario: A field got worse

- **WHEN** `cif` got worse than the threshold and the person gives no reason
- **THEN** the activation is refused and the answer names `cif`

#### Scenario: The person accepts the regression

- **WHEN** the same person repeats the activation with a reason
- **THEN** the version is active and the record holds the reason

#### Scenario: An agent without cases

- **WHEN** a new agent has no test case and a person activates a draft with a reason
- **THEN** the version is active

### Requirement: A version of an unavailable provider cannot be activated

Activation SHALL be refused when the provider of the version has no adapter, or the check of the
version finds an error. The refusal SHALL show the message of the check and SHALL NOT carry a
credential.

#### Scenario: Missing credential

- **WHEN** a person activates a version of a provider whose credential is not configured
- **THEN** the activation is refused and the message names the variable

### Requirement: A rollback activates an older version

A retired version SHALL be activated again through the same operation, permission and record.

#### Scenario: Rollback

- **WHEN** a person activates the retired version `2.3` with a reason
- **THEN** `2.3` is active, `2.4` is retired and a record exists

### Requirement: Only a draft that was never active can be deleted

A person with permission SHALL be able to delete a draft that was never active, with its battery
results. An active or retired version SHALL NOT be deletable, and the database SHALL refuse to
delete a version that a consumer run references.

#### Scenario: A discarded draft

- **WHEN** a person deletes draft `2.5`, which only the battery ran
- **THEN** the draft and its battery results are deleted

#### Scenario: A retired version

- **WHEN** a person tries to delete the retired version `2.3`
- **THEN** the operation is refused

### Requirement: A version travels between environments as a file

A person with permission SHALL be able to export a version as a readable `.agent` file and import it
in another environment. The import SHALL create a draft and SHALL carry only content, never the
shape.

#### Scenario: Import a new version

- **WHEN** a person imports `1.4` in an environment that has major version 1 but not `1.4`
- **THEN** `1.4` exists as a draft

#### Scenario: The version already exists

- **WHEN** the environment already has `1.4`
- **THEN** the import is refused, nothing changes, and the message says to change the version in the
  file

#### Scenario: Unknown agent or different shape

- **WHEN** the file names an agent, a major version or a shape that the environment does not have
- **THEN** the import is refused and the message names the difference
