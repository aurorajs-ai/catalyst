## Why

Module generation in `aurora-catalyst` currently emits TypeScript code that does not compile and Angular templates that fail at compile time. Four distinct, surgical-fix template bugs surfaced when the user generated `account`, `permission-role`, `role-account`, and `role` modules: (a) `detail.component.ts.eta` always imports `NgIcon` even when the module declares no icon (NG8113 warning); (b) the `grid-select-multiple-elements.eta` partial emits the legacy element name `<aurora-grid-select-multiple-elements>` while the runtime registers selector `au-grid-select-multiple-elements` (NG8001 + NG8002 errors — the component never binds, breaking grid-multi UX); (c) the list-component template imports target aggregate types (`IamTenant`, `IamPermission`, …) only when `dialogNeedsRelational`, leaving view-mode modules with relational widgets failing TS2304 / TS2552; (d) the `grid-select-multiple-elements.eta` partial accesses `signalForm.controls.<prop>` via dotted notation, which fails TS4111 because `controls` is typed as an index signature. Three of these four are TS / NG errors that block `tsc` and `ng build`. The fourth is a NG8113 warning. None of them were introduced by the recent list-template migration; bugs (a) (b) (d) live in templates the migration did not touch, and (c) is a latent bug in the prior list template that became visible only when richer schemas (view-mode modules with FK relations) started being generated.

## What Changes

- **BREAKING (codegen output)**: `detail.component.ts.eta` gates the `NgIcon` import (both in `importsArray` and `componentImports`) on `moduleIcon` being non-empty. Modules without `front.outlineIcon` no longer emit the `NgIcon` import.
- **BREAKING (codegen output)**: `widget.type: 'grid-select-multiple-elements'` is **deferred to SPEC-19**. Investigation revealed the runtime component is the SPEC-10 manager pattern (`linkedData` / `candidatesData` / `linkRequested` / `unlinkRequested`, orchestrated by `useRelationshipPivot<TLinked, TCandidate, TPivot>`), not the simple `[value]/[options]/[columns]` selector this change originally proposed to adopt. Until the proper rewrite lands, the codegen filters the widget out of `form-body.eta::isRenderableField`, reduces the partial to a stub HTML comment, and hard-codes `hasGridSelectMultipleField = false` in the form templates so the orphan `GridSelectMultipleElementsComponent` import is dropped. Schemas may continue to declare the widget — the field has no UI in the generated form until SPEC-19.
- **BREAKING (codegen output)**: `list.component.ts.eta` adds target aggregate type imports (`type Iam<TargetPascal>`) whenever `hasRelational` is true, regardless of `detailMode`. Previously the imports were gated on `dialogNeedsRelational = isDialog && hasRelational`, which caused view-mode modules with relational widgets to fail TS2304 / TS2552.
- **BREAKING (codegen output)**: `partials/relationships/grid-select-element.eta` accesses form controls via bracket notation `signalForm.controls['<prop>']` instead of dotted `signalForm.controls.<prop>`. This satisfies TS4111 under `strict: true` for ungeneric `FormGroup`. (The sister `grid-select-multiple-elements.eta` is now a stub per the deferral above — bracket access in the stub is irrelevant.)
- Documentation: CLAUDE.md SPEC-09 / SPEC-16 dispatch table is updated to reflect the deferral of `grid-select-multiple-elements` to SPEC-19; a paragraph documenting the deferral (analogous to the existing `grid-elements-manager` deferral) is appended.

## Capabilities

### New Capabilities

<!-- None — this change only fixes existing emission bugs. -->

### Modified Capabilities

- `frontend-module-generator`: Four template-emission requirements are tightened so the generated TypeScript / Angular code compiles cleanly. The dispatch contract for `grid-select-multiple-elements` is corrected to use the runtime selector. The detail component no longer over-imports `NgIcon`. The list component imports relational target aggregate types whenever it declares them in `dataResolved`.

## Impact

- **Templates**:
  - `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta` (gate `NgIcon` on `moduleIcon`).
  - `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta` (relax target-type import gate).
  - `src/templates/codegen/partials/relationships/grid-select-multiple-elements.eta` (selector + bracket access).
- **Generated code**: every module with a relational widget regenerated after this change will pick up corrected imports. Modules with `widget.type: 'grid-select-multiple-elements'` will get the corrected element name. Modules without `front.outlineIcon` will drop a stray import.
- **Documentation**: CLAUDE.md SPEC-09/16 table updated for the corrected selector.
- **Out of scope** (deferred to follow-up):
  - Pivot aggregate emission strategy (Class 5 — pivots without `id` / `name`). `permission-role`, `role-account` continue to fail TS2339 on `id` / `name` after this change. Documented as known follow-up.
  - Aggregates with no `name` field (e.g. `account` uses `email` for display). Same `front.displayField` follow-up.
  - Renaming the runtime selector `aurora-grid-select-element` to `au-grid-select-element` for consistency. Lives in `aurora-catalyst`, not the CLI; deserves its own change.
