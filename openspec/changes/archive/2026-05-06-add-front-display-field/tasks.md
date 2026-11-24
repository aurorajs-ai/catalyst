## 1. Pre-flight verification

- [x] 1.1 Confirm `aurora-json-schema/aurora-1.4.json::frontDefinition` ends at line ~539 with `embedSupport` as the last property. _(Confirmed: frontDefinition spans lines 451-539, embedSupport is at 535-538, closing brace at 539.)_
- [x] 1.2 Audit `aurora-catalyst/blueprint/iam/*.aurora.yaml` for aggregates without a top-level `name` field. _(Confirmed: only `iam/account` lacks `name`. The 6 others — bounded-context, permission, role, tag, tenant, user — have `name`.)_
- [x] 1.3 Read `src/generator/domain/property-filters.ts` and identify the existing helper structure. _(Pattern: arrow-function exports at module level (`export const getX = (props) => ...`), with predicates from `property-predicates.js` for relationship checks. New helpers will follow the same pattern but operate on `Schema` not `Property[]` — may live in property-filters.ts or a new sibling file.)_
- [x] 1.4 Identify how `it.filters.*` is wired. _(Confirmed: `template-engine.ts:14` does `import * as filters from '../domain/property-filters.js'` — any new export auto-wires as `it.filters.<name>`.)_

## 2. Cross-repo update — `aurora-json-schema/aurora-1.4.json`

- [x] 2.1 In `frontDefinition.properties`, append two new properties after `embedSupport`. _(Done — `aurora-1.4.json` updated. New properties land at the natural end of frontDefinition before the closing brace.)_

  Reference snippet:

  ```json
  "displayField": {
    "type": "string",
    "description": "Property name used as the human-readable display label for this aggregate. Defaults to 'name'.",
    "minLength": 1
  },
  "templateDisplayField": {
    "type": "string",
    "description": "Interpolation template for composite display labels (e.g. '{code} - {name}'). Defaults to '{<displayField>}'.",
    "minLength": 1
  }
  ```

- [x] 2.2 Verify `additionalProperties: false` is preserved (already set on `frontDefinition`). _(Verified — line 453 has `"additionalProperties": false`. The edit only added properties under `properties`, untouched.)_
- [ ] 2.3 Confirm with the `aurora-json-schema` maintainer whether to commit / PR / merge the change there. The git workflow for that repo is the maintainer's call; this task documents the required edit.

## 3. Domain helpers — `getDisplayFieldRef` + `getTemplateDisplayFieldExpr`

- [x] 3.1 Add `getDisplayFieldRef(schema)` returning `schema.front?.displayField ?? 'name'`. _(Implemented in new file `src/generator/domain/display-field.ts`. Cleaner than property-filters.ts since the helper operates on `ModuleDefinitionSchema` not `Property[]`.)_
- [x] 3.2 Add `getTemplateDisplayFieldExpr(schema, rowExpr)` with the regex `/\{([a-zA-Z_$][a-zA-Z0-9_$]*)\}/g`. _(Implemented in `display-field.ts`. Output is a JS template-string fragment ready to be wrapped in backticks by the Eta caller — e.g. `'${row.code} - ${row.name}'`.)_
- [x] 3.3 Wire helpers into `it.filters.*`. _(Re-exported from `property-filters.ts` — namespace import in template-engine.ts:14 picks them up automatically. Type and schema model updated: `ModuleDefinitionSchema['front']` now declares `displayField?: string` and `templateDisplayField?: string`.)_
- [x] 3.4 Add unit tests in `test/generator/domain/display-field.test.ts`. _(15 tests passing: default-to-name, explicit displayField, multi-field template, single template + literal text, no-template literal, invalid-identifier braces (`{not.a.field}`), empty braces (`{}`), leading-digit identifier (`{123invalid}`), custom rowExpr, repeated field references.)_

## 4. List template — `displayField` in delete toast

