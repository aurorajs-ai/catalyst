# multiple-search-select Specification

## Purpose
Defines the shared synchronous multi-select `au-multiple-search-select`: its optional grouping of
options under section headers, and the guarantee that a usage without groups keeps rendering and
emitting exactly as before.

## Requirements

### Requirement: Options MAY declare a group and are then rendered under group headers

`au-multiple-search-select` SHALL accept, on each option, an optional group name. When at least one
option of the `options` input declares a group, the main list SHALL render one section per distinct
group name, headed by that name, in the order in which each group first appears in `options`; inside
a section the options SHALL keep their order in `options`. Options without a group SHALL render
first, in a section without header. Each section SHALL be exposed to assistive technology as a
labelled group. Filtering by the typed text SHALL keep working across groups, and a section whose
options are all filtered out, or all selected, SHALL be hidden with its header. Groups apply only to
the main list: the "Selected options" group lists the selected values without their option group.
The selected values, the emitted `value`, the trigger label and the `touch` output SHALL NOT depend
on the groups.

#### Scenario: Grouped options render under their headers

- **WHEN** the options are VAT 21 (group "VAT"), IRPF 15 (group "Withholdings") and VAT 10 (group "VAT"), in that order
- **THEN** the main list shows the header "VAT" with VAT 21 and VAT 10, then the header "Withholdings" with IRPF 15

#### Scenario: Filtering hides an emptied group

- **WHEN** the user types "IRPF" in the grouped selector above
- **THEN** only the "Withholdings" section and its IRPF 15 option remain visible in the main list

#### Scenario: Selection is independent of groups

- **WHEN** the user picks IRPF 15 and VAT 10 in the grouped selector
- **THEN** the component emits the ids of both options, as it does without groups

### Requirement: A usage without groups renders and emits exactly as before

The component SHALL render the main list flat when no option declares a group, with no section
header and no extra wrapper. It SHALL keep the names and types of its inputs (`value`, `options`,
`inputId`, `placeholder`, `disabled`, `emptyMessage`) and outputs (`valueChange`, `touch`), so every
existing usage compiles and binds unchanged. That includes `[formField]` and the
`[value]` + `(valueChange)` pair. The selection is rendered as the trigger label and the "Selected
options" group defined above, not as chips. The component story SHALL document the grouped usage
and the usage with `selected` values outside the options.

#### Scenario: Ungrouped options keep the flat list

- **WHEN** the options declare no group
- **THEN** the main list contains the options directly, with no group header rendered

#### Scenario: Existing behaviour is unchanged

- **WHEN** an existing usage binds `value`, `options`, `placeholder`, `disabled` and `emptyMessage` with ungrouped options, and no `selected`
- **THEN** the emitted ids on selection, the empty message and the `touch` emission on close are the same as before this change
- **AND** every id of `value` that matches an option is shown with that option's label

### Requirement: A selected value never disappears because the options changed

`au-multiple-search-select` SHALL keep every id of its `value` selected and visible, whatever the
current `options` contain. Changing, shortening or replacing `options` SHALL NOT remove an id from
`value`, from the "Selected options" group or from the trigger label. Choosing or unchecking a row
SHALL add or remove only that row's id. Every other id already in `value` SHALL be kept, including
ids that are not among the current options.

#### Scenario: A selected id outside the options stays rendered

- **WHEN** `value` is `["a"]`, `selected` is `[{ value: "a", label: "A" }]` and `options` is `[{ value: "b", label: "B" }, { value: "c", label: "C" }]`
- **THEN** the trigger shows "A"
- **AND** the open panel lists "A" in the "Selected options" group

#### Scenario: Choosing another option keeps the selected id that is not in the options

- **WHEN** `value` is `["a"]`, `a` is not among the current options, and the user chooses the option `c`
- **THEN** the component emits `value` `["a", "c"]`

#### Scenario: Unchecking a row removes only that id

- **WHEN** `value` is `["a", "c"]`, `a` is not among the current options, and the user unchecks `c`
- **THEN** the component emits `value` `["a"]`

### Requirement: The labels of already-selected values come from the `selected` input

`au-multiple-search-select` SHALL accept a `selected` input of options (`{ value, label }`). It
carries the labels of ids that are already in `value`, such as the relation objects of the record
being edited. The component SHALL remember the label of every id it has seen. It learns labels from
`selected`, from rows the user chooses, and from options whose id is in `value`. It SHALL resolve
the label of each id in `value` from that memory. When no label is known for an id, the component
SHALL render the raw id as its label, in the trigger and in the "Selected options" group, and SHALL
keep the id in `value`. When `selected` is not bound, the component SHALL behave as an empty
`selected`.

#### Scenario: Seeded label is used when the option list does not contain the id

- **WHEN** `value` is `["t17"]`, `selected` contains `{ value: "t17", label: "Tenant 17" }` and `options` does not contain `t17`
- **THEN** the trigger and the "Selected options" group show "Tenant 17"

#### Scenario: A label learned from the options survives an options change

- **WHEN** `value` is `["b"]`, `options` contains `{ value: "b", label: "B" }`, and `options` is then replaced by a list without `b`
- **THEN** the trigger and the "Selected options" group still show "B"

#### Scenario: An id with no known label is shown raw

- **WHEN** `value` is `["missing"]`, and neither `selected` nor `options` contains `missing`
- **THEN** the trigger and the "Selected options" group show "missing"
- **AND** `value` still contains `missing`

### Requirement: The trigger shows the selected labels and the panel lists the selection first

`au-multiple-search-select` SHALL render a single trigger button. The button shows the labels of
the ids in `value`, in `value` order, joined by `", "`, or the `placeholder` when `value` is empty.
The trigger SHALL carry the `inputId` as its id, so a field label can point to it. Activating the
trigger SHALL open a panel that contains, in this order:

- a search input;
- a "Selected options" group, with a header translated from the root i18n key `SelectedOptions`.
  It lists every id of `value` and is shown whenever `value` is not empty. The search text SHALL NOT
  filter it;
- a separator between that group and the main list, shown whenever both are rendered;
- the main list: the options whose id is NOT in `value`, filtered by the search text
  (case-insensitive substring of the label);
- the `emptyMessage`, when the main list has no row to show.

Every row SHALL show a check indicator, checked in the "Selected options" group and unchecked in the
main list. A disabled option SHALL NOT be selectable. The component SHALL emit `touch` when the
panel closes. The `disabled` input SHALL disable the trigger.

#### Scenario: Empty selection shows the placeholder and no selected group

- **WHEN** `value` is `[]` and the user opens the panel
- **THEN** the trigger shows the placeholder
- **AND** the panel has no "Selected options" group and lists every option in the main list

#### Scenario: Selected options are listed once, at the top

- **WHEN** `value` is `["a"]`, `options` is A, B, C, and the user opens the panel
- **THEN** the "Selected options" group lists A, followed by a separator
- **AND** the main list lists B and C, and does not list A

#### Scenario: Searching filters the main list but not the selected group

- **WHEN** `value` is `["a"]`, `options` is A, Bravo, Charlie, and the user types "char"
- **THEN** the "Selected options" group still lists A
- **AND** the main list lists only Charlie

#### Scenario: Trigger joins the labels

- **WHEN** `value` is `["a", "b"]` with labels "A" and "B"
- **THEN** the trigger shows "A, B"

#### Scenario: Closing the panel emits touch

- **WHEN** the user opens the panel and closes it without choosing a row
- **THEN** the component emits `touch` once
