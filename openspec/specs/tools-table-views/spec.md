# tools-table-views Specification

## Purpose

Saved views of a list: what a view stores, who sees it (by the list's read permission and by
tenant), who may share, edit and delete it, the automatic default view of each account, and what
happens to views when their owner account is deleted.

## Requirements

### Requirement: A view stores the list identity, its owner, its sharing and a state without transient parameters

A view SHALL store a `tableId`, a `name`, an `ownerAccountId`, `isShared`, a `tenantId`, `isDefault`
and a `state`. The `state` SHALL hold only the filter, the sort and the column layout (visibility,
order, pinning). A `state` carrying any other key, including search, page or page size, SHALL be
rejected with a 400 and nothing SHALL be written.

#### Scenario: A view with filter, sort and columns is stored

- **WHEN** an account saves a view whose state holds a filter, a sort and a column layout
- **THEN** the stored view returns exactly that state

#### Scenario: A state carrying the page or the search is rejected

- **WHEN** an account saves a view whose state includes `page`, `size` or `search`
- **THEN** the request is rejected with a 400 and no view is written

#### Scenario: A malformed tableId is rejected

- **WHEN** an account saves a view whose `tableId` is not `<bc>.<module>.<variant>[.<dataKey>]` in camelCase segments
- **THEN** the request is rejected with a 400 and no view is written

### Requirement: The owner of a view is always the account of the token

Every view operation SHALL take the owner from the authenticated account. An owner id or an owner
field sent by the client SHALL never decide who owns or edits a view.

#### Scenario: A client-supplied owner is ignored

- **WHEN** account A creates a view with a payload that names account B as owner
- **THEN** the stored view's `ownerAccountId` is A

### Requirement: Every view operation requires the list's read permission derived from the tableId

Every view operation SHALL derive the read permission `<bc>.<module>.get` from the first two segments
of the `tableId` and SHALL refuse the operation with a 403 when the account's permissions do not hold
it. The client SHALL NOT send the permission. `iam.sudo` SHALL NOT exempt an account from this check.

#### Scenario: An account with the list's read permission lists views

- **GIVEN** an account holding `iam.tag.get`
- **WHEN** it lists the views of `iam.tag.list`
- **THEN** the request succeeds

#### Scenario: An account without the list's read permission is refused

- **GIVEN** an account that does not hold `iam.tag.get`
- **WHEN** it lists, creates, updates or deletes a view of `iam.tag.list`
- **THEN** the request is refused with a 403

#### Scenario: A data key in the tableId does not change the permission

- **GIVEN** an account holding `reporting.report.get`
- **WHEN** it lists the views of `reporting.report.viewer.<reportId>`
- **THEN** the request succeeds

### Requirement: An account sees its personal views and the shared views of its direct tenants and their ancestors

Listing the views of a `tableId` SHALL return the account's own personal views of that `tableId`
and the shared views of that `tableId` whose tenant is one of the account's direct tenants or one of
their ancestors. Direct tenants are the account's tenant assignments, never the descendants that
`dTenants` may add. Personal views of other accounts SHALL never be returned.

#### Scenario: A child tenant sees the shared views of its parent

- **GIVEN** tenant P with a child tenant C, and a view of `iam.tag.list` shared in P
- **WHEN** an account whose direct tenant is C lists the views of `iam.tag.list`
- **THEN** the shared view of P is returned

#### Scenario: A sibling tenant does not see another sibling's shared views

- **GIVEN** tenants S1 and S2 under the same parent, and a view of `iam.tag.list` shared in S1
- **WHEN** an account whose only direct tenant is S2 lists the views of `iam.tag.list`
- **THEN** the shared view of S1 is not returned

#### Scenario: A parent does not see the shared views of its children

- **GIVEN** tenant P with a child tenant C, and a view of `iam.tag.list` shared in C
- **WHEN** an account whose only direct tenant is P, with `hasAddChildTenants` true, lists the views of `iam.tag.list`
- **THEN** the shared view of C is not returned

#### Scenario: Personal views of another account are never listed

- **WHEN** account A lists the views of a `tableId` for which account B has a personal view
- **THEN** B's personal view is not returned

#### Scenario: Views of another tableId are not listed

- **WHEN** an account lists the views of `iam.tag.list`
- **THEN** no view of another `tableId` is returned

### Requirement: Sharing requires the global share permission and one direct tenant of the owner

A view SHALL become shared only when its owner holds `tools.tableView.share`, and its `tenantId`
SHALL be one of the owner's direct tenants. A personal view SHALL carry no tenant. Without the share
permission an account SHALL only create and keep personal views.

#### Scenario: An owner with the share permission shares in one of its direct tenants

- **GIVEN** an account holding `tools.tableView.share` whose direct tenants are T1 and T2
- **WHEN** it saves a shared view with `tenantId` T2
- **THEN** the view is stored as shared in T2

#### Scenario: Sharing without the share permission is refused

- **GIVEN** an account that does not hold `tools.tableView.share`
- **WHEN** it creates a shared view, or updates a personal view to shared
- **THEN** the request is refused with a 403 and nothing is written

#### Scenario: Sharing in a tenant that is not a direct tenant of the owner is refused

