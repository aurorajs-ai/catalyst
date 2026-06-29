## ADDED Requirements

### Requirement: SQL files are the source of truth for procedure scripts

The procedure up/down scripts SHALL live in git-tracked `.sql` files, never in a monolithic TypeScript array nor edited through the UI. The layout MUST be `backend/src/assets/tools/procedures/<name>/<N>.sql`, where `<name>` matches `ToolsProcedure.name` and `<N>` is a per-procedure correlative integer. Each file MUST contain both an up section and a down section separated by a delimiter convention (`-- @up` / `-- @down`).

#### Scenario: A procedure revision is a new correlative SQL file

- **WHEN** a developer adds a new revision of the `calculate_order_total` function
- **THEN** they create `backend/src/assets/tools/procedures/calculate_order_total/<next-integer>.sql` containing the `-- @up` and `-- @down` sections, and the change is reviewable as a clean SQL diff in git

#### Scenario: Up and down are parsed from the delimiter

- **WHEN** the system reads a procedure `.sql` file
- **THEN** it splits the content at `-- @up` and `-- @down` into the upScript and downScript respectively, without requiring two separate files

### Requirement: Boot-time seeder upserts procedure rows from the SQL files

A boot-time seeder service SHALL parse the `procedures/<name>/<N>.sql` tree on application bootstrap and upsert one `ToolsProcedure` row per procedure+version. The seeder MUST be idempotent (re-running it does not duplicate rows) and MUST fail fast at boot with a message naming the offending file when a file is malformed (missing delimiter or empty section).

#### Scenario: Seeder upserts rows on boot

- **WHEN** the application boots with valid `.sql` files present
- **THEN** the seeder upserts a `ToolsProcedure` row for each procedure+version found, and a second boot upserts the same rows without creating duplicates

#### Scenario: Malformed file aborts boot with a clear error

- **WHEN** a procedure `.sql` file is missing the `-- @up` delimiter or has an empty up section
- **THEN** the seeder throws at bootstrap an error that names the offending file path, aborting boot

### Requirement: Version is a per-procedure correlative integer

The `version` field of `ToolsProcedure` SHALL be a per-procedure correlative integer, not a semantic-version string. The desired state of a procedure MUST be its highest-version file; older version files are git history and MUST NOT be re-deployed.

#### Scenario: Highest version is the desired state

- **WHEN** `run-scripts` evaluates a procedure that has files `1.sql`, `2.sql`, and `3.sql`
- **THEN** it targets version `3` as the desired state and does not re-deploy versions `1` or `2`

#### Scenario: Correlative is scoped per procedure

- **WHEN** two distinct procedures each have a version `2`
- **THEN** the system treats them independently, ordering versions only within each procedure's own `<name>` scope

### Requirement: Deploy executes DDL in a transaction with the correct query mode

Every deploy SHALL wrap the DDL execution and the flag updates (`isExecuted`, `isActive`, `executedAt`, `hash`) in a single database transaction, and MUST execute the DDL with `QueryTypes.RAW`. A `run-scripts` batch MUST run as one all-or-nothing transaction so a partial failure leaves no half-applied state.

#### Scenario: Failed DDL rolls back flags

- **WHEN** an up-script DDL execution fails mid-deploy
- **THEN** the transaction rolls back and `ToolsProcedure` flags (`isExecuted`, `executedAt`, `hash`) remain unchanged, consistent with the unmodified database

#### Scenario: Batch failure rolls back the whole run

- **WHEN** `run-scripts` deploys ten procedures and the seventh fails
- **THEN** the single transaction rolls back all six prior deploys, leaving the database in its pre-run state

#### Scenario: DDL runs as RAW not SELECT

- **WHEN** the execution service runs a `CREATE OR REPLACE FUNCTION` statement
- **THEN** it issues the statement with `QueryTypes.RAW`, not `QueryTypes.SELECT`

### Requirement: Drift detection compares the hash of the live normalized definition

