## MODIFIED Requirements

### Requirement: Each screen declares its guided actions

A screen SHALL offer guided actions only through an explicit declaration. Each declared action SHALL
carry a stable id, the route of its screen, a kind (open the screen, open its creation form), an
optional tour id and a translated label. The same declarations SHALL feed the assistant and the
command palette; neither SHALL offer an action that is not declared. A screen that declares no action
SHALL offer none; the framework SHALL NOT infer actions from routes, forms or tours.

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
