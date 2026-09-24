## Context

See proposal.md (Why) for the motivation. This section keeps only the current state that shapes the approach.

- `CustomFieldCaptureForm` (`frontend/src/@aurora/components/custom-field-capture-form/custom-field-capture-form.component.ts`) owns a `linkedSignal` model seeded from its `groups`/`values` inputs. It exposes `valid()`, `dirty()` and `submissionValues()`, and validates with `isCustomFieldValueMissing`/`isOptionMember`.
- The generated form (`__module_name__-form.component.ts.eta`) and form-embed (`__module_name__-form-embed.component.ts.eta`) read the section through `viewChild(CustomFieldCaptureForm)`. They republish it as public `customFieldsValid`/`customFieldsDirty`, and call `submissionValues()` from every `save.emit` branch of `submit()`. That is 7 sites in the form, through the `customFieldValuesEmit` string, and 10 inline sites in the embed. Several branches spread `this.model()`, `rest` or `createOnlyRest` into the payload.
- The standalone form (only when `isI18n`) wraps the section in `<fieldset [disabled]="disableNotI18nFields()">`. It then omits `customFieldValues` from the payload while `disableNotI18nFields()` is true (T-163 finding 2). The form-embed has no `disableNotI18nFields` input.
- The Save gate lives in the shells: `view-frame.eta` has 1 button, `view-frame-tabbed.eta` has 1, and `dialog-frame.eta` has 3 (embed, the standalone form inside the embed branch, and the dialog-only form). A custom-field module gets a longer gate, and a translatable custom-field module gets the `form.disableNotI18nFields() ? … : …` lock-out branch (T-163 finding 6).
- Fixture consumers: `custom-field-parent` (translatable, view mode) and `custom-field-child` (non-translatable, dialog mode, `embedSupport`). They produce 3 forms (parent form, child form, child form-embed) and their shells (parent detail, child list).
- Generator coverage: `packages/cli/test/codegen/frontend/custom-field-value-form.test.ts` and `custom-field-value-and-encrypted-form.test.ts`. They run string assertions plus a real `ts.Program` typecheck against the ambient stubs in `packages/cli/test/helpers/typecheck-rendered-frontend.ts`, which currently declare `CustomFieldCaptureForm.valid/dirty/submissionValues` and no `applyEach`.
- Measured in `@angular/forms` 22.1.5:
  - `applyEach` over a record path applies one schema to each entry through the dynamic child, without enumerating keys.
  - A disabled, hidden or read-only field skips validation (`_validation_errors-chunk.mjs:778`). It does not report self-dirty (`:1652`), and it inherits its parent's disabled reasons (`:1664`).
  - The built-in `required()` treats `false` as empty and does NOT treat `[]` or a whitespace string as empty (`signals.mjs:78-83`).
  - A native `<input type="number" [formField]>` writes `null` for an empty input when the model value is `number | null` (`signals.mjs:831-833`).
  - `linkedSignal`'s `computation` runs inside the tracking context (`core/_untracked-chunk.mjs:62-74`), so any signal it reads becomes a dependency.

## Goals / Non-Goals

**Goals:**

- One validity source and one dirty source per host: its `signalForm`.
- The submitted set stays byte-for-byte what it is today (spec: "The submitted custom-field set is identical to the pre-migration set").
- The logic that decides what is sent, how entries are validated and how the seed merges lives in pure, unit-tested `lib/` functions. The templates only wire them.

**Non-Goals:**

- No change to the backend, GraphQL input, YAML grammar or wire payload.
- No new control types, and no change to `FIELD_COL_SPAN_CLASS` or the group rendering.
- No per-tab error badge for custom fields. The section sits outside the tab panels today and keeps doing so.
- No reversion-aware dirty (see D5).

## Decisions

### D1 — The custom-field record lives in the host's Signal Form (Design A)

The host model (the generated `linkedSignal` in `<module>-form.component.ts` / `-form-embed.component.ts`) gains `customFieldValues: Record<string /* definitionId */, CustomFieldCaptureValue>`. The host schema calls `applyEach(path.customFieldValues, customFieldCaptureEntrySchema(this.customFieldDefinitionsById))`.

