# guided-tours Specification

## Purpose
Shows a first-time user of a screen a short guided tour of its main elements, once, and lets the user
replay it on demand.

## Requirements

### Requirement: A screen may declare a guided tour

A screen MAY declare a guided tour in the authoring channel of the user manual: one file per language
at `blueprint/<bc>/manual/<lang>/tours/<chapter>.yaml`, named after the chapter that documents the
screen. The file SHALL declare an ordered list of steps; each step SHALL carry a `target` (the full
value of a `data-tour` attribute), a `title` and a `text`, written in the language of its folder. The
manual compile SHALL attach the tour to its chapter, with the chapter id as the tour id and the
chapter title as the tour title, and SHALL fail when a tour file has no chapter of the same name or a
step has a missing or unknown field. The own tour of a screen SHALL be the tour of the chapter whose
route is the screen. A step whose target is not present on the screen SHALL be skipped and SHALL NOT
break the tour.

#### Scenario: A tour file without its chapter fails the compile

- **WHEN** `blueprint/tools/manual/es/tours/unknown.yaml` exists and no `unknown.md` chapter exists in
  `blueprint/tools/manual/es/`
- **THEN** the compile fails and names the tour file

#### Scenario: A step with an unknown field fails the compile

- **WHEN** a step of a tour file declares a field other than `target`, `title` and `text`
- **THEN** the compile fails and names the file and the step

#### Scenario: A screen tour that declares a screen kind fails the compile

- **WHEN** a tour file under `blueprint/<bc>/manual/<lang>/tours/` declares `screen`
- **THEN** the compile fails and names the file

#### Scenario: The tour highlights each step in order

- **WHEN** the own tour of a list screen runs
- **THEN** each step highlights its target element in the declared order

#### Scenario: A missing target is skipped

- **WHEN** a step targets an element the user cannot see because of a permission
- **THEN** the tour moves on to the next step

### Requirement: A tour starts once per user and can be replayed

When a user opens a screen, the screen SHALL start, as one walk-through, every tour that applies to
it and that the user has not seen yet: first the general tour, then the own tour of the screen. When
the user finishes or closes that walk-through, every tour in it SHALL count as seen, and the screen
SHALL NOT start a seen tour again on its own, on any device of that user. The help panel SHALL show,
below its search box, a section titled "Guided tours" that lists every tour that applies to the
current screen, by its title, and SHALL replay the one the user chooses, from its first step. When no
tour applies to the screen, the help panel SHALL NOT show that section.

#### Scenario: The tour does not repeat

- **WHEN** a user closed the tour of a screen and opens that screen again from another browser
- **THEN** the tour does not start on its own

#### Scenario: The first list shows the general and the own steps together

- **WHEN** a user who saw no tour opens a list screen whose chapter declares an own tour
- **THEN** one walk-through shows the steps of the general list tour and then the steps of the
  own tour of that screen
- **AND** after the user closes it, both tours count as seen

#### Scenario: A later list shows only its own steps

- **WHEN** a user who saw the general list tour opens another list screen for the first time
- **THEN** only the own tour of that screen starts
- **AND** when that screen has no own tour, no tour starts

#### Scenario: The user replays the tour

- **WHEN** the user opens the help panel on a list screen with an own tour and chooses the general
  list tour in its "Guided tours" section
- **THEN** the section lists the general list tour and the own tour by their titles
- **AND** only the general list tour starts, from its first step

#### Scenario: No tour, no section

- **WHEN** the user opens the help panel on a screen to which no tour applies
- **THEN** the help panel shows no "Guided tours" section

### Requirement: General tours explain every list and every form once

The general chapters of the manual MAY declare one tour per language for each screen kind, in
`docs/manual/<lang>/tours/<chapter>.yaml`, named after its general chapter. A general tour SHALL
declare its screen kind, `list` or `form`, and each step SHALL target an element by its role, one of
`header`, `help`, `main-action`, `filter`, `table` or `save`, so that one tour fits every generated
screen of that kind. The `help` role SHALL be carried by the help action of the site header, the same
element on every screen. Its id SHALL be `general.<kind>`, the same in every language. A general tour
SHALL apply to a screen of its kind: a `form` screen shows `save`; a `list` screen shows `table` and
no `save`, so a list embedded in a form page does not make that page a list. The compile SHALL fail when a general tour has no screen kind, an unknown kind, a role
outside the list, or when two general tours of one language declare the same kind.

#### Scenario: The general list tour runs on a generated list

- **WHEN** a user opens a generated list screen for the first time and has not seen `general.list`
- **THEN** the general list tour highlights the filter, the table and the main action of that screen

#### Scenario: The general form tour runs on a form page

- **WHEN** a user opens a form page for the first time and has not seen
  `general.form`
- **THEN** the general form tour highlights the header and the save button of that form

#### Scenario: The help step highlights the site-header help action

- **WHEN** the general list tour reaches its `help` step on any list screen
- **THEN** it highlights the help action of the site header

#### Scenario: A general tour is seen once in every language

- **WHEN** a user saw the general list tour in Spanish and switches the application to English
- **THEN** the general list tour does not start again on its own

#### Scenario: A general tour with an unknown role fails the compile

- **WHEN** a step of a general tour targets `toolbar`
- **THEN** the compile fails and names the file and the step

#### Scenario: A general tour without a screen kind fails the compile

- **WHEN** a tour file under `docs/manual/<lang>/tours/` does not declare `screen`
- **THEN** the compile fails and names the file
