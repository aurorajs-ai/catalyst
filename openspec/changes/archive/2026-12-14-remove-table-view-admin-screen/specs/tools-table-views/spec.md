# Spec Delta

## ADDED Requirements

### Requirement: Views have no administration screen and no generic read API

Views SHALL be read only through the owner operation that lists the views visible to the account
of the token (implements BR-TOOLS-TABLE-VIEW-001). No generic find, find by id, get, paginate,
count, max, min or sum operation of views SHALL exist in the API, and the application SHALL offer
no administration screen of views.

#### Scenario: The generic read operations do not exist in the GraphQL API

- **WHEN** a client calls `toolsPaginateTableViews`, `toolsGetTableViews`, `toolsFindTableView`,
  `toolsFindTableViewById`, `toolsCountTableView`, `toolsMaxTableView`, `toolsMinTableView` or
  `toolsSumTableView`
- **THEN** the request is rejected because the field does not exist in the schema
- **AND** no view is returned

#### Scenario: The generic read routes do not exist in the REST API

- **WHEN** a client calls `POST /tools/table-views/paginate`, `POST /tools/table-views/get`,
  `POST /tools/table-view/find`, `POST /tools/table-view/find/<id>`, `POST /tools/table-view/count`,
  `POST /tools/table-view/max`, `POST /tools/table-view/min` or `POST /tools/table-view/sum`
- **THEN** the response is a 404
- **AND** no view is returned

#### Scenario: Another account's personal view cannot be read through any operation

- **GIVEN** account A with a personal view of `iam.tag.list`
- **AND** account B holding every permission of the `tools` bounded context and `iam.tag.get`
- **WHEN** account B lists the views it may see of `iam.tag.list`
- **THEN** A's personal view is not returned

#### Scenario: The application has no administration screen of views

- **WHEN** a user navigates to `/tools/table-view`
- **THEN** no views administration list is rendered

#### Scenario: The owner operations keep working

- **GIVEN** an account holding `iam.tag.get`
- **WHEN** it lists, creates, updates, deletes a view of `iam.tag.list` or sets its active view
- **THEN** each operation behaves as before this change

### Requirement: The only permission of the table-view module is the share permission

The `tools` seed SHALL declare `tools.tableView.share` as the only permission of the table-view
module. The permissions `tools.tableView.access`, `get`, `create`, `update`, `upsert` and `delete`
SHALL NOT be seeded, and a data migration SHALL remove them, with their role assignments, from a
database that already holds them.

#### Scenario: A fresh database holds only the share permission

- **WHEN** the backend boots against an empty database and the seeders run
- **THEN** `tools.tableView.share` exists
- **AND** no other permission named `tools.tableView.*` exists

#### Scenario: The migration removes the old permissions and their role assignments

- **GIVEN** a database holding `tools.tableView.get` assigned to a role, and
  `tools.tableView.share`
- **WHEN** the tools migration that deletes the table-view CRUD permissions is activated and run
- **THEN** no permission named `tools.tableView.access`, `get`, `create`, `update`, `upsert` or
  `delete` exists
- **AND** no role keeps an assignment to any of them
- **AND** `tools.tableView.share` and its role assignments remain

#### Scenario: The migration is idempotent

- **GIVEN** a database where the old permissions were already removed, or never existed
- **WHEN** the migration runs
- **THEN** it succeeds and changes nothing

## REMOVED Requirements

### Requirement: The administration screen of views is read-only

**Reason**: The generated administration screen and its read API had no account scope, so a holder
of `tools.tableView.get` read the personal views of every account, contrary to
BR-TOOLS-TABLE-VIEW-001. The screen could not act on views, so it is removed instead of scoped.

**Migration**: Read views through the owner operation that lists the views visible to the account
(`get-visible`). Activate and run the tools migration that deletes the table-view CRUD permissions
(`POST /tools/migration/run-scripts`) to remove the orphan permission rows.
