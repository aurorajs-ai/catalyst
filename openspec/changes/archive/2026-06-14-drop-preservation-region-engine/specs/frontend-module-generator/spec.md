# frontend-module-generator Delta Specification

## MODIFIED Requirements

### Requirement: `*-form.component.ts` contract

The emitted form component SHALL be a DUMB component that owns its FormGroup, validators, and the `<form>` body layout (the field grid), and SHALL emit that field body as PLAIN template markup — NOT wrapped in any `AURORA:FORM-FIELDS` preservation region. The component SHALL NOT own mutations (no `useGraphqlDetail`, no Apollo) and SHALL NOT own any frame (no `<section hlmCard>`, no `<hlm-dialog-content>`, no page header, no action buttons). Chrome and action buttons are the responsibility of the shell that embeds the form. The field block is reconciled across regenerations through the standard `.origin` flow, identical to every other generated file — there is no per-region merge.

It SHALL expose this surface, using Angular's signal-based `input()` / `output()` API:

```typescript
readonly initial = input<T | null>(null);               // default null = "new"; object = "edit"
readonly mode = input.required<'new' | 'edit'>();       // required — shell must pass it explicitly (compile error otherwise)
readonly save = output<T>();                            // emits the model value when submit() validates
readonly cancel = output<void>();                       // emitted when the shell requests cancel
submit(): void;                                          // public; validates and emits `save` if valid, marks touched otherwise

// Per relational property — one options input
readonly <relSingularName>Options = input<TargetAggregate[]>([]);
```

The field markup produced by `form-body.eta` SHALL appear directly inside the `<ng-container *transloco>` of the component template, with no `<!-- #region AURORA:FORM-FIELDS-START -->` / `<!-- #endregion AURORA:FORM-FIELDS-END -->` delimiters. `mode` remains `input.required()` so a shell forgetting to pass it is a compile-time error. The public form-component I/O is otherwise unchanged from the pre-change contract.

#### Scenario: Field body is emitted without preservation-region markers

- **WHEN** the generator emits `*-form.component.ts` for any module
- **THEN** the rendered field body sits directly inside `<ng-container *transloco>` and the file contains NO `AURORA:FORM-FIELDS-START` or `AURORA:FORM-FIELDS-END` markers

#### Scenario: A customized form body is reconciled via `.origin`

- **WHEN** a developer edits the field body of an emitted `*-form.component.ts` and regenerates the module
- **THEN** the regeneration produces an `.origin` carrying the new template body (because the file diverged from its lock `integrity`), and the developer reconciles it with `catalyst origin diff/accept/reject` — the body is NEVER overwritten in place

#### Scenario: Form does not import Apollo or detail config

- **WHEN** the generator emits `*-form.component.ts`
- **THEN** the file does NOT import `useGraphqlDetail`, any Apollo symbol, or `*_DETAIL_CONFIG`

#### Scenario: Submit emits form value when valid

- **WHEN** a shell calls the form's public `submit()` method and the form is valid
- **THEN** the component emits `(save)` with the current model value; it does NOT call any mutation

### Requirement: Preservation region `AURORA:FORM-FIELDS` relocates to form component

The generator SHALL NO LONGER declare any `AURORA:FORM-FIELDS` preservation region in the form component (this requirement previously relocated the region from the detail component into `*-form.component.ts`; the region is now removed entirely). The preservation-region engine is gone; `*-form.component.ts` and `*-form-embed.component.ts` carry the field markup as plain template content. Customization is reconciled exclusively through the `.origin` three-way flow on regeneration — there is no region wrapper, no per-region hash, and no `[REGION ...]` logging.

The generator SHALL NOT perform any automated migration of previously region-wrapped bodies. On the first regeneration after this change, an existing form file (whose on-disk content still contains the old markers) diverges from its lock entry and produces an `.origin` with the new region-free template body; the developer reconciles it manually.

#### Scenario: Fresh emission has no region markers anywhere

- **WHEN** the generator emits a fresh module
- **THEN** neither `*-form.component.ts` nor `*-form-embed.component.ts` contains `AURORA:FORM-FIELDS-START`/`END` markers, and no `[REGION ...]` log line is ever printed

#### Scenario: Regenerating a module that still has on-disk markers yields an `.origin`

- **WHEN** a module is regenerated on a working copy whose form file still contains the old `AURORA:FORM-FIELDS` markers
- **THEN** the CLI writes `<form-file>.origin.<ext>` with the new region-free body and leaves the current file untouched, so the developer reviews the diff via `catalyst origin diff` (standard forms accept; custom bodies are re-applied on top)

### Requirement: Form component receives one `<rel>Options` input per relational property

The generator SHALL declare a signal-based options input on the emitted `*-form.component.ts` for every aggregate property whose `widget.type` is relational, covering BOTH the relational-property case AND the scalar-array case. For a property backed by a `relationship`, the input is named `<relSingularName>Options` (camelCase of `relationship.singularName`, or `relationship.field` for many-to-one) and typed `<TargetAggregate>[]`. For a scalar `array` property that carries a relational `widget.type` but has NO `relationship` (e.g. `scopeOptions` with `widget.type: 'multiple-search-select'`), the input is named `<propCamel>` (the camelCase property name, matching the `[options]="<propCamel>()"` binding the relationship partial already emits) and typed `Option[]`. The form remains dumb regarding data fetching — it only consumes the input signal.

For the scalar-array-with-relational-widget case, the form's `init` projection in the constructor `effect` SHALL null-filter the array element-wise — `(init.<propCamel> ?? []).flatMap((v) => (v != null ? [v] : []))` — so the `Maybe<string>[]` read shape is coerced to the control's `string[]` type without violating Angular strict-mode null checks, mirroring the many-to-many `flatMap` null-guard.

#### Scenario: form gains one input per relational property

- **WHEN** an aggregate has two relational FKs (e.g. `boundedContextId` with `select` and `roleId` with `select`)
- **THEN** the emitted `*-form.component.ts` declares `readonly boundedContextOptions = input<IamBoundedContext[]>([])` AND `readonly roleOptions = input<IamRole[]>([])`

#### Scenario: scalar-array field with a relational widget gains an Option options input

- **WHEN** an aggregate has a scalar `array` property `scopeOptions` carrying `widget.type: 'multiple-search-select'` and NO `relationship`
- **THEN** the emitted `*-form.component.ts` declares `readonly scopeOptions = input<Option[]>([])`, imports `Option` from `@aurora`, and the relationship partial's `[options]="scopeOptions()"` binding resolves

#### Scenario: scalar-array init projection is null-filtered

- **WHEN** the form projects an edit-mode `initial` value into the model for a scalar-array-with-relational-widget field
- **THEN** the emitted projection is `(init.scopeOptions ?? []).flatMap((v) => (v != null ? [v] : []))`, producing a clean `string[]` from the `Maybe<string>[]` read shape

#### Scenario: form without relational widgets has no options inputs

- **WHEN** an aggregate has no relational `widget.type` (e.g. a pivot or a flat aggregate)
- **THEN** the emitted form declares ONLY `initial`, `mode`, `save`, `cancel`, `submit` — no `*Options` inputs
