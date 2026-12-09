# assisted-form Specification

## Purpose

Lets the open form of the application describe itself to the assistant and accept a few writes from
it: a registry that holds the form currently open, reads a snapshot of its fields without the value
of masked ones, writes only fixed-option selectors with an exact option match, and focuses or
highlights a field until the user moves on.

## Requirements

### Requirement: An open form registers with the assisted-form registry

The frontend SHALL provide one registry of the form that is currently open. An open form that takes
part SHALL register itself with the registry when it opens and SHALL unregister when it closes. The
registry SHALL hold at most one open form at a time and SHALL expose, over that form, exactly three
operations: a snapshot, a validated patch and a focus. When no form is registered, each operation
SHALL report that there is no open form and SHALL change nothing.

#### Scenario: A form registers while open

- **WHEN** a form that takes part opens
- **THEN** the registry reports an open form and its snapshot, patch and focus act on that form

#### Scenario: Closing the form unregisters it

- **WHEN** the registered form closes
- **THEN** the registry reports no open form and a later patch changes nothing

#### Scenario: No open form

- **WHEN** a patch is requested while no form is registered
- **THEN** nothing is written and the caller is told there is no open form

### Requirement: The snapshot reports values, errors and empty required fields

The snapshot SHALL describe the open form with, for each field: its name, its current value, its
validation errors and whether it is required and still empty. The snapshot SHALL be computed from the
live state of the form on each call and SHALL NOT be cached by the registry.

#### Scenario: Values, errors and empty required fields

- **GIVEN** an open form with a filled optional field, an invalid field and an empty required field
- **WHEN** the snapshot is taken
- **THEN** it carries the value of the filled field, the errors of the invalid field and marks the
  empty required field as required and empty

#### Scenario: The snapshot follows later edits

- **WHEN** the user changes a field and the snapshot is taken again
- **THEN** the new snapshot carries the new value

### Requirement: The snapshot never carries the value of a masked or excluded field

For a field of type `password` or `encrypted`, and for a field whose property declares
`hasAssistant: false`, the snapshot SHALL carry only its state (errors, required and empty) and SHALL
NOT carry its value, whatever the user has typed. This SHALL hold even when the module declares
`hasAssistant: true`. A field of any other type SHALL carry its value.

#### Scenario: A password field is reported without its value

- **GIVEN** an open form with a `password` field the user has filled
- **WHEN** the snapshot is taken
- **THEN** the field appears with its state and without any value

#### Scenario: An encrypted field is reported without its value

- **GIVEN** an open form with an `encrypted` field the user has filled
- **WHEN** the snapshot is taken
- **THEN** the field appears with its state and without any value

#### Scenario: A field excluded by the YAML is reported without its value

- **GIVEN** a module with `hasAssistant: true` whose property `internalNote` declares
  `hasAssistant: false`
- **WHEN** the snapshot of its open form is taken
- **THEN** `internalNote` appears with its state and without any value, and every other field of a
  non-masked type carries its value

### Requirement: A patch writes only values that the open form accepts

A patch SHALL write each given value into its field of the open form only when the field exists and
the value is among the options that field accepts in the open form: for an `enum` field, one of its
declared options; for a `boolean` field, `true` or `false`. A value that is not among them, a field
that does not exist in the open form, and a field that is not a fixed-option selector SHALL be
dropped without error and without writing anything else. A field that is disabled in the open form SHALL be dropped too. A field that a patch writes SHALL be marked dirty, so the form can be saved. A patch SHALL NOT submit, save or delete,
and SHALL NOT write the value of a `password` or `encrypted` field.

#### Scenario: A valid option is written

- **GIVEN** an open form with an `enum` field `priority` of options `normal` and `express`
- **WHEN** a patch gives `priority: express`
- **THEN** the field holds `express` and nothing is submitted

#### Scenario: A value outside the options is dropped

- **WHEN** a patch gives `priority: urgent`, which is not an option of the field
- **THEN** the field keeps its previous value and the patch reports it as dropped

#### Scenario: A field of the wrong kind is dropped

- **WHEN** a patch gives a value for a text field, a relation field or a `password` field
- **THEN** the field keeps its previous value

#### Scenario: A disabled field is dropped

- **GIVEN** an open form whose field `tier` is disabled
- **WHEN** a patch gives a valid option for `tier`
- **THEN** the field keeps its value, is not dirty and the patch reports it as dropped

#### Scenario: A written field is dirty

- **WHEN** a patch writes `priority`
- **THEN** the field and the form are dirty

#### Scenario: A field that does not exist is dropped

- **WHEN** a patch names a field the open form does not have
- **THEN** nothing is written for it and the other valid values of the same patch are still written

### Requirement: Focus puts the cursor on a field or highlights it

The focus operation SHALL, for a text or relation field, move the keyboard focus to the field's
control, and SHALL, for a fixed-option selector, highlight the field's control. It SHALL use the
public Signal Forms API and SHALL NOT require any new id or `data-*` attribute on the generated
markup. At most one field SHALL be highlighted at a time. Focusing a field that does not exist in
the open form SHALL change nothing.

#### Scenario: Focus on a text field

- **WHEN** the focus operation targets a text field of the open form
- **THEN** the keyboard focus is on that field's control

#### Scenario: Highlight of a selector

- **WHEN** the focus operation targets an `enum` or `boolean` field
- **THEN** that field's control is highlighted

#### Scenario: A patched field is highlighted

- **WHEN** a patch writes a field successfully
- **THEN** the written field is highlighted

### Requirement: A highlight is removed by four events and by no timer

A highlight SHALL be removed exactly when one of these happens: the value of the highlighted field
changes; another field is highlighted; the user sends another question to the assistant; the form
closes. A highlight SHALL NOT be removed by the passing of time.

#### Scenario: The value changes

- **GIVEN** a highlighted field
- **WHEN** the user changes its value
- **THEN** the highlight is removed

#### Scenario: Another field is highlighted

- **GIVEN** a highlighted field
- **WHEN** another field is highlighted
- **THEN** the first highlight is removed and only the second remains

#### Scenario: Another question is sent

- **GIVEN** a highlighted field
- **WHEN** the user sends another question to the assistant
- **THEN** the highlight is removed

#### Scenario: The form closes

- **GIVEN** a highlighted field
- **WHEN** the form closes
- **THEN** the highlight is removed

#### Scenario: Time does not remove it

- **GIVEN** a highlighted field and none of the four events has happened
- **WHEN** any amount of time passes
- **THEN** the field is still highlighted
