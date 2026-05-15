# Archive memo — `mark-required-form-fields`

## Regeneration impact

Every aggregate regenerated with `catalyst generate` after this change merges will see `.origin` diffs in its `*-form.component.ts`. The exact additions per widget:

- **Field partials** (every type except `boolean-field`) and **Spartan-native relationship partials** (`select`, `multiple-select`): the inline `<label hlmLabel>` block is replaced by an `include('/partials/form/field-label', it)` call, so the rendered output gains a `<span aria-hidden="true" class="text-muted-foreground/70 text-xs align-top ml-0.5">*</span>` after the label text when the property is `nullable: false` and non-boolean. The underlying form control (`<input>`, `<textarea>`, `<hlm-select-trigger>`, `<hlm-date-picker>`) gains `aria-required="true"`.

- **Aurora wrapper relationship partials** (`search-select`, `multiple-search-select`, `async-search-select`, `async-multiple-search-select`, `grid-select-element`): each wrapper is now wrapped inside `<hlm-field>` with the centralized label partial emitted ABOVE the wrapper. The wrapper's `[placeholder]` is now `t('Select')` (generic localized hint) instead of `t('<fieldLabel>')` — the field identity moves to the `<label>` above. Each wrapper additionally receives `[inputId]="'<propCamel>'"` so `<label for="<propCamel>">` connects to the internal Spartan `<hlm-combobox-input id="<propCamel>">`. When required, the wrapper host gains `aria-required="true"`. `<aurora-grid-select-element>` keeps its `[dialogTitle]="t('<fieldLabel>')"` — dialog titles are not placeholders.

- **Boolean fields** are unchanged — `boolean-field.eta` is exempt by design (the validator-emission rule already skips `Validators.required` for booleans). The disabled `grid-select-multiple-elements` stub is also untouched in behavior.

Run `catalyst origin diff` after regenerating to inspect the changes; `catalyst origin accept` adopts them. Hand-customized regions inside `AURORA:FORM-FIELDS-START/END` are preserved as before — labels live outside the region.

## Dependency on `aurora-catalyst` (companion PR)

This change emits `[inputId]="'<propCamel>'"` on five Aurora wrappers unconditionally. The wrappers must accept and forward this input to the internal Spartan combobox input for the `for=`/`id=` linkage to work. The companion PR in `aurora-catalyst` adds a single `inputId: input<string>('')` to each of:

- `<au-search-select>`
- `<au-multiple-search-select>`
- `<au-async-search-select>`
- `<au-async-multiple-search-select>`
- `<aurora-grid-select-element>`

and binds it via `<hlm-combobox-input [inputId]="inputId()">` (Spartan's `HlmComboboxInput` already supports this input out of the box). The PR also propagates `aria-required` from the wrapper host to the internal `<input>`. Total wrapper-side change: ~10 lines per file × 5 files.

Until that PR ships, running `catalyst generate` against the new CLI is safe — Angular will emit benign "unknown input `inputId`" / "unknown attribute `aria-required`" warnings at runtime but the form remains fully functional (asterisk + visual label render correctly; click-on-label fallback is decorative, not blocking). Once the wrapper PR merges, the warnings disappear and a11y becomes complete.

## Spartan ARIA propagation — open question

During implementation we emit `aria-required="true"` on `<hlm-select-trigger>` (used by `select`, `multiple-select`, `enum-field`). It is not yet verified whether Spartan-ng forwards this attribute to the rendered focusable `<button>` element. If it does not, a future small change will mirror the attribute on a nested element. Track via DOM inspection in a real aggregate's rendered form.