- **GIVEN** an account holding `tools.tableView.share` whose only direct tenant is C, child of P
- **WHEN** it saves a shared view with `tenantId` P
- **THEN** the request is rejected with a 400 and nothing is written

#### Scenario: A shared view without a tenant is rejected

- **WHEN** an account saves a shared view with no `tenantId`
- **THEN** the request is rejected with a 400

#### Scenario: Unsharing clears the tenant

- **WHEN** the owner updates its shared view to personal
- **THEN** the view is stored with `isShared` false and no tenant

### Requirement: Only the owner edits and deletes its views, and iam.sudo also edits and deletes shared views of others

An account SHALL edit and delete only the views it owns. An account holding `iam.sudo` SHALL also
edit and delete shared views of other accounts, including shared views with no owner, but SHALL
NEVER edit or delete a personal view of another account. A view the account may not edit SHALL be
answered as not found, so its existence does not leak.

#### Scenario: The owner edits its view

- **WHEN** the owner renames its view
- **THEN** the view is stored with the new name

#### Scenario: Another account cannot edit or delete a view

- **GIVEN** account B without `iam.sudo`
- **WHEN** B updates or deletes a view owned by account A
- **THEN** the request is answered as not found and the view is unchanged

#### Scenario: Sudo edits a shared view of another account

- **GIVEN** account S holding `iam.sudo`
- **WHEN** S renames or deletes a view shared by account A
- **THEN** the change is applied

#### Scenario: Sudo cannot touch a personal view of another account

- **GIVEN** account S holding `iam.sudo`
- **WHEN** S updates or deletes a personal view of account A
- **THEN** the request is answered as not found and the view is unchanged

#### Scenario: Sudo does not move a shared view of another account

- **GIVEN** account S holding `iam.sudo`
- **WHEN** S updates a view shared by account A changing its tenant or making it personal
- **THEN** the request is rejected with a 400 and the view is unchanged

### Requirement: Deleting an account deletes its personal views and keeps its shared views without owner

When an account is deleted, its personal views SHALL be deleted and its shared views SHALL be kept
with no owner. A shared view with no owner SHALL stay visible under the visibility rule and SHALL be
editable and deletable only by `iam.sudo`.

#### Scenario: Personal views disappear with the account

- **GIVEN** account A with a personal view and a default view
- **WHEN** account A is deleted
- **THEN** neither view exists any more

#### Scenario: Shared views survive their owner

- **GIVEN** account A with a view shared in tenant T
- **WHEN** account A is deleted
- **THEN** the view still exists, shared in T, with no owner
- **AND** an account whose direct tenant is T still sees it

### Requirement: Each account has at most one default personal view per tableId that stores only its active view

The default view of an account and `tableId` SHALL hold only the id of the account's active view of that list, created or replaced by setting the active view. Two concurrent writes SHALL NOT produce two default views. A default view SHALL never be shared and SHALL hold no column layout, filter or sort: no operation saves column layouts on the server.

#### Scenario: The first set creates the default view

- **GIVEN** an account with no default view for `iam.tag.list`
- **WHEN** it sets its active view of `iam.tag.list` to `A`
- **THEN** one personal default view exists for that account and `tableId`, pointing to `A`, with no column layout

#### Scenario: A later set replaces the pointer of the same default view

- **GIVEN** an account whose default view of `iam.tag.list` points to `A`
- **WHEN** it sets its active view of `iam.tag.list` to `B`
- **THEN** the same view points to `B` and no second default view exists

#### Scenario: Concurrent sets keep a single default view

- **WHEN** two sets of the active view of the same account and `tableId` run at the same time
- **THEN** exactly one default view exists afterwards

#### Scenario: A default view cannot be shared

- **WHEN** the owner updates its default view to shared
- **THEN** the request is rejected with a 400

#### Scenario: No operation saves a column layout

- **WHEN** a client calls an operation that saves the default columns of `iam.tag.list`
- **THEN** the operation does not exist in the API

### Requirement: An account sets its active view of a list in its own default view

An operation SHALL set, or clear with no view, the active view of a `tableId` for the account of the token, requiring the list's read permission derived from the `tableId` (403 without it). It SHALL write only that account's default view of that `tableId`; the client SHALL NOT name the account. Whether the referenced view is still visible is resolved by the client when it reads the views, not by this operation.

#### Scenario: Set the active view

- **GIVEN** an account holding `iam.tag.get`
- **WHEN** it sets view `A` as its active view of `iam.tag.list`
- **THEN** its default view of `iam.tag.list` points to `A`, and listing the visible views returns that default view with the pointer

#### Scenario: Clear the active view

- **WHEN** the account sets no active view for `iam.tag.list`
- **THEN** its default view points to no view

#### Scenario: Without the list's read permission

- **GIVEN** an account that does not hold `iam.tag.get`
- **WHEN** it sets its active view of `iam.tag.list`
- **THEN** the request is refused with a 403 and nothing is written

#### Scenario: Another account is never affected

- **WHEN** account A sets its active view of `iam.tag.list`
- **THEN** the default view of account B for `iam.tag.list` is unchanged

#### Scenario: A malformed tableId is rejected

- **WHEN** an account sets its active view for a `tableId` that is not `<bc>.<module>.<variant>[.<dataKey>]`
- **THEN** the request is rejected with a 400 and nothing is written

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
