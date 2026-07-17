# frontend-module-generator (delta)

## RENAMED Requirements

- FROM: `### Requirement: Codegen warns and skips when grid-multi is declared on a dialog-mode aggregate`
- TO: `### Requirement: Codegen fails fast when grid-multi is declared on a dialog-mode aggregate`

## MODIFIED Requirements

### Requirement: Codegen fails fast when grid-multi is declared on a dialog-mode aggregate

When an aggregate declares `front.detailMode: 'dialog'` AND has a property with `widget.type: 'grid-select-multiple-elements'`, the codegen SHALL abort generation with an error, instead of printing a warning and silently skipping the widget. The grid-multi widget is a `view`-mode-only manager (`<section hlmCard>` in the detail shell); dialog-mode emits no detail shell, so there is no place to render it. Silently dropping a widget the schema declares would substitute the developer's declared intent — this change fails fast instead (schema-first: the YAML is honored or the generation errors, never quietly rewritten).

The error message MUST be actionable, naming the offending `<bc>/<module>.<property>`, stating that `grid-select-multiple-elements` requires `front.detailMode: 'view'`, and listing the two remedies: use one of the many-to-many form widgets (`multiple-select`, `multiple-search-select`, `async-multiple-search-select`) for the relation, or change the aggregate's `front.detailMode` to `view`. The error mirrors the existing `[SPEC-15 ERROR]` fail-fast precedent in `front.handler.ts`. The `form-body.eta` `isRenderableField` filter continues to exclude `GRID_SELECT_MULTIPLE_ELEMENTS` unconditionally (the widget never renders through the form dispatch in any mode); this requirement only replaces the dialog-mode warn-and-skip with a hard error before any file is written.

#### Scenario: Dialog-mode aggregate with grid-multi widget aborts generation

- **WHEN** the codegen processes an aggregate with `front.detailMode: 'dialog'` and a property with `widget.type: 'grid-select-multiple-elements'`
- **THEN** the codegen throws an error naming `<bc>/<module>.<property>` and listing the two remedies (use a many-to-many form widget, or set `front.detailMode: view`)
- **AND** no files at all are written for that aggregate (not module files, not translation files, not pivot files) — the validation runs before every emission step in `generateFrontModule`

#### Scenario: View-mode aggregate with grid-multi widget renders the manager section

- **WHEN** the codegen processes an aggregate with `front.detailMode: 'view'` (or unset, defaulting to `'view'`) and a grid-multi widget
- **THEN** no error is thrown and no warning is printed
- **AND** the widget renders as a `<section hlmCard>` manager in the detail shell (unchanged), and the `form-body.eta` filter skips the widget in the form

### Requirement: `grid-select-multiple-elements.eta` partial

The codegen SHALL keep the dispatch partial `partials/relationships/grid-select-multiple-elements.eta` as a stub HTML comment, because the grid-multi widget never renders through the form-body dispatch path: in `view` mode it renders as a `<section hlmCard>` manager in the detail shell, and in `dialog` mode its declaration aborts generation (per the fail-fast requirement), so the partial is never reached in any mode. The stub is kept on disk as a defensive no-op for any direct caller.

In `view`-mode aggregates the manager section MUST render with full functionality, gated by `@if (mode() === 'edit')`. In `dialog`-mode aggregates the grid-multi widget is NOT permitted — the codegen fails fast (per the fail-fast requirement) rather than rendering or skipping it.

#### Scenario: Partial is a stub HTML comment

- **WHEN** the partial `partials/relationships/grid-select-multiple-elements.eta` is invoked directly (defensive path; the form-body dispatch never reaches it)
- **THEN** the rendered output is a single HTML comment line documenting that the widget is rendered by the detail shell (view mode), not by this partial
- **AND** does NOT contain `<au-grid-select-multiple-elements>` or any binding

#### Scenario: `grid-select-multiple-elements` widget renders in detail shell in view mode

- **WHEN** an aggregate declares `widget.type: 'grid-select-multiple-elements'` on a property with `front.detailMode: 'view'`
- **THEN** the codegen emits a working manager-pattern UI as a `<section hlmCard>` in the detail shell
- **AND** the form-body filter skips the widget in the form (view mode)

## ADDED Requirements

### Requirement: Many-to-many form widgets render in both detail modes

The generator SHALL render each of the three many-to-many form widgets — `multiple-select`, `multiple-search-select`, and `async-multiple-search-select` — as a form field in BOTH `view` and `dialog` detail modes, honoring the `widget.type` declared in the YAML (schema-first). The detail mode selects the shell (view detail shell vs. dialog list shell), not the widget; the widget is chosen exclusively by the schema.

