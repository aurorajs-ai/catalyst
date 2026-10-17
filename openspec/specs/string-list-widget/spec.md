# string-list-widget Specification

## Purpose

Lets a form edit a free-text `string[]` with tens or hundreds of entries — search, add one or many,
remove, reorder — through one `@aurora` control, `au-string-list`, usable in a summary-plus-dialog
mode or an inline panel mode, and declarable from the Aurora YAML as `dialog-string-list` or
`inline-string-list`. The visual and behavioural reference is the owner's handoff versioned in the archived
change (`openspec/changes/archive/2026-10-17-add-string-list-widget/handoff/`).

## Requirements

### Requirement: The control binds to a Signal Forms field as a `string[]` value

`au-string-list` SHALL satisfy the Signal Forms value-control contract for a `string[]` field: it
binds through `[formField]`, exposes its value as a two-way `value` (so `[value]` +
`(valueChange)` also works outside a form), receives `disabled`, `readonly` and `invalid` from the
bound field, and emits `touch` when the user finishes an interaction. It SHALL NOT implement the
reactive-forms `ControlValueAccessor` contract.

#### Scenario: Value flows from the field into the control

- **WHEN** a Signal Form field holding `['a', 'b']` is bound with `[formField]`
- **THEN** the control shows two entries and its summary reads the "2 items" text

#### Scenario: Value flows from the control back into the field

- **WHEN** the user adds `c` and the change is committed (Apply in dialog mode, immediately in
  inline mode)
- **THEN** the bound field holds `['a', 'b', 'c']` and the field is marked touched

#### Scenario: Disabled or readonly opens a view-only surface

- **WHEN** the bound field is disabled, or `readonly` is true
- **THEN** the trigger shows the muted background and the "View" action, and the opened surface
  offers search and the list only — no add input, no bulk add, no remove buttons, no Apply footer

#### Scenario: Invalid field shows the error state

- **WHEN** the bound field is invalid (for example `required` on an empty list)
- **THEN** the trigger renders the destructive border and ring; the error message itself is
  rendered by the surrounding field, not by the control

### Requirement: Dialog mode edits a draft and commits on Apply

In `mode="dialog"` the control SHALL render a single-line trigger (32px) with the item count and a
preview of the first two values, and SHALL open a dialog that edits a draft copy of the value. Apply
SHALL commit the draft without the entries marked as removed; Cancel, the close button, Escape and a
click outside SHALL discard the draft.

#### Scenario: Removing in the dialog marks the entry pending

- **WHEN** the user removes an existing entry inside the dialog
- **THEN** the row is struck through with an "Undo" action, the footer summary counts it as removed,
  and the field value is unchanged until Apply

#### Scenario: Removing a newly added entry drops it directly

- **WHEN** the user removes an entry added in the same dialog session
- **THEN** the row disappears without a pending state

#### Scenario: Restore removed undoes every pending removal

- **WHEN** at least one entry is pending removal and the user activates "Restore removed"
- **THEN** every pending entry returns to its normal state

#### Scenario: Apply is disabled without changes

- **WHEN** the draft equals the current value
- **THEN** the footer reads "No changes" and Apply is disabled

#### Scenario: A reorder is announced in the footer

- **WHEN** `sortable` is on and the only change of the draft is the order of the entries
- **THEN** the footer reads the "Order changed" text, and Apply is enabled; when entries were also
  added or removed the footer lists only the added and removed counts

#### Scenario: Discarding the draft

- **WHEN** the user adds or removes entries and then presses Escape, Cancel, the close button or
  clicks outside the dialog
- **THEN** the dialog closes and the field value is exactly what it was before opening

### Requirement: Inline mode applies changes immediately with a single-level undo

In `mode="inline"` the control SHALL render a collapsible panel whose header shows the item count;
expanded, it shows the search/add input and the list. Every add and remove SHALL write the field
value at once. A removal SHALL show an undo bar for the last removed entry that restores it at its
original index; the bar SHALL disappear when another entry is added.

#### Scenario: Removing inline writes the value and offers undo

- **WHEN** the user removes `b` from `['a', 'b', 'c']`
- **THEN** the field value becomes `['a', 'c']` and the undo bar reads the "Removed «b»" text

#### Scenario: Undo restores the original position

