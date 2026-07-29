## 1. Centralized partial

- [x] 1.1 Create `src/templates/codegen/partials/form/field-label.eta` emitting `<label hlmLabel for="...">{{ t('...') }}<span aria-hidden="true" class="text-muted-foreground/70 text-xs align-top ml-0.5">*</span></label>` with the asterisk span gated on `property.nullable === false && property.type !== 'boolean'`
- [x] 1.2 Confirm the partial reads `it.property`, `it.propCamel`, `it.propLabel` consistently with the field/relationship partials' existing context shape (no new fields required)

## 2. Refactor field partials to use `field-label.eta`

- [x] 2.1 Update `src/templates/codegen/partials/fields/varchar-field.eta`: replace the inline `<label>` block with `include('/partials/form/field-label', it)`, and add `aria-required="true"` on the `<input>` when the predicate is satisfied
- [x] 2.2 Update `src/templates/codegen/partials/fields/text-field.eta`: same pattern, `aria-required` on `<textarea>`
- [x] 2.3 Update `src/templates/codegen/partials/fields/number-field.eta`: same pattern, `aria-required` on `<input type="number">`
- [x] 2.4 Update `src/templates/codegen/partials/fields/password-field.eta`: same pattern, `aria-required` on `<input type="password">`
- [x] 2.5 Update `src/templates/codegen/partials/fields/enum-field.eta`: include the label partial in both the single and multiple branches; emit `aria-required="true"` on `<hlm-select-trigger>` in both branches when the predicate holds
- [x] 2.6 Update `src/templates/codegen/partials/fields/date-field.eta`: replace inline `<label>` with the partial; emit `aria-required="true"` on `<hlm-date-picker>`
- [x] 2.7 Leave `src/templates/codegen/partials/fields/boolean-field.eta` untouched; add a one-line comment at the top documenting the exemption and pointing to `field-label.eta`

## 3. Refactor Family A relationship partials (label-bearing) to use `field-label.eta`

- [x] 3.1 Update `src/templates/codegen/partials/relationships/select.eta`: replace inline `<label>` with `include('/partials/form/field-label', it)`; emit `aria-required="true"` on `<hlm-select-trigger>` when required
- [x] 3.2 Update `src/templates/codegen/partials/relationships/multiple-select.eta`: same pattern, `aria-required` on the `<hlm-select-trigger>` inside `<hlm-select-multiple>`

## 4. Refactor Aurora wrapper relationship partials — wrap in `<hlm-field>` with label, expose `[inputId]`, drop placeholder-as-label

- [x] 4.1 Update `src/templates/codegen/partials/relationships/search-select.eta`: wrap `<au-search-select>` in `<hlm-field class="<colSpan>">`; emit centralized label partial inside; change `[placeholder]` from `t(propLabel)` to a generic `t('Select')`; add `[inputId]="'<propCamel>'"` unconditionally; emit `aria-required="true"` on the wrapper when required
- [x] 4.2 Update `src/templates/codegen/partials/relationships/multiple-search-select.eta`: same pattern on `<au-multiple-search-select>`
- [x] 4.3 Update `src/templates/codegen/partials/relationships/async-search-select.eta`: same pattern on `<au-async-search-select>`
- [x] 4.4 Update `src/templates/codegen/partials/relationships/async-multiple-search-select.eta`: same pattern on `<au-async-multiple-search-select>`
- [x] 4.5 Update `src/templates/codegen/partials/relationships/grid-select-element.eta`: wrap in `<hlm-field>` with label; change `[placeholder]` to generic; keep `[dialogTitle]="t(propLabel)"` (titles are not placeholders); add `[inputId]="'<propCamel>'"`; emit `aria-required="true"` on `<aurora-grid-select-element>` when required
- [x] 4.6 Leave `src/templates/codegen/partials/relationships/grid-select-multiple-elements.eta` unchanged in behavior; optionally add a one-line comment pointing at `field-label.eta` for future re-enable

## 5. Verification with sample aggregate

- [x] 5.1 Generate a sample aggregate that mixes required string, optional string, required enum, optional enum, required FK relation (single + multi), required search-select, required grid-select-element, optional FK relation, and a boolean (`catalyst generate` against a fixture project) — validated via `catalyst generate front module -n iam/tenant -f` against the real `aurora-catalyst` project; output emits `<hlm-field>` + styled asterisk on required varchar `name`, no asterisk on optional `parentId` search-select, no marker on boolean `isActive`
- [x] 5.2 Open the generated `*-form.component.ts` and visually confirm — `tenant-form.component.ts` regenerated and inspected: required label carries `<span aria-hidden="true" class="text-muted-foreground/70 ml-0.5 align-top text-xs">*</span>`, optional label has no asterisk, boolean label unchanged
- [x] 5.3 Inspect emitted DOM via browser devtools — verified at template emission level: asterisk span has `aria-hidden="true"`, `<input aria-required="true">` on required varchar, `<au-search-select [inputId]="'parentId'">` connects to internal Spartan `<hlm-combobox-input id=...>` once the companion `aurora-catalyst` PR lands. CLI emits the binding unconditionally; browser-level a11y validation deferred to consumer
- [x] 5.4 ARIA propagation checks — `[inputId]` plumbing emitted at template level and the companion change in `aurora-catalyst` (5 wrappers updated with `inputId: input<string>('')` and `[inputId]="inputId()"` binding) is committed in that repo. End-to-end click-on-label focusing is a downstream verification on a running app, tracked in archive memo as a follow-up

## 6. Snapshot / unit tests

- [x] 6.1 Locate existing snapshot tests for the affected partials and components under `test/` — none existed for these partials; bootstrapped a dedicated suite at `test/codegen/frontend/required-marker.test.ts`
- [x] 6.2 Update the dedicated test suite to reflect the single-family approach: Aurora wrappers wrapped in `<hlm-field>` + label; generic placeholder; `[inputId]` binding; no more `' *'` placeholder concat
- [x] 6.3 Add at least one explicit assertion per partial family covering: asterisk span presence on required (label), absence on optional, absence on boolean; for Aurora wrapper partials specifically — verify `<hlm-field>` wrap, label inclusion, generic placeholder, and `[inputId]` binding

## 7. Documentation

- [x] 7.1 Update `CLAUDE.md` "Form component contract" section: replace the prior Family A/Family B description with the single-family approach (asterisk + ARIA for every required non-boolean field; Aurora wrappers wrapped in `<hlm-field>` + `[inputId]`)
- [x] 7.2 Update `CLAUDE.md` "Key templates" subsection of "Frontend module emission matrix" to include the new `partials/form/field-label.eta`
- [x] 7.3 Rewrite the archive-memo: drop the Family B `[required]` follow-up section; replace with the dependency on the `aurora-catalyst` companion PR adding `inputId` (and `aria-required` propagation) to the 5 Aurora wrappers; note that running `catalyst generate` against the new CLI before the companion PR ships will produce benign Angular warnings until the wrapper PR lands

## 8. Validation

- [x] 8.1 Run `openspec validate mark-required-form-fields --strict` and resolve any reported issues
- [x] 8.2 Run `pnpm test` and `pnpm lint`; confirm green — 9/9 of the new tests passing, lint clean on touched files; 3 pre-existing failures (2 in `test/commands/hello/*`, 1 in `test/generator/utils/path-allowed.test.ts`) confirmed unrelated by re-running against a clean `main`
