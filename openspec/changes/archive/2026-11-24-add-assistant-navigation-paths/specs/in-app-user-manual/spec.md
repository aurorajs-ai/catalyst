## MODIFIED Requirements

### Requirement: The build compiles the manual into derived JSON outputs

Each build of the application SHALL compile every installed manual file, per language, into two
derived outputs: `manual.<lang>.json` (one entry per section with its id, screen route, permission,
navigation path, title, sanitized HTML and plain text) and `manual-index.<lang>.json` (the reading
order). Each chapter of the reading order SHALL carry the guided actions declared for its screen route
in `blueprint/<bc>/actions.yaml`, resolved to the language of the output, and an empty list when the screen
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

#### Scenario: Every section carries its navigation path

- **WHEN** the manual is compiled in Spanish
- **THEN** every section of `manual.es.json` carries a navigation path, a list of the names the user
  follows to reach it
- **AND** a section of a general chapter that declares no navigation marker carries an empty list

## ADDED Requirements

### Requirement: The compile derives the navigation path of each screen from the navigation tree

The manual compile SHALL compute, for each chapter with a route, the path of its screen from the
navigation tree: the label of its sidebar group (when the group shows one), its parent items from the
outermost one, and its own item. Each name SHALL be resolved per language from the application's
translation files, so the path matches the menu the user sees. A missing translation key SHALL fail the
compile.

#### Scenario: A platform screen in Spanish

- **WHEN** the manual is compiled in Spanish and the account chapter declares the route `/iam/account`
- **THEN** each section of the account chapter carries the path `Plataforma`, `IAM`, `Cuentas`

#### Scenario: The same screen in English

- **WHEN** the manual is compiled in English
- **THEN** each section of the account chapter carries the path `Platform`, `IAM`, `Accounts`

#### Scenario: A business screen of the projects group

- **WHEN** a chapter declares the route of an item that the sidebar shows in its projects group
- **THEN** its path starts with the label of that group in the language of the output (`Proyectos` in
  Spanish)

#### Scenario: A group without a label

- **WHEN** a chapter declares the route of an item of a sidebar group that shows no label
- **THEN** its path starts with the outermost item, with no group name

#### Scenario: A missing translation fails the compile

- **WHEN** an item on the path of a chapter's screen has a translation key that the translation file
  of one language does not hold
- **THEN** the compile fails naming the key and the language

### Requirement: A section declares its own navigation with a marker

A section MAY carry the marker `<!-- nav: <translation key>[, <translation key>...] -->` on its own
line. Each key SHALL be resolved per language from the application's translation files, the first
segment of the key naming its translation scope. In a chapter with a route, the resolved names SHALL
be appended to the path of the screen; in a general chapter they SHALL be the full path of the
section. An unknown key, or a second marker in one section, SHALL fail the compile.

#### Scenario: A tab of a screen

- **GIVEN** the legal-entity chapter, whose screen path in Spanish is `Proyectos`, `Portal de
  Partners`, `Maestros`, `Sociedades`
- **WHEN** its section about contacts carries `<!-- nav: business-partner-portal.legal-entity.Contacts -->`
- **THEN** that section carries the path `Proyectos`, `Portal de Partners`, `Maestros`, `Sociedades`,
  `Contactos`
- **AND** the other sections of the chapter keep the screen path

#### Scenario: A control of the application shell

- **WHEN** a section of a general chapter carries `<!-- nav: navigation.Help -->` and the manual is
  compiled in Spanish
- **THEN** that section carries the path `Ayuda`

#### Scenario: An unknown key fails the compile

- **WHEN** a section carries `<!-- nav: navigation.DoesNotExist -->`
- **THEN** the compile fails naming the chapter, the key and the language

#### Scenario: Two markers in one section fail the compile

- **WHEN** one section carries two `nav:` markers
- **THEN** the compile fails naming the chapter and the section

### Requirement: The chapter shows the navigation path to its reader

The compiled HTML SHALL show the navigation path to the person who reads the chapter: at the start of
the introduction of every chapter with a route, and in place of each `nav:` marker, with the full path
of that section. The path SHALL be written in the language of the chapter, with a label from the
application's translation files, and SHALL reach the plain text of the section as well.

#### Scenario: The introduction of a screen chapter

- **WHEN** a user opens the account chapter in Spanish
- **THEN** its introduction starts with the path `Plataforma > IAM > Cuentas`

#### Scenario: The marker is replaced by the path

- **WHEN** a user opens the section about contacts of the legal-entity chapter in Spanish
- **THEN** the section shows `Proyectos > Portal de Partners > Maestros > Sociedades > Contactos` where the
  marker was, and never the marker itself

#### Scenario: A chapter without introduction text

- **WHEN** a chapter with a route has no text before its first H2
- **THEN** the compile gives it an introduction section that holds the path

### Requirement: The site header names its controls in the language of the user

Every control of the site header SHALL show its name, as tooltip or label, in the language the user
has chosen, from the application's translation files: search, help, language, fullscreen (and exit
fullscreen), palette and theme, and the options of the theme menu. No control or option SHALL show a
hard-coded English name.

#### Scenario: The header in Spanish

- **WHEN** a user whose language is Spanish hovers over the language control of the site header
- **THEN** the tooltip reads `Idioma`

#### Scenario: Fullscreen names its current action

- **WHEN** the application is in fullscreen and the user hovers over the fullscreen control in Spanish
- **THEN** the tooltip names the action of leaving fullscreen in Spanish

#### Scenario: The theme menu options in Spanish

- **WHEN** a user whose language is Spanish opens the theme menu of the site header
- **THEN** its options read `Claro`, `Oscuro` and `Sistema`
