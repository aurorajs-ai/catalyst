# data-table-filters Specification

## Purpose
Defines the column filter of a data table: the filter type of each column and the control and operators it offers, the AND/OR group builder in a side panel, the active-filter chips, and the relation filter with its restore from a saved state. It describes what the user can filter by and how the filter behaves, not how the URL encodes it (see `data-table-working-state`).

## Requirements

### Requirement: Every filterable column SHALL have exactly one filter type

Each filterable column SHALL carry one filter type that fixes its control and its allowed operators: `text` (contains, equals, startsWith, endsWith), `number` (equals, between), `date` (between), `dateTime` (between), `boolean` (equals), `enum` (in, notIn), `relation` (in, notIn), array of enum (overlap) and array of varchar (contains). `greaterThan` and `lessThan` are not operators of any text column.

#### Scenario: Each filter type offers only its operators

- **WHEN** the user adds a condition on a column of each filter type
- **THEN** the operator choices are exactly those listed for that type, and a `text` column offers neither `greaterThan` nor `lessThan`

#### Scenario: Non-filterable types offer no condition

- **WHEN** a column holds `json`, `jsonb`, `blob`, `password`, `secret`, `encrypted`, `timestamp`, `id`, or an array whose element type is neither `enum` nor `varchar`
- **THEN** the column is not offered in the filter builder

#### Scenario: Custom-field columns keep their current filter

- **WHEN** the table has a custom-field column and the user filters by it
- **THEN** it offers the same free-text control and operators it offered before this capability, and its condition is compiled as before

### Requirement: Text, number and boolean columns SHALL filter with their own control

A `text` column SHALL take free text. A `number` column SHALL take `equals` with one value, or `between` with a from and a to value, both inclusive, where either bound MAY be left empty. A `boolean` column SHALL take a Yes / No selector with `equals`.

#### Scenario: Number range with both bounds

- **WHEN** the user filters a `number` column with `between` from 10 to 20
- **THEN** the list shows the rows whose value is greater than or equal to 10 and less than or equal to 20

#### Scenario: Number range with an open bound

- **WHEN** the user filters a `number` column with `between` from 10 and an empty to
- **THEN** the list shows every row whose value is greater than or equal to 10

#### Scenario: Number equals

- **WHEN** the user filters a `number` column with `equals` 15
- **THEN** the list shows only the rows whose value is 15

#### Scenario: Boolean selector

- **WHEN** the user picks Yes on a `boolean` column
- **THEN** the list shows only the rows where the value is true

### Requirement: Date and dateTime columns SHALL filter by an inclusive range

A `date` column SHALL offer two day pickers and a `dateTime` column SHALL offer two date-and-time pickers. Both filter with `between`, from and to inclusive. Either bound MAY be left empty (open bound), but not both.

#### Scenario: Date range

- **WHEN** the user filters a `date` column from 2026-01-01 to 2026-01-31
- **THEN** the list shows the rows whose date is from 2026-01-01 to 2026-01-31, both days included

#### Scenario: DateTime range uses the exact instants

- **WHEN** the user filters a `dateTime` column from 2026-01-01 08:00 to 2026-01-01 17:30
- **THEN** the list shows the rows whose value is from the first instant to the second, both included

#### Scenario: Open lower bound

- **WHEN** the user fills only the to bound of a `date` range
- **THEN** the list shows every row up to and including that day

### Requirement: Enum and array columns SHALL filter by option

An `enum` column SHALL offer a multi-select of its options with `in` (is one of) and `notIn` (is none of). An array column whose elements are an enum SHALL offer the same multi-select with `overlap` (has any of). An array column whose elements are `varchar` SHALL offer one exact element text with `contains` (has that element).

#### Scenario: Enum is one of

- **WHEN** the user selects two options on an `enum` column with `in`
- **THEN** the list shows the rows whose value is either option

#### Scenario: Enum is none of

- **WHEN** the user selects one option with `notIn`
- **THEN** the list shows the rows whose value is not that option

#### Scenario: Array of enum has any of

- **WHEN** the user selects two options on an array-of-enum column with `overlap`
- **THEN** the list shows the rows whose array holds at least one of them

#### Scenario: Array of varchar contains an element

- **WHEN** the user types `urgent` on an array-of-varchar column with `contains`
- **THEN** the list shows the rows whose array has an element equal to `urgent`

### Requirement: A foreign-key column SHALL filter by related records picked by name

Every foreign-key column (many-to-one, or BelongsTo one-to-one with a `field`) SHALL be filterable by `relation` with `in` (is one of) and `notIn` (is none of). The user picks the related records by name in an asynchronous multi-select; the condition keeps their uuids, and the list is filtered by the foreign key of the column, not by the text of the display field. The visible column does not change. The relation filter replaces the free-text filter on that column.

#### Scenario: Pick by name, filter by id

