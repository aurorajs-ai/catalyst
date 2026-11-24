# tools-assistant-guided-actions Specification

## Purpose

Lets the manual assistant take the user to the screen that solves their question — open it, open
its creation form and start its tour — using only the actions each screen declares, and never saving
anything on the user's behalf.

## Requirements

### Requirement: Each screen declares its guided actions

A screen SHALL offer guided actions only through an explicit declaration in the guided-action catalog
of its bounded context, `blueprint/<bc>/actions.yaml`, one file per bounded context. The catalog is one of
the three pieces of a bounded context, next to `<module>.module.yaml` (data model and generated
screens) and `processes.yaml` (business processes). Each declared action SHALL carry a stable id, the
route of its screen, a kind (open the screen, open its creation form), an optional tour id and a
translated label, and no other key: a declaration that carries any other key, `prefill` included,
SHALL fail the manual compile naming the action. The same declarations SHALL feed the assistant and
the command palette; neither SHALL offer an action that is not declared. A screen that declares no
action SHALL offer none; the runtime SHALL NOT infer actions from routes, forms or tours. An entry the
generator seeds into the catalog is a declaration like any other: it is read only through the file,
and a person may edit or delete it (implements BR-TOOLS-ASSISTANT-USAGE-002).

#### Scenario: A screen without declaration offers nothing

- **WHEN** the assistant cites a section of a screen that declares no guided action
- **THEN** the answer carries no action for that screen

#### Scenario: An invalid declaration fails the build

- **WHEN** a declared action names a route outside the navigation tree
- **THEN** the manual compile fails naming the action and the route

#### Scenario: The palette offers the same declaration

- **WHEN** a user who may open the key-value screen types "clave" in the command palette
- **THEN** the palette lists the declared action `create-key-value` under the same label the
  assistant shows

#### Scenario: The catalog is read from the bounded context folder

- **WHEN** `blueprint/tools/actions.yaml` declares `create-key-value` and the manual is compiled
- **THEN** the compiled key-value chapter carries `create-key-value`

#### Scenario: A prefill key in the catalog fails the compile

- **WHEN** an action of `blueprint/tools/actions.yaml` declares a `prefill` key
- **THEN** the manual compile fails naming the action and the unknown key `prefill`

### Requirement: The model chooses only among declared actions the user may open

