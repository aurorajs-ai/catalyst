# async-multiple-search-select Specification

## Purpose
Defines the shared asynchronous multi-select `au-async-multiple-search-select`. Its options come
from a server search driven by the host. The capability guarantees that selected values outlive
every search and page load, and it describes the panel, search, load-more and loading behaviour.

## Requirements

### Requirement: A selected value never disappears because a search replaced the options

`au-async-multiple-search-select` SHALL keep every id of its `value` selected and visible, whatever
the current `options` contain. A search that replaces `options`, or a page load that appends to
them, SHALL NOT remove an id from `value`, from the "Selected options" group or from the trigger
label. Choosing or unchecking a row SHALL add or remove only that row's id. Every other id already
in `value` SHALL be kept, including ids that are not among the current options.

#### Scenario: Search results without the chosen value keep it selected (measurement of 2026-10-21)

- **WHEN** `options` is A, B, C, the user chooses `a`, and the host then replaces `options` with the results of a search that does not contain `a` (B, C)
- **THEN** the trigger and the "Selected options" group still show "A"

#### Scenario: Choosing another option after that search keeps both ids (measurement of 2026-10-21)

- **WHEN** after the search above the user chooses `c`
- **THEN** the component emits `value` `["a", "c"]`, not `["c"]`

#### Scenario: Unchecking a row removes only that id

- **WHEN** `value` is `["a", "c"]`, `a` is not among the current options, and the user unchecks `c`
- **THEN** the component emits `value` `["a"]`

### Requirement: The labels of already-selected values come from the `selected` input

`au-async-multiple-search-select` SHALL accept a `selected` input of options (`{ value, label }`).
It carries the labels of ids that are already in `value`, such as the relation objects of the record
being edited. The component SHALL remember the label of every id it has seen. It learns labels from
`selected`, from rows the user chooses, and from options whose id is in `value`. It SHALL resolve
the label of each id in `value` from that memory. When no label is known for an id, the component
SHALL render the raw id as its label, in the trigger and in the "Selected options" group, and SHALL
keep the id in `value`. When `selected` is not bound, the component SHALL behave as an empty
`selected`.

#### Scenario: Edit mode shows values that are not in the first page

- **WHEN** `value` is `["p1", "p2"]`, `selected` contains both with labels "Read" and "Write", and `options` holds a first page of 10 rows without them
- **THEN** the trigger shows "Read, Write"
- **AND** the "Selected options" group lists Read and Write

#### Scenario: An id with no known label is shown raw

- **WHEN** `value` is `["missing"]`, and neither `selected` nor `options` contains `missing`
- **THEN** the trigger and the "Selected options" group show "missing"
- **AND** `value` still contains `missing`

### Requirement: The trigger shows the selected labels and the panel lists the selection first

`au-async-multiple-search-select` SHALL render a single trigger button. The button shows the labels
of the ids in `value`, in `value` order, joined by `", "`, or the `placeholder` when `value` is
empty. The trigger SHALL carry the `inputId` as its id. Activating the trigger SHALL open a panel
that contains, in this order:

- a search input;
- a "Selected options" group, with a header translated from the root i18n key `SelectedOptions`.
  It lists every id of `value` and is shown whenever `value` is not empty;
- a separator between that group and the main list, shown whenever both are rendered;
- the main list: the current `options` whose id is NOT in `value`, in the order the host provides;
- a spinner while `loading` is true;
- the `emptyMessage`, when the main list has no row to show and `loading` is false;
- a load-more sentinel after the main list.

Every row SHALL show a check indicator, checked in the "Selected options" group and unchecked in the
main list. A disabled option SHALL NOT be selectable. The component SHALL emit `touch` when the
panel closes. The `disabled` input SHALL disable the trigger.

#### Scenario: Selected options are listed once, at the top

- **WHEN** `value` is `["a"]`, `options` is A, B, C, and the user opens the panel
- **THEN** the "Selected options" group lists A, followed by a separator
- **AND** the main list lists B and C, and does not list A

#### Scenario: Loading shows a spinner instead of the empty message

- **WHEN** `loading` is true and the main list is empty
- **THEN** the panel shows the spinner and does not show the empty message

### Requirement: Search is delegated to the host, debounced

`au-async-multiple-search-select` SHALL NOT filter options on the client: every option the host
provides SHALL be listed in the main list unless its id is selected. The typed search text SHALL be
emitted through `searchChange` after `debounce` milliseconds (default 300) without further typing,
and only when it differs from the last emitted text. The "Selected options" group SHALL NOT be
filtered by the search text.

#### Scenario: Typing emits one debounced search

- **WHEN** the user types "a", "ab" and "abc" within the debounce window
- **THEN** `searchChange` emits once, with "abc", after the debounce elapses

#### Scenario: Host results are listed as given

- **WHEN** the user typed "zz" and the host sets `options` to rows whose labels do not contain "zz"
- **THEN** the main list lists those rows

#### Scenario: The selected group ignores the search text

- **WHEN** `value` is `["a"]` with label "A" and the user types "zz"
- **THEN** the "Selected options" group still lists A

### Requirement: Scrolling to the end of the list requests the next page

`au-async-multiple-search-select` SHALL emit `loadMore` when the load-more sentinel at the end of
the open main list becomes visible and `options` is not empty.

#### Scenario: Sentinel visible emits loadMore

- **WHEN** the panel is open, `options` is not empty, and the sentinel becomes visible
- **THEN** the component emits `loadMore`

#### Scenario: No loadMore on an empty list

- **WHEN** the panel is open, `options` is empty, and the sentinel is visible
- **THEN** the component does not emit `loadMore`

### Requirement: Existing bindings keep working

The component SHALL keep the names and types of its inputs (`value`, `options`, `loading`,
`inputId`, `placeholder`, `disabled`, `emptyMessage`, `debounce`) and outputs (`valueChange`,
`searchChange`, `loadMore`, `touch`). `value` SHALL remain a two-way model of `string[]`, so
`[formField]` and the `[value]` + `(valueChange)` pair both bind. The component story SHALL
document the usage with `selected` values outside the options.

#### Scenario: Signal Forms binding

- **WHEN** a form binds `[formField]="signalForm.permissionIds"` and the user chooses a row
- **THEN** the form field value becomes the emitted id array