Drift detection SHALL store, at deploy time, the SHA-256 hash of the Postgres-normalized deployed definition and `check-script` MUST recompute that hash from the live database object and compare. The implementation MUST NOT string-compare the file SQL against the live definition, and MUST branch by `type` (`pg_get_functiondef` for FUNCTION/PROCEDURE; `pg_get_triggerdef` / `information_schema.triggers` for TRIGGER).

#### Scenario: Out-of-band change is detected as drift

- **WHEN** `check-script` runs after someone altered the live function definition outside the platform
- **THEN** the recomputed hash of the live definition differs from the stored `hash`, the procedure is flagged `isUpdated`, and `checkedAt` is updated

#### Scenario: No drift when the live definition is unchanged

- **WHEN** `check-script` runs and the live definition still matches what was deployed
- **THEN** the recomputed hash equals the stored `hash`, `isUpdated` stays false, and no false drift is reported despite Postgres reformatting the definition

#### Scenario: Hash source branches by type

- **WHEN** the hash is captured for a TRIGGER versus a FUNCTION
- **THEN** the trigger definition is read via `pg_get_triggerdef` / `information_schema.triggers` and the function via `pg_get_functiondef`, never with a single hardcoded introspection query

### Requirement: Lifecycle endpoints use parameterized catalog lookups

The four lifecycle endpoints SHALL query `information_schema` / `pg_catalog` using bind parameters and MUST NOT interpolate `procedure.name` into the SQL string. This closes the SQL-injection smell inherited from the legacy implementation.

#### Scenario: Catalog lookup binds the procedure name

- **WHEN** a handler resolves a procedure's `oid` or checks its existence
- **THEN** the procedure name is passed as a bind parameter, and no procedure name is concatenated into the query text

### Requirement: check-script requires a write permission

The `check-script` endpoint SHALL be protected by a write-level permission because it mutates `ToolsProcedure` state (`isUpdated`, `checkedAt`, `isExecuted`). It MUST NOT be protected by a read-only permission, correcting the legacy mismatch.

#### Scenario: check-script is authorized as a write

- **WHEN** `check-script` is invoked
- **THEN** authorization is enforced via a write permission (e.g. `tools.procedure.update`), and a caller holding only a read permission is denied

### Requirement: Execution errors are surfaced to the UI

DDL execution failures SHALL be normalized and propagated through the Aurora error pipeline (HttpException with translation + params → Apollo ErrorLink → toast), not merely logged. The frontend MUST present the failure to the operator.

#### Scenario: A failed deploy shows an error toast

- **WHEN** an up-script or run-scripts execution fails
- **THEN** the backend throws a normalized error carrying a translation key, and the frontend displays an error toast to the operator rather than failing silently

### Requirement: Lifecycle is governance only, no procedure invocation

The four endpoints SHALL only install, uninstall, check, and deploy procedure definitions and MUST NOT invoke the procedures as business logic. No invocation port is introduced.

#### Scenario: Endpoints operate on definitions, not invocations

- **WHEN** any of up-script, down-script, check-script, or run-scripts runs
- **THEN** it creates, drops, inspects, or deploys the procedure definition, and never calls the procedure to perform business work

### Requirement: Frontend list and read-only detail with actions and status badges

The frontend SHALL provide a list and a `view`-mode detail for `ToolsProcedure`, showing the up/down scripts in a read-only code viewer (scripts are file-sourced, never UI-edited). The detail and list MUST expose the four actions as buttons — install and uninstall with confirmation dialogs, check per row, run-scripts global with confirmation — and MUST render `isUpdated`, `isExecuted`, and `isActive` as status badges, all internationalized.

#### Scenario: Scripts are displayed read-only

- **WHEN** an operator opens a procedure detail
- **THEN** the up and down scripts render in a read-only code viewer with no editing affordance

#### Scenario: Destructive actions confirm before running

- **WHEN** an operator clicks install (up-script), uninstall (down-script), or run-scripts
- **THEN** a confirmation dialog is shown before the mutation is sent

#### Scenario: Status is shown as badges

- **WHEN** the list or detail renders a procedure
- **THEN** `isUpdated` (drift), `isExecuted`, and `isActive` appear as i18n status badges
