# biller-master-data Specification

## Purpose

Defines the master data model of the `biller` bounded context: the seven aggregates that hold the
customers, devices, transits, one-off services, tariffs, promotions and one-off charges of the
Bip&Drive invoicing proof of concept, together with the invariants that the later import, billing
and invoicing changes rely on.

## Requirements

### Requirement: Bounded context with seven aggregates

The `biller` bounded context SHALL declare exactly seven aggregates — `customer`, `device`, `transit`, `service`, `tariff`, `promotion` and `charge` — each exposing the platform's standard read and write operations over REST and GraphQL, guarded by its own generated permission.

#### Scenario: The seven modules answer over GraphQL

- **WHEN** the backend boots and the GraphQL schema is introspected
- **THEN** the schema contains the `BillerCustomer`, `BillerDevice`, `BillerTransit`, `BillerService`, `BillerTariff`, `BillerPromotion` and `BillerCharge` types with their pagination, find, create, update and delete operations

#### Scenario: A paginated read of an aggregate succeeds

- **WHEN** an authenticated operator holding the module's access permission requests the paginated list of `customer`
- **THEN** a valid paginated response (total plus rows) is returned with no error

### Requirement: Customer identity and billing data

A customer SHALL be identified by a unique `code` (the CRM identifier, `C1`..`C7` in the delivered dataset) and SHALL carry the data the invoice header and the remittance need: `name`, `surname`, `taxId`, `address`, `postalCode`, `city`, `country`, `iban`, `billingCycle`, `email`, `status`, `registeredAt` and `deregisteredAt`.

#### Scenario: Two customers cannot share a code

- **WHEN** a second customer is created with a `code` that already exists
- **THEN** the write is rejected by the unique constraint and no row is inserted

#### Scenario: The IBAN is readable for the invoice header

- **WHEN** a customer with an IBAN is read through any read operation
- **THEN** the IBAN value is returned in full, so the invoice header can render it masked except for its last four digits

### Requirement: A customer may be invoiced without any device

A customer SHALL be valid with zero devices, because app-only customers consume one-off services (regulated parking, fuel, catering) with no toll tag and are still invoiced at month end.

#### Scenario: A customer with no device is a valid record

- **WHEN** a customer is created and no device references it
- **THEN** the customer is persisted and readable, and its device collection is empty

### Requirement: Device fee mode

A device SHALL declare a `feeMode` of either `ANNUAL` or `PAY_PER_USE`, and that value SHALL be the single first-level discriminator of how its subscription fee is charged.

#### Scenario: Fee mode is one of the two declared values

- **WHEN** a device is created with a `feeMode` outside `{ANNUAL, PAY_PER_USE}`
- **THEN** the write is rejected

#### Scenario: Fee mode is editable after registration

- **WHEN** an operator changes a device's `feeMode` from `ANNUAL` to `PAY_PER_USE`
- **THEN** the new value is persisted and returned on the next read

### Requirement: The annual fee anniversary is the device delivery date

A device's `deliveredAt` SHALL be the anniversary date of its annual fee: the month and day on which an `ANNUAL` device is charged its full yearly fee, with no proration on charge. It is never derived from the customer's registration date nor from the row's creation timestamp.

#### Scenario: The anniversary survives edits to unrelated fields

- **WHEN** a device's licence plate, tariff or status is edited
- **THEN** `deliveredAt` is unchanged, so the anniversary month the billing engine will use is stable

#### Scenario: A device delivered mid-year keeps that month as its anniversary

- **WHEN** a device is registered with `deliveredAt` in May
- **THEN** every read of that device reports May as its annual-fee anniversary month, irrespective of the current period

### Requirement: Device lifecycle is independent of its transits

A device SHALL keep `status` (`ACTIVE` / `INACTIVE`) and `deregisteredAt` as its subscription lifecycle, and deregistering a device SHALL NOT delete, hide or detach the transits already recorded against it.

#### Scenario: A deregistered device keeps its transits

- **WHEN** a device is set to `INACTIVE` with a `deregisteredAt` date
- **THEN** every transit that references that device is still readable and still linked to it

### Requirement: Pay-per-use window on the device

A device SHALL record `payPerUseFrom` and an optional `payPerUseTo` so the period during which the pay-per-use modality applies is explicit and auditable, with a null `payPerUseTo` meaning the window is still open.

#### Scenario: An open pay-per-use window is expressed as a null end

- **WHEN** a device is registered in `PAY_PER_USE` with no known end date
- **THEN** `payPerUseFrom` is set, `payPerUseTo` is null, and the window is understood as open

### Requirement: Transit amounts are stored as delivered

