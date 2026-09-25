# report-catalog Specification

## Purpose

The `reporting` bounded context's catalog capability: the `report` aggregate storing declared metadata (`definitionKey`, `name`, `description`, `category`, `owner`, `updateFrequency`, `selection` jsonb, `isSystem`, `accountId`, `visibility`, `tenantId`, plus audit fields) and computed metadata cached from the most recent execution (`lastRunAt`, `lastRowCount`); a per-account favorites pivot (`report-favorite`) that replicates the `HubAppAccount` pattern (lazy upsert, `accountId` always resolved from the JWT via `@CurrentAccount()`, never from client payload); and the catalog query that lists reports filtered simultaneously by permission, tenant scope, and visibility rules, grouped by category with a favorites section at the top. A seed registers at least one system report per available cube so the catalog is never empty after a fresh deploy.

## Requirements

### Requirement: Report aggregate with declared and computed metadata

The `report` aggregate in the `reporting` BC SHALL store declared (cheap, set once) metadata: `definitionKey` (string, FK to a registered cube), `name`, `description`, `category`, `owner`, `updateFrequency`, `selection` (jsonb, the cube instance: `dimensions`, `measures`, default `filters` as `{ id, operator, value }` and default `sort`), `isSystem` (boolean), `accountId` (UUID, owning account for non-system reports), `visibility` (`'public' | 'account'`), `tenantId` (scoping tenant), and standard audit fields. It SHALL also store computed cached metadata updated after each execution: `lastRunAt` (timestamp) and `lastRowCount` (integer). These two fields MUST be updated on the executed report row, identified by its id, in a background write after a successful execution and MUST NOT block the response — EXCEPT for a shared row (`tenantId` null, which includes every system report): a shared row is executed by accounts of different tenants and MUST NOT receive the execution cache, so no tenant sees another tenant's row count or run time.

#### Scenario: System report is visible regardless of accountId

- **WHEN** the catalog is queried and a report has `isSystem = true`
- **THEN** that report appears in the listing for all accounts that have the reporting permission, regardless of accountId

#### Scenario: Account-scoped report is visible only to its owning account

- **WHEN** the catalog is queried and a report has `isSystem = false` and `visibility = 'account'`
- **THEN** that report appears only for the account matching its `accountId`

#### Scenario: lastRunAt and lastRowCount reflect most recent successful execution

- **WHEN** report R with a non-null `tenantId` is executed successfully with N rows returned
- **THEN** row R's `lastRunAt` is updated to the current timestamp and its `lastRowCount` to N, and no other report row sharing R's `definitionKey` is updated

#### Scenario: Shared row receives no execution cache

- **WHEN** an account of tenant A executes a system report whose `tenantId` is null
- **THEN** the row's `lastRunAt` and `lastRowCount` are not written, so an account of tenant B listing the catalog sees no value derived from tenant A's execution

### Requirement: Seeded system reports

The `reporting` BC SHALL include a seed that registers at least one system report (`isSystem = true`) per available cube at boot, so the catalog is never empty after a fresh deploy. System report seeds are idempotent (upsert by `definitionKey`).

#### Scenario: System reports are present after fresh install

- **WHEN** the application is deployed on a clean database
- **THEN** the reporting catalog contains at least one report with `isSystem = true` for each registered cube key

#### Scenario: Seed is idempotent on re-deploy

- **WHEN** the seed runs a second time on a database that already has the system reports
- **THEN** no duplicate rows are created and no error is thrown

### Requirement: Per-account favorites — pivot owned by current account from JWT

The `reporting` BC SHALL provide a `report-favorite` pivot entity linking `accountId` (from JWT, never from client payload) and `reportId`. The toggle operation MUST be a lazy upsert: if no row exists it inserts (favorite = true); if a row exists it toggles the current state. The `accountId` MUST ALWAYS be resolved from `@CurrentAccount()` and MUST NOT be accepted from any client payload (implements BR-REPORT-FAVORITE and replicates the pattern of BR-HUB-APP-ACCOUNT-001).

