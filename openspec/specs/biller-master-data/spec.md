# biller-master-data Specification

## Purpose

Defines the master data model of the `biller` bounded context: the six aggregates that hold the
customers, devices, transits, one-off services, tariffs and one-off charges of the
Bip&Drive invoicing proof of concept, together with the invariants that the later import, billing
and invoicing changes rely on.

## Requirements

### Requirement: Bounded context with seven aggregates

The `biller` bounded context SHALL declare exactly seven master aggregates — `customer`, `device`,
`transit`, `service`, `tariff`, `charge` and `billing-cycle` — each exposing the platform's standard
read and write operations over REST and GraphQL, guarded by its own generated permission.

#### Scenario: The seven modules answer over GraphQL

- **WHEN** the backend boots and the GraphQL schema is introspected
- **THEN** the schema contains the `BillerCustomer`, `BillerDevice`, `BillerTransit`, `BillerService`,
  `BillerTariff`, `BillerCharge` and `BillerBillingCycle` types with their pagination, find, create,
  update and delete operations, and no `BillerPromotion` type

#### Scenario: A paginated read of any aggregate succeeds

- **WHEN** an authenticated operator holding the module's access permission requests the paginated
  list of `customer`
- **THEN** a valid paginated response (total plus rows) is returned with no error

### Requirement: Customer identity and billing data

A customer SHALL be identified by a unique `code` (the CRM identifier, `C1`..`C7` in the delivered
dataset) and SHALL carry the data the invoice header and the remittance need: `name`, `surname`,
`taxId`, `address`, `postalCode`, `city`, `country`, `iban`, `billingCycleId`, `email`, `status`,
`registeredAt` and `deregisteredAt`.

The billing cycle SHALL be a mandatory reference to the billing-cycle master, never a free code. A
customer therefore belongs to exactly one cycle at all times, and every customer is reachable by some
run.

#### Scenario: Two customers cannot share a code

- **WHEN** a second customer is created with a `code` that already exists
- **THEN** the write is rejected by the unique constraint and no row is inserted

#### Scenario: The IBAN is readable for the invoice header

- **WHEN** a customer with an IBAN is read through any read operation
- **THEN** the IBAN value is returned in full, so the invoice header can render it masked except for
  its last four digits

#### Scenario: A customer cannot be created without a cycle

- **WHEN** a customer is created with no billing cycle
- **THEN** the write is rejected, because the reference is mandatory

#### Scenario: A customer cannot reference an unknown cycle

- **WHEN** a customer is created with a billing-cycle identifier that no cycle row carries
- **THEN** the write is refused. No relationship in this bounded context reaches Postgres as a
  foreign key, so the database cannot refuse it: the application layer does, on every path that
  writes the reference, and the deletion guard protects the other direction

#### Scenario: Existing customers keep their cycle after the migration

- **WHEN** the migration runs over a customer master whose rows carry the code `C01`
- **THEN** every one of those customers references the `C01` cycle row, and a customer that carried no
  code references `GENERAL`

### Requirement: Billing cycle master

The `biller` bounded context SHALL hold a billing-cycle master aggregate. A billing cycle SHALL carry
a unique `code` (the CRM cycle identifier, `C01` in the delivered dataset), a `name` and an `isActive`
flag, and SHALL expose the platform's standard read and write operations guarded by its own generated
permission.

The cycle is a group of customers, not a calendar: it carries no issue date, no charge date and no
periodicity. The calendar belongs to the period a run bills.

#### Scenario: Two cycles cannot share a code

- **WHEN** a second billing cycle is created with a `code` that already exists
- **THEN** the write is rejected by the unique constraint and no row is inserted

#### Scenario: The cycle master answers over GraphQL

- **WHEN** the backend boots and the GraphQL schema is introspected
- **THEN** the schema contains the `BillerBillingCycle` type with its pagination, find, create, update
  and delete operations

### Requirement: A write that references a billing cycle validates it

