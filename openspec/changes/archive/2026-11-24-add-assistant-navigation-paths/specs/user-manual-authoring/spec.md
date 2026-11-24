## ADDED Requirements

### Requirement: Menu paths are written by the compile, never by hand

A chapter SHALL NOT write the menu path of its screen in its text: the compile writes it from the
navigation tree. A part of the path that the tree cannot know (a tab inside the screen) SHALL be
declared with a `nav:` marker that names translation keys, never as literal text. A step that begins
by reaching the screen SHALL begin on the screen instead.

#### Scenario: A chapter without a hand-written menu line

- **WHEN** the account chapter is written or reviewed
- **THEN** it holds no sentence of the form «Abre **…** en el menú **…**» or «Open **…** in the **…**
  menu»
- **AND** its compiled introduction shows the path of its screen

#### Scenario: A tab is declared, not written

- **WHEN** a chapter documents a task done in a tab of its screen
- **THEN** that section carries a `nav:` marker with the translation key of the tab label

### Requirement: A general chapter describes the controls of the application shell

The general chapters SHALL include, in every language of the manual, one chapter that describes the
controls of the application shell, one section per control, each declaring its full path with a
`nav:` marker: in the site header, the search, help, language, fullscreen, palette and theme
controls; in the profile menu, Account, User manual and Log out, each path starting with the name of
the profile menu. A control that an installation may hide SHALL be described as such.

#### Scenario: The language control has its section

- **WHEN** the manual is compiled in Spanish
- **THEN** a general chapter has a section about the language control whose path is `Idioma`

#### Scenario: The profile menu entries have their sections

- **WHEN** the manual is compiled in English
- **THEN** that chapter has one section each for `Account`, `User manual` and `Log out`, whose paths
  are `Profile menu > Account`, `Profile menu > User manual` and `Profile menu > Log out`

#### Scenario: The profile menu trigger carries the same name

- **WHEN** a user points at the button with the user's name at the foot of the sidebar
- **THEN** a tooltip shows `Profile menu` (es: `Menú del perfil`), the same text that starts the
  profile menu paths, and the accessible name of the button starts with the visible name and ends
  with that same text

#### Scenario: A control an installation may hide

- **WHEN** a reader opens the section about the palette control
- **THEN** it says that the control appears only when the installation offers it