- **WHEN** the user picks two legal entities by name on the `legalEntity.name` column with `in`
- **THEN** the list shows the rows whose `legalEntityId` is one of the two picked ids, and the column still shows names

#### Scenario: Is none of

- **WHEN** the user picks one legal entity with `notIn`
- **THEN** the list shows the rows whose `legalEntityId` is not that id

#### Scenario: No free-text operator on a relation column

- **WHEN** the user adds a condition on a foreign-key column
- **THEN** it offers `in` and `notIn` and no free-text operator

#### Scenario: Target without a text display field

- **WHEN** the display field of the target of a foreign-key column is not text
- **THEN** the column is still filterable with the relation filter

### Requirement: The filter builder SHALL open in a side panel and combine conditions in AND/OR groups

The filter builder SHALL open in a side panel. It shows a root group and at most one level of subgroups. Each group has one operator, AND or OR. The user can add a condition to any group, add a subgroup to the root group only, clear all conditions and apply. Nothing reaches the list until the user applies, except clearing: clearing SHALL remove the filter from the list at once and keep the panel open with no conditions.

#### Scenario: Group with its own operator

- **WHEN** the user builds a root AND group that holds a condition and an OR subgroup with two conditions
- **THEN** after applying, the list shows the rows that meet the first condition and at least one of the two others

#### Scenario: Subgroups only at the root

- **WHEN** the user looks at a subgroup in the builder
- **THEN** it offers adding a condition but not adding another subgroup

#### Scenario: Clear in the panel

- **WHEN** a filter is applied and the user clears the builder
- **THEN** the list shows its rows with no filter at once, and the panel stays open with no conditions

#### Scenario: Not applied yet

- **WHEN** the user edits conditions in the panel and closes it without applying
- **THEN** the list and the active-filter chips are unchanged

### Requirement: The panel SHALL keep an unapplied draft until Cancel or a new applied filter

When the user closes the panel without applying, by its close button, Escape or a click outside, the edited conditions SHALL be shown again the next time the panel opens. Cancel SHALL discard them and show the applied filter. A new applied filter SHALL replace them.

#### Scenario: Close keeps the draft

- **WHEN** the user edits conditions, closes the panel with its close button and opens it again
- **THEN** the panel shows the edited conditions, and the list is unchanged

#### Scenario: Cancel discards the draft

- **WHEN** the user edits conditions and presses Cancel, then opens the panel again
- **THEN** the panel shows the applied filter

#### Scenario: A new applied filter replaces the draft

- **WHEN** a draft is kept and the applied filter changes
- **THEN** the next opening of the panel shows the new applied filter

### Requirement: The filter control SHALL be a split button

The filter control in the toolbar SHALL be a split button. Its first part SHALL open the side panel. Its second part SHALL appear only while a filter is applied, SHALL show the number of root nodes, and SHALL open the active-filter popover. The toolbar itself SHALL show no chips.

#### Scenario: No filter applied

- **WHEN** no filter is applied
- **THEN** the toolbar shows only the first part of the button

#### Scenario: Filter applied

- **WHEN** the applied filter has one root condition and one subgroup
- **THEN** the second part of the button shows 2 and the toolbar shows no chips

### Requirement: The active-filter popover SHALL show one chip per root node

The popover SHALL show one chip for each node directly under the root group, and a button that removes the whole filter. A condition is one chip and a subgroup is one chip. Removing a chip SHALL remove that whole node, so it never changes the operator that joins the remaining nodes. When no node remains, the popover SHALL close.

#### Scenario: Subgroup is one chip

- **WHEN** the applied filter has one root condition and one subgroup with three conditions
- **THEN** the popover shows two chips

#### Scenario: Removing a subgroup chip

- **WHEN** the user removes the chip of a subgroup
- **THEN** the whole subgroup disappears from the filter and the remaining nodes keep the root operator

#### Scenario: Clear the whole filter

- **WHEN** the user clears the filter from the popover
- **THEN** the list shows its rows with no filter, the popover closes and the second part of the button disappears

### Requirement: A relation filter restored from a saved state SHALL show names and be validated before the list is fetched

When the filter comes from the URL or the stored copy, the list SHALL NOT be fetched until the related records of every relation condition have been looked up by id; their names are then shown in the chips and in the builder. If any id no longer exists, the WHOLE filter SHALL be discarded with a visible notice and the list SHALL be fetched without it. The user never sees a result that changes after the first paint.

#### Scenario: Restore with names

- **WHEN** the list is opened with a filter that holds a relation condition over two existing ids
- **THEN** the chip shows the two names and the first fetch already applies the filter

#### Scenario: A record no longer exists

- **WHEN** one of the ids of a relation condition no longer exists
- **THEN** the whole filter is discarded, a notice says so, and the first fetch runs with no filter

#### Scenario: Other conditions do not hide the missing id

- **WHEN** the filter holds a valid text condition and a relation condition with a missing id
- **THEN** both are discarded, not only the relation condition