A transit SHALL persist the monetary values exactly as received from the concessionaire — `baseAmount`, `discountAmount`, `taxRate`, `netAmount` and `grossAmount` — and no operation in the biller SHALL recompute or overwrite them. The biller aggregates transits; it never revalues them.

#### Scenario: Stored amounts equal the delivered amounts

- **WHEN** a transit is created with `baseAmount`, `discountAmount`, `taxRate`, `netAmount` and `grossAmount`
- **THEN** a subsequent read returns those five values byte-for-byte as supplied, with no rounding, netting or tax recalculation applied

#### Scenario: A credit is stored as a negative-signed transit

- **WHEN** a transit of `eventType` `CREDIT` is created (a highway rebate or subsidy)
- **THEN** its amounts are stored as delivered, including a zero tax rate, and no sign correction is applied

### Requirement: Transit classification

A transit SHALL declare an `eventType` of `CHARGE` or `CREDIT` and a `businessLine`, and SHALL reference both the device and the customer it belongs to, so the billing engine can decide fee activation and invoice grouping without a join to the source file.

#### Scenario: A highway charge is distinguishable from any other line

- **WHEN** a transit is read
- **THEN** its `eventType` and `businessLine` are available on the record itself, allowing "at least one highway charge in this period" to be evaluated by query

### Requirement: Transit natural key

A transit SHALL be uniquely identified by its `externalId` (the source transaction identifier, trimmed), so the same source transaction can never be loaded twice.

#### Scenario: A duplicate source transaction is rejected

- **WHEN** a transit is created with an `externalId` that already exists
- **THEN** the write is rejected and the existing row is untouched

### Requirement: One-off service consumption without a device foreign key

A service SHALL reference its customer by foreign key and SHALL record the device it was consumed with as plain text (`deviceCode`), never as a foreign key, because the source data may leave it empty (app-only customer) or name a device that does not exist in the device master.

#### Scenario: A service with no device code is valid

- **WHEN** a service is created with a null `deviceCode`
- **THEN** the record is persisted and readable, linked only to its customer

#### Scenario: A service naming an unknown device is valid

- **WHEN** a service is created with a `deviceCode` that matches no device
- **THEN** the record is persisted with that text preserved and no referential error is raised

### Requirement: Service classification and natural key

A service SHALL declare a `serviceType` of `ORA`, `EESS` or `REST`, SHALL be uniquely identified by its `requestId`, and SHALL record `occurredAt` as a single point in time combining the source date and time.

#### Scenario: A duplicate request identifier is rejected

- **WHEN** a service is created with a `requestId` that already exists
- **THEN** the write is rejected

#### Scenario: Date and time are readable as one instant

- **WHEN** a service is read
- **THEN** `occurredAt` carries both the day and the time of the consumption, so the invoice detail can print them in separate columns from one stored value

### Requirement: Tariff master with fee mode and validity window

A tariff SHALL declare `name`, `feeAmount`, `feeMode` (`ANNUAL` / `PAY_PER_USE`), `validFrom` and an optional `validTo`, so the base fee amount can change year over year without rewriting history.

#### Scenario: An open-ended tariff has a null end of validity

- **WHEN** a tariff is created with no end date
- **THEN** `validTo` is null and the tariff is understood as valid indefinitely from `validFrom`

#### Scenario: The fee amount is editable from the panel

- **WHEN** an operator changes a tariff's `feeAmount`
- **THEN** the new amount is persisted and is the value later billing periods read

### Requirement: Default tariffs are seeded when missing

At boot, the tariff master SHALL create each default tariff, identified by its fixed id, that the table does not yet hold; from the first row onward the database is the only source of truth for that row, so no boot ever overwrites or re-creates a default that already exists, and a default missing on one boot is still created on the next.

#### Scenario: First boot on an empty table seeds the defaults

- **WHEN** the application boots and the tariff table is empty
- **THEN** the default tariffs are created (annual and pay-per-use) and are readable from the panel

#### Scenario: A later boot leaves operator edits intact

- **WHEN** an operator has changed a tariff's amount and the application is restarted
- **THEN** the seed performs no write, and the operator's amount is still the value read after boot

#### Scenario: A second boot does not duplicate rows

- **WHEN** the application boots twice in a row on a database that was initially empty
- **THEN** the tariff table holds exactly one row per seeded tariff

#### Scenario: A partially seeded table only creates the missing default

- **WHEN** the application boots and the tariff table already holds one of the default tariffs
- **THEN** only the other, missing default is created, and the existing default is left untouched

#### Scenario: A failure creating one default does not block the others

- **WHEN** creating one default tariff fails during boot
- **THEN** the failure is logged, the boot continues, and the other missing defaults are still created