The backend SHALL send the provider only the actions declared for the sections it sends, and only
those whose screen permission the account holds. The model's choice SHALL be validated against the
declarations sent: an unknown action id or an action of a screen the account may not open SHALL be
dropped from the response, and the answer SHALL still be returned. When the model gives prefill
values with an action, the backend SHALL keep a value only when its field is in the compiled
`prefill` list of that action (see "A compiled creation action carries the fields the assistant may
fill"); a value for any other field SHALL be dropped, and the action and the answer SHALL still be
returned. The backend SHALL return the kept values with the action.

#### Scenario: An undeclared action is dropped

- **WHEN** the provider returns an action id that no screen declares
- **THEN** the response carries the answer without that action

#### Scenario: An action of a forbidden screen is dropped

- **WHEN** the provider returns a declared action whose screen permission the account does not hold
- **THEN** the response carries the answer without that action

#### Scenario: A prefill field in the compiled list is kept

- **GIVEN** the compiled action `create-order` carries a prefill with the fields `priority` and `isUrgent`
- **WHEN** the provider returns `create-order` with `priority: express`
- **THEN** the response carries the action with `priority: express`

#### Scenario: A prefill field outside the compiled list is dropped

- **GIVEN** the compiled action `create-order` carries a prefill with the fields `priority` and `isUrgent`
- **WHEN** the provider returns `create-order` with `priority: express` and `reference: A-1`
- **THEN** the response carries the action with `priority: express` only, and the answer is still
  returned

#### Scenario: An action with an empty prefill list carries no values

- **GIVEN** the compiled action declares `prefill: []`
- **WHEN** the provider returns that action with any prefill value
- **THEN** the response carries the action without values

### Requirement: A response that declares NOT_FOUND offers no action

The assistant SHALL instruct the model to choose no action whenever it declares coverage `NOT_FOUND`:
an answer that found nothing in the manual never sends the user to a screen, so its action list is
empty.

#### Scenario: The model is told to offer no action with NOT_FOUND

- **GIVEN** a question whose candidate sections carry an offered action, such as opening the reports
- **WHEN** the assistant builds the request to the model
- **THEN** the system prompt tells the model to choose no action when it declares `NOT_FOUND`
- **AND** no code drops an action the model still chooses: the instruction is the only control, and
  the contract battery measures how the model follows it

### Requirement: The assistant never submits or saves a form

No guided action SHALL submit, save or delete anything. Executing an action SHALL at most navigate,
open a creation form, start a tour and prefill the fields of the action's compiled `prefill` list.
Saving SHALL need the user's own confirmation on the screen.

#### Scenario: An opened form waits for the user

- **WHEN** the user runs an action that opens a creation form and carries no prefill values
- **THEN** the form is shown empty and nothing is saved until the user presses save

#### Scenario: A prefilled form still waits for the user

- **WHEN** the user runs an action that opens a creation form and carries prefill values
- **THEN** the form is shown with those fields filled and nothing is saved until the user presses
  save

### Requirement: Navigate, open the form and start the tour

The chat SHALL show each validated action under its declared label, with a control that goes to the
screen and, only when the action declares a tour, a second control that goes to the screen with the
guide. Either control SHALL navigate to the declared route and open the creation form when the kind
says so, without reloading the application. Only the guide control SHALL start the declared tour.
When the action carries prefill values, either control SHALL, after opening the form, wait for the
form to register with the assisted-form registry and then patch the values; a value that is not
among the options of the open form SHALL be dropped by the patch. The command palette SHALL run the
same actions without any prefill.

#### Scenario: The user runs an action with the guide

- **WHEN** the user chooses the guide of an action that opens the account creation form and declares
  its tour
- **THEN** the application shows the account creation form and the tour of that screen starts

#### Scenario: The user runs an action without the guide

- **WHEN** the user chooses to go to the screen of an action that declares a tour
- **THEN** the application shows the screen, and the declared tour does not start

#### Scenario: An action without a tour offers no guide

- **WHEN** the chat shows an action that declares no tour
- **THEN** the action offers only the control that goes to the screen

#### Scenario: The model does not invent the tour

- **WHEN** the provider names a tour that the chosen action does not declare
- **THEN** the declared tour of the action runs, or none when it declares none

#### Scenario: The form is prefilled once it registers

- **GIVEN** an action that opens a creation form and carries `priority: express`
- **WHEN** the user runs it
- **THEN** the form opens, registers, and `priority` holds `express` and is highlighted

#### Scenario: A value outside the open form's options is dropped

- **GIVEN** an action that carries `priority: urgent` and the open form has no option `urgent`
- **WHEN** the user runs it
- **THEN** the form opens with `priority` unchanged

#### Scenario: A form that never registers is not patched

- **WHEN** the user runs an action with prefill values and the opened form does not register
- **THEN** the form is shown unchanged and nothing is written

#### Scenario: The command palette does not prefill

- **WHEN** the user runs a guided action from the command palette
- **THEN** the form opens with no field prefilled

### Requirement: A compiled creation action carries the fields the assistant may fill

The manual compile SHALL write on every compiled guided action a `prefill` list with one entry per
field the assistant may fill in its form, in the order the module declares its properties. Each entry
SHALL carry the field name and the options the field accepts: for an `enum` property, its declared
`enumOptions` in declaration order; for a `boolean` property, `true` and `false`, written as the texts
`'true'` and `'false'`. For an action of kind `create` whose route is `/<bc>/<module>`, the list SHALL
be computed from `blueprint/<bc>/<module>.module.yaml`: when the module declares `hasAssistant: true`, it
SHALL hold every property of type `enum` or `boolean` that is not `readOnly: true` and does not declare
`hasAssistant: false`. An `enum` property that declares no `enumOptions`, or an empty list, SHALL NOT
be in the list: the compile SHALL NOT invent options. The list SHALL be empty for an action of kind
`open`, for a module that does not declare `hasAssistant: true`, and for a route with no module YAML. A
property of type `password` or `encrypted` SHALL never be in the list. The catalog SHALL NOT declare
the list (see "Each screen declares its guided actions"); the module YAML is its only source.

#### Scenario: A module that collaborates with the assistant lists its fixed-option fields

- **GIVEN** `blueprint/alpha/order.module.yaml` declares `hasAssistant: true`, an `enum` property
  `priority`, a `boolean` property `isUrgent` and a `varchar` property `reference`
- **AND** `blueprint/alpha/actions.yaml` declares the `create` action `create-order` for `/alpha/order`
- **WHEN** the manual is compiled
- **THEN** the compiled `create-order` action carries the entries `priority` and `isUrgent`, in that
  order, and no entry for `reference`

#### Scenario: An enum field carries its declared options

- **GIVEN** a module with `hasAssistant: true` whose `enum` property `priority` declares
  `enumOptions: [NORMAL, EXPRESS]`
- **WHEN** the manual is compiled
- **THEN** the `prefill` entry of `priority` carries the options `NORMAL` and `EXPRESS`, in that order

#### Scenario: A boolean field carries true and false

- **GIVEN** a module with `hasAssistant: true` whose `boolean` property `isUrgent` is fillable
- **WHEN** the manual is compiled
- **THEN** the `prefill` entry of `isUrgent` carries the options `'true'` and `'false'`

#### Scenario: An enum field without declared options is not listed

- **GIVEN** a module with `hasAssistant: true` whose `enum` property `channel` declares no
  `enumOptions`
- **WHEN** the manual is compiled
- **THEN** the `prefill` of its `create` action has no entry for `channel`

#### Scenario: An excluded or read-only field is not listed

- **GIVEN** a module with `hasAssistant: true` whose `enum` property `status` declares
  `hasAssistant: false` and whose `boolean` property `isLocked` declares `readOnly: true`
- **WHEN** the manual is compiled
- **THEN** the `prefill` of its `create` action contains neither `status` nor `isLocked`

#### Scenario: A module without the flag lists nothing

- **WHEN** the module of a `create` action does not declare `hasAssistant`
- **THEN** the compiled action carries an empty `prefill`

#### Scenario: Open actions and screens without a module YAML list nothing

- **WHEN** the catalog declares an `open` action, or a `create` action whose route has no
  `blueprint/<bc>/<module>.module.yaml`
- **THEN** the compiled action carries an empty `prefill`

#### Scenario: Masked types are never fillable

- **GIVEN** a module with `hasAssistant: true` that declares a `password` property and an `encrypted`
  property
- **WHEN** the manual is compiled
- **THEN** neither property is in the `prefill` of its `create` action

#### Scenario: A new enum reaches the list without touching the catalog

- **GIVEN** a module with `hasAssistant: true` whose `create` action is already in the catalog
- **WHEN** an `enum` property with `enumOptions` is added to the module YAML and the manual is compiled
  again
- **THEN** the compiled action lists the new property with its options and
  `blueprint/<bc>/actions.yaml` is unchanged
