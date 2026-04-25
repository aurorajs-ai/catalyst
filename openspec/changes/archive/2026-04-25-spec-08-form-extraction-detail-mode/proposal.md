## Why

Three chained gaps in the frontend module templates block SPEC-09 and force developers
to edit generated code every time they want a dialog-based CRUD or a fully custom form:

1. The `<form>` with `[formGroup]="signalForm"` is hard-wired inline inside
   `*-detail.component.ts`, so it cannot be embedded in dialogs or in the
   SPEC-06 `grid-elements-manager` without duplicating the whole form body.
2. `front.detailMode: 'dialog'` today only tweaks the list grid tier. The actual
   semantics ("the form lives inside the list as a modal") are NOT emitted — the CLI
   still generates detail as a routed page.
3. Custom form bodies are possible today only by editing the detail
   component post-generation — which is exactly what the preservation
   region `AURORA:FORM-FIELDS-START/END` is supposed to protect, but the
   region currently lives inside the detail file (a file whose purpose is
   shell-level concerns), not inside the form file where the dev actually
   works. Moving the region to its proper home simplifies the mental model.

Landing this unblocks SPEC-09 (relational `webComponent.types` dispatch) because
`grid-elements-manager` needs a standalone `*-form.component.ts` to embed per child row.

## What Changes

- Extract the form body from `*-detail.component.ts.eta` into a new template
  `*-form.component.ts.eta`. `*-form.component.ts` is **emitted always**.
- Define the form-component contract: `[initial]` + `[mode]` inputs, `(save)` + `(cancel)`
  outputs. Dumb form — owns its FormGroup, validators, layout; does NOT own mutations.
- **BREAKING** (template-level, not runtime): `AURORA:FORM-FIELDS-START/END`
  preservation region moves from `*-detail.component.ts` → `*-form.component.ts`.
  No auto-migration; devs copy their body manually when flipping modes.
- Update `*-detail.component.ts.eta`: becomes a thin shell that imports
  `<bc-module-form />` and delegates to `useAggregateShell`. Emitted only when
  `detailMode: 'view'` (default).
- Update `*-list.component.ts.eta`: when `detailMode: 'dialog'`, embed `<hlm-dialog>`
  + `<bc-module-form />` + open/close handlers + row-to-edit binding via
  `shell.fetchForEdit(id)`.
- Route emission is NOT modified in this change — routes are produced by a
  `ts-morph`-based codewriter, not by any `.eta` template. The route-shape
  change (view → `/new` + `/edit/:id`, dialog → only `/`) is a separate,
  follow-up change against the codewriter. SPEC-08 keeps `routes.ts.eta` as-is.
- NO `formMode` schema field. Custom form bodies are already fully supported
  by the existing `AURORA:FORM-FIELDS-START/END` preservation region: any edit
  inside the markers is preserved byte-for-byte across regens. A separate
  opt-in flag for "emit empty skeleton" would duplicate the mechanism without
  adding real capability.
- Add a new `useAggregateShell<T>` composable to `aurora-catalyst/frontend/src/@aurora/lib/`
  (hand-authored, NOT emitted by the generator). Consumed identically by the detail shell
  (view mode) and the list-with-dialog shell (dialog mode).
- Zero-regression guarantee: projects with `detailMode: 'view'` (or unset)
  produce the same runtime behavior as pre-SPEC-08 (the form lives
  in a separate file now, but routes, resolvers, list, and detail surface behave identically).

## Capabilities

### New Capabilities
- `frontend-module-generator`: Template contract for the Angular frontend module
  emission pipeline — which files are emitted (form / detail / list / routes / resolvers),
  what shape they take, and how `detailMode` drives the emission matrix.

### Modified Capabilities
<!-- None. The preservation-regions capability is unaffected — its requirements
     are about marker format, parsing, hashing, and merge semantics, none of which
     change. The FORM-FIELDS region simply moves to a new host file, which is a
     concern of frontend-module-generator, not preservation-regions. -->


## Impact

- **Templates affected**: `src/templates/codegen/frontend/module/__module_name__/features/*.component.ts.eta`
  (new `form`, modified `detail`, modified `list`), two new chrome partials
  under `src/templates/codegen/partials/form/`. `routes.ts.eta` untouched.
- **Schema affected**: `front.detailMode` gains real semantics (validation +
  default + strip). No other schema fields added.
- **Aurora runtime (NOT generated)**: a new file
  `aurora-catalyst/frontend/src/@aurora/lib/use-aggregate-shell.ts` with unit tests.
  This is hand-authored and evolves independently of the CLI.
- **CLI / code**: eta helpers that branch on `detailMode` to skip detail emission
  and to drive list dialog wiring; schema validator updates.
- **Downstream**: SPEC-09 can now assume `*-form.component.ts` exists as a
  standalone, embeddable component with a dumb-form contract.
- **No runtime breakage** for existing consumers (iam/permission, iam/tag, etc.).
  Post-landing smoke test: regenerate those two modules (both set `detailMode: dialog`)
  and verify dialog open/close, create, edit, and delete flows still work.
