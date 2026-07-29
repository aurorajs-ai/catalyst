## Why

The frontend codegen emits a `protected readonly <rel>AsOptions = computed<Option[]>(() => this.<rel>Options().map((o) => ({ value: o.id, label: o.name })))` for every search-select-family relationship in every form component. The label key is hardcoded to `o.name` — which means an aggregate whose `front.displayField` is `'code'` or a template like `'{code} - {name}'` cannot render correct labels without bespoke template logic. The pattern also bloats every form component with a property whose body is identical across aggregates, and forces `type Option` and `computed` into the imports of components that otherwise would not need them.

A single declarative pipe in `@aurora` consumed from the search-select-family bindings removes the duplication, centralizes the `displayField`-aware label resolution (covering both the identifier and template shapes documented in CLAUDE.md), and shrinks the codegen surface for these widgets to a single token in the binding.

## What Changes

- **NEW** `@aurora/pipes/to-options.pipe.ts` — a pure standalone pipe `ToOptionsPipe` with `transform(items, template = '{name}'): Option[]`. Skips elements without `id`, interpolates `{<identifier>}` placeholders against item properties, and emits any non-matching characters verbatim (mirrors `getDisplayFieldExpr` semantics).
- **MODIFIED** Search-select-family relationship partials (`search-select.eta`, `multiple-search-select.eta`, `async-search-select.eta`, `async-multiple-search-select.eta`): the `[options]` binding switches from `<rel>AsOptions()` to `<rel>Options() | toOptions:'<displayFieldExpr>'` where `displayFieldExpr` is resolved per relation against the target schema via `it.crossSchema.getTargetDisplayFieldExpr(modulePath)` (new helper) or its existing identifier counterpart wrapped as `'{<identifier>}'`.
- **MODIFIED** `__module_name__-form.component.ts.eta`:
  - Stop emitting `<rel>AsOptions = computed<Option[]>(...)` for search-select-family relationships.
  - Drop `'type Option'` from the `@aurora` import set when no remaining surface needs it.
  - Drop `computed` from the `@angular/core` import set when no other branch requires it (tab gating still needs it via `useFormTabs`).
  - Add `ToOptionsPipe` to the `@Component.imports[]` and to the `@aurora` import set when at least one search-select-family widget is present (`hasAnySearchSelectField`).
- **MODIFIED** `frontend-module-generator` spec requirement that documents the `<rel>AsOptions` adapter (line ~1273) — wording moves from "the form-component declares a computed `<rel>AsOptions` adapter" to "the relation partial pipes `<rel>Options()` through `ToOptionsPipe` using the target aggregate's `displayField`".
- **NEW** generator helper `it.crossSchema.getTargetDisplayFieldExpr(modulePath)` returning the FULL `displayField` value (identifier wrapped as `'{name}'` or the verbatim template `'{code} - {name}'`) for the resolved target schema. Sister of the existing `getTargetDisplayField` (which returns only the first identifier and is kept for FK accessor-key emission and delete-toast property access).
- Regenerated aggregates with search-select-family widgets WILL see `.origin` proposals removing the `xAsOptions` property and changing the `[options]` binding. The change is benign and `catalyst origin accept` is the expected resolution.

This change is NOT breaking for runtime contracts: the GraphQL boundary, FormControl shape, and `<au-*-search-select>` component signatures are untouched. Only the form-component internals and the binding expression change.

## Capabilities

### New Capabilities

(none — the pipe is a frontend lib utility, not a generator capability. The pipe's existence is documented inside the existing `frontend-module-generator` spec as part of the search-select scenarios.)

### Modified Capabilities

- `frontend-module-generator`: the requirements covering the search-select family (`select`, `multiple-select` excluded — they keep `itemLabelOf`; `search-select`, `multiple-search-select`, `async-search-select`, `async-multiple-search-select` change) move from "computed Option[] adapter" to "ToOptionsPipe in the binding". Imports rules for the form component change accordingly.

## Impact

- **Codegen templates affected**:
  - `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`
  - `src/templates/codegen/partials/relationships/search-select.eta`
  - `src/templates/codegen/partials/relationships/multiple-search-select.eta`
  - `src/templates/codegen/partials/relationships/async-search-select.eta`
  - `src/templates/codegen/partials/relationships/async-multiple-search-select.eta`
- **Generator code affected**:
  - `src/generator/domain/display-field.ts` — add `getDisplayFieldExprForSchema(schema)` returning the bracket-wrapped value (or pass-through for template shape).
  - Cross-schema lookup module (where `getTargetDisplayField` lives) — add `getTargetDisplayFieldExpr(modulePath)`.
- **Aurora frontend lib affected**:
  - `aurora-catalyst/frontend/src/@aurora/pipes/to-options.pipe.ts` — new file, hand-authored.
  - `aurora-catalyst/frontend/src/@aurora/pipes/index.ts` (or whatever barrel exposes pipes) — re-export.
  - `aurora-catalyst/frontend/src/@aurora/index.ts` — re-export at the public surface.
- **Tests affected**:
  - New unit tests for `ToOptionsPipe` covering: identifier shape, template shape, multi-placeholder template, null/undefined items, items without `id`, non-matching placeholders, empty array.
  - Update generator integration tests that assert on the form-component output for aggregates with search-select-family widgets (snapshot or AST checks).
- **Out of scope**:
  - The `(select, multiple-select)` widgets that use `itemLabelOf(this.<rel>Options)` — unchanged.
  - `grid-select-element` — uses `[value]/(valueChange)` but consumes `T[]` directly via `<aurora-grid-select-element>`, not `Option[]`. No pipe involvement.
  - The `valueChanges → markForCheck()` bridge for value-bound widgets — unrelated, stays as-is.
  - The pre-existing search-select Aurora components (`<au-search-select>`, etc.) — their `[options]: Option[]` contract is what motivates the pipe; no change.