Because no relationship in this bounded context reaches Postgres as a foreign key, the write side
SHALL refuse a reference to a cycle that does not exist, on every path that sets one — creating and
updating a customer, and creating and updating a billing run.

Without this check the reference is unvalidated in the writing direction, and the deletion guard
below protects only the other one. A customer carrying an identifier no cycle row holds is selected
by no run's population: it silently stops being invoiced, with no error anywhere.

#### Scenario: Creating a customer with an unknown cycle is refused

- **WHEN** a customer is created with a billing-cycle identifier that no cycle row carries
- **THEN** the write is refused and no row is inserted

#### Scenario: Moving a customer to an unknown cycle is refused

- **WHEN** an existing customer is updated to a billing-cycle identifier that no cycle row carries
- **THEN** the write is refused and the customer keeps its previous cycle

#### Scenario: A known cycle is accepted

- **WHEN** a customer is created or updated with an identifier a cycle row carries
- **THEN** the write proceeds

### Requirement: A billing cycle referenced by a customer or a run cannot be deleted

Because no relationship in this bounded context reaches Postgres as a foreign key, the write side
SHALL refuse to delete a billing cycle that any customer or any billing run still references, on both
the by-identifier and the bulk deletion paths. This follows the precedent of the tariff master, whose
deletion is guarded the same way.

#### Scenario: Deleting a referenced cycle is refused

- **WHEN** an operator deletes a billing cycle that at least one customer references
- **THEN** the deletion is refused, the cycle row still exists, and the customer keeps its reference

#### Scenario: A cycle referenced only by a run is protected too

- **WHEN** an operator deletes a billing cycle that no customer references but some billing run does
- **THEN** the deletion is refused, because a run whose cycle vanished could not report what it billed

#### Scenario: An unreferenced cycle is deleted

- **WHEN** an operator deletes a billing cycle that no customer and no run references
- **THEN** the row is deleted

#### Scenario: The bulk delete is guarded by the same rule

- **WHEN** a bulk deletion selects several cycles and at least one of them is referenced
- **THEN** the whole deletion is refused and no cycle row is removed

### Requirement: Default billing cycles are seeded when missing

At boot the bounded context SHALL create each default billing cycle its table is still missing —
`C01`, the cycle of the delivered dataset, and `GENERAL`, the cycle every customer with no CRM cycle
belongs to — deciding row by row on the default's fixed identifier and never touching a row that
already exists. A failure to seed one row SHALL be logged and SHALL NOT crash the boot. This follows
the precedent of BR-BILLER-004.

#### Scenario: Seeding twice does not duplicate

- **WHEN** the application boots twice
- **THEN** `C01` and `GENERAL` each exist exactly once

#### Scenario: An edited default is not overwritten

- **WHEN** an operator renames the `C01` row and the application boots again
- **THEN** the row keeps the operator's name, because the seeder only creates rows that are missing

#### Scenario: A missing default is recreated alone

- **WHEN** the `GENERAL` row is deleted and the application boots again
- **THEN** `GENERAL` is recreated and the `C01` row is left untouched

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

### Requirement: Every device bills against exactly one tariff

A device SHALL reference exactly one tariff (`tariffId`, mandatory), because every device carries a commercial plan — a plan with no discount is still a plan, not the absence of one. Several devices MAY share the same tariff.

#### Scenario: A device cannot be created without a tariff

- **WHEN** a device is created with no `tariffId`
- **THEN** the write is rejected naming that field, and no row is inserted

#### Scenario: Two devices share one tariff

- **WHEN** two devices are assigned the same `tariffId`
- **THEN** both are persisted against that tariff, and the tariff's device collection lists both

#### Scenario: A tariff change does not alter the anniversary

- **WHEN** a device's `tariffId` is changed
- **THEN** `deliveredAt` is unchanged, so the anniversary month the billing engine will use is stable (implements BR-BILLER-001)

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

### Requirement: Tariff master: the named, coded, priced plan

