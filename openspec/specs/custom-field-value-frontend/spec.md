# custom-field-value-frontend Specification

## Purpose

Defines what the generated frontend of a `hasCustomFields` entity does with custom fields. It covers capturing values in the form and in the form embedded in a parent's grid, gating Save on validity, offering columns and filters in the list, and reaching the custom-field catalog through a framework port without importing the `tools` domain.

## Requirements

### Requirement: The generated form captures custom-field values next to the static fields

For a `hasCustomFields` module, the generated form SHALL render its custom-field groups next to the static fields, through one or more `<au-custom-field-capture-form>` instances, each given the subset of the ordered groups that belongs to one place of the form (below the static fields, or one group-tab panel), as the placement requirements of this capability state. The groups come from the custom-field catalog for the module's `entityType`. In edit mode the custom-field values SHALL be seeded with the entity's persisted `customFieldValues`, which the detail query requests through its `relations` constraint. The custom-field values SHALL be part of the host form itself, so the host form is the ONLY source of validity and dirty state: an invalid custom field makes the host form invalid, wherever its group is placed, and editing a custom field makes the host form dirty. The Save action of a `hasCustomFields` module SHALL use exactly the same gate as a module without custom fields (host form valid, host form dirty, no request in flight); no generated host combines a second validity or dirty source by hand. The create and update payloads SHALL include `customFieldValues` built from the submission values of every group, tab or not. A module without the flag SHALL NOT render the section or query the catalog.

#### Scenario: Create sends the captured values

- **WHEN** a user fills the static fields and a custom field in the generated create form and saves
- **THEN** the create mutation's payload carries `customFieldValues` with `{ definitionId, value }` for that field

#### Scenario: An invalid custom field blocks Save

- **WHEN** a required custom field is empty while the static fields are valid
- **THEN** the host form is invalid and the Save action is disabled

#### Scenario: An invalid custom field in a group-tab blocks Save

- **WHEN** a required custom field of a group with `isTab: true` is empty while the static fields are valid and another tab is active
- **THEN** the host form is invalid and the Save action is disabled

#### Scenario: A custom-field-only edit enables Save

- **WHEN** a user edits only a custom field in an otherwise untouched edit form
- **THEN** the host form is dirty and the Save action is enabled

#### Scenario: The Save gate is the same as for a form without custom fields

- **WHEN** the generated detail view, tabbed detail view and dialog of a `hasCustomFields` module are inspected
- **THEN** each Save button's disabled condition is identical to the one generated for a module without custom fields, and none reads a custom-field-specific validity or dirty value

#### Scenario: Edit shows the persisted values

- **WHEN** a user opens the edit form of an entity with a persisted custom-field value
- **THEN** the custom-field section shows that value

#### Scenario: Clearing a value sends null

- **WHEN** a user clears a previously persisted non-required custom field and saves
- **THEN** the update payload carries that definition with `value: null`

### Requirement: A child edited inside its parent's grid captures custom-field values

When a `hasCustomFields` child is edited through the embedded form used by the parent's `grid-elements-manager` widget, that embedded form SHALL render the same custom-field section. It SHALL gate its save the same way and send `customFieldValues` through the child's own create or update mutation.

#### Scenario: Saving a child from the parent's grid persists its value

- **WHEN** a user adds a child from the parent's detail grid, fills a child custom field and saves
- **THEN** the child's create mutation carries `customFieldValues` and the value is persisted for that child

### Requirement: The generated list offers custom-field columns and filters

For a `hasCustomFields` module, the generated list SHALL merge one column per active definition of the entity's catalog into its static columns. It SHALL resolve a column filter on those columns into the `customFieldValues` relation-key `where`, and include the searchable text and select definitions in the general search. All of this SHALL reuse the existing data-table infrastructure (`mergeCustomFieldColumns`, `resolveCustomFieldFilter`, `CustomFieldSearchColumn` in `usePaginatedDataTable`); no parallel list mechanism is added. Custom-field columns SHALL NOT be sortable.

#### Scenario: A definition appears as a list column

