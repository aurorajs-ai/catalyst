## MODIFIED Requirements

### Requirement: Form component receives one `<rel>Options` input per relational property

The generator SHALL declare a signal-based options input on the emitted `*-form.component.ts` for every aggregate property whose `widget.type` is relational, covering BOTH the relational-property case AND the scalar-array case, EXCEPT `grid-select-element`, which receives the picker inputs of the requirement "Form component receives the picker contract of each grid-select-element property" instead. For a property backed by a `relationship`, the input is named `<relSingularName>Options` (camelCase of `relationship.singularName`, or `relationship.field` for many-to-one) and typed `<TargetAggregate>[]`. For a scalar `array` property that carries a relational `widget.type` but has NO `relationship` (e.g. `scopeOptions` with `widget.type: 'multiple-search-select'`), the input is named `<propCamel>` (the camelCase property name, matching the `[options]="<propCamel>()"` binding the relationship partial already emits) and typed `Option[]`. The form remains dumb regarding data fetching — it only consumes the input signal.

For the scalar-array-with-relational-widget case, the form's `init` projection in the model `linkedSignal` computation SHALL null-filter the array element-wise AND coalesce the null source — `(init?.<propCamel> ?? []).flatMap((v) => (v != null ? [v] : []))` — so the `Maybe<string>[]` read shape is coerced to the control's `string[]` type without violating Angular strict-mode null checks, mirroring the many-to-many `flatMap` null-guard. The `init?.` source coalesce (rather than `init.`) is required because the `linkedSignal` computation runs even when `initial()` is `null`.

#### Scenario: form gains one input per relational property

- **WHEN** an aggregate has two relational FKs (e.g. `boundedContextId` with `select` and `roleId` with `select`)
- **THEN** the emitted `*-form.component.ts` declares `readonly boundedContextOptions = input<IamBoundedContext[]>([])` AND `readonly roleOptions = input<IamRole[]>([])`

#### Scenario: grid-select-element gets no options input

- **WHEN** an aggregate has an FK `permissionId` with `widget.type: 'grid-select-element'`
- **THEN** the emitted form declares no `permissionOptions` input

#### Scenario: scalar-array field with a relational widget gains an Option options input

- **WHEN** an aggregate has a scalar `array` property `scopeOptions` carrying `widget.type: 'multiple-search-select'` and NO `relationship`
- **THEN** the emitted `*-form.component.ts` declares `readonly scopeOptions = input<Option[]>([])`, imports `Option` from `@aurora`, and the relationship partial's `[options]="scopeOptions()"` binding resolves

#### Scenario: scalar-array init projection is null-filtered and null-safe on source

- **WHEN** the form projects an edit-mode `initial` value into the model for a scalar-array-with-relational-widget field
- **THEN** the emitted projection inside the `linkedSignal` computation is `(init?.scopeOptions ?? []).flatMap((v) => (v != null ? [v] : []))`, producing a clean `string[]` from the `Maybe<string>[]` read shape and not throwing when `initial()` is `null`

#### Scenario: form without relational widgets has no options inputs

- **WHEN** an aggregate has no relational `widget.type` (e.g. a pivot or a flat aggregate)
- **THEN** the emitted form declares ONLY `initial`, `mode`, `save`, `cancel`, `submit` — no `*Options` inputs

### Requirement: Resolver pre-loads options for each relational property

The generated route resolver SHALL pre-load the option list for every aggregate
property with a relational `widget.type`, EXCEPT `grid-select-element` (its picker host
requests pages on demand) and `grid-select-multiple-elements` (its manager loads its own
data). The resolver returns these under stable keys in `route.snapshot.data` (naming
convention: `<relSingularName>Options`). The shell reads them and forwards them to the form
component's matching input signals.

The resolver SHALL run the option queries in parallel (e.g. via `forkJoin`)
together with the existing aggregate-by-id query, so the route waits for ONE
combined emission instead of N sequential roundtrips.