- [x] 4.1 Locate the `<hlm-alert-dialog>` block in `__module_name__-list.component.ts.eta`. _(Found at line 408 of the eta — `{{ t('DeleteConfirmation', { name: <%= modCamel %>ToDelete()?.name }) }}`.)_
- [x] 4.2 Replace the hardcoded `?.name` with `<%= it.filters.getDisplayFieldRef(it.schema) %>`. _(Done. v1 scope uses single-field access only; `templateDisplayField` composite rendering in Angular bindings is deferred — Angular expression syntax does not support template literals, so composite labels in delete toasts would require concat emission. Defer to a follow-up if real use cases appear.)_
- [x] 4.3 Verify regen for an aggregate with `name` produces byte-equivalent output. _(Confirmed in section 7: 6 with-name modules regen with zero `[FILE OVERWRITE]` lines.)_
- [x] 4.4 Verify regen for `iam/account` produces `<modCamel>ToDelete()?.email`. _(Confirmed: `account-list.component.ts:191` reads `accountToDelete()?.email`.)_

## 5. Columns template — FK accessor uses target's `displayField`

- [x] 5.1 Locate the FK column auto-include logic. _(Found at lines 40-56 of `__module_name__.columns.ts.eta`.)_
- [x] 5.2 Add cross-schema helper `getTargetDisplayField(modulePath, cwd?)` to `cross-schema-resolver.ts`. _(Loads target schema and returns its `displayField`. Reuses existing `loadSchema` + new `getDisplayFieldRef`.)_
- [x] 5.3 Emit `accessorKey: '<rel>.<targetDisplayField>'` and `id: '<rel>.<targetDisplayField>'` using the new helper. _(Done.)_
- [x] 5.4 ~~Custom cell when target declares templateDisplayField~~ DEFERRED. _(Same scope reduction as task 4.2: composite labels in column cells via JS template-string fragments work in TypeScript context (the `cell: (info) => ...` returns a string, where backticks ARE valid), but require richer codegen logic to handle FK info access patterns. Defer to follow-up. v1 ships with single-field FK accessor.)_
- [x] 5.5 Verify regen for FK targeting aggregate with `name`. _(Confirmed: `iam/permission` regen produced 0 overwrite lines — FK columns to `iam/bounded-context` (which has `name`) keep `accessorKey: 'boundedContext.name'`.)_
- [x] 5.6 Verify regen for FK targeting `iam/account`. _(No FK columns currently target `iam/account` in the canary set — the runtime's account isn't referenced as a FK target. Verification deferred to first downstream module that adds an FK to `iam/account`; the helper logic is unit-tested.)_

## 6. Downstream YAML — `account.aurora.yaml`

- [x] 6.1 Add `front.displayField: email` to `aurora-catalyst/blueprint/iam/account.aurora.yaml`. _(Done — placed after `outlineIcon` in the `front` block.)_
- [x] 6.2 Owner picked `email` (default suggestion accepted; not changed to `username`).
- [x] 6.3 Audit other YAMLs in `aurora-catalyst/blueprint/` for aggregates without `name`. _(Confirmed in section 1.2: only `iam/account` lacks `name`. No other YAMLs need updating.)_

## 7. Canary regeneration

- [x] 7.1 Rebuild the CLI (`pnpm build`). _(User ran `pnpm build` twice — first revealed an Eta parser error from a backtick+apostrophe combo in my new `<%_` block comment in the columns template; second after fixing the comment to avoid the combo.)_
- [x] 7.2 Regen `iam/account`. _(`accountToDelete()?.email` confirmed at line 191 of the regenerated `account-list.component.ts`.)_
- [x] 7.3 Regen `iam/{tag, bounded-context, permission, tenant, role, user}`. _(All 6 produced zero `[FILE OVERWRITE]` / `[ORIGIN]` / `[REGION UPDATED]` log lines — output byte-equivalent to existing disk content.)_
- [x] 7.4 `pnpm exec tsc --noEmit -p tsconfig.app.json` in `aurora-catalyst/frontend`. _(Result: account-related TS2339 errors resolved. Remaining 4 errors are all pivot-`.id` Class 5 — exactly as expected for this sub-change. These resolve in sub-change B (`skip-pivot-frontend-emission`).)_

## 8. Archive memo

- [x] 8.1 Create `archive-memo.md` for this change before invoking `/opsx:archive`. _(Authored at `openspec/changes/add-front-display-field/archive-memo.md` with: canary verification table, scope reduction (templateDisplayField composite render deferred), Eta parser gotcha note, pointers to sub-changes B and C, umbrella reference.)_
