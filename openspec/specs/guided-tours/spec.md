# guided-tours Specification

## Purpose
Shows a first-time user of a screen a short guided tour of its main elements, once, and lets the user
replay it on demand.

## Requirements

### Requirement: A screen may declare a guided tour

A screen MAY declare a guided tour in the authoring channel of the user manual: one file per language
at `cliter/<bc>/manual/<lang>/tours/<chapter>.yaml`, named after the chapter that documents the
screen. The file SHALL declare an ordered list of steps; each step SHALL carry a `target` (the full
value of a `data-tour` attribute), a `title` and a `text`, written in the language of its folder. The
manual compile SHALL attach the tour to its chapter, with the chapter id as the tour id, and SHALL
fail when a tour file has no chapter of the same name or a step has a missing or unknown field. The
tour of a screen SHALL be the tour of the chapter whose route is the screen. A step whose target is
not present on the screen SHALL be skipped and SHALL NOT break the tour.

#### Scenario: A tour file without its chapter fails the compile

- **WHEN** `cliter/tools/manual/es/tours/unknown.yaml` exists and no `unknown.md` chapter exists in
  `cliter/tools/manual/es/`
- **THEN** the compile fails and names the tour file

#### Scenario: A step with an unknown field fails the compile

- **WHEN** a step of a tour file declares a field other than `target`, `title` and `text`
- **THEN** the compile fails and names the file and the step

#### Scenario: The tour highlights each step in order

- **WHEN** the tour of the `tools` key-value list runs
- **THEN** each step highlights its target element in the declared order

#### Scenario: A missing target is skipped

- **WHEN** a step targets an element the user cannot see because of a permission
- **THEN** the tour moves on to the next step

### Requirement: A tour starts once per user and can be replayed

A screen with a tour SHALL start it on the first visit of a user. After the user finishes or closes
the tour, the screen SHALL NOT start it again on its own, on any device of that user. The help action
SHALL offer to replay the tour at any time.

#### Scenario: The tour does not repeat

- **WHEN** a user closed the tour of a screen and opens that screen again from another browser
- **THEN** the tour does not start on its own

#### Scenario: The user replays the tour

- **WHEN** the user chooses to replay the tour from the help action
- **THEN** the tour starts from its first step
