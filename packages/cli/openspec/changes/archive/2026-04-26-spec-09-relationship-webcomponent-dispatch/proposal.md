## Why

The frontend module generator's relationship dispatch in `form-body.eta` is broken
in three layered ways, and the smoke test of SPEC-08 surfaced it concretely: a
regenerated `iam/permission` form encapsulates the dialog correctly but the FK
dropdown for `boundedContextId` (declared `webComponent.type: select`) never
renders. The three layers are preexistent — none introduced by SPEC-08 — but they
combine into a hard blocker for any aggregate with relational fields.

1. A premature `if (field.type === ID) continue;` filter at `form-body.eta:77`
   discards every `id` property before the `webComponent.type` dispatch, even
   when the property carries a `relationship` + `webComponent.type: select` (i.e.
   FK with dropdown — the canonical case).
2. The dispatch's `include(...)` paths point to files that don't exist:
   `partials/relationships/select-field` and `partials/relationships/multiple-select-field`.
   The shipped partials are `select-web-component.eta` and `multiple-select-web-component.eta`,
   both still authored in Angular Material (`<mat-form-field>`, `<mat-select>`, `<mat-option>`)
   — never migrated to Spartan/Tailwind.
3. The 4 Spartan relationship components delivered by SPEC-06
   (`async-select-search`, `grid-select-element`, `grid-select-multiple-elements`,
   `grid-elements-manager`) are not dispatched at all. Three of them (excluding
   `grid-elements-manager`) are read-only selectors over already-persisted FKs and
   can land now without backend changes.

Resolving these unblocks every CRUD module with relations — today the entire
relationship surface of the generator is dead code.

## What Changes

- **BREAKING (template-internal, not runtime):** Rename relationship partials to drop
  the `-field` and `-web-component` suffixes. Final names under
  `src/templates/codegen/partials/relationships/`: `select.eta`,
  `multiple-select.eta`, `async-search-select.eta`, `grid-select-element.eta`,
  `grid-select-multiple-elements.eta`. Update all `include(...)` paths in
  `form-body.eta` accordingly. Material legacy partials
  (`select-web-component.eta`, `multiple-select-web-component.eta`) are deleted.
- Fix the `id` filter in `form-body.eta`: properties with `type: 'id'` AND a
  `webComponent` block are passed to the dispatch instead of being dropped.
- Migrate `select.eta` and `multiple-select.eta` to Spartan-ng — `<hlm-select>` +
  `<brn-select>` + `<hlm-select-content>` + `<hlm-select-item>` with
  `formControlName` binding. `multiple-select.eta` adds the `multiple` attribute
  and binds a `string[]` FormControl.
- Author 3 new partials for SPEC-06 components: `async-search-select.eta` emits
  `<aurora-async-select-search>`, `grid-select-element.eta` emits
  `<aurora-grid-select-element>`, `grid-select-multiple-elements.eta` emits
  `<aurora-grid-select-multiple-elements>`.
- Extend `form-body.eta` dispatch to cover all 5 relational `webComponent.types`.
- Form component template emits one `input<T[]>()` per relational property,
  using naming convention `<relSingularName>Options`. Shells pass options that
  the resolver pre-loaded (option A from explore mode: separation of presentation
  from data).
- Form component template's conditional imports gain a branch per relational type
  so dependencies are only imported when actually used (Spartan select primitives,
  the @aurora components, etc.).
- Resolver template extends to pre-load options for every relational property
  declared in the YAML (parallel queries, e.g. via `forkJoin`).
- The decision of which `webComponent.type` to use is 100% manual and explicit
  in the YAML. No automatic heuristics.

## Capabilities

### New Capabilities
<!-- None — frontend-module-generator already covers the dispatch surface. -->

### Modified Capabilities
- `frontend-module-generator`: extends the form component contract with
  per-relation `<rel>Options` inputs, formalizes the relational dispatch in
  `form-body.eta` (covering 5 `webComponent.types`), introduces 5 Spartan
  relationship partials, and extends the resolver template to preload options.

## Impact

- **Templates affected:** `src/templates/codegen/partials/form/form-body.eta`
  (filter + dispatch + include paths), `src/templates/codegen/partials/relationships/*.eta`
  (renames, migrations, new files), `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`
  (new inputs + extended conditional imports), and the resolver template
  (`__module_name__.resolvers.ts.eta` — preload options).
- **Generator code:** None expected — the change is template-driven. The schema
  loader and emit planner remain untouched.
- **Aurora runtime (NOT generated):** No new files in `aurora-catalyst/frontend/`.
  The 4 SPEC-06 components are consumed as-is.
- **Downstream:** Every existing module with `webComponent.type` declared is
  affected on next regeneration. Modules without any relational `webComponent` —
  most pivots, simple aggregates without FKs — produce identical output.
- **Out of scope:** `grid-elements-manager` (one-to-many CRUD nested) is deferred
  to SPEC-10 because it requires nested-write support in `aurora-core-back` (today
  `Sequelize Model.update(payload)` discards array fields). The
  `catalyst-form-composer-auditor` skill sync is deferred to SPEC-11 to keep
  CLI and skill changes in independent reviews.
