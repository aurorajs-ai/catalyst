## Why

Three intertwined codegen concerns currently force module generation to produce non-compiling output for several real schemas in `aurora-catalyst`. (1) Aggregates without a `name` field — `iam/account` uses `email` for display — emit list-component delete confirmation toasts that reference `<row>?.name`, triggering TS2339; FK column auto-include hardcodes `target.name` for header rendering, breaking the same way. (2) Pivot aggregates auto-derived from many-to-many relationships (e.g. `iam/permission-role`, `iam/role-account`) have composite primary keys (`permissionId + roleId`) and no own `name` — the list-component template assumes `<row>.id` for routing and `<row>?.name` for the delete dialog, both of which fail TS2339 because `IamPermissionRole` / `IamRoleAccount` types have neither field. (3) The `grid-select-multiple-elements` widget is currently disabled at codegen pending a manager-pattern rewrite — the runtime component is the SPEC-10 manager (`linkedData` / `candidatesData` / `linkRequested` / `unlinkRequested` orchestrated by `useRelationshipPivot`), not the simple `[value]/[options]/[columns]` selector the partial used to emit. The architectural rule that resolves all three: in Aurora, **pivots are never first-class** — they exist solely as the storage backing of an m2m relationship that is represented in the UI by a widget on one or both ends of the relation.

## What Changes

- **NEW schema attribute `front.displayField`** (string, default `'name'`). Identifies which property of the aggregate is used for human-readable display in the generated UI. Used in: (a) list delete confirmation toast `<row>?.[displayField]`; (b) FK column auto-include data accessor `target.<displayField>`; (c) FK column header label.
- **NEW schema attribute `front.templateDisplayField`** (string, default falls back to `displayField`). Interpolation template for composite displays — e.g. `'{code} - {name}'`. Used wherever a label needs combined fields. Codegen substitutes `{fieldName}` with the actual property reference at emit time.
- **BREAKING (cross-repo)**: `aurora-json-schema/aurora-1.4.json` is updated to register both new attributes under the `front` object. Schemas using these attributes will not validate against pre-update schema versions.
- **BREAKING (codegen output)**: m2m-derived pivot aggregates SHALL NOT receive list/detail/form/columns components nor route entries. Detection rule is structural (a pivot is, by definition in Aurora, an aggregate auto-synthesized from a many-to-many relationship between two parents). Pivots continue to receive GraphQL types, resolvers, and data-access configs — those are consumed by the manager widget.
- **SPEC-19 manager-pattern emission for `grid-select-multiple-elements` (Modelo X.1)**: form templates emit the widget INSIDE the form-body (where the YAML declares it), with the form receiving `linkedData / candidatesData / linkedColumns / candidatesColumns / linkedIds / loading` as inputs and emitting `linkRequested / unlinkRequested / linkedStateChange / candidatesStateChange` as outputs. The detail shell instantiates `useRelationshipPivot<TLinked, TCandidate, TPivot>({ parentId, parentField, childField, ... })` and binds form events to the orchestrator's methods. The form remains a dumb leaf — it does NOT instantiate the orchestrator, NOT add the widget's field to its FormGroup, and NOT include the field in its submit payload.
- **BREAKING (form contract)**: when a property declares `widget.type: 'grid-select-multiple-elements'`, the codegen does NOT add a FormControl for that property in the form's `signalForm.controls`. Membership is mutated via instant API calls (`usePivotMembership.link / unlink`), independent of the form's create/update lifecycle. Sibling m2m widgets (`multiple-select`, `multiple-search-select`, `async-multiple-search-select`) keep their existing behavior — value lives in `signalForm.controls['<field>']: string[]` and submits with the form.
- **Mode='new' restriction**: the manager widget renders only in `mode === 'edit'`. In `mode === 'new'` the widget is hidden via `@if (mode() === 'edit')` because membership operations require a `parentId` that does not yet exist. The user creates the parent, navigates to edit, then manages membership.
- **Orphan pivot files cleanup**: when an existing project regenerates after this change, the previously-emitted pivot directories (e.g. `iam/permission-role/`, `iam/role-account/`) are no longer produced. The codegen prints a `[ORPHAN PIVOT FILES]` warning listing the orphan files; the developer does the manual `rm` cleanup. The codegen does NOT delete files automatically (sacred rule: codegen never deletes user files).

## Capabilities

### New Capabilities

<!-- None — this change extends the existing frontend-module-generator capability. -->

### Modified Capabilities

- `frontend-module-generator`: Adds `front.displayField` and `front.templateDisplayField` schema attributes; introduces pivot emission policy (skip list/detail/form/columns/routes for m2m-derived pivots); replaces the deferred `grid-select-multiple-elements` widget stub with the manager-pattern emission (Modelo X.1).
- `field-schema-generator` (potentially affected): the YAML schema file `aurora-json-schema/aurora-1.4.json` is updated cross-repo. If `field-schema-generator` capability tracks the YAML attribute surface, it gains two new properties on the `front` object.

## Impact

- **Files modified in `aurora-catalyst-cli`**:
  - `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta` (delete confirmation reads `[displayField]`).
  - `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta` (manager widget I/O contract; FormGroup excludes grid-multi properties; form template emits `<au-grid-select-multiple-elements>` with proper bindings).
  - `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta` (same as form).
  - `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta` (instantiates `useRelationshipPivot` per grid-multi widget on the aggregate; passes signals to form).
  - `src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta` (FK column accessor uses target's `displayField` instead of hardcoded `'name'`; FK header label honors `templateDisplayField`).
  - `src/templates/codegen/partials/relationships/grid-select-multiple-elements.eta` (replaces stub with the actual manager widget element + bindings).
  - `src/templates/codegen/partials/form/form-body.eta` (un-filter `GRID_SELECT_MULTIPLE_ELEMENTS` from `isRenderableField` — the widget renders again, just with a different wiring).
  - `src/generator/handlers/front.handler.ts` (emit `[ORPHAN PIVOT FILES]` warning; gate pivot emission to skip list/detail/form/columns; warn when grid-multi widget is on a dialog-mode module).
  - `src/generator/domain/property-filters.ts` (new helper to detect pivot aggregates structurally).
- **Files modified in `aurora-json-schema`** (cross-repo): `aurora-1.4.json` adds `front.displayField` and `front.templateDisplayField` properties.
- **Files modified in `aurora-catalyst/blueprint/iam/`** (downstream): `account.aurora.yaml` declares `front.displayField: email` (or `username` — owner's choice); other aggregates without `name` follow the same pattern.
- **Files modified in `aurora-catalyst/frontend`** (downstream, by user during regen): orphan pivot directories `iam/permission-role/` and `iam/role-account/` are deleted manually.
- **Out of scope (deferred)**:
  - Pivots with association attributes (`assignedAt`, `assignedBy`, etc.). Aurora's current convention is that any pivot needing extra fields is hand-authored in a separate flow. If this becomes a recurring need, a future change can add an opt-in `front.kind: 'aggregate'` flag to override the auto-skip.
  - Composite primary keys for non-pivot aggregates (i.e. an aggregate that genuinely has a 2-field PK without being an m2m pivot). Not a known case in the current codebase.
  - Routes with composite IDs. Pivots have no routes; this is N/A.
  - Refactoring the runtime selector `aurora-grid-select-element` to `au-grid-select-element` for prefix consistency. Runtime work, separate change.