#### Scenario: Toggle creates a favorite row on first call

- **WHEN** an authenticated account calls toggle-favorite for a report that is not yet in their favorites
- **THEN** a new `report-favorite` row is created with `accountId` from the JWT and the report becomes a favorite

#### Scenario: Toggle removes favorite on second call

- **WHEN** an authenticated account calls toggle-favorite for a report already in their favorites
- **THEN** the `report-favorite` row is deleted (or marked inactive) and the report is no longer a favorite

#### Scenario: Client payload accountId is ignored

- **WHEN** a client sends a toggle-favorite request with an explicit `accountId` field in the payload
- **THEN** the operation uses the `accountId` from `@CurrentAccount()` and ignores the payload value; no error is thrown for the extra field

#### Scenario: Favorites are account-isolated

- **WHEN** account A favorites a report
- **THEN** listing favorites for account B does not include that report, even if both accounts can see the same report in the catalog

### Requirement: Catalog listing filtered by permission and tenant

The `reporting` BC SHALL expose a catalog query that returns reports filtered simultaneously by: (a) the authenticated account having the reporting-read permission, (b) the report's `tenantId` being null or within `account.dTenants`, (c) report visibility (`isSystem = true` OR `accountId = currentAccount.id`), and (d) the account holding every `requiredPermissions` entry of the report's cube. Rules (b) and (c) together are the report row-visibility rule and SHALL be the single rule also enforced by execution (see "Report execution by instance"). The catalog SHALL read `resultMode` from the registered cube with no default value and SHALL apply no cube-registration filter: a row whose cube is not registered cannot survive a boot (see "Boot-time cleanup of reports without a registered cube"), so every listed row resolves its cube. Each listed report SHALL carry its cube's `resultMode` and its `filterDescriptors` — one per declared cube filter, with `id`, `label`, `widget` and `operators`, in declaration order (empty when the cube declares none). The catalog listing MUST include the favorites section (reports favorited by the current account) as a separate group at the top, in addition to the category-grouped listing.

#### Scenario: Account without reporting permission receives empty catalog

- **WHEN** an authenticated account without the reporting-read permission requests the catalog
- **THEN** the response is an empty list (or a 403, per the transport contract) with no report data exposed

#### Scenario: Account only sees reports within their tenant scope

- **WHEN** the catalog is queried by an account whose `dTenants` is `['tenant-A']`
- **THEN** the result contains only reports whose `tenantId` is `'tenant-A'` or null; reports scoped to `'tenant-B'` are excluded

#### Scenario: Catalog response includes favorites section

- **WHEN** an account with at least one favorited report requests the catalog
- **THEN** the response payload includes a favorites group containing those reports, in addition to the category-grouped groups

#### Scenario: Catalog response groups reports by category

- **WHEN** the catalog is requested and reports span multiple categories
- **THEN** the response groups them by `category` value; each group contains the reports belonging to that category

#### Scenario: Catalog row carries the cube's result mode

- **WHEN** the catalog lists a report whose cube declares `resultMode: 'server'`
- **THEN** that row's `resultMode` is `server`

#### Scenario: Catalog row carries filter descriptors derived from the cube

- **WHEN** the catalog lists a report whose cube declares a filter `period` with label `Periodo`, widget `dateRange` and operators `['within']`
- **THEN** that row's `filterDescriptors` is `[{ id: 'period', label: 'Periodo', widget: 'dateRange', operators: ['within'] }]`

### Requirement: Report execution by instance

The `reporting` BC SHALL execute a report by the id of a stored report row. The execute input SHALL carry `reportId` plus the runtime-only `filters`, `sort` and `pagination`, as typed GraphQL input types (no `JSON` scalar for any of them); it SHALL NOT accept a `definitionKey`, a `selection`, an open-ended `params` map, or a REST `constraint`. The handler SHALL load the row by id, apply the report row-visibility rule of the catalog (tenant scope + `isSystem`/owner visibility), and pass the row's `definitionKey` and `selection` with the runtime values to the engine, which merges them (see report-engine "executeReport contract"). A row that does not exist and a row the account cannot see MUST produce the same not-found error, so execution does not reveal the existence of reports outside the caller's catalog. The cube's `requiredPermissions` and tenant scoping continue to apply inside the engine. The `accountId` and tenant set MUST come from the authenticated account, never from the payload.

