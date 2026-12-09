# command-palette Specification

## Purpose
Lets the user of the admin application type an intention in one box and go there: run a guided
action, open a screen, read a manual section or ask the assistant, without knowing where each one
lives.

## Requirements

### Requirement: The palette opens from the keyboard and from the site header

The admin layout SHALL offer a command palette on every screen. It SHALL open with `Cmd+K` on macOS
and with `Ctrl+K` on other systems, and with a trigger in the site header placed next to the help
action. The trigger SHALL show the shortcut of the user's system. The palette SHALL open as a dialog
over the current screen, with the search box focused, and closing it SHALL return the user to the
screen with its state.

#### Scenario: The shortcut opens the palette

- **WHEN** a user on macOS presses `Cmd+K` on the `iam` account list
- **THEN** the palette opens with the search box focused
- **AND** the list keeps its state behind the palette

#### Scenario: The trigger shows the shortcut of the system

- **WHEN** a user on Windows opens any screen
- **THEN** the site header shows the palette trigger with `Ctrl K` next to the help action

#### Scenario: Escape closes the palette

- **WHEN** the user presses `Escape` with the palette open
- **THEN** the palette closes and the screen is shown as it was

### Requirement: Results are grouped in a fixed order

The palette SHALL show its results in groups, in this order: "Actions", "Go to", "Manual". A group
with no result SHALL NOT be shown. When the box holds text and the assistant is available, the last
row SHALL be "Ask the assistant: «<text>»", after every group. The keyboard SHALL move through the
rows in the order they are shown, and `Enter` SHALL choose the selected row.

#### Scenario: The groups follow the fixed order

- **WHEN** the user types "clave" and results exist for actions, navigation and manual
- **THEN** the palette shows "Actions", then "Go to", then "Manual"
- **AND** "Ask the assistant: «clave»" is the last row

#### Scenario: An empty group is not shown

- **WHEN** the user types a text that matches no guided action
- **THEN** the palette shows no "Actions" group

### Requirement: With an empty box the palette shows the current screen

With an empty search box, the palette SHALL show one section "On this screen" with the manual
chapter of the screen behind the palette and the guided actions declared for that screen that the
user may open. The chapter of the screen SHALL be resolved as the global help action resolves it (the
longest chapter route that the address equals or continues with `/`). The section SHALL be absent
when the screen has neither a chapter nor an action. Typing SHALL replace the section with the
grouped results, and emptying the box SHALL show it again.

#### Scenario: A screen with a chapter and an action

- **WHEN** the user opens the palette on `/tools/key-value` with an empty box
- **THEN** "On this screen" shows the key-value chapter and the action "Create a key-value"

#### Scenario: A form resolves to the chapter of its screen

- **WHEN** the user opens the palette while editing an account at `/iam/account/edit/<id>`
- **THEN** "On this screen" shows the account chapter

#### Scenario: Typing replaces the section

- **WHEN** the user types "cuenta" after opening the palette on `/tools/key-value`
- **THEN** "On this screen" is no longer shown and the grouped results are

### Requirement: Actions and navigation match without accents or case

The "Actions" and "Go to" groups SHALL match the typed text against the label of each entry ignoring
letter case and diacritics, and SHALL keep an entry only when its label contains every word of the
text. For a "Go to" entry, the label is the titles of its groups followed by its own title, so a
text that names a group lists the screens of that group. The order of the entries inside each group
SHALL be the order of their declaration.

#### Scenario: A text without accents finds an accented label

- **WHEN** the user types "configuracion"
- **THEN** "Go to" lists the entry "Configuración"

#### Scenario: Every word must match

- **WHEN** the user types "crear clave"
- **THEN** "Actions" lists "Crear una clave-valor" and no action whose label lacks either word

#### Scenario: Naming a group lists its screens

- **WHEN** the user types "motor de re"
- **THEN** "Go to" lists every screen of the "Motor de reglas" group, each one with its groups as
  context

### Requirement: An action opens its screen and, for a creation, its form

The "Actions" group SHALL list the guided actions declared for the screens the user may open, under
their declared label in the language of the application. Choosing one SHALL close the palette and
navigate to the declared route; for an action of kind `create` it SHALL also open the creation form
of that screen. The palette SHALL NOT start a guided tour, SHALL NOT fill any field, and SHALL NOT
submit or save anything (implements BR-TOOLS-ASSISTANT-USAGE-002).

#### Scenario: A creation action opens the empty form

- **WHEN** the user chooses "Create a key-value" in the palette
- **THEN** the application shows the key-value creation form, empty
- **AND** nothing is saved until the user presses save

#### Scenario: An action of a forbidden screen is not listed

- **WHEN** a user without the permission of the key-value screen types "clave"
- **THEN** "Actions" does not list "Create a key-value"

#### Scenario: No tour starts from the palette

- **WHEN** the user chooses an action that declares a tour
- **THEN** the screen opens and the declared tour does not start

### Requirement: "Go to" lists the navigation the user may see

The "Go to" group SHALL list the screens of the sidebar navigation that the sidebar shows to the
user, with the same titles and the same permission filtering, each one with the titles of its groups
as context. Choosing one SHALL close the palette and navigate to its address.

#### Scenario: A screen hidden in the sidebar is not listed

- **WHEN** a user without the permission of the `iam` account screen types "cuenta"
- **THEN** "Go to" does not list the account screen

#### Scenario: Choosing a screen navigates to it

- **WHEN** the user chooses the key-value screen in "Go to"
- **THEN** the application shows `/tools/key-value`

### Requirement: Manual results open the help panel at their section

The "Manual" group SHALL list the results of the manual search for the typed text, which already
respect the screen permissions of the user. Choosing a result SHALL close the palette and open the
help panel on the chapter of the result with its section in view. Choosing the chapter of "On this
screen" SHALL open the help panel on that chapter.

#### Scenario: A manual result opens its section

- **WHEN** the user chooses the result "Crear una cuenta" in the palette
- **THEN** the help panel shows the account chapter with the section "Crear una cuenta" in view

### Requirement: The Manual group shows three results and leads to the manual

The "Manual" group SHALL show its first three results. Under them, one line SHALL show "Show more"
on the left, only when more results exist, and "Go to the manual" on the right. Both SHALL be
reachable with the arrow keys like any other row. Choosing "Show more" SHALL show every result, keep
the palette open and highlight the first result it reveals; a new text SHALL collapse the group
again. Choosing "Go to the manual" SHALL close the palette and open the manual page.

#### Scenario: More than three results

- **WHEN** the manual search returns five results
- **THEN** the group shows three of them, then "Show more" and "Go to the manual"

#### Scenario: Show more reveals the rest

- **WHEN** the user chooses "Show more"
- **THEN** the group shows the five results, "Show more" disappears and the fourth result is
  highlighted

### Requirement: The last row asks the assistant

When the box holds text and the assistant is available to the user, the palette SHALL show as its last
row "Ask the assistant: «<text>»". Choosing it SHALL close the palette, open the assistant chat and
send the text as a question. The row SHALL NOT be shown when the application has no assistant, when
the assistant is switched off, or when the user lacks its permission.

#### Scenario: The row sends the question to the chat

- **WHEN** the user types "cómo creo una clave" and chooses the assistant row
- **THEN** the assistant chat opens and shows "cómo creo una clave" as the user's question

#### Scenario: No assistant, no row

- **WHEN** the assistant is switched off and the user types any text
- **THEN** the palette shows no assistant row