- **WHEN** the entity type has an active definition and a user opens the generated list
- **THEN** the list shows a column for that definition with each row's value

#### Scenario: Filtering a custom-field column narrows the rows

- **WHEN** a user filters the custom-field column of a SELECT definition by one option
- **THEN** the list requests a `where` that nests the definition and option predicate under `customFieldValues`, and it shows only matching rows

### Requirement: The custom-field catalog is reached through a framework port

Framework code under `frontend/src/@aurora/` SHALL NOT import the `tools` domain or any `tools` GraphQL type (HR-PORTS-001). An abstract `CustomFieldCatalogService` port with its own local types SHALL live in `@aurora/components/custom-field-capture-form/`. Its adapter, which queries groups, definitions and options for an `entityType`, SHALL live in the `tools` domain and be bound in `app/aurora.provider.ts`. Generated forms, embedded forms and lists SHALL inject the port. The application scaffold produced by the packager SHALL NOT contain the `tools` adapter binding.

#### Scenario: Generated code depends only on the port

- **WHEN** the generated form, embedded form or list of a `hasCustomFields` module of any bounded context is inspected
- **THEN** it imports the catalog port from `@aurora` and imports nothing from the `tools` domain

#### Scenario: @aurora has no tools coupling

- **WHEN** the files under `frontend/src/@aurora/components/custom-field-capture-form/` are inspected
- **THEN** none imports from `app/domains/admin/apps/tools` or any `Tools*` GraphQL type

#### Scenario: The scaffold does not bind the tools adapter

- **WHEN** the frontend application scaffold is produced by the packager
- **THEN** its `aurora.provider.ts` does not reference the `tools` catalog adapter

### Requirement: The capture component documents its presentational contract

The `au-custom-field-capture-form` documentation SHALL state that the component is presentational: it renders the controls and the per-field errors of a custom-field record that belongs to the HOST form, and it owns no validity, dirty state or submission of its own. It SHALL state the constraint that shapes this design: reading a required input while fields are initialized fails at compile time with NG8118, and enumerating the definition ids in a form schema would need exactly that. It SHALL state how the design avoids it: the host applies one schema to every entry of the record, so no key is enumerated and no input is read when the form is built. It SHALL NOT claim that declaring a field for a key that does not exist yet fails.

#### Scenario: The JSDoc matches the presentational contract

- **WHEN** a developer reads the component's class documentation
- **THEN** it describes the host-owned record, names NG8118 as the constraint on enumerating definition ids in a form schema, explains how applying one schema per entry avoids it, and contains no instruction to gate Save on a validity exposed by the component

### Requirement: The submitted custom-field set contains only changed or required values

