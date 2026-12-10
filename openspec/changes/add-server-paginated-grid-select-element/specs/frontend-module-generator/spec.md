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