- **WHEN** the user activates Undo on that bar
- **THEN** the field value is `['a', 'b', 'c']` again

### Requirement: Adding entries rejects duplicates and reports the outcome

Adding SHALL split the input by `separators` when `bulkAdd` is on, trim every part, drop empty parts
and duplicates within the input, ignore values already in the list (exact match), restore a value
that is pending removal instead of duplicating it, and insert new values according to
`insertPosition` (default `end`). When a `validator` is provided, values it rejects SHALL NOT be
added and its message SHALL be shown under the input.

#### Scenario: A single duplicate keeps the text and shows an error

- **WHEN** the user submits `a` and `a` is already in the list
- **THEN** nothing is added, the input keeps `a`, and the duplicate message for `a` is shown

#### Scenario: A multi-value entry reports added and ignored counts

- **WHEN** with `bulkAdd` on, the user pastes `x\ny\na` into the search input and `a` already exists
- **THEN** `x` and `y` are added, the input is cleared, and the result message reports 2 added and 1
  duplicate ignored

#### Scenario: Pasting a single value behaves as a normal paste

- **WHEN** the clipboard holds one value
- **THEN** it lands in the input as typed text and filters the list

#### Scenario: The validator rejects an entry

- **WHEN** a validator returns a message for `bad` and the user submits `bad`
- **THEN** `bad` is not added and the validator's message is shown under the input

#### Scenario: Bulk add with separators turned off

- **WHEN** `bulkAdd` is false and the user submits `a,b`
- **THEN** one entry `a,b` is added and no "Bulk add" button is rendered

### Requirement: Search filters without changing the value

Typing in the input SHALL filter the visible rows with a case-insensitive substring match and show
the match count over the total. An "Add «text»" action row SHALL appear at the top when the text
would add at least one value. A search SHALL NOT alter the value or the order.

#### Scenario: Matches are counted

- **WHEN** 3 of 26 entries contain `staging` and the user types `staging`
- **THEN** only those 3 rows are visible and the meta line reads the "3 matches of 26" text

### Requirement: The search box can be cleared and always reflects the query

When the search box has text it SHALL show a clear button inside the input, on the right, named by
the `clearSearch` text. Activating it SHALL empty the box, clear the error and result messages the
same way typing does, remove the filter and return focus to the input. After an add the box SHALL be
empty even when the text and Enter reach the component before the next change detection.

#### Scenario: The clear button appears with text and clears everything

- **WHEN** the user types `a`, submits it as a duplicate (error shown) and activates the clear button
- **THEN** the box is empty and focused, the error is gone and every row is listed again

#### Scenario: The button is hidden for an empty box

- **WHEN** the search box is empty
- **THEN** no clear button is rendered

#### Scenario: Fast typing and Enter does not append to the previous text

- **WHEN** the user submits `alpha` and, before the view updates, types `beta` and submits again
- **THEN** both entries are added as typed (`alpha`, `beta`) and the native input is empty

### Requirement: Display order and storage order follow the declared options

With `alphabetical` on, the stored array SHALL always be sorted (locale-aware, case-insensitive) and
`alphabetical` SHALL override `sortable` and `insertPosition`. With `sortable` on, rows SHALL show
the stored order. With neither, entries added in the current session SHALL be listed first (most
recent on top) while the stored array follows `insertPosition`.

#### Scenario: Alphabetical wins over sortable

- **WHEN** both `alphabetical` and `sortable` are true
- **THEN** no drag handle is rendered and the committed value is sorted

#### Scenario: Default insertion keeps existing indexes

- **WHEN** the user adds `z` to `['a', 'b']` with default options
- **THEN** the committed value is `['a', 'b', 'z']` and `z` is listed first with the "New" badge

### Requirement: Sortable lists reorder by drag and by keyboard

With `sortable` on and no active search, rows SHALL be reorderable by dragging and, with focus on a
row's handle, by Alt+ArrowUp / Alt+ArrowDown; every keyboard move SHALL be announced to assistive
technology with the new position and the total. Reordering SHALL be disabled while a search is
active.

#### Scenario: Keyboard reorder is announced

- **WHEN** focus is on the handle of the 2nd of 26 rows and the user presses Alt+ArrowDown
- **THEN** the entry moves to position 3 and the live region announces the "Moved to position 3 of
  26" text

