## Purpose

This capability lets each authenticated user personalize their own HUB dashboard by starring favorite
applications and dragging cards into a personal order, independent of any administrative
configuration. It is backed by a lazily-created `hub/app-account` pivot keyed by (`appId`, `accountId`)
that the user's own `toggle-favorite`, `reorder-apps`, and `my-preferences` endpoints read and write
exclusively for the caller's own account (resolved from `@CurrentAccount()`, never client-supplied),
keeping this self-service surface fully separate from the permission-gated admin CRUD over the same
pivot table. It exists as its own capability because per-user preference is a different concern from
the HUB catalog itself: any authenticated user may use it regardless of whether they hold `hub.app.*`
administrative permissions.

## Requirements

### Requirement: Per-user app preference pivot

The system SHALL persist per-user dashboard preferences as a `hub/app-account` pivot aggregate linking a `HubApp` to an `IamAccount`, with a composite primary key (`appId` + `accountId`), an `isFavorite` boolean (`nullable: false`, `defaultValue: false`), a nullable `sort` smallint holding the account's personal ordering, and `avoidConstraint: true` because `IamAccount` belongs to a different bounded context. A pivot row is created lazily on the account's first interaction (starring OR reordering) and represents that account's preference for that app.

#### Scenario: Pivot module generated from the inline declaration

- **WHEN** the `accounts` many-to-many field with its inline `pivot:` block is added to
  `blueprint/hub/app.module.yaml` and `catalyst generate` is run for backend and frontend
- **THEN** the `hub/app-account` module is emitted under `@api/hub/**`, `@app/hub/**`, and the
  frontend `apps/hub/app-account/**`, mirroring the `OAuthApplicationClient` pivot shape
- **AND** the pivot carries the composite PK (`appId`, `accountId`), the `isFavorite` boolean
  (`nullable: false`, `defaultValue: false`), the nullable `sort` smallint, and `avoidConstraint: true`
  so no physical foreign key couples `hub` to `iam` at the database level

#### Scenario: A preference is one pivot row per (app, account) pair, created lazily

- **WHEN** an account first favorites or reorders an app
- **THEN** exactly one pivot row exists for that (`appId`, `accountId`) pair, created on that first interaction
- **AND** favoriting or reordering the same app again updates that row in place and does not create a duplicate row

#### Scenario: Unfavoriting keeps the row so personal order survives

- **WHEN** an account unfavorites an app whose pivot row carries a personal `sort`
- **THEN** the pivot row is kept with `isFavorite` set to false and its `sort` preserved, rather than deleted

### Requirement: Toggle a favorite for the authenticated account

The system SHALL expose a `toggle-favorite` mutation on `hub/app` that adds or removes a favorite for
the authenticated account, taking only `appId` as input. The account MUST be resolved server-side from
the request principal via `@CurrentAccount()`; the client MUST NEVER send an `accountId`.

#### Scenario: Favoriting an app that is not yet favorited

