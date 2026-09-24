## MODIFIED Requirements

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

## ADDED Requirements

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
