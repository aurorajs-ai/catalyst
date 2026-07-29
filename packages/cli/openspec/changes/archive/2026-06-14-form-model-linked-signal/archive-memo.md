# Archive Memo: form-model-linked-signal

## Overview

This change converted the generated Angular form components' model from the imperative `signal(...) + constructor + effect(...)` pattern to a declarative `linkedSignal(...)` declaration per Angular 22 stable APIs.

## Spec sync (COMPLETED)

The spec delta in `specs/frontend-module-generator/spec.md` was ALREADY MERGED into the main spec at `openspec/specs/frontend-module-generator/spec.md` during the apply phase. Two requirements were MODIFIED:

1. **"Form effect projects m2m read shape to FormControl write shape on edit"** — updated to describe the `linkedSignal` computation body instead of the prior `constructor() { effect(() => { ... model.set(...) }) }`.
2. **"Form component receives one `<rel>Options` input per relational property"** — updated to reference `linkedSignal` computation body for null-safe source reads.

Both deltas are byte-for-byte in sync (no re-merge needed).

## Templates modified

Two templates were rewritten:

- **`src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`** — primary form with m2m projection
- **`src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta`** — embed form without m2m

Changes:
- Replaced `protected readonly model = signal<{...}>({ ...defaults })` + `constructor() { effect(() => { ... model.set(...) }) }` with single `protected readonly model = linkedSignal<{...}>(() => { const init = this.initial(); return { ...projections }; })`
- Removed constructor entirely
- Updated projections for null-safe source reads: `init?.<field>` instead of `init.<field>`
- Updated core imports: dropped `effect`, conditionalized `signal` (tabs only), added `linkedSignal`

## Tests modified

Two test files were updated with TDD red tests that now pass:

- **`test/codegen/frontend/one-to-one.test.ts`** — `captureSignalForm()` regex updated from `/model = signal<.../` to `/model = linkedSignal<.../`; added assertions for NO `constructor()` and NO `effect(` in output
- **`test/codegen/frontend/scalar-array-options-input.test.ts`** — test (c) assertion updated for null-safe source read: `init?.scopeOptions ?? []` instead of `init.scopeOptions ?? []`

## Consumer transition (deferred)

The consuming repository (`aurora-catalyst/frontend`) has NOT been regenerated yet. Regenerating modules with forms will produce `.origin` files for each form component. Expected consumer actions:

- ~14 form components across the bounded contexts in `aurora-catalyst/frontend`
- Each regen produces a small, mechanical `.origin` diff: model declaration + constructor removal
- Resolution: `catalyst origin diff` then `catalyst origin accept` per file
- These tasks are DEFERRED and flagged as manual follow-up per the APPLY-phase tasks 5.1–5.3

## Orphaned stub: migrate-codegen-to-signal-forms

The unarchived change `openspec/changes/migrate-codegen-to-signal-forms/` (stub only: `proposal.md` + `.openspec.yaml`) anticipates a DIFFERENT form-model refactoring. Its premise — migrating from legacy ReactiveFormsModule to Signal Forms — already shipped in the live templates. The stub's predicted m2m-projection drop contradicts this change (we KEEP the projection). 

**Decision**: This stub is NOT touched. It is flagged for the user to review/close separately; it is not repurposed or deleted.

## Rollback plan

If needed, revert:
- Both form templates to prior `signal + constructor + effect` pattern
- Import array in both templates to `['Component', 'effect', 'input', 'output', 'signal']` (unconditional) + `computed` if tabs
- Spec requirements to prior effect-based wording

Already-emitted projects that regenerated continue working: `linkedSignal` is a valid `WritableSignal`, `form()` API is unchanged, component contract is identical.

## Key gotchas

1. **`linkedSignal` has no early return** — computation runs even when `initial()` is `null` (new mode). All projections must use null-safe source reads (`init?.field`), not `init.field`.
2. **Semantic difference (benign)**: `initial()` transitioning to `null` now resets the model to defaults (was left stale with guarded effect).
3. **Import conditionalization**: `signal` import is PRESENT in tabs mode (for `activeTab`) but ABSENT in non-tabs forms — do NOT unconditionally add/remove.