- **WHEN** an authenticated account calls `toggle-favorite` with an `appId` it has not favorited
- **THEN** the system lazily upserts the pivot row for (`appId`, the current account's id) with
  `isFavorite` true and reports the app as favorited

#### Scenario: Unfavoriting an app that is already favorited

- **WHEN** an authenticated account calls `toggle-favorite` with an `appId` it has already favorited
- **THEN** the system updates the pivot row for (`appId`, the current account's id) setting
  `isFavorite` to false, keeping the row and its personal `sort`, and reports the app as not favorited

#### Scenario: The client cannot favorite on behalf of another account

- **WHEN** a `toggle-favorite` request is received
- **THEN** the favorited account is taken exclusively from the authenticated principal
  (`@CurrentAccount()`), never from any client-supplied account identifier

#### Scenario: Any authenticated user can toggle a favorite

- **WHEN** an authenticated user without `hub.app.*` permissions calls `toggle-favorite`
- **THEN** the request is authorized by `hub.dashboard.access` (any authenticated user who can access
  the dashboard) and succeeds

### Requirement: Reorder apps for the authenticated account

The system SHALL expose a `reorder-apps` mutation on `hub/app` that persists the authenticated account's personal ordering, taking an ordered list of `appId`s as input. The account MUST be resolved server-side from the request principal via `@CurrentAccount()`; the client MUST NEVER send an `accountId`. The handler MUST lazily upsert one preference row per `appId` with its `sort` set to the app's index in the received list, and MUST only ever write rows keyed by the current account's id. The input list MUST contain at most 200 entries, MUST NOT contain duplicate `appId`s, and every entry MUST be a valid UUID.

#### Scenario: Persisting a new personal order lazily upserts rows

- **WHEN** an authenticated account calls `reorder-apps` with an ordered list of `appId`s
- **THEN** the system upserts the pivot row for each (`appId`, the current account's id) with `sort`
  equal to that `appId`'s index in the received list, creating rows that did not yet exist

#### Scenario: Reordering only ever touches the caller's rows

- **WHEN** a `reorder-apps` request is received
- **THEN** every written pivot row is keyed by the authenticated principal's account id
  (`@CurrentAccount()`), never by any client-supplied account identifier

#### Scenario: Reordering is idempotent per (app, account) pair

- **WHEN** an account reorders apps it has reordered before
- **THEN** the existing pivot rows are updated in place with the new `sort` values without creating
  duplicate rows

#### Scenario: Any authenticated user can reorder their apps

- **WHEN** an authenticated user without `hub.app.*` permissions calls `reorder-apps`
- **THEN** the request is authorized by `hub.dashboard.access` and succeeds

#### Scenario: Input list exceeding 200 entries is rejected

- **WHEN** a `reorder-apps` request carries more than 200 `appId`s
- **THEN** the system rejects the request with a `BadRequestException` before writing any rows

#### Scenario: Input list with duplicate appIds is rejected

- **WHEN** a `reorder-apps` request carries duplicate `appId`s
- **THEN** the system rejects the request with a `BadRequestException` before writing any rows

#### Scenario: Input list with non-UUID entries is rejected

- **WHEN** a `reorder-apps` request carries an entry that is not a valid UUID
- **THEN** the system rejects the request with a `BadRequestException` before writing any rows

### Requirement: List the authenticated account's preferences

The system SHALL expose a `my-preferences` query on `hub/app` that returns the preference rows belonging to the authenticated account, taking no input. Each returned row carries the `appId`, the `isFavorite` flag, and the personal `sort`. The account MUST be resolved server-side via `@CurrentAccount()`.

#### Scenario: Return the current account's preferences

- **WHEN** an authenticated account calls `my-preferences`
- **THEN** the system returns that account's preference rows, each carrying `appId`, `isFavorite`, and
  the personal `sort`

#### Scenario: Empty result when the account has no preferences

- **WHEN** an authenticated account with no preference rows calls `my-preferences`
- **THEN** the system returns an empty result, not an error

#### Scenario: Preferences are scoped to the caller

- **WHEN** two different accounts each call `my-preferences`
- **THEN** each receives only their own preference rows, never another account's

#### Scenario: Any authenticated user can read their preferences

- **WHEN** an authenticated user without `hub.app.*` permissions calls `my-preferences`
- **THEN** the request is authorized by `hub.dashboard.access` and succeeds

### Requirement: Admin pivot CRUD stays permission-gated

The system SHALL keep the CLI-generated CRUD endpoints of the `hub/app-account` pivot behind their
default `hub.app-account.*` permissions. Those endpoints MUST NOT be the public preferences API; the
preferences API is exclusively the `@CurrentAccount()`-scoped `toggle-favorite`, `reorder-apps`, and
`my-preferences` endpoints.

#### Scenario: Generated pivot CRUD requires admin permissions

- **WHEN** a request hits a generated `hub/app-account` CRUD endpoint
- **THEN** it is authorized by the endpoint's default `hub.app-account.*` permission, unchanged by this
  change

#### Scenario: Preferences never flow through the admin pivot CRUD

- **WHEN** a regular user favorites, reorders, or lists their preferences
- **THEN** the request goes through `toggle-favorite` / `reorder-apps` / `my-preferences`
  (`hub.dashboard.access`), never through the permission-gated pivot CRUD

### Requirement: Favorite star control on the app card

The system SHALL render a star control on each dashboard app card that reflects the app's favorite
state and lets the user toggle it. The card component MUST stay presentational: it receives an
`isFavorite` input and emits a `favoriteToggle` output (events-only), holding no data-access logic
itself, per the project's relationship-component convention.

#### Scenario: Star reflects the favorite state

- **WHEN** a card renders for an app the user has favorited
- **THEN** the star is shown in its active (favorited) state; otherwise it shows the inactive state

#### Scenario: Activating the star emits the toggle event

- **WHEN** the user activates the star on a card
- **THEN** the card emits `favoriteToggle` for that app and does NOT itself call the server

#### Scenario: Star activation does not trigger app navigation

- **WHEN** the user activates the star on a card whose body links to the app's `url`
- **THEN** the favorite toggle is handled without navigating to the app

### Requirement: Drag and drop reordering of dashboard apps

The system SHALL let the user reorder dashboard apps via drag and drop, independently within the favorites group and within the non-favorites group, using Angular CDK `DragDrop` (already a dependency, no new package added). A drop MUST produce the new ordered list of `appId`s for the affected group, which the dashboard persists via `reorder-apps`. Dragging a card MUST NOT trigger the card's app-launch navigation.

#### Scenario: Reordering within a group emits the new order

- **WHEN** the user drags a card to a new position within its group
- **THEN** the dashboard produces the new ordered `appId[]` for that group and calls `reorder-apps`
  with it

#### Scenario: Groups reorder independently

- **WHEN** the user reorders cards within the favorites group
- **THEN** the non-favorites group's order is unaffected, and vice versa

#### Scenario: Dragging does not launch the app

- **WHEN** the user drags a card whose body links to the app's `url`
- **THEN** the reorder is handled without navigating to the app
