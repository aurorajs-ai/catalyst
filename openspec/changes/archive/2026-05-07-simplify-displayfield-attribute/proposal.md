## Why

The schema currently exposes two parallel attributes for the same concern — `front.displayField` (single property name) and `front.templateDisplayField` (interpolation template) — but only `displayField` is consumed by the codegen. `templateDisplayField` is registered, fully tested, and dead: no `.eta` template ever calls `getTemplateDisplayFieldExpr`. Two attributes for the same concept is redundant, leaks complexity into the YAML schema authors learn first, and forces every future contributor to relearn the distinction. Collapsing both into a single `displayField` that auto-detects template syntax (`{...}` placeholders) eliminates the redundancy with zero loss of expressiveness.

## What Changes

- **BREAKING (schema)**: Remove `front.templateDisplayField` from the YAML schema and from `ModuleDefinitionSchema['front']` in `src/generator/domain/model.ts`. Authors who declared a composite template MUST move the value into `front.displayField`.
- Extend `front.displayField` to accept either a bare property identifier (`'email'`) or an interpolation template (`'{code} - {name}'`). Detection is automatic: presence of `{<identifier>}` placeholders triggers template mode.
- Replace the public helper pair `getDisplayFieldRef(schema)` + `getTemplateDisplayFieldExpr(schema, rowExpr)` with a single helper API that returns:
  - The single property name when `displayField` is a bare identifier (default `'name'`), used for accessor-key emission in FK columns and delete-toast property access.
  - A composed template-string fragment when `displayField` is a template, used wherever the codegen emits a JS template literal for the display label.
- Update consumers (`__module_name__-list.component.ts.eta` delete toast, `__module_name__.columns.ts.eta` FK accessor, `cross-schema-resolver.ts::getTargetDisplayField`) to the simplified API. Today's call sites only need the single-identifier case; the template mode becomes available the moment a real composite-label aggregate appears.
- Update tests under `test/generator/domain/display-field.test.ts` to cover the unified API (drop the `templateDisplayField` cases, fold them under `displayField` template mode).
- Update `openspec/specs/frontend-module-generator/spec.md` to remove the `front.templateDisplayField` requirement and broaden the `front.displayField` requirement to cover both modes.

No bare-identifier producer changes. Aggregates that today declare `front.displayField: 'email'` regenerate byte-equivalent output. Aggregates that declared `front.templateDisplayField` (none in `aurora-catalyst` today) require a one-line YAML edit.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `frontend-module-generator`: Collapse `front.templateDisplayField` and `front.displayField` into a single `front.displayField` attribute that accepts either a bare identifier or a `{placeholder}` template. Drop the `front.templateDisplayField` requirement and its scenarios; rewrite the `front.displayField` requirement to cover both modes.

## Impact

- **Schema (breaking, low blast radius)**: `front.templateDisplayField` removed. The catalyst codebase has no current users of that attribute (audited via `rg -n 'templateDisplayField' blueprint/`), so the breakage surface is zero in practice.
- **TypeScript model**: `ModuleDefinitionSchema['front']['templateDisplayField']` removed.
- **Codegen helpers**: `src/generator/domain/display-field.ts` rewritten with a unified API. `src/generator/domain/property-filters.ts` re-exports adjusted accordingly.
- **Templates**: `__module_name__-list.component.ts.eta` and `__module_name__.columns.ts.eta` updated to consume the unified helper. Output is byte-equivalent for all current schemas.
- **Cross-schema resolver**: `getTargetDisplayField` (in `cross-schema-resolver.ts`) returns a value compatible with the FK accessor-key emission (still a single property name when the target uses bare-identifier mode); template-mode targets fall back to the bare identifier of their first placeholder OR a documented sentinel — see design.md for the resolution.
- **Tests**: `test/generator/domain/display-field.test.ts` simplified to one helper's contract.
- **Specs**: `frontend-module-generator/spec.md` requirement edits documented in the delta.
- **Migration cost**: One YAML find/replace per former `templateDisplayField` declaration (zero today). No data migration. No runtime migration.
