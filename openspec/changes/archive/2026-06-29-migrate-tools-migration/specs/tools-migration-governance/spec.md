## ADDED Requirements

### Requirement: SQL files are the source of truth for migration scripts

Migration up/down scripts MUST live in git-tracked `.sql` files, never in a monolithic TypeScript array nor edited through the UI. The layout MUST be flat: `backend/src/database/migrations/<NNN>_<slug>.sql`, where `<NNN>` is a numeric prefix that derives `executionOrder` and `<slug>` derives `ToolsMigration.name`. Each file MUST contain both an up section and a down section separated by a delimiter convention (`-- @up` / `-- @down`). There MUST NOT be per-name subfolders: a migration is a single unique event, not a revision of an object.

#### Scenario: A migration is a new correlative SQL file

- **WHEN** a developer adds a migration that adds a `phone` column to `User`
- **THEN** they create `backend/src/database/migrations/<next-prefix>_add_phone_to_user.sql` containing the `-- @up` and `-- @down` sections, and the change is reviewable as a clean SQL diff in git

#### Scenario: Up and down are parsed from the delimiter

- **WHEN** the system reads a migration `.sql` file
- **THEN** it splits the content at `-- @up` and `-- @down` into the upScript and downScript respectively, without requiring two separate files

#### Scenario: executionOrder and name are derived from the file name

- **WHEN** the seeder reads `0002_create_orders_table.sql`
- **THEN** it derives `executionOrder = 2` from the `<NNN>` prefix and `name = "create_orders_table"` from the `<slug>`

### Requirement: Boot-time seeder upserts migration rows by natural key

A boot-time seeder service MUST parse the flat `migrations/<NNN>_<slug>.sql` tree on application bootstrap and upsert one `ToolsMigration` row per file, using the NATURAL key `name` as the upsert conflict key (never a hardcoded UUID). The seeder MUST be idempotent (re-running it does not duplicate rows) and MUST fail fast at boot with a message naming the offending file when a file is malformed (missing delimiter or empty section).

#### Scenario: Seeder upserts rows on boot keyed by name

- **WHEN** the application boots with valid `.sql` files present
- **THEN** the seeder upserts a `ToolsMigration` row for each file, conflict-resolved on `name`, and a second boot upserts the same rows without creating duplicates

#### Scenario: Conflict key is the natural key, not a UUID

- **WHEN** the seeder upserts a migration that already exists by `name`
- **THEN** it updates the existing row (matched on `name`) rather than inserting a duplicate, and it does NOT rely on a hardcoded UUID for conflict resolution

#### Scenario: Malformed file aborts boot with a clear error

- **WHEN** a migration `.sql` file is missing the `-- @up` delimiter or has an empty up section
- **THEN** the seeder throws at bootstrap an error that names the offending file path, aborting boot before any database write

### Requirement: Migration ordering is purely correlative with no app-version gate

Migration deployment order MUST be determined solely by `executionOrder` ascending; the legacy gate "version &lt;= app package.json version" and its `SUBSTRING(version FROM 2)` parsing MUST be removed, and the `version` field MUST NOT exist on the aggregate. `run-scripts` MUST select `isActive = true AND isExecuted = false` ordered by `executionOrder` ascending.

#### Scenario: run-scripts applies pending migrations in executionOrder

- **WHEN** `run-scripts` runs with pending migrations of `executionOrder` 3, 1, and 2 (all active and not executed)
- **THEN** it applies them in order 1, 2, 3 and never consults the application's package.json version

#### Scenario: The version field and its gate are gone

- **WHEN** the schema and the run-scripts query are inspected
- **THEN** there is no `version` column on `ToolsMigration`, no `SUBSTRING(version FROM 2)` expression, and no comparison against the app package version

### Requirement: Deploy executes DDL in a transaction with the correct query mode

Every deploy MUST wrap the DDL execution and the flag updates (`isExecuted`, `executedAt`) in a single database transaction, and MUST execute the DDL with `QueryTypes.RAW` (not the legacy `QueryTypes.SELECT`). A `run-scripts` batch MUST run as one all-or-nothing transaction so a partial failure leaves no half-applied state.

#### Scenario: Failed DDL rolls back flags

- **WHEN** an up-script DDL execution fails mid-deploy
- **THEN** the transaction rolls back and `ToolsMigration` flags (`isExecuted`, `executedAt`) remain unchanged, consistent with the unmodified database

#### Scenario: Batch failure rolls back the whole run

- **WHEN** `run-scripts` deploys ten migrations and the seventh fails
- **THEN** the single transaction rolls back all six prior deploys, leaving the database in its pre-run state

#### Scenario: DDL runs as RAW not SELECT

- **WHEN** the execution service runs a migration DDL statement
- **THEN** it issues the statement with `QueryTypes.RAW`, not `QueryTypes.SELECT`

