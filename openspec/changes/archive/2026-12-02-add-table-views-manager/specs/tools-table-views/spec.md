# Spec Delta

## REMOVED Requirements

### Requirement: Each account has at most one default personal view per tableId that stores only columns

**Reason**: Owner decision 2026-12-01: column changes are session-scoped and the server column path is removed; the default view now holds only the account's active view.
**Migration**: Replaced by "Each account has at most one default personal view per tableId that stores only its active view". Existing default rows keep an unused column layout that nothing reads.

## ADDED Requirements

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
