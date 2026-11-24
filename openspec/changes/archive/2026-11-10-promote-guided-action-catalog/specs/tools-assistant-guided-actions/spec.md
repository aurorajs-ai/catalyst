## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: A compiled creation action carries the fields the assistant may fill

The manual compile SHALL write on every compiled guided action a `prefill` list with the names of the
fields the assistant may fill in its form, in the order the module declares its properties. For an
action of kind `create` whose route is `/<bc>/<module>`, the list SHALL be computed from
`blueprint/<bc>/<module>.module.yaml`: when the module declares `hasAssistant: true`, it SHALL hold every
property of type `enum` or `boolean` that is not `readOnly: true` and does not declare
`hasAssistant: false`. The list SHALL be empty for an action of kind `open`, for a module that does not
declare `hasAssistant: true`, and for a route with no module YAML. A property of type `password` or
`encrypted` SHALL never be in the list. The catalog SHALL NOT declare the list (see "Each screen
declares its guided actions"); the module YAML is its only source.

#### Scenario: A module that collaborates with the assistant lists its fixed-option fields

- **GIVEN** `blueprint/alpha/order.module.yaml` declares `hasAssistant: true`, an `enum` property
  `priority`, a `boolean` property `isUrgent` and a `varchar` property `reference`
- **AND** `blueprint/alpha/actions.yaml` declares the `create` action `create-order` for `/alpha/order`
- **WHEN** the manual is compiled
- **THEN** the compiled `create-order` action carries `prefill: [priority, isUrgent]`

#### Scenario: An excluded or read-only field is not listed

- **GIVEN** a module with `hasAssistant: true` whose `enum` property `status` declares
  `hasAssistant: false` and whose `boolean` property `isLocked` declares `readOnly: true`
- **WHEN** the manual is compiled
- **THEN** the `prefill` of its `create` action contains neither `status` nor `isLocked`

#### Scenario: A module without the flag lists nothing

- **WHEN** the module of a `create` action does not declare `hasAssistant`
- **THEN** the compiled action carries `prefill: []`

#### Scenario: Open actions and screens without a module YAML list nothing

- **WHEN** the catalog declares an `open` action, or a `create` action whose route has no
  `blueprint/<bc>/<module>.module.yaml`
- **THEN** the compiled action carries `prefill: []`

#### Scenario: Masked types are never fillable

- **GIVEN** a module with `hasAssistant: true` that declares a `password` property and an `encrypted`
  property
- **WHEN** the manual is compiled
- **THEN** neither property is in the `prefill` of its `create` action

#### Scenario: A new enum reaches the list without touching the catalog

- **GIVEN** a module with `hasAssistant: true` whose `create` action is already in the catalog
- **WHEN** an `enum` property is added to the module YAML and the manual is compiled again
- **THEN** the compiled action lists the new property and `blueprint/<bc>/actions.yaml` is unchanged