#### Scenario: Visible report executes with its stored selection

- **WHEN** an account executes `{ reportId: R }` where R is a system report of cube `reporting.iam.accounts-by-role` with selection `{ dimensions: ['role'], measures: ['total_accounts'] }`
- **THEN** the engine receives key `reporting.iam.accounts-by-role` and that stored selection, and the result columns are `role` then `total_accounts`

#### Scenario: Another account's private report is not executable

- **WHEN** account B executes `{ reportId: R }` where R has `isSystem = false` and `accountId = A`
- **THEN** the call fails with a not-found error and no SQL is executed

#### Scenario: Report outside the tenant scope is not executable

- **WHEN** an account whose `dTenants` is `['tenant-A']` executes a report whose `tenantId` is `'tenant-B'`
- **THEN** the call fails with the same not-found error as a missing report

#### Scenario: Missing report id fails with not-found

- **WHEN** an account executes a `reportId` that matches no row
- **THEN** the call fails with a not-found error

#### Scenario: Client-supplied selection is not part of the contract

- **WHEN** the GraphQL schema is inspected
- **THEN** `ReportingExecuteReportInput` has fields `reportId`, `filters`, `sort` and `pagination` only, and none of them is typed `JSON`

#### Scenario: Cube permissions still gate execution by id

- **WHEN** report R passes the row-visibility rule for an account that lacks a `requiredPermissions` entry of R's cube
- **THEN** the call fails with a forbidden error and no SQL is executed

#### Scenario: Unregistered cube key at execution keeps the engine's not-found

- **WHEN** a visible report row reaches execution with a `definitionKey` that no registered cube matches (a row created between boot and a deploy)
- **THEN** the call fails with the engine's not-found error; the handler adds no guard of its own

### Requirement: Boot-time cleanup of reports without a registered cube

At every boot the system-report loader SHALL delete EVERY report row — system AND user-created — whose `definitionKey` matches no registered cube, deleting that row's favorites first (the favorites pivot does not cascade in the database). The cleanup SHALL run even when no cube is registered at all. Each deleted row SHALL be logged individually with a `[SystemReportLoad]` line naming its `definitionKey`, its id and whether it was a system or a user report. The existing cleanup of system rows of a REGISTERED cube whose `name` is no longer declared (only when that cube fully converged this boot) is unchanged. A failure of the cleanup SHALL be logged and SHALL NOT abort the boot, as today.

#### Scenario: Boot deletes a user report whose cube is gone, with its favorites

- **WHEN** the application boots and a user-created report R (`isSystem = false`) has `definitionKey = 'reporting.removed.cube'`, no registered cube has that key, and two accounts have favorited R
- **THEN** both favorite rows of R are deleted, then R is deleted, and a `[SystemReportLoad]` log line names `reporting.removed.cube` and R's id

#### Scenario: Boot deletes a system report whose cube is gone

- **WHEN** the application boots and a system report's `definitionKey` matches no registered cube
- **THEN** its favorites and the row are deleted and the deletion is logged with its key and id

#### Scenario: Reports of a cube contributed by another bounded context are kept

- **WHEN** the application boots and report rows belong to a cube contributed by a bounded context other than `reporting`
- **THEN** the loader reads that cube from the single registry, seeds its system reports, and deletes none of its rows

#### Scenario: Reports of registered cubes are kept

- **WHEN** the application boots and a user-created report's `definitionKey` matches a registered cube
- **THEN** the row and its favorites are untouched

#### Scenario: Cleanup runs when no cube is registered

- **WHEN** the application boots with no registered cube and report rows exist
- **THEN** every report row and its favorites are deleted and each deletion is logged
