# agent-definition-file Specification

## Purpose
Lets a developer declare an agent that code calls in one readable file, and guarantees that the
code, the database and the file agree on the shape of its input and output.

## Requirements

### Requirement: An agent called from code is declared in one file

An agent called from code SHALL be declared in `blueprint/<bc>/agents/<agent>.agent`, a YAML file.
It SHALL declare the agent code, the major version, the input fields, the output fields and the
initial content: provider, model, effort, maximum tokens, system prompt, message template and field
descriptions. It SHALL NOT hold credentials.

#### Scenario: A complete file

- **WHEN** a file declares its code, major version, shape and initial content
- **THEN** the generator accepts it

### Requirement: Output fields declare how they are compared

Each output field SHALL declare its comparator: `exact`, `number` with a tolerance, `date`,
normalized `text`, `containsAll` or `none`. A list of objects SHALL declare the fields that match
its items, or be matched by position.

#### Scenario: A keyed list

- **WHEN** a list of `{ code, value }` declares that `code` matches its items
- **THEN** two lists with the same entries in a different order are equal

#### Scenario: An unknown comparator

- **WHEN** a field declares a comparator that does not exist
- **THEN** the generator fails and names the file and the field

### Requirement: A field can be marked as not stored

An input or output field SHALL be able to declare that its value is not stored.

#### Scenario: The mark reaches the run record

- **WHEN** a field declares that it is not stored and the agent runs
- **THEN** the run record holds no value for that field

### Requirement: The generator validates the file and emits its types

`catalyst generate back agent --name=<bc>/<agent>` SHALL validate the file and emit the TypeScript
input and output types, the JSON Schema and the registered definition. It SHALL write nothing when
the file is not valid.

#### Scenario: The type follows the file

- **WHEN** the file declares the output field `header.total` as a number and the generator runs
- **THEN** code that reads `header.total` as a text does not compile

#### Scenario: The template names an unknown input

- **WHEN** the message template uses a field that the input does not declare
- **THEN** the generator fails, names the field and writes nothing

### Requirement: The boot registers a new major version

At boot the backend SHALL register each declared major version that the database does not have, and
SHALL seed its minor version `.0` as active from the initial content of the file.

#### Scenario: First boot

- **WHEN** the backend boots with an agent the database does not have
- **THEN** version `1.0` exists, is active and holds the content of the file

#### Scenario: Several instances boot together

- **WHEN** two instances boot at the same time with a new agent
- **THEN** both boots succeed and one version `1.0` exists

### Requirement: The boot never overwrites content

For a registered major version with the same shape, the boot SHALL change no version, whatever
initial content the file holds.

#### Scenario: Content edited in Aurora

- **WHEN** version `1.3` is active and the backend boots with a file whose prompt changed
- **THEN** version `1.3` stays active and unchanged

### Requirement: A changed shape without a new major version fails the boot

When the declared shape of a registered major version differs from the registered one, the boot
SHALL fail with an error that names the agent, the major version and the next major version to
declare. Descriptions, comparators and content SHALL NOT count as shape.

#### Scenario: A field was renamed

- **WHEN** a file with major version 1 renames `total` to `totalAmount` after version 1 was
  registered
- **THEN** the boot fails and the message asks to declare major version 2

#### Scenario: A description changed

- **WHEN** only the description of a field changes in the file
- **THEN** the boot succeeds