Each of the three widgets reuses the existing many-to-many write contract regardless of detail mode: the FormControl is `<singularName>Ids: string[]` (via `getPropertyName`), the model projection null-guards the `init.<rel>` objects to ids (`flatMap((item) => item?.id ? [item.id] : [])`), non-nullable relations carry the Signal Forms `required` + `minLength(path, 1)` rules, and the form declares one `<rel>Options` input per relation. In dialog mode the list shell forwards the relation options to the embedded form (and, for the async variant, `[<rel>Loading]` / `(<rel>Search)` / `(<rel>LoadMore)` sourced from `useAsyncSearchList`). No gate keyed on the detail mode excludes these widgets — only the `grid-select-multiple-elements` and `grid-elements-manager` widgets are excluded from the form dispatch.

#### Scenario: multiple-select many-to-many renders in a dialog-mode form

- **WHEN** the codegen emits the form and list for an aggregate with `front.detailMode: 'dialog'` and a `many-to-many` property with `widget.type: 'multiple-select'`
- **THEN** the form renders the multiple-select bound to the `<singularName>Ids` FormControl, declares the `<rel>Options` input, and applies `required` + `minLength(path, 1)` when the relation is non-nullable
- **AND** the dialog list shell forwards `[<rel>Options]` to the embedded form

#### Scenario: async-multiple-search-select many-to-many renders in a dialog-mode form

- **WHEN** the codegen emits the form and list for an aggregate with `front.detailMode: 'dialog'` and a `many-to-many` property with `widget.type: 'async-multiple-search-select'`
- **THEN** the form renders `au-async-multiple-search-select` bound to the `<singularName>Ids` FormControl, and the dialog list shell instantiates `useAsyncSearchList` and forwards `[<rel>Options]` / `[<rel>Loading]` / `(<rel>Search)` / `(<rel>LoadMore)` to the form

### Requirement: Many-to-many relationship list column

The standalone columns factory in `__module_name__.columns.ts` SHALL emit one column per `many-to-many` relationship property of the aggregate, so the relation is visible, searchable, filterable, and exportable in the list — regardless of `front.detailMode` and regardless of the property's `widget.type`. This relaxes the current behavior where many-to-many relationships are excluded from the columns factory.

The emitted column MUST use an `accessorFn` that joins the target display-field of each related row with `', '`, null-guarding the array and each element (`(row.<rel> ?? []).map((x) => x?.<displayField>).filter(Boolean).join(', ')`); MUST set `id` to `'<rel>.<displayField>'` and `relation: { association: '<rel>' }` (where `<rel>` is the camelCase relationship/property name and `<displayField>` is the first identifier of the target aggregate's `front.displayField`, resolved via cross-schema lookup); MUST set `searchable`, `filterable`, and `exportable` to `true`; MUST NOT set `sortable` (the backend rejects ordering by a to-many relation); and MUST declare an explicit `header` (the same translated label as `label`), because the sort-header synthesis only generates a header for `sortable` columns and a non-sortable column would otherwise render without a title.

#### Scenario: many-to-many relationship emits a joined, non-sortable list column

- **WHEN** the codegen emits `columns.ts` for an aggregate with a `many-to-many` property `processes` (singularName `process`, target display-field `name`)
- **THEN** the standalone columns factory contains a column with `id: 'processes.name'`, `relation: { association: 'processes' }`, an `accessorFn` that joins `row.processes` display-fields with `', '`, an explicit `header`, `searchable`/`filterable`/`exportable: true`, and NO `sortable` key

### Requirement: Pivot frontend files are not emitted in dialog mode

The codegen SHALL NOT emit any frontend files for a many-to-many pivot module when the owning aggregate declares `front.detailMode: 'dialog'`. The pivot's frontend data-access files (list-config / detail-config / graphql / resolvers) exist only to feed the `grid-select-multiple-elements` manager widget, which renders exclusively in `view` mode (and whose declaration on a dialog-mode aggregate is now a generation error); in `dialog` mode a many-to-many relation is edited through one of the select-family form widgets bound to the TARGET aggregate's data-access, so the pivot frontend files are dead code. In `view` mode the pivot frontend emission is unchanged.

#### Scenario: dialog-mode aggregate emits no pivot frontend files

- **WHEN** `generateModulePivotFiles` runs for an aggregate with `front.detailMode: 'dialog'` and a many-to-many pivot relation
- **THEN** no frontend files are written for the pivot module

#### Scenario: view-mode aggregate still emits pivot frontend data-access

- **WHEN** `generateModulePivotFiles` runs for an aggregate with `front.detailMode: 'view'` and a many-to-many pivot relation
- **THEN** the pivot's frontend data-access files are emitted as before (list-config / detail-config / graphql / resolvers), excluding the pivot UI components
