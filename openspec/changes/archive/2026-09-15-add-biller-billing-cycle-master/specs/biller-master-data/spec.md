## ADDED Requirements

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

## RENAMED Requirements

- FROM: `### Requirement: Bounded context with six aggregates`
- TO: `### Requirement: Bounded context with seven aggregates`

## MODIFIED Requirements

### Requirement: Bounded context with seven aggregates

The `biller` bounded context SHALL declare exactly seven master aggregates — `customer`, `device`,
`transit`, `service`, `tariff`, `charge` and `billing-cycle` — each exposing the platform's standard
read and write operations over REST and GraphQL, guarded by its own generated permission.

#### Scenario: The six modules answer over GraphQL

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
