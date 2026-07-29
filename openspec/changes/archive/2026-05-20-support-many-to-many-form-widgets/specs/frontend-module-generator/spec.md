## ADDED Requirements

### Requirement: FormGroup emits a control for every many-to-many property with a widget

For every aggregate property whose `relationship.type` is `many-to-many` AND whose `widget.type` is one of the three m2m widget variants (`multiple-select`, `multiple-search-select`, `async-multiple-search-select`), the emitted form component's `FormGroup` SHALL declare a `FormControl` named via `getPropertyName(property)` — i.e. `<relationship.singularName>Ids` in camelCase. The control's initial value SHALL be `[]` (empty array of FK ids). The control's validators SHALL be computed by `getValidators(property)` and follow the m2m validators rule defined below.

The previous behavior — where the FormGroup builder filtered m2m properties out via `allowManyToManyRelationShip: false` — SHALL no longer apply to properties that carry a widget. Properties without `widget.type` continue NOT to receive a FormControl (and continue NOT to render), preserving the opt-in model.

#### Scenario: m2m property with `multiple-select` widget produces an Ids FormControl

- **WHEN** an aggregate has a property `applications` with `type: 'relationship'`, `relationship.type: 'many-to-many'`, `relationship.singularName: 'application'`, and `widget: { type: 'multiple-select' }`
- **THEN** the emitted form component's `FormGroup` declaration contains an entry `applicationIds: [[], [...]]` (control name is `<singularName>Ids`, default `[]`)
- **AND** the template's `formControlName="applicationIds"` from `multiple-select.eta` resolves to this control at runtime (no "Cannot find control" error)

#### Scenario: m2m property with `multiple-search-select` widget produces an Ids FormControl

- **WHEN** an aggregate has a property `applications` with `relationship.type: 'many-to-many'`, `relationship.singularName: 'application'`, and `widget: { type: 'multiple-search-select' }`
- **THEN** the emitted form component's `FormGroup` declaration contains `applicationIds: [[], [...]]`

#### Scenario: m2m property with `async-multiple-search-select` widget produces an Ids FormControl

- **WHEN** an aggregate has a property `applications` with `relationship.type: 'many-to-many'`, `relationship.singularName: 'application'`, and `widget: { type: 'async-multiple-search-select' }`
- **THEN** the emitted form component's `FormGroup` declaration contains `applicationIds: [[], [...]]`

#### Scenario: m2m property WITHOUT widget produces NO FormControl

- **WHEN** an aggregate has a property `applications` with `relationship.type: 'many-to-many'` and NO `widget` declared
- **THEN** the emitted form component's `FormGroup` does NOT declare `applicationIds`
- **AND** the form-body partial does NOT render any field for the property (status quo)

### Requirement: Form effect projects m2m read shape to FormControl write shape on edit

The form component's `effect(() => { ... signalForm.reset(init); })` block — which runs whenever `initial()` changes — SHALL, for every m2m property with a widget, project `init.<plural>: TargetAggregate[]` to `<singularName>Ids: string[]` by mapping each element to its `id` property. Properties NOT covered by an m2m widget pass through unchanged (the existing `signalForm.reset(init)` semantics).

The mapping SHALL be codegen-emitted, deterministic per aggregate, and invoked BEFORE `signalForm.reset(...)` so the reset payload contains the projected `<singularName>Ids` keys and excludes the denormalized `<plural>` keys.

#### Scenario: Edit mode hydrates m2m FormControl from denormalized aggregate

- **WHEN** the shell passes `initial: { ..., applications: [{ id: 'uuid-1', name: 'Foo' }, { id: 'uuid-2', name: 'Bar' }] }` and `mode: 'edit'`
- **THEN** the form's effect calls `signalForm.reset({ ..., applicationIds: ['uuid-1', 'uuid-2'] })`
- **AND** the rendered `<hlm-select-multiple>` (or its variant) reflects the two selected items

#### Scenario: Edit mode with null m2m falls back to empty array

- **WHEN** the shell passes `initial: { ..., applications: null }` and `mode: 'edit'`
- **THEN** the form's effect calls `signalForm.reset({ ..., applicationIds: [] })`

#### Scenario: Aggregate without m2m widget skips the projection

- **WHEN** an aggregate has no m2m property with a widget
- **THEN** the form's effect calls `signalForm.reset(init)` directly with no projection wrapper

### Requirement: Validators for non-nullable many-to-many properties