#### Scenario: resolver loads aggregate + options in parallel

- **WHEN** the route resolver runs for a module with two relational FKs
- **THEN** the resolver issues three GraphQL queries in parallel (the aggregate fetch + two option lists) and returns when all three resolve

#### Scenario: shell forwards options from resolver to form

- **WHEN** the detail shell renders `<au-<mod>-form>`
- **THEN** the shell binds each `<rel>Options` input from `route.snapshot.data['<relSingularName>Options']`

#### Scenario: grid-select-element is not pre-loaded

- **WHEN** the resolvers file is generated for a module whose only relational property `permissionId` has `widget.type: 'grid-select-element'`
- **THEN** neither the detail nor the list resolver issues a target query for it, and no `permissionOptions` key is returned

### Requirement: The record's linked values are reloaded from the target with the relations their label needs

When a property's target label holds relation paths and its widget labels a selected value from the record (`async-search-select`, `grid-select-element`, or a many-to-many `multiple-search-select` / `async-multiple-search-select`), each generated record read that seeds a form SHALL reload those linked values from the TARGET by id with the derived `relations`, through that property's option loader (`queryPaginate` for `grid-select-element`, which has no option pre-load). The reload SHALL change labels only, never linked ids. The detail constraint SHALL nest no `relations`.

#### Scenario: Async many-to-one linked value is reloaded by id

- **WHEN** the codegen emits the resolvers of a module whose `async-search-select` property `targetId` (relation `target`) targets an aggregate with display field `'{tenant.name} ({code})'`, and the record links target `t1`
- **THEN** the record read by the detail resolver triggers a target query with `where: { id: { in: ['t1'] } }`, `relations: { tenant: true }` and `limit: 1`
- **AND** the record's `target` is replaced by the returned row, so its label reads `Acme SL (B123)`

#### Scenario: The record query loads the grid-select-element relation

- **WHEN** a module declares `widget.type: grid-select-element` on the many-to-one `gridItem`, in `detailMode: view` or `detailMode: dialog`
- **THEN** the detail and i18n-new resolvers and the dialog-mode `fetchForEdit` send `constraint.relations` with `gridItem: true` beside the many-to-many keys
- **AND** with a flat target display field no `with<Mod>LinkedLabels` reload is emitted for it

#### Scenario: grid-select-element linked value is reloaded by id

- **WHEN** a module's `grid-select-element` property `targetId` (relation `target`) targets the same aggregate and the record links target `t1`
- **THEN** the detail resolver triggers a `queryPaginate` target query with `where: { id: { in: ['t1'] } }`, `relations: { tenant: true }` and `limit: 1`
- **AND** the `[selected]` entity of the widget reads `Acme SL (B123)`

#### Scenario: Many-to-many linked values are reloaded by id

- **WHEN** a many-to-many property `partners` with widget `multiple-search-select` or `async-multiple-search-select` targets the same aggregate and the record links `t1` and `t2`
- **THEN** one target query is sent with `where: { id: { in: ['t1', 't2'] } }` and `relations: { tenant: true }`
- **AND** the `[selected]` labels of `partners` read `Acme SL (B123)` and `Beta SA (C456)`

#### Scenario: Sync widget reloads through queryGet

- **WHEN** the many-to-many `partners` uses the sync `multiple-search-select`, and its target excludes `paginate` but keeps `get`
- **THEN** the reload uses `<TARGET>_LIST_CONFIG.queryGet` and `getKey`, references no `queryPagination`, and the labels still read `Acme SL (B123)`
- **AND WHEN** the widget is async
- **THEN** the reload uses `queryPaginate` with `limit` equal to the number of ids

#### Scenario: Reload never changes which ids are linked

- **WHEN** the record links `t1`, `null` and `t2` in `partners`, links `t2` as `target`, and the target query returns only `t1`
- **THEN** `partners` is `[<reloaded t1>, null, <original t2>]` and `target` keeps its original value

