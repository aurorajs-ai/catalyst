## RENAMED Requirements

- FROM: `### Requirement: Tariff master with fee mode and validity window`
- TO: `### Requirement: Tariff master: the named, coded, priced plan`

## ADDED Requirements

### Requirement: Bounded context with six aggregates

The `biller` bounded context SHALL declare exactly six aggregates — `customer`, `device`, `transit`, `service`, `tariff` and `charge` — each exposing the platform's standard read and write operations over REST and GraphQL, guarded by its own generated permission.

#### Scenario: The six modules answer over GraphQL

- **WHEN** the backend boots and the GraphQL schema is introspected
- **THEN** the schema contains the `BillerCustomer`, `BillerDevice`, `BillerTransit`, `BillerService`, `BillerTariff` and `BillerCharge` types with their pagination, find, create, update and delete operations, and no `BillerPromotion` type

#### Scenario: A paginated read of any aggregate succeeds

- **WHEN** an authenticated operator holding the module's access permission requests the paginated list of `customer`
- **THEN** a valid paginated response (total plus rows) is returned with no error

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

## MODIFIED Requirements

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

### Requirement: Multi-tenancy and data translations are not used

No aggregate of the bounded context SHALL declare tenant scoping or translatable data properties, because the proof of concept is single-tenant, single-currency and single-language on the data side; only the panel's own labels are translated.

#### Scenario: No tenant column reaches the model

- **WHEN** the generated persistence schema of any of the six aggregates is inspected
- **THEN** it declares no tenant property and no per-locale data column

## REMOVED Requirements

### Requirement: Bounded context with seven aggregates

**Reason**: The `promotion` aggregate is removed, so the bounded context declares six aggregates, not seven. Both the requirement name and its GraphQL scenario name state the count literally, so the requirement is replaced rather than edited.

**Migration**: Superseded by "Bounded context with six aggregates" (ADDED above), which declares the same contract over the six surviving aggregates.

### Requirement: A promotion points at the device

**Reason**: A promotion is not a modifier bound to one device — it is the device's tariff. The delivered data's 11 promotion rows over 9 distinct codes become 9 tariffs that devices share, and the per-device validity window is replaced by the tariff's own `[validFrom, validTo]` window.

**Migration**: The commercial code moves to `tariff.code` (unique). The device-to-plan link moves to `device.tariffId`, now mandatory. A device that the source data binds to more than one promotion row resolves to the row in force at import time; the later import change owns that resolution.

### Requirement: Promotion validity window semantics

**Reason**: The aggregate the requirement governs ceases to exist. Its substance — a closed inclusive window whose null end means open-ended, gated by an active flag — is re-declared on the surviving aggregate.

**Migration**: Covered by the scenarios "Both boundary dates are inside the validity window", "A null end of validity means an open window" and "A tariff is deactivated without being deleted" of the tariff master requirement (MODIFIED above). The business rule that documented the old semantics (BR-BILLER-002) is derogated, not edited, and replaced by a new rule with a new identifier on `biller/tariff`.

### Requirement: Promotion scope and rule

**Reason**: There are no discount rules to express. The client withdrew the rule-based model: a plan's price is its price, discount already included, and the `scope` / `ruleType` / `ruleValue` triplet has no domain to describe.

**Migration**: None. A discounted plan is expressed as a tariff with a lower `feeAmount` (for example the "friends and family" plan at `15.00` against the standard `20.00`). Nothing that used the removed properties exists yet — the billing engine, the import and the invoice rendering are all unbuilt.