### Requirement: A promotion points at the device

A promotion SHALL reference the device it applies to (`deviceId`), and its `code` SHALL NOT be unique, because the same commercial promotion is bound to several devices with its own validity window on each.

#### Scenario: The same code exists on two devices

- **WHEN** two promotions are created with the same `code` and different `deviceId`
- **THEN** both are persisted, each with its own validity window and active flag

#### Scenario: One device accumulates several promotions

- **WHEN** a device has more than one promotion whose windows overlap
- **THEN** all of them are persisted and readable against that device; selecting which one applies is the billing engine's decision, not a model constraint

### Requirement: Promotion validity window semantics

A promotion SHALL be considered applicable when it is flagged active and the billing date falls inside the inclusive window `[startsAt, endsAt]`, where a null `endsAt` means the window has no end.

#### Scenario: A null end date means an open window

- **WHEN** a promotion is created with `startsAt` set and `endsAt` null
- **THEN** any billing date on or after `startsAt` falls inside its window

#### Scenario: Both boundary dates are inside the window

- **WHEN** the billing date equals `startsAt`, or equals `endsAt`
- **THEN** the date is inside the window (the interval is closed at both ends)

### Requirement: Promotion scope and rule

A promotion SHALL declare a `scope` of `DEVICE` or `SERVICE` and a `ruleType` of `PERCENTAGE`, `FIXED_AMOUNT`, `FREE` or `FORCE_PAY_PER_USE`, with an optional `ruleValue`, so the model can express every promotion of the pilot dataset without a code change.

#### Scenario: A percentage promotion carries its value

- **WHEN** a promotion is created with `ruleType` `PERCENTAGE` and `ruleValue` 30
- **THEN** both are persisted and readable

#### Scenario: A rule that needs no value stores none

- **WHEN** a promotion is created with `ruleType` `FREE` or `FORCE_PAY_PER_USE`
- **THEN** the record is valid with a null `ruleValue`

### Requirement: One-off charge issued by the CRM face

A charge SHALL record `customerId`, an optional `deviceId`, a `concept`, an `amount` and a `chargedAt` date, and `chargedAt` SHALL be the date that decides which billing period picks the charge up.

#### Scenario: A charge with no device is valid

- **WHEN** a charge is issued against a customer with no device selected
- **THEN** the charge is persisted with a null `deviceId`

#### Scenario: The charge date decides the period

- **WHEN** a charge is issued with a `chargedAt` inside a given month
- **THEN** that month is the period that will include the charge, regardless of when the row was created

### Requirement: A charge records whether it has been billed

A charge SHALL expose a nullable `billedAt` timestamp that is null while the charge is pending and set once a billing run has taken it into an invoice, and no client SHALL be able to set or change that value.

#### Scenario: A newly issued charge is pending

- **WHEN** an operator issues a charge from the panel
- **THEN** `billedAt` is null on the created record

#### Scenario: A client cannot forge the billed marker

- **WHEN** a create or update payload carries `billedAt`
- **THEN** the write is rejected naming that field, because only the backend may set it

### Requirement: Monetary and rate precision

Every monetary property of the bounded context SHALL be stored as a fixed-point decimal with two decimal places, and every tax rate SHALL be stored as a fixed-point decimal with four decimal places. No monetary or rate value is stored as a floating-point number.

#### Scenario: A rate keeps its four decimals

- **WHEN** a transit is stored with a tax rate of `0.2100`
- **THEN** the value read back is exactly `0.2100`, with no binary-floating-point drift

#### Scenario: An amount keeps its two decimals

- **WHEN** an amount of `1234567890.12` is stored
- **THEN** the value read back is exactly `1234567890.12`

### Requirement: Multi-tenancy and data translations are not used

No aggregate of the bounded context SHALL declare tenant scoping or translatable data properties, because the proof of concept is single-tenant, single-currency and single-language on the data side; only the panel's own labels are translated.

#### Scenario: No tenant column reaches the model

- **WHEN** the generated persistence schema of any of the seven aggregates is inspected
- **THEN** it declares no tenant property and no per-locale data column

### Requirement: Permissions are seeded and assigned by hand

The bounded context SHALL seed its IAM bounded-context row and one permission per module and operation idempotently at boot, and the assignment of those permissions to a role SHALL remain a manual operation performed in the IAM panel.

#### Scenario: Seeding twice does not duplicate

- **WHEN** the application boots twice
- **THEN** the `biller` bounded-context row and its permissions exist exactly once each

#### Scenario: An unassigned permission denies access

- **WHEN** an authenticated operator whose roles carry no `biller.*` permission requests a biller operation
- **THEN** the request is denied