#### Scenario: Dialog-mode edit reloads the values the dialog labels from the record

- **WHEN** a module with `front.detailMode: dialog` has a qualifying many-to-many, a qualifying `grid-select-element` and a qualifying async to-one, and the user opens a record for edit from the list
- **THEN** the fetched record is reloaded for the many-to-many and the `grid-select-element` only (`keys: ['partners', 'target']`) before it seeds the dialog form

#### Scenario: Dialog-mode edit reloads only the many-to-many values

- **WHEN** a module with `front.detailMode: dialog` has a qualifying many-to-many and a qualifying async to-one, and the user opens a record for edit from the list
- **THEN** the fetched record is reloaded for the many-to-many only (`keys: ['partners']`) before it seeds the dialog form
- **AND WHEN** the only qualifying property is the async to-one
- **THEN** the dialog edit sends no reload and is generated as before

#### Scenario: Empty link sends no query

- **WHEN** the record links no value for such a property
- **THEN** no target query is sent for it, and the link stays empty

#### Scenario: Widgets labelled from their option list are not reloaded

- **WHEN** the property's widget is `select`, `search-select`, or `multiple-select`, or its target's display field holds only flat placeholders
- **THEN** no reload is emitted for it

#### Scenario: Tenant-scoped consumer reads its record without a nested relation node

- **WHEN** the consumer module declares `hasTenant: true` and has such a property
- **THEN** the detail resolver's `constraint.relations` holds no nested `relations` key, and the label relation travels only in the one-hop query to the target

#### Scenario: Module without such a property is unchanged

- **WHEN** no relational property of the module qualifies
- **THEN** the resolvers file and the list component are byte-identical to the pre-change output

### Requirement: Form template extends conditional imports for relational types

The form component template's conditional imports SHALL recognize each
relational `widget.type` and import only the dependencies that are
actually used:

- `select` or `multiple-select` present → import `HlmSelectImports` from
  `@spartan-ng/helm/select` AND `BrnSelectImports` from `@spartan-ng/brain/select`.
- `async-search-select` present → import the
  `AsyncSelectSearchComponent` (or its public name) from `@aurora`.
- `grid-select-element` present → import `GridSelectElement` and
  `expandDisplayFieldTemplate`, and the types `DataTableData` and `ServerTableState`,
  from `@aurora`: the form declares the picker inputs and output of each such property.

For `grid-select-multiple-elements`, the form template SHALL NOT import `GridSelectMultipleElementsComponent` or `ManagerLoadingState`, and SHALL NOT import `DataTableData` or `ServerTableState` on its behalf: that widget renders in the detail shell, which owns these imports. Only a `grid-select-element` property brings `DataTableData` and `ServerTableState` into the form.

A module without any relational `widget.type` SHALL NOT import any of
these symbols (zero regression for non-relational modules; pivot tables stay
import-clean).

#### Scenario: select-only module imports only select primitives

- **WHEN** a module has one FK with `widget.type: 'select'` and no other relational types
- **THEN** the emitted form imports `HlmSelectImports` and `BrnSelectImports` but does NOT import the SPEC-06 components

#### Scenario: pivot module imports no relational dependencies

- **WHEN** a pivot aggregate has only `id` PKs and FKs without `widget`
- **THEN** the emitted form imports NO Spartan select primitives and NO SPEC-06 components

#### Scenario: grid-multi-only aggregate does not import the manager component

- **WHEN** an aggregate has a grid-multi widget but no other relational types that demand the manager component (i.e., the form only sees the m2m field but the widget renders elsewhere)
- **THEN** the emitted form does NOT import `GridSelectMultipleElementsComponent`, `DataTableData`, `ManagerLoadingState`, or `ServerTableState`
- **AND** the detail shell imports `GridSelectMultipleElementsComponent` and the type aliases instead

#### Scenario: grid-select-element module imports the picker contract

