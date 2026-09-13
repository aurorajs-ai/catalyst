## ADDED Requirements

### Requirement: HUB app reads reject client references to the accounts relation

The HUB app read operations (get-collection, find, find-by-id, paginate) MUST reject with HTTP 403 any client-supplied statement, `query` or `constraint`, that references the `accounts` relation of `HubApp` from `where`, `order`, or `aggregation`, before any data is read. A reference is any `where` key equal to `accounts` or starting with `accounts.`, at the root or inside `and`/`or`/`not` at any nesting depth; any `order` entry whose `field` is `accounts` or starts with `accounts.`; and any `aggregation.fields[].field` or `aggregation.groupBy[]` entry with the same shape. The rejection body MUST carry `statusCode: 403`, a `message` naming the referenced path, the translation key `Errors.HubAppAccountsNotQueryable`, and `params` with the `path` and `aggregate: 'HubApp'`. Statements that do not reference `accounts` MUST reach the read unchanged. This closes the account-membership oracle over `IamAccount` and `IamUser` columns; it does not change the eager-load stripping that `BR-HUB-APP-016` and `BR-HUB-APP-003` describe.

#### Scenario: Filtering by an account column through the launchpad read

- **WHEN** a caller holding `hub.launchpad.access` requests `hubGetApps` with `query: { where: { accounts: { email: { iLike: "%@example.test" } } } }`
- **THEN** the system responds with a 403 whose `params.path` is `accounts.email` and whose translation key is `Errors.HubAppAccountsNotQueryable`
- **AND** no read is executed against the repository

#### Scenario: Multi-hop reference names the full path

- **WHEN** a caller sends `where: { accounts: { user: { name: { eq: "Jane" } } } }` to any HUB app read
- **THEN** the system responds with a 403 whose message and `params.path` name `accounts.user.name`

#### Scenario: Existence form names the relation

- **WHEN** a caller sends `where: { accounts: {} }` to any HUB app read
- **THEN** the system responds with a 403 whose `params.path` is `accounts`

#### Scenario: Reference hidden inside logical operators

- **WHEN** a caller sends `where: { or: [{ isActive: { eq: true } }, { not: { and: [{ accounts: { username: { eq: "demo" } } }] } }] }`
- **THEN** the system responds with a 403 whose `params.path` is `accounts.username`

#### Scenario: Literal dotted key in where

- **WHEN** a caller sends `where: { "accounts.email": { eq: "user@example.test" } }`
- **THEN** the system responds with a 403 whose `params.path` is `accounts.email`

#### Scenario: Sorting or aggregating through the relation

- **WHEN** a caller sends `order: [{ field: "accounts.email", dir: "asc" }]`, or `aggregation: { fields: [{ fn: "count", field: "accounts.id" }] }`, or `aggregation: { fields: [{ fn: "count", field: "id" }], groupBy: ["accounts.email"] }`
- **THEN** the system responds with a 403 naming that path, instead of failing later with a generic server error

#### Scenario: The constraint argument is checked like the query

- **WHEN** a caller sends a clean `query` together with `constraint: { where: { accounts: { email: { eq: "user@example.test" } } } }` to a HUB app read that accepts both, or that `constraint` alone to find-by-id
- **THEN** the system responds with the same 403 and no read is executed

#### Scenario: Legitimate statements are unaffected

- **WHEN** a caller sends `where: { isActive: { eq: true } }` with `order: [{ field: "name", dir: "asc" }]`, or a statement that references `application.name`
- **THEN** the read runs and the statement reaches the repository with the same `where`, `order`, `limit`, and `offset` it was sent with
