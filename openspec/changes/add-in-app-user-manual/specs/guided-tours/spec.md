## Purpose

Shows a first-time user of a screen a short guided tour of its main elements, once, and lets the user
replay it on demand.

## ADDED Requirements

### Requirement: A screen may declare a guided tour

A screen MAY declare a guided tour as an ordered list of steps. Each step SHALL target one element by
its stable `data-tour` attribute and SHALL carry a translated title and text. A step whose target is
not present on the screen SHALL be skipped and SHALL NOT break the tour.

#### Scenario: The tour highlights each step in order

- **WHEN** the tour of the `iam` account list runs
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