### Requirement: Migrations have no drift detection

The migration aggregate MUST NOT carry drift state: there is no `check-script` endpoint, no `hash`, `isUpdated`, or `checkedAt` field, no `type` field, and no introspection of the live Postgres catalog (`pg_get_functiondef`, `pg_get_triggerdef`, `pg_proc`, `pg_trigger`). Migration state MUST be binary: `isExecuted` plus `executedAt`.

#### Scenario: No check-script endpoint exists

- **WHEN** the additionalApis are inspected
- **THEN** only `up-script`, `down-script`, and `run-scripts` exist, and there is no `check-script`

#### Scenario: No drift fields or catalog introspection

- **WHEN** the aggregate schema and the execution service are inspected
- **THEN** there is no `hash`, `isUpdated`, `checkedAt`, or `type` field, and the execution service performs no `pg_get_*def` or catalog introspection query

### Requirement: Lifecycle queries use the canonical Operator enum

The `run-scripts` query MUST express its `where` clause with the canonical Aurora `Operator` enum and field-equality form, and MUST NOT pass a raw `{ id: [...] }` object as the legacy did.

#### Scenario: Pending selection uses Operator, not a raw object

- **WHEN** `run-scripts` builds its selection of pending migrations
- **THEN** the `where` is composed with the `Operator` enum (e.g. `Operator.and`) and field equalities, never a raw `{ id: [...] }` filter

### Requirement: isActive is user-controlled, decoupled from install/uninstall

The seeder MUST register new migrations with `isActive = false`. The `up-script` endpoint MUST set `isExecuted = true` and `executedAt = now()` and MUST NOT touch `isActive`. The `down-script` endpoint MUST set `isExecuted = false` and `executedAt = null` and MUST NOT touch `isActive`. `isActive` is the operator's opt-in flag that gates inclusion in the `run-scripts` batch and is changed only through a normal aggregate update.

#### Scenario: Install does not flip isActive

- **WHEN** an operator runs `up-script` on a migration whose `isActive` is false
- **THEN** the migration becomes `isExecuted = true` with `executedAt` set, and `isActive` stays false

#### Scenario: Uninstall clears execution but not activation

- **WHEN** an operator runs `down-script` on an executed migration
- **THEN** the migration becomes `isExecuted = false` with `executedAt = null`, and `isActive` is left untouched

#### Scenario: run-scripts only deploys active pending migrations

- **WHEN** `run-scripts` runs and a pending migration has `isActive = false`
- **THEN** that migration is skipped, because the batch selects only `isActive = true AND isExecuted = false`

### Requirement: Execution errors are surfaced to the UI

DDL execution failures MUST be normalized and propagated through the Aurora error pipeline (HttpException with translation + params → Apollo ErrorLink → toast), not merely logged. The raw Postgres error MUST be logged server-side only and MUST NOT be leaked to the client. The frontend MUST present the failure to the operator.

#### Scenario: A failed deploy shows an error toast

- **WHEN** an up-script or run-scripts execution fails
- **THEN** the backend throws a normalized error carrying a translation key, the raw SQL error is logged server-side only, and the frontend displays an error toast to the operator rather than failing silently

### Requirement: Lifecycle is governance only, no migration invocation as business logic

The three endpoints MUST only install, uninstall, and deploy migration scripts; they MUST NOT execute the migration as business logic beyond applying its DDL/DML. No business-runtime invocation port is introduced.

#### Scenario: Endpoints apply scripts, not business calls

- **WHEN** any of up-script, down-script, or run-scripts runs
- **THEN** it applies the migration's up or down script to evolve the schema/data, and never invokes the migration as part of an application business flow

### Requirement: Frontend list and read-only detail with actions and status badges

The frontend MUST provide a list and a `view`-mode detail for `ToolsMigration`, showing the up/down scripts in a read-only code viewer (scripts are file-sourced, never UI-edited). The detail and list MUST expose the three actions as buttons — install and uninstall with confirmation dialogs, run-scripts global with confirmation — and MUST render `isExecuted` and `isActive` as status badges, all internationalized. There MUST NOT be a drift badge (no `isUpdated`).

#### Scenario: Scripts are displayed read-only

- **WHEN** an operator opens a migration detail
- **THEN** the up and down scripts render in a read-only code viewer with no editing affordance

#### Scenario: Destructive actions confirm before running

- **WHEN** an operator clicks install (up-script), uninstall (down-script), or run-scripts
- **THEN** a confirmation dialog is shown before the mutation is sent

#### Scenario: Status is shown as badges without drift

- **WHEN** the list or detail renders a migration
- **THEN** `isExecuted` and `isActive` appear as i18n status badges, and no drift/`isUpdated` badge is shown
