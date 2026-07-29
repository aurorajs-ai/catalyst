## ADDED Requirements

### Requirement: Detail-component emits `NgIcon` import only when an icon is declared

The `<mod>-detail.component.ts` template SHALL gate the emission of the `NgIcon` import (in the runtime imports block AND in the `@Component.imports` array) on `front.outlineIcon` being a non-empty string. Modules without `front.outlineIcon` SHALL NOT import `NgIcon`.

The `provideIcons({...})` provider entry was already gated on `front.outlineIcon`; this requirement aligns the imports with the provider so that no NG8113 ("imported but not used") warning is emitted for icon-less modules.

#### Scenario: Module without outlineIcon does not import NgIcon

- **WHEN** the codegen processes an aggregate whose schema declares no `front.outlineIcon` (or declares it as an empty string)
- **THEN** the emitted `<mod>-detail.component.ts` does NOT contain `NgIcon` in either the import statement from `@ng-icons/core` or in the `@Component.imports` array
- **AND** Angular's compiler emits no NG8113 warning for that file

#### Scenario: Module with outlineIcon imports NgIcon

- **WHEN** the codegen processes an aggregate whose schema declares `front.outlineIcon: 'lucideTag'`
- **THEN** the emitted `<mod>-detail.component.ts` imports `NgIcon` from `@ng-icons/core`
- **AND** lists `NgIcon` in the `@Component.imports` array
- **AND** registers the icon via `provideIcons({ lucideTag })`

### Requirement: List-component imports relational target aggregate types whenever `hasRelational`

The `<mod>-list.component.ts` template SHALL emit `type Iam<TargetPascal>` (or equivalent) imports for every relational widget's target aggregate whenever the aggregate has at least one relational widget (`hasRelational === true`), regardless of `front.detailMode`. The template emits a `dataResolved` typed object that references these target types in `<rel>Options: Iam<TargetPascal>[]`; the corresponding type imports MUST be present.

The previous emission gated the imports on `dialogNeedsRelational = isDialog && hasRelational`, which caused view-mode modules with relational widgets (e.g., `account` with `tenantOptions`) to emit a `dataResolved` declaration that referenced unimported types, triggering TS2304 / TS2552 errors at compile time.

#### Scenario: View-mode module with relational widgets imports target types

- **WHEN** the codegen processes an aggregate with `front.detailMode: 'view'` (or unset, which defaults to `'view'`) AND at least one relational widget whose target is a different aggregate
- **THEN** the emitted `<mod>-list.component.ts` imports the target aggregate type from `@src/src/app/aurora.types`
- **AND** the file compiles cleanly under `tsc --noEmit`

#### Scenario: Dialog-mode module with relational widgets still imports target types

- **WHEN** the codegen processes an aggregate with `front.detailMode: 'dialog'` AND at least one relational widget
- **THEN** the emitted `<mod>-list.component.ts` imports the target aggregate type (same as before this change)

#### Scenario: Module without relational widgets does not import any target types

- **WHEN** the codegen processes an aggregate with no relational widgets
- **THEN** the emitted `<mod>-list.component.ts` only imports the own aggregate type, no other `Iam*` types

## MODIFIED Requirements

### Requirement: `grid-select-element.eta` partial

The generator SHALL provide `src/templates/codegen/partials/relationships/grid-select-element.eta`
that emits the `<aurora-grid-select-element>` component (many-to-one with a
table-style selector). Bindings: `[value]/(valueChange)` for the selected FK
id (the component does NOT accept `formControlName`); `[columns]` sourced from
the per-relation columns input signal `<relSingularName>Columns`; `[options]`
sourced from the per-relation options input signal `<relSingularName>Options`.
On `(valueChange)`, the partial updates the FormControl and calls `markAsDirty()`.

