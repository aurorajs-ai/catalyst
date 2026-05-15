## Why

Generated form components mark required fields only at validation time — users discover a field was mandatory after pressing Submit and getting a `<hlm-field-error>`. There is no upfront visual signal distinguishing non-nullable from nullable fields, even though the codegen already emits `Validators.required` (see `src/generator/domain/property-validators.ts:24`). This forces a trial-and-error UX, especially in dialog-mode forms where Cancel discards the in-flight typing.

## What Changes

- Add a subtle ASCII asterisk suffix (` *`, styled `text-muted-foreground/70 text-xs align-top ml-0.5`) on labels of non-nullable, non-boolean form fields across all generated Angular form templates.
- Centralize label emission in a new reusable Eta partial `src/templates/codegen/partials/form/field-label.eta` consumed by every field and relationship partial — single source of truth for the required-marker rule.
- Refactor the 7 field partials (`varchar`, `text`, `number`, `password`, `enum`, `date`, plus an explicit no-op for `boolean`) and the 8 relationship partials (`select`, `multiple-select`, `search-select`, `multiple-search-select`, `async-search-select`, `async-multiple-search-select`, `grid-select-element`, `grid-select-multiple-elements`) to include the new partial.
- Emit `aria-required="true"` on the underlying form control (native `<input>`, `<hlm-select-trigger>`, `<hlm-date-picker>`, or Aurora wrapper component) when the property is required; wrap the asterisk in `<span aria-hidden="true">` so screen readers announce "required" via ARIA semantics, not "asterisk".
- Boolean properties (rendered as `<hlm-switch>`) remain exempt — consistent with the existing validator-emission rule that skips `Validators.required` for booleans.
- Update `CLAUDE.md` "Form component contract" section with the new visual + a11y rule.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `frontend-module-generator`: Adds a new requirement covering required-field visual + ARIA indicators on generated form labels and controls.

## Impact

- **Templates**: One new partial (`partials/form/field-label.eta`) and 13 modified partials under `src/templates/codegen/partials/` (7 fields, ignoring `boolean-field`; 8 relationships, including the disabled `grid-select-multiple-elements` stub for consistency on future re-enable).
- **Generator code**: No changes to `src/generator/domain/property-validators.ts` — the visual rule mirrors the validator rule by construction; both read `property.nullable === false && property.type !== 'boolean'`.
- **Generated output**: Every regenerated aggregate produces updated form components. Existing `.origin` flow handles non-trivial diffs; consumers see the new asterisk + ARIA attributes on next `catalyst generate`.
- **Accessibility**: Screen-reader experience improves for required fields across all generated forms.
- **Documentation**: `CLAUDE.md` "Form component contract" section gains a `Required indicator` bullet documenting the rule and the boolean exemption.
- **Tests**: Snapshot tests for the affected partials/components must be regenerated; new assertions on `aria-required` and the asterisk span.