- The entry-schema factory is exported from `lib/`. It receives a signal of the definitions keyed by `definitionId`. Its rules read the definition with `ctx.key()` from that signal, so they follow a changed catalog without rebuilding the form (AC#2).
- `au-custom-field-capture-form` becomes presentational. It takes `fields` (the `FieldTree` of the record) and `groups`. It binds each control with `[formField]="fields()[definition.definitionId]"` and renders that field's `errors()`. It keeps the scoped `provideValidationMessages({ customFieldOption })`.

**Alternative rejected — B: the component keeps its own `form()` and the host combines both.** It keeps two validity sources, which fails AC#3. It also keeps the translation lock-out branch that every new host must remember, which is exactly the defect class that motivated the task.

**Accepted cost:** a breaking change to the component contract (`values`, `valid`, `dirty` and `submissionValues` are removed). It is acceptable now because the only consumers are the 3 fixture forms, and T-170 (IAG7) does not exist yet.

The component is a file inside the existing module, and the new `lib/` files follow the module's established `lib/` pattern. There is no new artifact category.

### D2 — One Save gate; translation mode uses `disabled()`

Every generated Save button emits `form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()`, whether the module has custom fields or not. The `ccHasCustomFields`/`dcHasCustomFields` branches in the three frames disappear. With them go the long explanatory comments, which describe a mechanism that no longer exists.

- For a translatable custom-field module, the host schema adds `disabled(path.customFieldValues, { when: () => this.disableNotI18nFields() })`. A disabled subtree skips validation and never reports dirty (measured, see Context), so the lock-out cannot happen.
- The `<fieldset [disabled]>` wrapper is dropped if `[formField]` already carries the disabled state to every control, including the custom controls (`au-date-picker`, `au-search-select`, `au-multiple-search-select`, `hlm-switch`). Apply verifies this visually on the parent's translation screen. If a control does not honor it, the wrapper stays and the gap is recorded.
- The standalone form keeps omitting `customFieldValues` from the payload while `disableNotI18nFields()` is true. That is the existing T-163 finding 2 contract and it is still correct: a translator must not overwrite untranslatable data.
- Public `customFieldsValid`, `customFieldsDirty` and `viewChild(CustomFieldCaptureForm)` are removed from both generated hosts.

### D3 — Submission stays a seed diff in a pure function

`submissionValues()` becomes `buildCustomFieldSubmission(definitions, value, seed)` in `lib/`, with exactly today's rules:

- emit when the value differs from the seed by content (`areCustomFieldCaptureValuesEqual`), OR the definition is required and the value is not missing;
- a blank or whitespace-only string becomes `null`.

The host calls it inside `submit()`. It is NOT derived from Signal Forms `dirty()`/`touched()`: a wrong `null` deletes a row in the backend (BR-TOOLS-CUSTOM-FIELD-006), and moving the logic without changing it removes the equivalence risk.

Method: first write a characterization test against the CURRENT component's `submissionValues()` covering the spec's scenarios. It must pass on today's code. Then the same case table drives `buildCustomFieldSubmission`, and the table stays green across the migration. The table covers: no changes, partial change, clearing to blank (sent as `null`), required seeded, required boolean left `false`, and untouched optional boolean.

### D4 — The host model merges on catalog arrival, and reseeds on entity change

The catalog arrives asynchronously (`toSignal(CustomFieldCatalogService.fetch(...), { initialValue: { groups: [] } })`). A naive `linkedSignal(() => …)` that also read the catalog would recompute the whole model when the catalog arrives, and would wipe static values the user already typed.

The host model therefore uses `linkedSignal({ source, computation })`:

- `source` carries every reactive input of the seed: `initial()`, `editLang()` when the module is embedded-i18n, and the flattened definitions. `computation` reads nothing else, because it runs inside the tracking context (measured).
- If `previous` exists and only the definitions changed, the computation keeps `previous.value`'s static fields. It rebuilds `customFieldValues` with `mergeCustomFieldCaptureModel(previous.value.customFieldValues, seed)`, a pure `lib/` function. The result's keys are exactly the seed's keys. A key already present keeps the previous value, and a new key takes its seed value.
- Otherwise (first run, `initial()` changed, or `editLang()` changed) it performs a full reseed of static fields and custom values.
- `seed = buildCustomFieldCaptureModel(definitions, customFieldValuesInitial())` is a `computed` in the host. The same `seed` feeds the merge and `buildCustomFieldSubmission`, so the "differs from seed" comparison always uses the values the fields were seeded with.

**Assumption recorded (clarifies the owner's D4 wording).** The owner's wording says "empty defaults for new keys". A new key takes its SEED value, which is the empty default only when nothing is persisted. In edit mode the entity usually loads before the catalog. If a late key were seeded with the empty default while `seed` held the persisted value, the submission would see a difference and send `null`, deleting the persisted row. Seeding from `seed` is also today's behavior, because the component reseeds from `values` when `groups` changes. This covers AC#5.

### D5 — Sticky dirty is accepted

Signal Forms `dirty()` does not return to `false` when a value is reverted. Save stays enabled after an edit-and-revert, while today the custom section returned to not-dirty. The static fields already behave this way, so the whole form becomes uniform. The submitted set is unaffected, because D3 still compares with the seed.

### D6 — Controls bind with `[formField]`, and `required` is a custom rule

- `au-date-picker`, `au-search-select` and `au-multiple-search-select` implement `FormValueControl`. `<hlm-switch [formField]>` is already emitted by `partials/fields/boolean-field.eta`. Text and number inputs use native `[formField]`, and the number input writes `null` when empty (measured), which matches today's `onNumberInput`.
- The record's entry type is the `CustomFieldCaptureValue` union, so each `@case` narrows the field to its concrete control type with a local cast. This is the same scoped-cast pattern the current typed readers use.
- **`required` is a custom `validate()` returning `{ kind: 'required' }`, not the built-in `required()`.** Measured: the built-in treats `false` as empty and does not treat `[]` or whitespace as empty. That would break "required boolean left `false` is answered" and "required empty multiselect is invalid". The rule reuses `isCustomFieldValueMissing`.
- Option membership stays a custom `validate()` of kind `customFieldOption`, reusing `isOptionMember`. The component already has a translated message for it.
- `scale` stays non-blocking (the backend rounds it).
- The required asterisk keeps reading `definition.required`, not field metadata.

### D7 — The JSDoc states the real reason

The class JSDoc replaces the "Why plain signals" paragraph. Its claim that `form()` cannot depend on a not-yet-bound input and that the fix needs a lazy `computed` is not the real blocker. The real reason is NG8118: reading an `input.required()` while fields are initialized fails at compile time, and enumerating the definition ids in a `form()` schema would need exactly that. `applyEach` over a record avoids enumerating keys, so no input is read at construction. Declaring a field for a key that does not exist yet does NOT fail (measured), and the doc must not claim it does. The JSDoc and its `@example` then describe the presentational contract (D1): the host owns the record, the schema, the gate and the submission.

### D8 — Payload never carries the raw record

Once `customFieldValues` is in the model, spreading `this.model()`, `rest` or `createOnlyRest` would put the raw `Record` into the payload. That happens in the translation branch that emits `{}`, and in any branch where the spread comes after the key.

`submit()` therefore destructures the record out of the model once, at the top, before any other destructuring, and every branch spreads the remainder. This is a structural fix at the source, not a filter on the output. A generator test asserts that no rendered `save.emit` payload spreads a value that still contains `customFieldValues`, and the typecheck test catches a type mismatch against the aggregate.

### Test strategy and runners

- Component and `lib/`: TDD with `pnpm --filter aurora-front test -- src/@aurora/components/custom-field-capture-form`. Tests are red first, and the D3 characterization test is the very first one. `lib/` functions get unit specs. The component spec mounts a minimal host that owns a `form()` with `applyEach`, and asserts validity, errors, the disabled subtree and late or vanishing keys through the host form.
- Generator: TDD on the `.eta` templates through `pnpm cli:test`, after `pnpm --dir packages/cli install` once per worktree. The existing string and typecheck tests are updated first to the new contract (red), then the templates change (green). The ambient stubs gain `applyEach`, `validate`, `FieldTree` and the new `@aurora` exports, and drop the removed component members.
- Fixture forms are generated output. They are regenerated, never TDD'd, and verified by `pnpm --filter aurora-front build`, which is the only step that compiles templates and would surface NG8118.

## Risks / Trade-offs

- [The union entry type makes `[formField]` bindings and bounded validators need casts] → The casts stay local to each `@case` and inside the entry schema. No `as unknown as` crosses a module boundary.
- [A custom control does not reflect `disabled()` from `[formField]`] → Visual check on the parent translation screen (D2). Keep the `<fieldset>` wrapper only if a control fails.
- [Sticky dirty changes the observable Save state after a revert] → Accepted (D5). It is documented in the spec as a requirement, so a reviewer does not flag it as a regression.
- [The regen of fixture shells produces unrelated drift] → Reconcile per `catalyst-cli`, weighing relevance first. Drift unrelated to this change is not adopted as a rider.
- [T-179 edits the same component] → Whichever lands second rebases. No shared abstraction is introduced for it.

## Migration Plan

There is no data migration. The rollout is a single PR:

1. `lib/` functions and the component.
2. Templates and generator tests.
3. `pnpm cli:build` and a fixture regen with `--force`.
4. The packager mirror regen (`node scripts/packager/publish.mjs`).

Rollback is a revert of the PR. Nothing persisted changes shape.
