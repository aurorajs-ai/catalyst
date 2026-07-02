# report-catalog Specification

## Purpose

The `reporting` bounded context's catalog capability: the `report` aggregate storing declared metadata (`definitionKey`, `name`, `description`, `category`, `owner`, `updateFrequency`, `selection` jsonb, `isSystem`, `accountId`, `visibility`, `tenantId`, plus audit fields) and computed metadata cached from the most recent execution (`lastRunAt`, `lastRowCount`); a per-account favorites pivot (`report-favorite`) that replicates the `HubAppAccount` pattern (lazy upsert, `accountId` always resolved from the JWT via `@CurrentAccount()`, never from client payload); and the catalog query that lists reports filtered simultaneously by permission, tenant scope, and visibility rules, grouped by category with a favorites section at the top. A seed registers at least one system report per available cube so the catalog is never empty after a fresh deploy.

## Requirements

### Requirement: Report aggregate with declared and computed metadata

The `report` aggregate in the `reporting` BC SHALL store declared (cheap, set once) metadata: `definitionKey` (string, FK to a registered cube), `name`, `description`, `category`, `owner`, `updateFrequency`, `selection` (jsonb, the cube instance), `isSystem` (boolean), `accountId` (UUID, owning account for non-system reports), `visibility` (`'public' | 'account'`), `tenantId` (scoping tenant), and standard audit fields. It SHALL also store computed cached metadata updated after each execution: `lastRunAt` (timestamp) and `lastRowCount` (integer). These two fields MUST be updated in a background write after a successful execution and MUST NOT block the response.

#### Scenario: System report is visible regardless of accountId

- **WHEN** the catalog is queried and a report has `isSystem = true`
- **THEN** that report appears in the listing for all accounts that have the reporting permission, regardless of accountId

#### Scenario: Account-scoped report is visible only to its owning account

- **WHEN** the catalog is queried and a report has `isSystem = false` and `visibility = 'account'`
- **THEN** that report appears only for the account matching its `accountId`

#### Scenario: lastRunAt and lastRowCount reflect most recent successful execution

- **WHEN** `executeReport` completes successfully with N rows returned
- **THEN** the `report` row's `lastRunAt` is updated to the current timestamp and `lastRowCount` is updated to N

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

The `reporting` BC SHALL expose a catalog query that returns reports filtered simultaneously by: (a) the authenticated account having the reporting-read permission, (b) the report's `tenantId` being within `account.dTenants`, and (c) report visibility rules (`isSystem = true` OR `accountId = currentAccount.id`). The catalog listing MUST include the favorites section (reports favorited by the current account) as a separate group at the top, in addition to the category-grouped listing.

#### Scenario: Account without reporting permission receives empty catalog

- **WHEN** an authenticated account without the reporting-read permission requests the catalog
- **THEN** the response is an empty list (or a 403, per the transport contract) with no report data exposed

#### Scenario: Account only sees reports within their tenant scope

- **WHEN** the catalog is queried by an account whose `dTenants` is `['tenant-A']`
- **THEN** the result contains only reports whose `tenantId` is `'tenant-A'`; reports scoped to `'tenant-B'` are excluded

#### Scenario: Catalog response includes favorites section

- **WHEN** an account with at least one favorited report requests the catalog
- **THEN** the response payload includes a favorites group containing those reports, in addition to the category-grouped groups

#### Scenario: Catalog response groups reports by category

- **WHEN** the catalog is requested and reports span multiple categories
- **THEN** the response groups them by `category` value; each group contains the reports belonging to that category