#### Scenario: Search disables reordering

- **WHEN** a search text is present
- **THEN** drag handles are not interactive and Alt+Arrow does nothing

### Requirement: Texts come from the consumer, never from a translation service

The control SHALL NOT depend on a translation library. Every visible or announced text SHALL come
from a `translations` input of type `Partial<StringListTexts>`, merged over built-in English
defaults; texts that carry a count or a value SHALL be functions of that count or value. The
`label` input SHALL be the dialog title. A `validator` message is shown verbatim, already
translated by the consumer.

#### Scenario: Partial translations fall back to English

- **WHEN** `translations` provides only `apply`
- **THEN** the Apply button shows the provided text and every other text shows its English default

#### Scenario: Count texts are functions

- **WHEN** `translations.itemsInList` is `(n) => n + ' elementos en el listado'` and the value has 26
  entries
- **THEN** the trigger reads "26 elementos en el listado"

### Requirement: A stacked list dialog closes alone on an outside click

The list dialog SHALL always open with the normal backdrop. When another dialog is already open, a
pointer press on the list dialog's backdrop SHALL close only the list dialog (discarding its draft)
and leave the lower dialog open: a modal dialog on top blocks the outside-dismissal of every dialog
below it (guaranteed by the patch of `@spartan-ng/brain` in `patches/`, which ships to scaffolded
apps). Escape SHALL close only the topmost dialog and focus SHALL return to the trigger.

#### Scenario: Outside click inside a host dialog

- **WHEN** a form dialog is open, the user opens the list dialog from a field inside it, and then
  presses and clicks on the backdrop outside the list dialog
- **THEN** the list dialog closes, its draft is discarded, and the form dialog stays open

#### Scenario: Escape closes only the list dialog

- **WHEN** the list dialog is open inside a form dialog and the user presses Escape
- **THEN** only the list dialog closes and the form dialog stays open

#### Scenario: The host dialog still dismisses normally afterwards

- **WHEN** the list dialog is closed and the user clicks the form dialog's own backdrop
- **THEN** the form dialog closes

#### Scenario: No host dialog keeps the backdrop

- **WHEN** no other dialog is open and the user opens the list dialog
- **THEN** the list dialog renders its backdrop, and a click on it closes the list dialog

### Requirement: The YAML schema accepts both string-list widget types

The Aurora YAML JSON schema (`aurora-json-schema/aurora-2.0.json`) SHALL accept `dialog-string-list`
and `inline-string-list` as values of `widget.type`; the enum SHALL stay closed.

#### Scenario: A property declares a string-list widget

- **WHEN** a property declares `widget: { type: inline-string-list }` and the file is validated
  against `aurora-2.0.json`
- **THEN** validation succeeds and the editor offers both values when autocompleting `widget.type`

### Requirement: Automation edits its string lists with the shared control

The rules-engine definition editor (allowed values of a column) and the decision-table cell for an
`EMAIL_LIST` parameter SHALL edit their lists with `au-string-list` in `dialog` mode; the
automation-private string-list input SHALL no longer exist. The client-side pre-checks stay as
before — trimmed, non-empty, no duplicates, and, for `EMAIL_LIST`, every entry a valid email — while
the server stays the authority (implements the client side of BR-AUTOMATION-RULES-ENGINE-015; the
structure permission still disables the allowed-values editor per BR-AUTOMATION-RULES-ENGINE-016).

#### Scenario: Allowed values are edited through the dialog

- **WHEN** a user with the structure permission opens a column's allowed values, adds `HIGH` and
  applies
- **THEN** the column's allowed values include `HIGH` in the working definition

#### Scenario: Without the structure permission the editor is view-only

- **WHEN** the user lacks the structure permission
- **THEN** the allowed-values control is disabled and opens view-only

#### Scenario: An invalid email is rejected in an EMAIL_LIST cell

- **WHEN** the user submits `not-an-email` in an `EMAIL_LIST` cell
- **THEN** the entry is not added and the automation invalid-email message for that value is shown

#### Scenario: A duplicate email is rejected

- **WHEN** the user submits an address already in the cell's list
- **THEN** the entry is not added and the duplicate message is shown