- **WHEN** a module has one many-to-one property with `widget.type: 'grid-select-element'`
- **THEN** the emitted form imports `GridSelectElement`, `expandDisplayFieldTemplate`, `type DataTableData` and `type ServerTableState` from `@aurora`
- **AND** it lists `GridSelectElement` in the component `imports`

### Requirement: Centralized field-label partial for all form widgets

The generator SHALL emit form labels through a single reusable Eta partial at `src/templates/codegen/partials/form/field-label.eta`. Every field partial under `src/templates/codegen/partials/fields/` (except `boolean-field.eta`) and every active relationship partial under `src/templates/codegen/partials/relationships/` SHALL delegate label emission to this partial.

The partial SHALL accept the same `it` context object that the host partial receives (carrying `it.property`, `it.propCamel`, `it.propLabel`, and `it.colSpan` or equivalent), and SHALL emit the opening `<label hlmLabel for="...">...</label>` block ready to be placed before the field control.

Aurora wrapper relationship partials (`search-select.eta`, `multiple-search-select.eta`, `async-search-select.eta`, `async-multiple-search-select.eta`, `grid-select-element.eta`) SHALL wrap their wrapper element inside `<hlm-field>` and emit the centralized label partial BEFORE the wrapper element, replacing the previous "placeholder doubles as label" pattern. The wrapper's `[placeholder]` SHALL be set to a generic localized string (e.g. `t('Select')`) — no longer the field name — because the `<label>` above conveys the field identity.

#### Scenario: Field partial delegates to the centralized partial

- **WHEN** the generator renders `varchar-field.eta` (or any other non-boolean field partial)
- **THEN** the partial SHALL include `partials/form/field-label.eta` with the current `it` context
- **AND** the partial SHALL NOT emit its own inline `<label hlmLabel>` block

#### Scenario: Aurora wrapper relationship partial wraps the wrapper in <hlm-field>

- **WHEN** the generator renders `search-select.eta` (or any other Aurora wrapper relationship partial)
- **THEN** the emitted output SHALL begin with `<hlm-field class="<colSpan>">` and end with `</hlm-field>`
- **AND** the centralized label partial SHALL appear inside `<hlm-field>` and BEFORE the wrapper element (`<au-search-select>`, `<au-multiple-search-select>`, `<au-async-search-select>`, `<au-async-multiple-search-select>`, `<au-grid-select-element>`)
- **AND** the wrapper's `[placeholder]` SHALL bind to a generic localized string (NOT the field name)

#### Scenario: Boolean field is exempt from delegation

- **WHEN** the generator renders `boolean-field.eta`
- **THEN** the partial MAY keep its existing inline `<label>` that wraps the `<hlm-switch>` element
- **AND** the partial SHALL NOT receive a required marker, consistent with the validator-emission rule that skips `Validators.required` for boolean properties

### Requirement: ARIA semantics for required form controls

For each form field whose property satisfies `property.nullable === false && property.type !== 'boolean' && !property.readonly`, the generator SHALL emit the attribute `aria-required="true"` on the underlying form control.

The control receiving the attribute SHALL be:

- the native `<input>` or `<textarea>` for `varchar-field`, `text-field`, `number-field`, `password-field`;
- the date-picker element for `date-field`;
- the datetime-picker element for `datetime-field`;
- the `<hlm-select-trigger>` element for single-value `enum-field` and the relationship `select` partial;
- the `<hlm-select-trigger>` inside `<hlm-select-multiple>` for multi-value `enum-field` and the relationship `multiple-select` partial;
- the Aurora wrapper host element (`<au-search-select>`, `<au-multiple-search-select>`, `<au-async-search-select>`, `<au-async-multiple-search-select>`, `<au-grid-select-element>`) for the corresponding relationship partials.

The ARIA attribute SHALL NOT be emitted on boolean fields (`<hlm-switch>`), and SHALL NOT be emitted for a property declaring `readonly: true` (which, per `readonly-property-semantics`, is not rendered at all and carries no validators).

