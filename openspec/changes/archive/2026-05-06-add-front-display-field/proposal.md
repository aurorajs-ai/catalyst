## Why

The codegen hardcodes `name` as the human-readable display field for every aggregate: list-component delete-confirmation toasts read `<row>?.name`, FK column auto-include accessors read `target.name`. Aggregates without a `name` field — `iam/account` uses `email` for display — emit code that fails TS2339 against their type. There is currently no schema attribute to override the assumption.

This change introduces `front.displayField` (single field name, default `'name'`) and `front.templateDisplayField` (interpolation template like `'{code} - {name}'`, default falls back to displayField), and updates the list-component delete toast and columns-template FK accessor to honor them. It is sub-change **A** of the three-way split of the umbrella `pivot-and-displayfield-emission-strategy`. Sub-change **B** (skip pivot frontend emission) and **C** (manager-pattern manager rewrite) are independent and tracked separately. After this change ships, `iam/account` compiles cleanly; pivots still fail until **B** ships.

## What Changes

- **NEW schema attribute `front.displayField`** (string, default `'name'`). Names the property of an aggregate that holds its human-readable label.
- **NEW schema attribute `front.templateDisplayField`** (string, default falls back to `displayField`). Interpolation template using `{fieldName}` placeholders for composite labels.
- **BREAKING (cross-repo)**: `aurora-json-schema/aurora-1.4.json` is updated to register both new attributes under `frontDefinition`. Schemas using the new attributes do not validate against pre-update versions.
- **BREAKING (codegen output)**: list-component delete-confirmation toast emits `<modCamel>ToDelete()?.[displayField]` using the resolved displayField for the aggregate (default `name`).
- **BREAKING (codegen output)**: FK column auto-include accessor emits `accessorKey: '<rel>.<targetDisplayField>'` and the cell renders the target's display label honoring `templateDisplayField` if declared.
- Aggregates that have a `name` property and declare no `front.displayField` produce byte-equivalent output to pre-change.
- `iam/account` (and any aggregate without `name`) requires its YAML to declare `front.displayField` explicitly. The codegen does NOT validate this — TypeScript catches missing-property references at `tsc -p tsconfig.app.json` time.

## Capabilities

### New Capabilities

<!-- None — extends existing capability. -->

### Modified Capabilities

- `frontend-module-generator`: adds two new YAML schema attributes under `front` and updates list/columns templates to honor them.

## Impact

- **Files modified in `aurora-catalyst-cli`**:
  - `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta` — delete toast uses `displayField`.
  - `src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta` — FK accessor uses target's `displayField`; FK cell honors `templateDisplayField`.
  - `src/generator/domain/property-filters.ts` (or new helper file) — `getDisplayFieldRef(schema)` and `getTemplateDisplayFieldExpr(schema, rowExpr)` helpers, wired to `it.filters.*` (or `it.mappers.*`) template binding.
  - `test/generator/domain/` — unit tests for the two new helpers.
- **Files modified in `aurora-json-schema`** (cross-repo): `aurora-1.4.json` adds `displayField` and `templateDisplayField` properties under `frontDefinition`.
- **Files modified in `aurora-catalyst/blueprint/iam/`** (downstream): `account.aurora.yaml` declares `front.displayField: email` (or `username`).
- **Out of scope (sub-changes B and C):**
  - Pivot emission policy (skipping list/detail/form/columns for m2m-derived pivots) → sub-change B.
  - `grid-select-multiple-elements` manager-pattern rewrite → sub-change C.
  - Pivot detection helpers (`isPivotAggregate`) → sub-change B.
- **Known remaining errors after this change**: pivots `iam/permission-role`, `iam/role-account`, `iam/tenant-account` still fail TS2339 on `<row>.id` and `<row>?.name`. These remain until sub-change B skips their emission entirely.
