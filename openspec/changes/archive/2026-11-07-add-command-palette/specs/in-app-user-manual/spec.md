## MODIFIED Requirements

### Requirement: The build compiles the manual into derived JSON outputs

Each build of the application SHALL compile every installed manual file, per language, into two
derived outputs: `manual.<lang>.json` (one entry per section with its id, screen route, permission,
title, sanitized HTML and plain text) and `manual-index.<lang>.json` (the reading order). Each chapter
of the reading order SHALL carry the guided actions declared for its screen route, resolved to the
language of the output, and an empty list when the screen declares none. The HTML SHALL be sanitized
once, at compile time. Both outputs SHALL be build outputs that are never edited by hand and never
committed (HR-ARTIFACTS-001).

#### Scenario: The outputs are regenerated on every build

- **WHEN** a manual file changes and the application is built
- **THEN** `manual.<lang>.json` carries the changed section
- **AND** `git status` does not list either output

#### Scenario: Unsafe markup does not reach the outputs

- **WHEN** a manual file contains a `<script>` element or an `on*` event attribute
- **THEN** the compiled HTML of that section contains neither

#### Scenario: Section ids are stable

- **WHEN** the manual is compiled twice from the same sources
- **THEN** every section keeps the same id

#### Scenario: A chapter carries the actions of its screen

- **WHEN** `blueprint/tools/manual/actions.yaml` declares `create-key-value` for `/tools/key-value` and the
  manual is compiled in English
- **THEN** the key-value chapter of `manual-index.en.json` carries that action with the label "Create
  a key-value"
- **AND** a chapter whose screen declares no action carries an empty list

## ADDED Requirements

### Requirement: The application reads the guided actions with the manual index

The manual index that the application loads for the user SHALL carry, per chapter, the guided actions
of its screen, and only for the chapters the user may read, so an action of a screen the user may not
open never reaches the application. Running a guided action SHALL be a capability of the framework,
available to every part of the application that shows actions: it SHALL navigate to the declared
route, open the creation form for an action of kind `create`, and start the declared tour only when
the caller asks for it. It SHALL NOT submit or save anything (implements
BR-TOOLS-ASSISTANT-USAGE-002).

#### Scenario: The index carries the actions of a readable chapter

- **WHEN** a user with the permission of the key-value screen loads the manual index
- **THEN** the key-value chapter carries the action `create-key-value`

#### Scenario: A forbidden chapter brings no action

- **WHEN** a user without the permission of the key-value screen loads the manual index
- **THEN** no chapter of the index carries `create-key-value`

#### Scenario: An application without the assistant runs actions

- **WHEN** an application without the `tools` bounded context shows a guided action of another
  bounded context and the user chooses it
- **THEN** the application navigates to its screen and, for a creation, opens its form
