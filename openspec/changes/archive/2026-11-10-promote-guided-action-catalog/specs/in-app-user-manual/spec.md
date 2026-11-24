## MODIFIED Requirements

### Requirement: The build compiles the manual into derived JSON outputs

Each build of the application SHALL compile every installed manual file, per language, into two
derived outputs: `manual.<lang>.json` (one entry per section with its id, screen route, permission,
title, sanitized HTML and plain text) and `manual-index.<lang>.json` (the reading order). Each chapter
of the reading order SHALL carry the guided actions declared for its screen route in
`blueprint/<bc>/actions.yaml`, resolved to the language of the output, and an empty list when the screen
declares none. The HTML SHALL be sanitized once, at compile time. Both outputs SHALL be build outputs
that are never edited by hand and never committed (HR-ARTIFACTS-001).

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

- **WHEN** `blueprint/tools/actions.yaml` declares `create-key-value` for `/tools/key-value` and the
  manual is compiled in English
- **THEN** the key-value chapter of `manual-index.en.json` carries that action with the label "Create
  a key-value"
- **AND** a chapter whose screen declares no action carries an empty list
