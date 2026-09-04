## ADDED Requirements

### Requirement: The panel exposes the six biller modules as one navigation section

The panel SHALL present the six biller modules grouped under a single navigation section labelled `Facturador` in Spanish, each entry gated by that module's access permission and each screen reachable by its own route.

#### Scenario: The section lists the six modules

- **WHEN** an operator holding every `biller.*` access permission opens the panel
- **THEN** the sidebar shows a `Facturador` section containing entries for customers, devices, transits, services, tariffs and charges, and no entry for promotions

#### Scenario: A module without permission is not offered

- **WHEN** an operator lacking a module's access permission opens the panel
- **THEN** that module's navigation entry is not rendered, and if the operator still requests that module's data the API rejects it with 401 or 403 so the screen renders empty

#### Scenario: Every visible label resolves a translation

- **WHEN** any biller list or detail screen is opened with the panel in Spanish
- **THEN** every visible literal renders its Spanish translation and no raw `biller.*` translation key appears on screen

#### Scenario: No orphan promotion label survives

- **WHEN** the panel's biller translation bundles and the navigation bundle are inspected
- **THEN** they carry no `promotion` key block and no `Promotions` navigation key

### Requirement: The operator assigns a tariff to every device

An operator SHALL assign a tariff to every device from the tariff master, and the panel SHALL NOT offer "no tariff" as a choice, because a device without a plan is not a valid business state.

#### Scenario: A tariff is selected from the master

- **WHEN** an operator opens a device form
- **THEN** the tariff field offers the tariffs held in the tariff master and persists the selected one

#### Scenario: A device cannot be saved without a tariff

- **WHEN** an operator submits a device form with no tariff selected
- **THEN** the form reports the tariff as required and the device is not created

#### Scenario: Changing a device's tariff is a single edit

- **WHEN** an operator selects a different tariff on an existing device and saves
- **THEN** the device reads back against the new tariff, with no second record to create or close

## MODIFIED Requirements

### Requirement: The operator edits the tariff master

An operator SHALL be able to create, edit and delete tariffs from the panel — setting the plan's code, name, fee amount, fee mode, validity window and active flag — including changing a fee amount live during a demonstration, and the panel's value SHALL take precedence over any seeded default from that point on.

#### Scenario: A fee amount changed in the panel persists across a restart

- **WHEN** an operator changes a tariff's fee amount and the application is restarted
- **THEN** the panel still shows the operator's amount, not the seeded default

#### Scenario: A discounted plan is created as its own tariff

- **WHEN** an operator creates a tariff with its own code, a name such as "Friends and family" and a lower fee amount
- **THEN** the tariff is persisted and is offered to every device form, alongside the standard plan

#### Scenario: A duplicate code is reported on the form

- **WHEN** an operator submits a tariff whose code already exists
- **THEN** the create fails and the operator is shown the error instead of a silent success

#### Scenario: A tariff is deactivated from the panel without being deleted

- **WHEN** an operator clears a tariff's active flag and saves
- **THEN** the tariff remains in the tariff list, flagged inactive, and the devices assigned to it keep their assignment

## REMOVED Requirements

### Requirement: The panel exposes the bounded context as one navigation section

**Reason**: The section now holds six modules, not seven. Both the requirement text and its first scenario name state the count literally, so the requirement is replaced rather than edited.

**Migration**: Superseded by "The panel exposes the six biller modules as one navigation section" (ADDED above), which keeps the permission-gating and translation scenarios verbatim and adds one asserting that no orphan promotion label survives.

### Requirement: The operator manages promotions bound to a device

**Reason**: There is no promotion screen. A plan and its price are managed in one place — the tariff master — and a device points at one of those plans.

**Migration**: Creating a priced plan is now "The operator edits the tariff master" (MODIFIED above); binding a device to a plan is "The operator assigns a tariff to every device" (ADDED above). Deactivating a plan without deleting it survives as a tariff scenario. The commercial code, previously non-unique because the same code recurred per device, becomes the tariff's unique identity.

### Requirement: The operator assigns a tariff to a device

**Reason**: The tariff is no longer optional, so the requirement's own scenario "A device may carry no tariff" now asserts a state the model rejects. The requirement is replaced rather than edited, because that scenario cannot be kept under any wording.

**Migration**: Superseded by "The operator assigns a tariff to every device" (ADDED above), which keeps the "selected from the master" behaviour and replaces the optional-tariff scenario with a required-field one.
