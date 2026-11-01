## ADDED Requirements

### Requirement: Generic list and form behavior is written once

The behavior that every generated list and form share (search, filter, columns, export, create, edit,
delete, save) SHALL be described only in the general chapters, their general tours and their videos.
The chapter of a screen, its tour and its videos SHALL describe only what is specific to that screen:
its purpose, its fields and their values, its rules, and its own processes. A screen chapter SHALL
link to the general chapter instead of repeating a generic action.

#### Scenario: A screen chapter documents its fields, not the generic actions

- **WHEN** the authoring mechanism writes the chapter of a generated list and form screen
- **THEN** the chapter describes the fields of the form and the rules of the screen
- **AND** it links to the general chapter for searching, filtering, creating, editing and deleting

#### Scenario: A screen tour has only specific steps

- **WHEN** the authoring mechanism writes the tour of a screen whose elements are all generic
- **THEN** it writes no tour file for that screen
