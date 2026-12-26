# data-change-audit-log Specification

## Purpose

Keeps the immutable log of data changes made to audited entities: what each record holds, how it is
read through the application, and how long it is kept before the retention purge removes it.

## Requirements

### Requirement: A data-change record holds the change and the identity that made it

Each record of `auditing/data-change` SHALL hold: the event, the model path and name, the affected row id, the old and new values, the actor kind and id, the impersonator id, the tenant ids, the correlation id and the creation instant. It SHALL NOT hold the request body, ip, user agent, params, query, HTTP method or base URL.

#### Scenario: A change made by an authenticated account

- **GIVEN** an account authenticated in an open request context with tenants `[t1]` and correlation id `c1`
- **WHEN** it updates an audited entity
- **THEN** the record carries actor kind `ACCOUNT`, the account id, tenant ids `[t1]` and correlation id `c1`
- **AND** no column of the record holds the request body, ip, user agent, params, query, method or base URL

#### Scenario: A change made during an impersonation

- **GIVEN** an operator impersonating an account
- **WHEN** the impersonated session updates an audited entity
- **THEN** the record carries the impersonated account as actor and the operator id as `impersonatedBy`

#### Scenario: A change made by a system process

- **GIVEN** a scheduled job running under a system context with no tenants
- **WHEN** it writes an audited entity
- **THEN** the record carries actor kind `SYSTEM` with the declared system id and an empty tenant list, never a null element

### Requirement: The record history of one row is indexed

The `auditing/data-change` table SHALL carry a composite index on `(modelName, auditableId, createdAt)`, so the history of one row is read in creation order without a full scan.

#### Scenario: The index exists after migration

- **WHEN** the migrations of the change are applied
- **THEN** the database holds an index on the columns `model_name`, `auditable_id`, `created_at` of the data-change table, in that order

### Requirement: The audit log is read-only through every transport

The generated `auditing/data-change` module SHALL expose only read operations (find by id, find, get, paginate) over REST and GraphQL. No create, insert, update, upsert, increment or delete operation SHALL exist in its API or UI layers. Implements the immutability principle of PRD doc-17.

#### Scenario: No write mutation exists in the GraphQL schema

- **WHEN** the generated GraphQL schema is inspected
- **THEN** it declares no mutation whose name starts with `auditingCreate`, `auditingInsert`, `auditingUpdate`, `auditingUpsert` or `auditingDelete` for the data-change module

#### Scenario: No write route exists over REST

- **WHEN** a client sends a POST to `auditing/data-change/create`, or a PUT or DELETE to any `auditing/data-change` route
- **THEN** the backend answers that the route does not exist

### Requirement: Reading the audit log requires its own permission

Every read endpoint of `auditing/data-change` SHALL require the permission `auditing.dataChange.get`. Reads SHALL NOT be scoped by the caller's tenants: the log is an administrative tool and system writes carry no tenant.

#### Scenario: A caller without the permission is refused

- **GIVEN** an authenticated account whose permissions do not include `auditing.dataChange.get`
- **WHEN** it paginates the data-change records
- **THEN** the request is rejected with HTTP 403 and no record is returned

#### Scenario: A caller with the permission sees system records

- **GIVEN** an account holding `auditing.dataChange.get` and a record written by a system actor with no tenants
- **WHEN** it paginates the data-change records
- **THEN** the system record is in the result

### Requirement: Retention is configured through key-value

The retention SHALL be read from the key-value key `auditing.retentionDays` (type `NUMBER`), seeded at boot with the value `365`. A reboot SHALL NOT overwrite a value an operator changed.

#### Scenario: First boot seeds the default

- **GIVEN** a database with no `auditing.retentionDays` key
- **WHEN** the backend boots
- **THEN** the key exists with type `NUMBER` and value `365`

#### Scenario: An operator value survives a reboot

- **GIVEN** an operator set `auditing.retentionDays` to `90`
- **WHEN** the backend boots again
- **THEN** the key still holds `90`

### Requirement: A daily purge deletes expired records in batches

Once a day the purge SHALL delete every record whose `createdAt` is older than the configured retention, in bounded batches of ids selected and deleted inside the database, without loading the rows into the application. It SHALL run under an advisory lock so concurrent instances do not purge at the same time. Mirrors the semantics of `BR-TOOLS-ASSISTANT-CONVERSATION-001`.