#### Scenario: Required text input declares ARIA semantics

- **WHEN** the generator renders a `varchar-field.eta` for a property with `nullable: false`
- **THEN** the emitted `<input>` element SHALL carry `aria-required="true"`

#### Scenario: Required datetime field declares ARIA semantics

- **WHEN** the generator renders a `datetime-field.eta` for a property with `nullable: false`
- **THEN** the emitted datetime-picker control SHALL carry `aria-required="true"`

#### Scenario: Required select declares ARIA semantics on the trigger

- **WHEN** the generator renders a relationship `select.eta` partial for a property with `nullable: false`
- **THEN** the emitted `<hlm-select-trigger>` element SHALL carry `aria-required="true"`

#### Scenario: Required Aurora wrapper declares ARIA semantics on the host

- **WHEN** the generator renders `search-select.eta` for a property with `nullable: false`
- **THEN** the emitted `<au-search-select>` host element SHALL carry `aria-required="true"`

#### Scenario: Optional field omits the ARIA attribute

- **WHEN** the generator renders a field whose property has `nullable: true`
- **THEN** the emitted control SHALL NOT carry `aria-required="true"`

#### Scenario: Boolean field omits the ARIA attribute

- **WHEN** the generator renders `boolean-field.eta` regardless of the `nullable` value
- **THEN** the emitted `<hlm-switch>` element SHALL NOT carry `aria-required="true"`

#### Scenario: Readonly field omits the ARIA attribute

- **WHEN** the `enum-field.eta` partial is rendered for a property with `nullable: false` and `readonly: true`
- **THEN** the emitted output SHALL NOT carry `aria-required="true"`

## ADDED Requirements

### Requirement: The `grid-select-element.eta` partial emits the server-paginated picker

The partial `partials/relationships/grid-select-element.eta` SHALL emit `<au-grid-select-element>` bound to the Signal Forms field `signalForm.<propCamel>`, to the form's picker inputs (`<rel>Data`, `<rel>Loading`, `<rel>Columns`), to the record's linked entity as `[selected]`, to the `<rel>DisplayWith` label function, and re-emitting `(stateChange)` through `<rel>StateChange`. It SHALL bind no `[options]`.

#### Scenario: grid-select-element partial emits au-grid-select-element

- **WHEN** a partial is included for a many-to-one with `widget.type: 'grid-select-element'` and relation `permission`
- **THEN** the rendered output contains `<au-grid-select-element>` with `[data]="permissionData()"`, `[loading]="permissionLoading()"`, `[columns]="permissionColumns()"`, `[selected]="initial()?.permission"`, `[displayWith]="permissionDisplayWith"` and `(stateChange)="permissionStateChange.emit($event)"`
- **AND** it does NOT contain `aurora-grid-select-element` nor an `[options]` binding

#### Scenario: grid-select-element partial binds the Signal Forms field

- **WHEN** a form template includes the `grid-select-element.eta` partial for a many-to-one widget on property `permissionId`
- **THEN** the rendered HTML contains `[formField]="signalForm.permissionId"`

#### Scenario: The trigger label expands the target display field

- **WHEN** the target's `front.displayField` is `'{code} - {name}'`
- **THEN** the form declares `permissionDisplayWith` as a function that expands `'{code} - {name}'` against the entity, so the trigger reads `AB - Foo` and never the raw id

#### Scenario: A nullable relation gets the clear control

- **WHEN** the property does not declare `nullable: false`
- **THEN** the rendered `<au-grid-select-element>` carries the `showClear` attribute

#### Scenario: A required relation gets no clear control

- **WHEN** the property declares `nullable: false`
- **THEN** the rendered `<au-grid-select-element>` carries no `showClear` attribute


### Requirement: Form component receives the picker contract of each grid-select-element property

