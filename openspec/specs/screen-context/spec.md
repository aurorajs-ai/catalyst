# screen-context Specification

## Purpose
Lets the components of a screen publish what that screen shows, by sections of a closed vocabulary,
so the assistant can answer about the open record without any component knowing the assistant.

## Requirements

### Requirement: A screen publishes its context by contributions

A component SHALL publish part of its screen's context by contributing one or more sections under the
screen id (`<bc>.<module>`, the chapter-id convention), from its injection context. Its contribution
SHALL be withdrawn when the component is destroyed. A screen publishes nothing unless a component
contributes by hand: nothing is inferred from a module, a route or a form.

#### Scenario: Two components of one screen share it

- **GIVEN** the detail of a screen contributes `status`, `issues` and `actions`
- **AND** its child form contributes `facts` and `rows` under the same screen id
- **WHEN** the context is read
- **THEN** it carries the five sections under that screen id

#### Scenario: A destroyed component withdraws its sections

- **GIVEN** a screen whose detail and form contributed sections
- **WHEN** the user leaves the screen and both components are destroyed
- **THEN** reading the context returns nothing

#### Scenario: A screen without contributions publishes nothing

- **WHEN** the context is read on a screen whose components contribute nothing
- **THEN** it returns nothing, even if that screen registers a form

### Requirement: Two contributions of one section fail visibly

A contribution SHALL fail with an error, at the moment it is made, when the section it contributes is
already held, or when it names a screen id other than the one already registered. Sections SHALL never
be merged silently.

#### Scenario: The same section contributed twice

- **GIVEN** a component contributed `facts` for a screen
- **WHEN** another component contributes `facts` for the same screen
- **THEN** the second contribution throws an error naming the section and the screen id

#### Scenario: A contribution for another screen

- **GIVEN** a component contributed sections for screen `a.b`
- **WHEN** a component contributes for screen `c.d` while `a.b` is still registered
- **THEN** that contribution throws an error naming both screen ids

#### Scenario: A section can be contributed again after it was withdrawn

- **GIVEN** a component contributed `facts` and was destroyed
- **WHEN** a new component contributes `facts` for the same screen
- **THEN** the contribution succeeds

### Requirement: The context uses a closed vocabulary of five sections

The context SHALL be made only of five optional sections: `status` (record state), `issues`
(labels), `actions` (label, whether the screen shows it, missing conditions), `facts` (label and value)
and `rows` (tables with a label, a total count and only their warned rows). Every label and value SHALL
be translated text. No other section SHALL be accepted.

#### Scenario: Labels arrive translated

- **GIVEN** the active language is Spanish
- **WHEN** a screen's context is read
- **THEN** its labels, values, condition names and warnings are the Spanish texts the screen shows

#### Scenario: A table keeps its count and only its warned rows

- **GIVEN** a table of 12 rows of which 2 carry warnings
- **WHEN** its section is read
- **THEN** it carries a count of 12 and exactly those 2 rows, each with its warning texts

### Requirement: The context is read when it is asked for

Reading the context SHALL evaluate every contributed section at that moment, so it reflects the live
screen; it SHALL keep no copy between reads. Reading SHALL change nothing on the screen.

#### Scenario: A change on the screen shows in the next read

- **GIVEN** a screen whose `status` section reads the state of the record
- **WHEN** the record changes state and the context is read again
- **THEN** the second read carries the new state