A tariff SHALL declare a unique `code` (the commercial plan code — `O387`, `O4`, … in the delivered dataset), a `name`, a `feeAmount`, a `feeMode` (`ANNUAL` / `PAY_PER_USE`), an `isActive` flag, a `validFrom` and an optional `validTo`, so the base fee amount can change year over year without rewriting history. A tariff IS what the business calls a promotion: a plan whose price already includes any discount it carries. A tariff is applicable when it is flagged active and the billing date falls inside the inclusive window `[validFrom, validTo]`, where a null `validTo` means the window has no end.

#### Scenario: An open-ended tariff has a null end of validity

- **WHEN** a tariff is created with no end date
- **THEN** `validTo` is null and the tariff is understood as valid indefinitely from `validFrom`

#### Scenario: The fee amount is editable from the panel

- **WHEN** an operator changes a tariff's `feeAmount`
- **THEN** the new amount is persisted and is the value later billing periods read

#### Scenario: Two tariffs cannot share a code

- **WHEN** a second tariff is created with a `code` that already exists
- **THEN** the write is rejected by the unique constraint and no row is inserted

#### Scenario: Both boundary dates are inside the validity window

- **WHEN** the billing date equals `validFrom`, or equals `validTo`
- **THEN** the date is inside the window (the interval is closed at both ends)

#### Scenario: A null end of validity means an open window

- **WHEN** a tariff has `validFrom` set and `validTo` null
- **THEN** any billing date on or after `validFrom` falls inside its window

#### Scenario: A tariff is deactivated without being deleted

- **WHEN** an operator clears a tariff's `isActive` flag
- **THEN** the tariff remains readable and still referenced by the devices assigned to it, flagged inactive

### Requirement: Default tariffs are seeded when missing

At boot, the tariff master SHALL create each default tariff, identified by its fixed id, that the table does not yet hold; from the first row onward the database is the only source of truth for that row, so no boot ever overwrites or re-creates a default that already exists, and a default missing on one boot is still created on the next (implements BR-BILLER-004). The defaults are an annual plan of `15.00` and a pay-per-use plan of `2.00`, each carrying its own `code`.

#### Scenario: First boot on an empty table seeds the defaults

- **WHEN** the application boots and the tariff table is empty
- **THEN** the default tariffs are created — an `ANNUAL` plan of `15.00` and a `PAY_PER_USE` plan of `2.00`, each with its own unique `code` — and are readable from the panel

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

#### Scenario: A row seeded with an earlier default amount keeps that amount

- **WHEN** a database already holds a default tariff row that was seeded with a previous default amount
- **THEN** the boot leaves that row's amount exactly as stored, because presence is decided on the fixed id alone and the seed never rewrites an existing row

### Requirement: A tariff referenced by a device cannot be deleted

The write side SHALL refuse to delete a tariff while at least one device references it (`device.tariffId`), because `device.tariffId` is mandatory and carries no database foreign key, so deleting a referenced tariff would leave a device pointing at a row that no longer exists — exactly the state the "every device bills against exactly one tariff" requirement declares impossible.

#### Scenario: A tariff with no devices deletes fine

- **WHEN** an operator deletes a tariff that no device references
- **THEN** the tariff is deleted and no error is returned

#### Scenario: A tariff assigned to a device is refused

- **WHEN** an operator deletes a tariff that at least one device references
- **THEN** the write is rejected naming the tariff as still referenced, no row is deleted, and the tariff remains readable afterwards

### Requirement: The bulk delete guard cannot be bypassed by a bounded or grouped read

Batch tariff deletion SHALL reject `limit`, `offset` and `aggregation` when present on either the `queryStatement` or the `constraint` argument, naming the argument and the key, because the underlying delete always removes every row matching `where` regardless of these keys, while the device-reference guard reads its candidate set from the same arguments — a caller-supplied bound or grouping would let the guard check fewer tariffs than the delete actually removes.

#### Scenario: A bounded constraint is refused exactly like a bounded query