The validator emission helper `src/generator/domain/property-validators.ts::getValidators` SHALL, for any property whose `relationship.type` is `many-to-many` AND whose `nullable` is `false`, emit a validators array containing `Validators.required` followed by `arrayMinLengthValidator(1)`. For m2m properties whose `nullable` is `true`, the helper SHALL emit an empty validators array.

The form component template SHALL conditionally add `arrayMinLengthValidator` to its `@aurora` import only when at least one m2m property in the aggregate is non-nullable; aggregates with only nullable m2m (or no m2m) MUST NOT import the validator.

#### Scenario: Non-nullable m2m emits required + arrayMinLengthValidator(1)

- **WHEN** an aggregate has `applications` with `relationship.type: 'many-to-many'`, `nullable: false`, `widget: { type: 'multiple-select' }`
- **THEN** the emitted FormGroup entry is `applicationIds: [[], [Validators.required, arrayMinLengthValidator(1)]]`

#### Scenario: Nullable m2m emits no validators

- **WHEN** an aggregate has `applications` with `relationship.type: 'many-to-many'`, `nullable: true`, `widget: { type: 'multiple-select' }`
- **THEN** the emitted FormGroup entry is `applicationIds: [[]]` (no validators array)

#### Scenario: Form template conditionally imports the validator

- **WHEN** an aggregate has at least one m2m property with `nullable: false`
- **THEN** the emitted form component imports `arrayMinLengthValidator` from `@aurora` via the import manager
- **AND** when the aggregate has only nullable m2m (or no m2m at all) the import is omitted

### Requirement: `arrayMinLengthValidator` is hand-authored in the frontend lib

The frontend runtime library `aurora-catalyst/frontend/src/@aurora/lib/validators/` SHALL provide an `arrayMinLengthValidator(min: number): ValidatorFn` that returns Angular `ValidationErrors` of the shape `{ arrayMinLength: { requiredLength: number, actualLength: number } }` when the control value is `null`, `undefined`, NOT an array, OR an array whose length is strictly below `min`. Otherwise it SHALL return `null`. The validator SHALL be re-exported from the `@aurora` barrel so codegen can resolve `import { arrayMinLengthValidator } from '@aurora'`.

This validator is HAND-AUTHORED — NOT emitted by codegen — following the same convention as `useAggregateShell` and other primitives under `@aurora/lib/`.

#### Scenario: Validator rejects empty array

- **WHEN** `arrayMinLengthValidator(1)` is applied to a `FormControl` initialized with `[]`
- **THEN** the control reports `errors: { arrayMinLength: { requiredLength: 1, actualLength: 0 } }`

#### Scenario: Validator rejects null

- **WHEN** `arrayMinLengthValidator(1)` is applied to a `FormControl` initialized with `null`
- **THEN** the control reports `errors: { arrayMinLength: { requiredLength: 1, actualLength: 0 } }`

#### Scenario: Validator accepts non-empty array

- **WHEN** `arrayMinLengthValidator(1)` is applied to a `FormControl` initialized with `['uuid-a']`
- **THEN** the control reports `errors: null` (valid)

#### Scenario: Validator is consumable via the `@aurora` barrel

- **WHEN** a generated form component contains `import { arrayMinLengthValidator } from '@aurora';`
- **THEN** the resolved symbol is the function from `aurora-catalyst/frontend/src/@aurora/lib/validators/array-min-length.validator.ts`

### Requirement: M2M include lives in DETAIL_CONFIG / LIST_CONFIG and propagates to every call site

For every aggregate property whose `relationship.type` is `many-to-many` AND whose `widget.type` is one of the three m2m widget variants, the generated `<mod>.detail-config.ts` SHALL emit a `constraintFindById: { include: [{ association: '<plural>' }, ...] }` field on the `<MOD>_DETAIL_CONFIG` object, AND the generated `<mod>.list-config.ts` SHALL emit a `constraintPagination: { include: [{ association: '<plural>' }, ...] }` field on the `<MOD>_LIST_CONFIG` object. The hand-authored `useGraphqlDetail` and `useGraphqlList` composables SHALL read these fields and merge them into every `findById` / `paginate` call's `variables.constraint`, so that all three call sites (route resolver, `useAggregateShell.fetchForEdit`, interactive `usePaginatedDataTable`) carry the same `constraint.include`.