For each property with `widget.type: 'grid-select-element'`, the emitted form and form-embed SHALL declare the inputs `<rel>Data` (`DataTableData<Target>`), `<rel>Loading` (`boolean`) and `<rel>Columns` (`DataTableColumnDef<Target>[]`), the output `<rel>StateChange` (`ServerTableState`), and the `<rel>DisplayWith` label function. The form stays dumb: it fetches nothing.

#### Scenario: Form declares the picker inputs and output

- **WHEN** an aggregate has an FK `permissionId` (relation `permission`, target `IamPermission`) with `widget.type: 'grid-select-element'`
- **THEN** the form declares `permissionData`, `permissionLoading`, `permissionColumns` as inputs and `permissionStateChange` as an output
- **AND** the form-embed of an embeddable module declares the same members

### Requirement: The form's owner wires one server-paginated picker per grid-select-element property

Per `grid-select-element` property, the component that owns the form's data SHALL create a server-paginated table over the target's `LIST_CONFIG` and standalone columns, with in-memory state (no URL binding) and page size `DEFAULT_PAGE_SIZE`, and bind it to the form. The owner is the detail shell in `detailMode: view` and the list component in `detailMode: dialog` (standalone and embed form). Each `stateChange` SHALL set sort, page and search and refetch once.

#### Scenario: View mode wires the picker in the detail shell

- **WHEN** a `detailMode: view` module has `permissionId` with `widget.type: 'grid-select-element'`
- **THEN** the detail shell creates the paginated table over `PERMISSION_LIST_CONFIG` with `getPermissionStandaloneColumns`, and the view frame binds `[permissionData]`, `[permissionLoading]`, `[permissionColumns]` and `(permissionStateChange)` on the form

#### Scenario: Dialog mode wires the picker in the list component

- **WHEN** the same property belongs to a `detailMode: dialog` module with `front.embedSupport: true`
- **THEN** the list component creates the paginated table, and both the standalone form and the form-embed inside the dialog frame receive the same bindings
- **AND** the embed branch issues no option query for that property on init

#### Scenario: A state change refetches the requested page

- **WHEN** the form emits `permissionStateChange` with `pagination: { pageIndex: 1, pageSize: 10 }` and search `ab`
- **THEN** the owner sends one paginate query with `offset: 10`, `limit: 10` and a `where` holding the search over the target's searchable columns

#### Scenario: The query loads the relations the columns and the label need

- **WHEN** the target's standalone columns show a relation and its `front.displayField` reads `{tenant.name}`
- **THEN** every paginate query of the picker sends a `relations` node holding the columns' relations and `tenant: true`

### Requirement: The YAML declaration of grid-select-element is the widget type and the relationship

A `grid-select-element` property SHALL be declared with `widget.type: 'grid-select-element'` and its `relationship` only; the generator SHALL read no other widget key for it. The dialog's columns and searchable columns SHALL be exactly what the target module declares in its standalone columns, relation columns included; the dialog SHALL offer no column filters; the trigger label SHALL be the target's `front.displayField`.

#### Scenario: Target declarations drive the dialog

- **WHEN** the target module marks `code` and `name` searchable, and its FK column `boundedContext.name` is searchable because the bounded context's display field is text
- **THEN** the picker searches over `code`, `name` and `boundedContext.name`, the last one nested as `{ boundedContext: { name: { iLike } } }`, with no key added to the consumer YAML

## REMOVED Requirements

### Requirement: `grid-select-element.eta` partial
**Reason**: The partial no longer emits a client-side selector fed by a full `[options]` list under the legacy `aurora-` element name; it emits the server-paginated picker. The bracket-access clause was already obsolete: the form binds Signal Forms fields (`[formField]="signalForm.<propCamel>"`), not `signalForm.controls[...]`.
**Migration**: See the requirement "The `grid-select-element.eta` partial emits the server-paginated picker". A module that declares the widget gets the new emission on its next `catalyst generate`; no YAML change is needed.
