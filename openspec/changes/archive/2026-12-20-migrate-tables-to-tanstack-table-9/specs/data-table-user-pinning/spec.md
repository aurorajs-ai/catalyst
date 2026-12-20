# Spec Delta

## MODIFIED Requirements

### Requirement: Lock toggle SHALL pin a column in runtime

The `<au-column-toggle>` component MUST allow the user to pin or unpin a column at runtime by clicking the lock button on each item. Clicking the lock on an unpinned column MUST pin it to the table engine's `start` region (the left edge in a left-to-right layout), which moves the column to the left pinned zone and reorders the table accordingly. Clicking the lock on an unpinned column whose column definition does NOT declare `sticky` MUST be allowed (soft lock). The component MUST treat declared sticky columns as hard locks (see separate requirement).

#### Scenario: User pins a previously unpinned column

- **WHEN** the user clicks the unlock icon next to a column that is currently unpinned and has no declared `sticky` in its `DataTableColumnDef`
- **THEN** the column becomes pinned to the left, the icon switches to the lock state, and the table reorders so the newly pinned column appears at the end of the left pinned zone

#### Scenario: User unpins a soft-locked column

- **WHEN** the user clicks the lock icon on a column that the user previously pinned (i.e., `sticky` was NOT declared in its column definition)
- **THEN** the column is unpinned, returns to the scroll zone, and the icon switches back to the unlock state

## ADDED Requirements

### Requirement: The kept column layout SHALL keep its left/right pinning shape

The column layout handed to the layout store and stored in a saved view MUST express pinning as `left` and `right` column lists, whatever the engine's own pinning vocabulary. A layout read from a store or a saved view MUST be applied with `left` as the start region and `right` as the end region, so layouts kept before the engine upgrade keep applying without a data migration.

#### Scenario: A layout kept before the upgrade is applied

- **GIVEN** a saved view of `iam.tag.list` whose layout pins `name` under `left`, written before the engine upgrade
- **WHEN** the user applies that view
- **THEN** `name` is shown pinned at the left edge of the table

#### Scenario: Pinning a column saves a left/right layout

- **WHEN** the user pins `name` on `iam.tag.list`
- **THEN** the layout handed to the layout store lists `name` under `left` and holds no `start` or `end` key

#### Scenario: Declared sticky columns seed the pinned regions

- **WHEN** a list declares a column with `sticky: 'left'` and another with `sticky: 'right'`
- **THEN** the first renders pinned at the left edge and the second pinned at the right edge