Form-control access in the partial uses bracket notation
`signalForm.controls['<propCamel>']`, NOT dotted `signalForm.controls.<propCamel>`.
The dotted notation triggers TS4111 ("Property comes from index signature, must
use bracket access") under `strict: true` because the emitted `signalForm` is an
untyped `FormGroup` whose `controls` is `{ [key: string]: AbstractControl }`.
Bracket access is identical at runtime and satisfies the strict-mode rule.

The element name keeps the legacy `aurora-` prefix (matching the runtime selector
in `@aurora/components/grid-select-element/grid-select-element.component.ts`).
Aligning it with the `au-` family used by newer Spartan-migrated components is
a runtime refactor out of scope here.

#### Scenario: grid-select-element partial emits aurora-grid-select-element

- **WHEN** a partial is included for a many-to-one with `widget.type: 'grid-select-element'`
- **THEN** the rendered output contains `<aurora-grid-select-element>` with the proper bindings

#### Scenario: grid-select-element partial uses bracket access for form controls

- **WHEN** a form template includes the `grid-select-element.eta` partial for a many-to-one widget
- **THEN** the rendered HTML contains `signalForm.controls['<propCamel>']` (with quoted bracket notation)
- **AND** does NOT contain `signalForm.controls.<propCamel>` (dotted notation)
- **AND** the file compiles cleanly under `tsc --noEmit` without TS4111

### Requirement: `grid-select-multiple-elements.eta` partial

The codegen SHALL NOT emit a usable `grid-select-multiple-elements` widget until the SPEC-19 manager-pattern rewrite lands. Specifically, the codegen MUST: (a) filter `widget.type === 'grid-select-multiple-elements'` out of `form-body.eta::isRenderableField` (same pattern as `grid-elements-manager`); (b) reduce `partials/relationships/grid-select-multiple-elements.eta` to a stub HTML comment naming the deferral; and (c) hard-code `hasGridSelectMultipleField = false` in `__module_name__-form.component.ts.eta` and `__module_name__-form-embed.component.ts.eta` so the `GridSelectMultipleElementsComponent` import does not land in the emitted module.

Rationale: the runtime `<au-grid-select-multiple-elements>` component (`@aurora/components/grid-select-multiple-elements/grid-select-multiple-elements.component.ts`) implements the SPEC-10 manager pattern — it requires `linkedData`, `linkedColumns`, `candidatesData`, `candidatesColumns`, `linkedIds`, `loading`, `(linkedStateChange)`, `(candidatesStateChange)`, `(linkRequested)`, `(unlinkRequested)`, and is orchestrated by `useRelationshipPivot<TLinked, TCandidate, TPivot>` running in a SHELL (detail or list-with-dialog), not in the form leaf. The codegen does not yet emit that orchestration; the proper rewrite is owned by SPEC-19.

The schema YAML MAY continue to declare `widget.type: 'grid-select-multiple-elements'` — the field will simply have no UI in the generated form. Other emissions (resolver, columns, GraphQL queries) are not affected by this requirement and remain on their existing paths.

#### Scenario: form-body skips grid-select-multiple-elements widgets

- **WHEN** the codegen processes an aggregate with at least one property whose `widget.type` is `'grid-select-multiple-elements'`
- **THEN** the emitted form template (`<mod>-form.component.ts` and `<mod>-form-embed.component.ts`) does NOT contain a `<au-grid-select-multiple-elements>` element nor an `<aurora-grid-select-multiple-elements>` element for that property
- **AND** does NOT import `GridSelectMultipleElementsComponent` from `@aurora` even though the widget type appears in the schema
- **AND** the file compiles cleanly under `tsc --noEmit` and `ng build` without NG8001 / NG8002 / NG8113

#### Scenario: stub partial is harmless if invoked directly

- **WHEN** any caller includes `partials/relationships/grid-select-multiple-elements.eta`
- **THEN** the rendered HTML contains only an explanatory `<!-- DEFERRED ... -->` comment
- **AND** does NOT contain any Angular bindings, element bindings, or runtime references