#### Scenario: Expired records are deleted, recent ones kept

- **GIVEN** retention `30` and records created 31 days ago and 29 days ago
- **WHEN** the purge runs
- **THEN** the 31-day-old records no longer exist and the 29-day-old records still exist

#### Scenario: A large backlog is deleted in several batches

- **GIVEN** more expired records than one batch holds
- **WHEN** the purge runs
- **THEN** every expired record is deleted through repeated bounded deletes
- **AND** no statement returns the deleted rows to the application

#### Scenario: A second instance does not purge concurrently

- **GIVEN** one instance holds the purge advisory lock
- **WHEN** a second instance starts the purge
- **THEN** the second instance deletes nothing and ends

### Requirement: An unusable retention value deletes nothing

When `auditing.retentionDays` is missing, inactive, not a number, not an integer or lower than `1`, the purge SHALL delete nothing and SHALL log a warning naming the key.

#### Scenario: Missing key

- **GIVEN** the key `auditing.retentionDays` does not exist
- **WHEN** the purge runs
- **THEN** no record is deleted and a warning names `auditing.retentionDays`

#### Scenario: Zero or negative value

- **GIVEN** `auditing.retentionDays` holds `0`
- **WHEN** the purge runs
- **THEN** no record is deleted

### Requirement: Data-change auditing can be switched off globally with an environment variable

The backend SHALL read `AUDITING_DATA_CHANGE_ENABLED` once at boot: absent or `true` enables auditing, `false` disables it and logs one boot line saying so, any other value fails the boot. Disabled, no repository writes an audit record; `auditing.isActive` declarations are unchanged and the retention purge keeps running. No runtime setting (such as a key-value key) SHALL switch auditing off, and the backend SHALL accept no other variable name for this switch. Implements BR-AUDITING-DATA-CHANGE-005.

#### Scenario: Auditing is enabled by default

- **GIVEN** a backend booted without `AUDITING_DATA_CHANGE_ENABLED`
- **WHEN** an audited entity is updated
- **THEN** a data-change record of the update exists

#### Scenario: Disabled auditing writes no record

- **GIVEN** a backend booted with `AUDITING_DATA_CHANGE_ENABLED=false`
- **WHEN** an audited entity is created, updated and deleted
- **THEN** the entity writes succeed
- **AND** no data-change record is written

#### Scenario: The disabled state is visible at boot

- **GIVEN** `AUDITING_DATA_CHANGE_ENABLED=false`
- **WHEN** the backend boots
- **THEN** the boot log holds exactly one line stating that data-change auditing is disabled

#### Scenario: An invalid value fails the boot

- **GIVEN** `AUDITING_DATA_CHANGE_ENABLED=yes`
- **WHEN** the backend boots
- **THEN** the boot fails with an error naming `AUDITING_DATA_CHANGE_ENABLED` and the value `yes`

#### Scenario: The purge keeps running while auditing is disabled

- **GIVEN** `AUDITING_DATA_CHANGE_ENABLED=false`, retention `30` and records created 31 days ago
- **WHEN** the purge runs
- **THEN** the 31-day-old records no longer exist

### Requirement: The application lists records and shows the before and after values

The admin application SHALL offer a read-only list of data-change records (filterable by model name, auditable id, event, actor and date) and a read-only detail that shows, for each recorded column, its value before and after the change. Neither screen SHALL offer a create, edit or delete action.

#### Scenario: The detail shows each changed column

- **GIVEN** an `UPDATED` record whose old value is `{ name: 'A' }` and new value is `{ name: 'B' }`
- **WHEN** a user with `auditing.dataChange.get` opens its detail
- **THEN** the screen shows the column `name` with `A` as before and `B` as after

#### Scenario: A masked column is shown masked

- **GIVEN** a record whose new value holds `"[masked]"` for `cardNumber`
- **WHEN** the detail is opened
- **THEN** the screen shows `[masked]` for `cardNumber` and no other value

#### Scenario: No write action is offered

- **WHEN** a user opens the data-change list or detail
- **THEN** neither screen offers a new, edit or delete action
