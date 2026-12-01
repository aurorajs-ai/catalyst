# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Each account has at most one default personal view per tableId that stores only columns`
- TO: `### Requirement: Each account has at most one default personal view per tableId that stores its columns and its active view`

## MODIFIED Requirements

### Requirement: Each account has at most one default personal view per tableId that stores its columns and its active view

The default view of an account and `tableId` SHALL hold two things, each written by its own operation without overwriting the other: the column layout (saving the default columns) and the id of the account's active view of that list (setting the active view). Either operation SHALL create the default view when it does not exist. Two concurrent writes SHALL NOT produce two default views. A default view SHALL never be shared, and no other operation SHALL turn a view into a default view or a default view into a normal one.

#### Scenario: The first save creates the default view

- **GIVEN** an account with no default view for `iam.tag.list`
- **WHEN** it saves the default columns of `iam.tag.list`
- **THEN** one personal default view exists for that account and `tableId`, holding those columns

#### Scenario: A later save replaces the columns of the same default view

- **GIVEN** an account whose default view of `iam.tag.list` exists
- **WHEN** it saves new default columns
- **THEN** the same view holds the new columns and no second default view exists

#### Scenario: Concurrent saves keep a single default view

- **WHEN** two saves of the default columns of the same account and `tableId` run at the same time
- **THEN** exactly one default view exists afterwards

#### Scenario: A default view cannot be shared

- **WHEN** the owner updates its default view to shared
- **THEN** the request is rejected with a 400

#### Scenario: Saving columns keeps the active view

- **GIVEN** an account whose default view of `iam.tag.list` points to its active view `A`
- **WHEN** it saves new default columns
- **THEN** the default view still points to `A`

#### Scenario: Setting the active view keeps the columns

- **GIVEN** an account whose default view of `iam.tag.list` holds a column layout
- **WHEN** it sets its active view of `iam.tag.list`
- **THEN** the default view still holds the same column layout

#### Scenario: Setting the active view creates the default view

- **GIVEN** an account with no default view for `iam.tag.list`
- **WHEN** it sets its active view of `iam.tag.list` to `A`
- **THEN** one personal default view exists for that account and `tableId`, pointing to `A`, with no column layout

## ADDED Requirements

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
