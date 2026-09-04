# biller-crm-panel Specification

## Purpose

Defines the simulated CRM face of the biller panel: the screens an operator uses to keep the
master data that feeds the invoicing cycle — customers, devices, tariffs and one-off
charges — plus read access to the transits and services loaded from the source file.

## Requirements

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

### Requirement: The operator manages the customer master

An operator SHALL be able to create, edit and delete a customer from the panel, filling its code, name, surname, tax identifier, postal address, IBAN, billing cycle, e-mail, status and its registration and deregistration dates.

#### Scenario: A customer is created from the panel

- **WHEN** an operator submits a valid new customer form
- **THEN** the customer is persisted and appears in the customer list

#### Scenario: A duplicate code is reported on the form

- **WHEN** an operator submits a customer whose code already exists
- **THEN** the create fails and the operator is shown the error instead of a silent success

#### Scenario: A customer is deregistered without being deleted

- **WHEN** an operator sets a customer's status to inactive and fills its deregistration date
- **THEN** the customer remains readable with its history intact

### Requirement: The operator registers and deregisters devices against a customer

An operator SHALL be able to create a device, choose the customer it belongs to, and record its serial number, licence plate, delivery date, status and deregistration date, so subscription lifecycle changes can be demonstrated live.

#### Scenario: A device is bound to its customer at creation

- **WHEN** an operator creates a device and selects a customer
- **THEN** the device is persisted against that customer and the customer's device collection includes it

#### Scenario: Deregistering a device records the date

- **WHEN** an operator sets a device to inactive and fills its deregistration date
- **THEN** both values are persisted, and the device's transits remain visible

### Requirement: The operator switches a device's fee mode

An operator SHALL be able to change a device's fee mode between annual and pay-per-use from the device screen, and record the pay-per-use window when the mode is pay-per-use.

#### Scenario: The fee mode is switched from the panel

- **WHEN** an operator changes a device's fee mode and saves
- **THEN** the new mode is persisted and shown on the next read of the device

#### Scenario: The pay-per-use window is editable

- **WHEN** an operator sets the pay-per-use start date and leaves the end date empty
- **THEN** both values are persisted, the end date as empty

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

### Requirement: The operator issues one-off charges

An operator SHALL be able to issue a one-off charge from the panel against a customer, optionally against one of its devices, with a concept, an amount and the date that decides the billing period.

#### Scenario: A charge is issued against a customer

- **WHEN** an operator submits a charge with a concept, an amount and a date
- **THEN** the charge is persisted, appears in the charge list, and is marked as not yet billed

#### Scenario: The billed marker is not an input

- **WHEN** an operator opens the charge form
- **THEN** the form offers no control to set the billed marker, which only the backend writes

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

### Requirement: The operator toggles the simulated billing failure per customer

The customer screen SHALL offer a switch that marks a customer to fail on purpose during a billing run, defaulted to off, and that control SHALL be labelled visibly as a demonstration utility with no production equivalent.

#### Scenario: The switch defaults to off on a new customer

- **WHEN** an operator creates a customer
- **THEN** the simulated-failure switch is off

#### Scenario: The switch is labelled as demo-only

- **WHEN** an operator opens the customer form
- **THEN** the switch is accompanied by wording identifying it as a demonstration utility

#### Scenario: The switch state is persisted

- **WHEN** an operator turns the switch on and saves
- **THEN** the value is persisted and read back on, so a later billing run can act on it

### Requirement: The operator consults transits and services

The panel SHALL let an operator list, filter, sort and open the transits and the one-off services, so the data loaded from the source file can be inspected and cross-checked against an invoice.

#### Scenario: Transits are listed and filterable

- **WHEN** an operator opens the transit list
- **THEN** the records are paginated and can be filtered and sorted from the list controls

#### Scenario: A transit shows the amounts as delivered

- **WHEN** an operator opens a transit
- **THEN** the base amount, discount, tax rate, net amount and gross amount are shown as stored, with no recalculation performed by the screen

#### Scenario: A service with no device code is displayed

- **WHEN** an operator opens a service whose device code is empty
- **THEN** the screen renders it as empty instead of failing to resolve a device
