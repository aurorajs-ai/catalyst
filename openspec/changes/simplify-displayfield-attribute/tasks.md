## 1. Schema model — drop `templateDisplayField`

- [x] 1.1 Remove the `templateDisplayField?: string;` field from `ModuleDefinitionSchema['front']` in `src/generator/domain/model.ts`.
- [x] 1.2 Update the inline doc comment on `front.displayField` (in the same interface) to describe both shapes (identifier `'email'` vs. template `'{code} - {name}'`) and link the spec.
- [x] 1.3 Confirm `buildPivotSchema` (same file) does not reference `templateDisplayField` (it currently doesn't — sanity check after the field deletion).

## 2. Helpers — unify the API in `display-field.ts`

- [x] 2.1 Define and export the discriminated union `DisplayFieldRef = { kind: 'identifier'; field: string } | { kind: 'template'; template: string }` in `src/generator/domain/display-field.ts`.
- [x] 2.2 Replace `getDisplayFieldRef(schema)` with `getDisplayField(schema): DisplayFieldRef`. Detection rule: value matching `/^[a-zA-Z_$][a-zA-Z0-9_$]*$/` → identifier shape; otherwise template shape. Default (`undefined`) → `{ kind: 'identifier', field: 'name' }`.
- [x] 2.3 Replace `getTemplateDisplayFieldExpr(schema, rowExpr)` with `getDisplayFieldExpr(schema, rowExpr): string`. Identifier shape returns `\`\${rowExpr.<field>}\``; template shape applies the existing placeholder regex (`/\{([a-zA-Z_$][a-zA-Z0-9_$]*)\}/g`) to substitute `{id}` with `${rowExpr.id}` and leaves non-identifier braces verbatim.
- [x] 2.4 Add a new helper `getDisplayFieldFirstIdentifier(schema): string` that returns the first identifier resolved by the discriminator: identifier shape → the field itself; template shape → the first match of the placeholder regex; if a template has no valid placeholders, fall back to `'name'`. Used by FK accessor-key emission.
- [x] 2.5 Update the file-level doc comment to describe the unified API.

## 3. Property-filters re-exports

- [x] 3.1 Update `src/generator/domain/property-filters.ts` to export `getDisplayField`, `getDisplayFieldExpr`, and `getDisplayFieldFirstIdentifier` (drop the prior `getDisplayFieldRef` and `getTemplateDisplayFieldExpr` exports).
- [x] 3.2 Sanity-check that no other module imports the dropped names: `rg -n 'getDisplayFieldRef|getTemplateDisplayFieldExpr' src test` returns zero hits after the refactor.

## 4. Cross-schema resolver

- [x] 4.1 Update `src/generator/domain/cross-schema-resolver.ts::getTargetDisplayField` to call `getDisplayFieldFirstIdentifier(targetSchema)` instead of `getDisplayFieldRef(targetSchema)`. The function still returns a single `string` (a property name suitable for accessor-key emission).
- [x] 4.2 Update the function's JSDoc to document the first-identifier rule for template-shape targets and the `'name'` fallback for templates with no valid placeholders.

## 5. Templates

- [x] 5.1 In `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta`, replace `it.filters.getDisplayFieldRef(it.schema)` (line ~346 in the delete-toast block) with the equivalent call against the unified API. **Picked (a)**: `it.filters.getDisplayFieldFirstIdentifier(it.schema)` for byte-equivalence with the current output.
- [x] 5.2 In `src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta`, the existing call `it.crossSchema.getTargetDisplayField(...)` requires no source change (the resolver returns a `string` either way). Verify the line emits the correct `accessorKey` after the resolver update.
- [ ] 5.3 Run the codegen against the local `aurora-catalyst` workspace (`pnpm exec catalyst gen` or equivalent) and confirm `git diff` is empty for every aggregate that does NOT use template shape. **Manual smoke — pending user verification.**

## 6. Tests

- [x] 6.1 Rewrite `test/generator/domain/display-field.test.ts` against the unified API. Preserve every existing test case:
  - `getDisplayField` / `getDisplayFieldExpr` cover the prior `getDisplayFieldRef` cases (default `'name'`, explicit `'email'`, etc.).
  - `getDisplayFieldExpr` covers the prior `getTemplateDisplayFieldExpr` cases (`'{code} - {name}'`, literal text, `{}`, `{not.a.field}`, `{123invalid}`, `{name} ({name})`).
  - `getDisplayFieldFirstIdentifier` is covered by at least three new cases: identifier shape, template shape with valid placeholder, template shape with no valid placeholder (fallback `'name'`).
- [x] 6.2 If `cross-schema-resolver.test.ts` exercises `getTargetDisplayField`, add a case asserting the first-identifier rule for template-shape targets. **No-op — `cross-schema-resolver.test.ts` does not exercise `getTargetDisplayField`. The first-identifier rule is asserted in `display-field.test.ts::getDisplayFieldFirstIdentifier` (the function `getTargetDisplayField` delegates to).**
- [ ] 6.3 Run `pnpm test` and confirm all suites pass. **Blocked by pre-existing TS compile error in `test/generator/utils/path-allowed.test.ts` (refers to non-existent exports `isAllowPath`, `notInArray` on `path-allowed.js`). Fix is out of scope. The 22 new unit tests in `display-field.test.ts` pass when run in isolation: `pnpm exec mocha --forbid-only "test/generator/domain/display-field.test.ts"`.**

## 7. Spec sync

- [x] 7.1 Confirm the delta in `openspec/changes/simplify-displayfield-attribute/specs/frontend-module-generator/spec.md` validates: `openspec validate simplify-displayfield-attribute --strict` exits 0.
- [x] 7.2 Sanity-check the active spec post-archive will not contain duplicate or orphaned scenarios for `templateDisplayField`. The delta's MODIFIED headers match the active spec exactly (`Schema — front.displayField attribute`, `FK column auto-include uses target's displayField for data accessor`); the REMOVED header matches `Schema — front.templateDisplayField attribute`. No orphaned scenarios will remain.

## 8. Documentation alignment

- [x] 8.1 Audit `CLAUDE.md` (frontend-module-emission-matrix section, FK column auto-include section) for any reference to `templateDisplayField` and update to the unified attribute. **Done**: rewrote the FK column auto-include paragraph to reference the unified `front.displayField` attribute and added a "displayField semantics" subsection covering both shapes plus the helper API.
- [ ] 8.2 Add a one-line note to the eventual `archive-memo.md` (created at archive time) flagging that `templateDisplayField` was a registered-but-unused attribute and the simplification carries zero migration cost in `aurora-catalyst`. **Pending — addressed at archive time.**

## 9. Smoke and final verification

- [x] 9.1 Run `pnpm lint` and confirm zero new warnings/errors. **Verified per-file**: `display-field.ts` lint is now clean (was 2 errors on main, now 0). `model.ts`, `cross-schema-resolver.ts`, `property-filters.ts` carry pre-existing lint errors unchanged by this PR (4 errors, all on lines I did not touch — confirmed by `git stash` + lint comparison).
- [ ] 9.2 Run `pnpm test` once more end-to-end (Mocha + Chai + posttest lint) — required by `package.json`'s `posttest` hook. **Blocked by the same pre-existing `path-allowed.test.ts` compile error as 6.3.**
- [ ] 9.3 Regenerate the catalyst workspace one last time and `git diff --stat` on its frontend tree to confirm zero functional drift. **Manual smoke — pending user verification.** Expected: zero diff, since (a) all current `aurora-catalyst` aggregates use identifier-shape `displayField` (or default `'name'`), (b) `getDisplayFieldFirstIdentifier` returns the same value as the old `getDisplayFieldRef` for identifier-shape inputs, and (c) the `.eta` template change is a pure helper rename.