- **WHEN** an operator issues a batch tariff delete whose `constraint` carries `limit` or `offset`
- **THEN** the write is rejected naming `constraint` and the offending key, and no row is deleted

#### Scenario: A grouped read is refused on either argument

- **WHEN** an operator issues a batch tariff delete whose `queryStatement` or `constraint` carries `aggregation`
- **THEN** the write is rejected naming the offending argument and `aggregation`, and no row is deleted

### Requirement: The tariff in force at billing time is the only one the model records

The model SHALL record only a device's CURRENT tariff, and SHALL NOT record the history of which tariff a device carried between which dates, because a tariff change is always aligned to the device's fee anniversary and therefore never needs proration or a retroactive lookup.

#### Scenario: Reassigning a tariff leaves no dated trace

- **WHEN** an operator moves a device from one tariff to another
- **THEN** the device reads back with the new tariff and the model exposes no dated record of the previous assignment

#### Scenario: The amount billed is the tariff's current amount

- **WHEN** a billing period is computed for a device
- **THEN** the fee is read from the tariff the device currently references, never from a copy taken at assignment time

### Requirement: One-off charge issued by the CRM face

A charge SHALL record `customerId`, an optional `deviceId`, a `concept`, an `amount` and a `chargedAt` date, and `chargedAt` SHALL be the date that decides which billing period picks the charge up.

#### Scenario: A charge with no device is valid

- **WHEN** a charge is issued against a customer with no device selected
- **THEN** the charge is persisted with a null `deviceId`

#### Scenario: The charge date decides the period

- **WHEN** a charge is issued with a `chargedAt` inside a given month
- **THEN** that month is the period that will include the charge, regardless of when the row was created

### Requirement: A charge records whether it has been billed

A charge SHALL expose a nullable `billedAt` timestamp that is null while the charge is pending and set once a billing run has taken it into an invoice, and no client SHALL be able to set or change that value; cancelling the run that consumed a charge SHALL return that charge to pending.

Returning a consumed charge to pending is what makes the deletion of a month a true reversal: the next
run for the same period picks the charge up again and reproduces the same invoice.

#### Scenario: A newly issued charge is pending

- **WHEN** an operator issues a charge from the panel
- **THEN** `billedAt` is null on the created record

#### Scenario: A client cannot forge the billed marker

- **WHEN** a create or update payload carries `billedAt`
- **THEN** the write is rejected naming that field, because only the backend may set it

#### Scenario: A billing run marks a charge as billed

- **WHEN** a billing run takes a pending charge into the invoice of its period
- **THEN** `billedAt` is set on that charge, so a later run for another period does not bill it again

#### Scenario: Cancelling the run returns the charge to pending

- **WHEN** the billing of a period is deleted and its run moves to cancelled
- **THEN** every charge that run had marked as billed is pending again, with `billedAt` null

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

- **WHEN** the generated persistence schema of any of the six aggregates is inspected
- **THEN** it declares no tenant property and no per-locale data column

### Requirement: Permissions are seeded and assigned by hand

The bounded context SHALL seed its IAM bounded-context row and one permission per module and
operation idempotently at boot, and the assignment of those permissions to a role SHALL remain a
manual operation performed in the IAM panel.

The seeded set SHALL follow the modules the bounded context declares: it gains the `billing-cycle`
permissions and loses the `billingPeriod` ones, whose module no longer exists.

#### Scenario: Seeding twice does not duplicate

- **WHEN** the application boots twice
- **THEN** the `biller` bounded-context row and its permissions exist exactly once each

#### Scenario: An unassigned permission denies access

- **WHEN** an authenticated operator whose roles carry no `biller.*` permission requests a biller
  operation
- **THEN** the request is denied

#### Scenario: The removed module seeds no permission

- **WHEN** the application boots after the change
- **THEN** no `biller.billingPeriod.*` permission is seeded, and the `biller.billingCycle.*`
  permissions exist