The set of `{ definitionId, value }` entries sent on save SHALL be computed by comparing each value with its seed (the value built from the entity's persisted values for the current catalog). An entry SHALL be sent when its value differs from the seed by content, OR when its definition is required and the value is present. A blank or whitespace-only string SHALL be sent as `null`, because `null` deletes the persisted row. An untouched optional value SHALL NOT be sent. This implements the frontend half of BR-TOOLS-CUSTOM-FIELD-006. Each scenario below SHALL be covered by a test.

#### Scenario: No changes

- **WHEN** a user saves an edit form without touching any custom field, and no definition is required
- **THEN** the payload's `customFieldValues` is empty

#### Scenario: Partial change

- **WHEN** a user changes one of several persisted custom-field values and saves
- **THEN** only the changed definition is sent, with its new value

#### Scenario: Clearing a text value to blank

- **WHEN** a user clears a persisted text value to an empty or whitespace-only string and saves
- **THEN** that definition is sent with `value: null`, not with the blank string

#### Scenario: Required field seeded with a persisted value

- **WHEN** a required definition already holds a persisted value and the user saves without touching it
- **THEN** that definition is sent with its persisted value

#### Scenario: Required boolean left at false

- **WHEN** a required boolean definition is left at `false` on create and the user saves
- **THEN** that definition is sent with `value: false`

#### Scenario: Untouched optional boolean

- **WHEN** an optional boolean definition is left at its default `false` on create and the user saves
- **THEN** that definition is not sent

### Requirement: Custom-field rules follow each definition in the current catalog

Each custom-field value SHALL be validated against its own definition, looked up by definition id in the catalog the host holds at that moment. A required definition SHALL be invalid when its value is `null`, an empty or whitespace-only string, or an empty array; `false` and `0` SHALL count as answered. A `select` or `multiselect` value SHALL be invalid when it references an option id that is not in the definition's option catalog. A `number` value with more decimals than the definition's `scale` SHALL NOT be invalid, because the backend rounds it. Each field SHALL show its own errors. When the catalog changes, the rules SHALL follow the new definitions without rebuilding the form.

#### Scenario: A required boolean left at false is valid

- **WHEN** a required boolean definition holds `false`
- **THEN** the field has no error and does not make the host form invalid

#### Scenario: A required multiselect with no option is invalid

- **WHEN** a required multiselect definition holds an empty selection
- **THEN** the field shows a required error and the host form is invalid

#### Scenario: An option outside the catalog is invalid

- **WHEN** a select definition holds an option id that is not in its option catalog
- **THEN** the field shows the custom-field option error and the host form is invalid

#### Scenario: A number beyond the scale is valid

- **WHEN** a number definition with scale 2 holds a value with three decimals
- **THEN** the field has no error

### Requirement: Catalog keys that arrive late or vanish keep the form consistent

The catalog SHALL be allowed to arrive after the form is created. When it arrives or changes, every definition in it SHALL get a field seeded from the entity's persisted value, or from the type's empty value when nothing is persisted. Values the user already typed, in static fields and in custom fields that still exist, SHALL be kept. A definition that disappears from the catalog SHALL leave no field, no error and no submitted entry. When the entity itself changes (a different `initial` record), the whole form SHALL be seeded again.

#### Scenario: The catalog arrives after the user started typing

- **WHEN** a user types a value in a static field before the catalog has loaded, and the catalog then arrives
- **THEN** the static value is kept and the custom-field section shows the new definitions

#### Scenario: A late definition shows its persisted value

- **WHEN** the edit form's entity has a persisted value for a definition, and that definition arrives with the catalog after the form was created
- **THEN** the field shows the persisted value, and saving without touching it does not send that definition unless it is required

#### Scenario: A vanished definition leaves nothing behind

- **WHEN** a required definition disappears from the catalog while its field is empty
- **THEN** the host form is not invalid because of it, no field is rendered for it, and it is not sent on save

### Requirement: Translation mode disables custom fields without locking Save

While a translator edits a non-base locale of a translatable `hasCustomFields` module, the custom-field section SHALL be disabled. A disabled custom-field section SHALL NOT affect the host form's validity or dirty state, so an empty required custom field SHALL NOT block saving the translation. The save payload SHALL NOT carry `customFieldValues` in that mode.

#### Scenario: An empty required custom field does not block a translation save

- **WHEN** a translator edits a non-base locale of an entity whose required custom field is empty, and changes a translatable static field
- **THEN** the Save action is enabled

#### Scenario: A translation save sends no custom-field values

- **WHEN** a translator saves a non-base locale
- **THEN** the update payload has no `customFieldValues` key

### Requirement: The host's dirty state stays dirty after reverting an edit

Because custom-field values are part of the host form, they SHALL follow the host form's dirty semantics: once a user edits a custom field, the form stays dirty even if the value is changed back to the seed. This is the same behavior the static fields already have. Reverting a value SHALL NOT change the submitted set: a value equal to its seed is still not sent unless its definition is required and the value is present.

#### Scenario: Edit then revert keeps Save enabled

- **WHEN** a user changes an optional custom field and then restores its original value, with the rest of the form valid
- **THEN** the Save action stays enabled, and saving sends no entry for that definition

### Requirement: An encrypted custom field is captured as a write-only input

The `au-custom-field-capture-form` component SHALL render an ENCRYPTED definition as a masked password input with a reveal toggle and no generate button. The input SHALL start empty in create and in edit mode: the API never returns the stored value, so there is nothing to seed it with. The generated GraphQL fragment for `customFieldValues` SHALL NOT select `valueEncrypted`, and SHALL still select `id` and `definitionId`.

The submitted set follows the existing seed comparison, with the seed of an ENCRYPTED definition being the empty string:

- a typed value is sent as `{ definitionId, value: <plaintext> }`;
- an input left empty, or typed and then cleared back to empty, is not sent, so the stored value is kept.

The form cannot clear a stored ENCRYPTED value. This is an accepted consequence: sending `null` would require telling "left empty to keep" apart from "emptied to delete", and no present need asks for it.

#### Scenario: Create sends the typed plaintext

- **WHEN** a user types `s3cr3t-Pa55` into an ENCRYPTED custom field of a create form and saves
- **THEN** the create payload's `customFieldValues` carries that definition with `value: 's3cr3t-Pa55'`

#### Scenario: Edit shows the input empty

- **WHEN** a user opens the edit form of an entity that holds a stored value for an ENCRYPTED definition
- **THEN** the input is empty and no stored value, ciphertext or plaintext, is present in the page

#### Scenario: Leaving the input empty on edit keeps the stored value

- **WHEN** a user edits another field of that entity and saves without typing in the ENCRYPTED input
- **THEN** the update payload carries no entry for the ENCRYPTED definition

#### Scenario: Typing a new value on edit replaces the stored value

- **WHEN** a user types a new value into the ENCRYPTED input of an edit form and saves
- **THEN** the update payload carries that definition with the new plaintext

#### Scenario: The fragment selects the row but not the value

- **WHEN** the generated `<Aggregate>Fields` fragment of a `hasCustomFields` module is inspected
- **THEN** its `customFieldValues` block selects `id` and `definitionId` and does not select `valueEncrypted`

### Requirement: A required encrypted field is satisfied by a stored value on edit

The client-side required rule SHALL treat a required ENCRYPTED definition as answered when the entity being edited already has a persisted value row for that definition, or when the user typed a value. The persisted rows are the entity's `customFieldValues` the edit form was seeded from. Every other type SHALL keep its existing required rule. This mirrors the backend resulting-state rule (BR-TOOLS-CUSTOM-FIELD-006): an update that does not send the value keeps the persisted row, which satisfies the requirement.

#### Scenario: A required encrypted field with a stored value does not block Save on edit

- **WHEN** a required ENCRYPTED definition has a stored value, and a user edits a static field of that entity without typing in the ENCRYPTED input
- **THEN** the host form is valid and the Save action is enabled

#### Scenario: A required encrypted field with no stored value blocks Save

- **WHEN** a required ENCRYPTED definition has no stored value, in create mode or in edit mode, and its input is empty
- **THEN** the field shows the required error and the host form is invalid

#### Scenario: Typing a value satisfies the rule

- **WHEN** a user types a value into a required ENCRYPTED input that has no stored value
- **THEN** the field has no required error

### Requirement: Groups and their fields follow the administrator's order

Every generated host of the capture section (form and form-embed) SHALL order the catalog's groups by `group.sort` and, inside each group, the definitions by `definition.sort`, both ascending, with NULLs after every non-NULL value and ties broken by `rowId` ascending. Group-tabs SHALL follow the same group order among themselves, and non-tab groups SHALL follow it inside the panel that holds them. The order SHALL NOT depend on the order in which the catalog API returns rows. This ordering is the new `tools/custom-field` rule declared in this change's proposal.

#### Scenario: Definitions follow their sort inside a group

- **WHEN** a group holds definitions A (`sort: 2`), B (`sort: 1`) and C (`sort: NULL`)
- **THEN** the group renders B, then A, then C

#### Scenario: NULL sorts last and ties break by rowId

- **WHEN** two groups both have `sort: NULL`, with `rowId` 7 and 3, and a third group has `sort: 5`
- **THEN** the groups render as the `sort: 5` group, then the `rowId: 3` group, then the `rowId: 7` group

#### Scenario: Group-tabs follow the group order

- **WHEN** two groups with `isTab: true` have `sort: 20` and `sort: 10`
- **THEN** the tab of the `sort: 10` group comes before the tab of the `sort: 20` group

### Requirement: A group-tab gets its own tab in a view-mode form without YAML tabs

In a view-mode (`front.detailMode: view`) generated form of a `hasCustomFields` module that declares no `widget.tab`, a group with `isTab: true` SHALL render in its own tab, whose trigger shows the group's label and, when the group has an icon, the icon image. Its fields SHALL NOT render anywhere else in the form. The form SHALL decide at runtime, from the current catalog:

- with no group-tab, the form renders flat, as it did before this change: the static fields, then the non-tab groups below them;
- with at least one group-tab, the form renders tabs: a FIRST tab labelled with the module's singular translation key (`<bc>.<module>.<ModulePascal>`, the key the page header already uses) that holds the static fields and, below them, every non-tab group; then one tab per group-tab, in group order.

The static fields SHALL be the same controls in both shapes, so switching shape keeps every value the user typed. The first tab SHALL be active when the tabs appear. In both shapes the form SHALL own the card that frames its content (the view frame does not wrap it), so the flat shape looks as it did before this change and each tab panel has its own card, like a YAML tab panel.

#### Scenario: A group-tab creates the first tab with the module name

- **WHEN** the catalog of a view-mode form without YAML tabs holds one group with `isTab: true` and one group without it
- **THEN** the form shows a first tab labelled with `<bc>.<module>.<ModulePascal>`, containing the static fields and the non-tab group below them, and a second tab labelled with the group-tab's label

#### Scenario: A group-tab's fields appear only in its tab

- **WHEN** a group with `isTab: true` holds a definition `color`
- **THEN** the `color` control renders only inside that group's tab panel

#### Scenario: A group-tab shows its icon

- **WHEN** a group with `isTab: true` has `icon` set to an image URL
- **THEN** its tab trigger renders an image with that URL next to the group's label

#### Scenario: No group-tab keeps the form flat

- **WHEN** the catalog of a view-mode form without YAML tabs holds no group with `isTab: true`
- **THEN** the form renders no tabs, and the non-tab groups render below the static fields

#### Scenario: A late catalog keeps the typed static values

- **WHEN** a user types a static field value before the catalog arrives, and the catalog then brings a group with `isTab: true`
- **THEN** the form switches to tabs and the first tab still shows the typed value

### Requirement: Group-tabs follow the YAML tabs in a view-mode form with YAML tabs

In a view-mode generated form of a `hasCustomFields` module that declares `widget.tab`, the YAML tabs SHALL render first, in their existing order, followed by one tab per group with `isTab: true`, in group order, each labelled with the group's label and icon. Every non-tab group SHALL render inside the FIRST YAML tab, below that tab's static fields. No custom-field group SHALL render outside a tab panel.

#### Scenario: Group-tabs come after the YAML tabs

- **WHEN** a module declares YAML tabs `general` and `security`, and its catalog holds one group with `isTab: true`
- **THEN** the tabs render as `general`, `security`, then the group-tab

#### Scenario: Non-tab groups live in the first YAML tab

- **WHEN** the same module's catalog holds a group without `isTab`
- **THEN** that group renders inside the `general` tab panel, below its static fields, and not in `security`

### Requirement: A dialog or embedded form renders group-tabs as sections

In a generated form whose module has `front.detailMode: dialog`, and in every generated form-embed (which always renders inside a dialog), no tab SHALL be created for a custom-field group: every group, `isTab` or not, SHALL render as a section below the static fields, in group order. This is the same rule the generator applies to YAML tabs in dialog mode.

#### Scenario: A group-tab is a section in a dialog

- **WHEN** a dialog-mode module's catalog holds a group with `isTab: true`
- **THEN** the dialog form renders no tabs, and the group renders as a section with its header below the static fields

#### Scenario: A group-tab is a section in the form-embed

- **WHEN** a child with `hasCustomFields` is edited through its form-embed and its catalog holds a group with `isTab: true`
- **THEN** the form-embed renders that group as a section below the static fields

### Requirement: A group's icon renders as an image next to its label

When a group has an `icon`, the form SHALL render it as an image with that URL and an empty alternative text (the label beside it already names the group), next to the group's label: on the tab trigger of a group-tab, and in the section header of a group rendered as a section. A group without `icon` SHALL render its label alone. The icon does not inherit the theme colour (accepted by the owner).

#### Scenario: A section header shows the icon

- **WHEN** a non-tab group has `icon` set to an image URL
- **THEN** its section header renders an image with that URL before the group's label

#### Scenario: No icon, no image

- **WHEN** a group has `icon: NULL`
- **THEN** its header or tab trigger renders no image

### Requirement: A group-tab with an invalid field shows the error mark

A group-tab's trigger SHALL show the same error marker as a YAML tab (`!` in the destructive colour) while any field of that group is invalid and touched. A field that is invalid but untouched SHALL NOT show the marker. The first tab's marker SHALL also account for the non-tab groups it holds. When `submit()` runs on an invalid form, the form SHALL switch to the first tab, in render order, whose marker is shown, group-tabs included.

#### Scenario: An invalid touched field marks its group-tab

- **WHEN** a user empties a required field of a group-tab and leaves it
- **THEN** that group-tab's trigger shows `!`

#### Scenario: An untouched invalid field does not mark the tab

- **WHEN** a required field of a group-tab is empty and the user never touched it
- **THEN** that group-tab's trigger shows no `!`

#### Scenario: Submit switches to the group-tab with the error

- **WHEN** the static fields are valid, a required field of a group-tab is empty, and the user presses Save from the first tab
- **THEN** the form switches to that group-tab

#### Scenario: A non-tab group error marks the first tab

- **WHEN** a required field of a non-tab group is invalid and touched while a group-tab is active
- **THEN** the first tab's trigger shows `!`

### Requirement: Administrator classes merge over the default layout classes

The capture section SHALL compute each field's classes by merging the definition's `classes` over the default width classes of its type, and each non-tab group header's classes by merging the group's `headerClasses` over the default header classes. The merge SHALL resolve conflicting utilities in favour of the administrator's class and SHALL keep every default class the administrator's classes do not conflict with. A NULL or empty value SHALL leave the defaults unchanged. A test SHALL prove that `md:col-span-4` replaces the `md` default width of a text field and keeps `col-span-12`.

#### Scenario: md:col-span-4 replaces only the md width

- **WHEN** a text definition, whose default classes are `col-span-12 md:col-span-12`, has `classes: 'md:col-span-4'`
- **THEN** the field's classes contain `col-span-12` and `md:col-span-4`, and not `md:col-span-12`

#### Scenario: A non-conflicting class is added

- **WHEN** a definition has `classes: 'mb-6'`
- **THEN** the field keeps its default width classes and gains `mb-6`

#### Scenario: Header classes merge over the default header

- **WHEN** a non-tab group has `headerClasses: 'text-base'`
- **THEN** the header uses `text-base` instead of the default text size and keeps the rest of the default header classes

#### Scenario: No classes keep the defaults

- **WHEN** a definition has `classes: NULL`
- **THEN** the field's classes are exactly the default classes of its type

### Requirement: The Tailwind safelist guarantees the administrator's layout classes exist

Because Tailwind only emits classes it finds written in the source, the frontend stylesheet SHALL declare a safelist that forces into every build: `col-span-1` to `col-span-12` at the base, `md:` and `lg:` breakpoints, and the margin and padding scale. The safelist SHALL be documented as a contract where the next developer finds it: which classes an administrator can rely on, that a class outside the list is not guaranteed to exist, and that YAML `widget.span` does not use it because the generator writes those classes literally at generation time.

#### Scenario: A safelisted class is built without appearing in the code

- **WHEN** the frontend is built and no source file contains `lg:col-span-7`
- **THEN** the built stylesheet still contains the `lg:col-span-7` rule

#### Scenario: The contract is documented next to the safelist

- **WHEN** a developer opens the safelist in the frontend stylesheet
- **THEN** a comment beside it states the guaranteed classes, the not-guaranteed rule for everything else, and the difference with `widget.span`