When the aggregate has NO m2m properties with a widget, the configs SHALL NOT emit the constraint fields. M2m properties WITHOUT a declared `widget.type` SHALL NOT contribute an include entry (opt-in model). The m2o `query.include` path (driven by `getRelationIncludes`) is independent and unaffected.

#### Scenario: DETAIL_CONFIG emits constraintFindById when m2m widget exists

- **WHEN** an aggregate has a property `applications` with `relationship.type: 'many-to-many'` and `widget.type: 'multiple-select'`
- **THEN** the emitted `<MOD>_DETAIL_CONFIG` object contains `constraintFindById: { include: [{ association: 'applications' }] }`
- **AND** when there are no m2m widgets, the `constraintFindById` field is omitted from the config

#### Scenario: LIST_CONFIG emits constraintPagination when m2m widget exists

- **WHEN** an aggregate has a property `applications` with `relationship.type: 'many-to-many'` and `widget.type: 'multiple-select'`
- **THEN** the emitted `<MOD>_LIST_CONFIG` object contains `constraintPagination: { include: [{ association: 'applications' }] }`
- **AND** when there are no m2m widgets, the `constraintPagination` field is omitted from the config

#### Scenario: useGraphqlDetail propagates constraintFindById to every findById call

- **WHEN** a component calls `useGraphqlDetail(config).findById(id)` and `config.constraintFindById` is `{ include: [{ association: 'applications' }] }`
- **THEN** the underlying GraphQL request payload contains `variables.constraint = { include: [{ association: 'applications' }] }`
- **AND** when the caller passes its own constraint via `findById(id, { constraint: { ... } })`, the per-call value wins for conflicting keys (no deep array merge)

#### Scenario: useGraphqlList propagates constraintPagination to every paginate call

- **WHEN** a component calls `useGraphqlList(config).paginate(input)` and `config.constraintPagination` is `{ include: [{ association: 'applications' }] }`
- **THEN** the underlying GraphQL request payload contains `variables.constraint = { include: [{ association: 'applications' }] }`
- **AND** when the caller passes its own constraint, the per-call value wins for conflicting keys

#### Scenario: Route resolver reads from the config

- **WHEN** an aggregate has at least one m2m property with a widget
- **THEN** the emitted detail resolver passes `constraintFindById` from `<MOD>_DETAIL_CONFIG` (directly or via literal reproduction) into the `queryFindById` call
- **AND** the emitted list resolver passes `constraintPagination` from `<MOD>_LIST_CONFIG` (directly or via literal reproduction) into the `queryPaginate` call

#### Scenario: M2m without widget does NOT contribute an include

- **WHEN** an aggregate has a property `applications` with `relationship.type: 'many-to-many'` and NO `widget` declared
- **THEN** neither `constraintFindById` nor `constraintPagination` includes that association
- **AND** the form has no UI for the relation (consistent with the opt-in model)

### Requirement: M2M write contract over GraphQL boundary is preserved

The form component's `save` output and the resulting GraphQL mutation payload SHALL continue to carry m2m references as `<singularName>Ids: string[]` (e.g. `applicationIds: ['uuid-1', 'uuid-2']`). The codegen SHALL NOT alter the backend DTO, GraphQL input type, or repository hook contract — the existing `*CreateInput.applicationIds: [ID]` shape stays untouched.

The shape translation between the denormalized read aggregate (`applications: Application[]`) and the normalized write input (`applicationIds: string[]`) lives entirely INSIDE the form component (in the `effect` projection for edit mode and in the FormControl shape for submit), NOT in the backend or in the aggregate model.

#### Scenario: Mutation payload uses Ids, not nested objects

- **WHEN** the user submits an m2m form with two `application` selections and `mode: 'new'`
- **THEN** `signalForm.value` contains `applicationIds: ['uuid-1', 'uuid-2']`
- **AND** the shell calls the `oAuthCreateClient` mutation with `payload: { ..., applicationIds: ['uuid-1', 'uuid-2'] }`
- **AND** the GraphQL input variable is typed as `[ID]` (no schema change)

#### Scenario: Repository hook is unchanged

- **WHEN** the backend codegen regenerates the Sequelize repository for an aggregate with m2m
- **THEN** the emitted `createdAggregateHook` / `updatedByIdAggregateHook` continues to read `aggregate.<singularName>Ids` and call `model.$add(<plural>, aggregate.<singularName>Ids)` / `model.$set(...)`
- **AND** no template emits code that reads `aggregate.<plural>` to extract ids
