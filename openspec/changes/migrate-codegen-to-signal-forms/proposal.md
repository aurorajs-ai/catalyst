## Why

Angular Signal Forms stabilizes in Angular 22 (planned within ~4 weeks of this proposal). Today's codegen, built on the legacy `ReactiveFormsModule` (`FormBuilder` / `FormGroup` / `FormControl`), is forced into a series of workarounds because `FormControl.value` is a mutable property, not a signal — incompatible with the OnPush + zoneless model the rest of the runtime already uses. Each new widget family that does not pass through `formControlName` (the Aurora search-select wrappers, `<aurora-grid-select-element>`, future widgets) adds a fresh patch (`[value]/(valueChange)` plumbing, `valueChanges → markForCheck()` bridge, manual `markAsDirty`/`markAsTouched`). The accumulated drift makes the form-component template the most fragile artifact in the codegen.

Signal Forms removes the root cause: form value, touched, dirty and errors all become signals, so OnPush + zoneless detect changes natively without bridges. This proposal records the intent and inventory of patches that will disappear, so that when the migration starts the scope is delimited.

This proposal is a **shell** — it captures the migration's motivation, scope, and patch inventory at the proposal stage only. `design.md`, `specs/`, and `tasks.md` will be authored when Angular 22 ships and the Signal Forms API surface is final, so the design decisions land against a stable target.

## What Changes

**Scope intent (final shape to be confirmed in `design.md`):**

- **BREAKING** — Form components emit Signal Forms API (`form<T>(initialValue, options)`, `field.value()`, `field.touched()`, `field.errors()`) instead of `FormBuilder` / `FormGroup` / `FormControl`. Public component I/O (`initial`, `mode`, `save`, `cancel`, per-relation `<rel>Options`) is preserved — the change is internal to the form component plus its surrounding partials.
- **BREAKING** — `form-body.eta` and all `partials/form/*.eta` and `partials/relationships/*.eta` migrate from `formControlName=` / `[value]=` / `(valueChange)=` bindings to the signal-form-native equivalents (exact directive names to be confirmed against the stable API in `design.md`).
- **REMOVED** — `inject(ChangeDetectorRef)` and the bridge `signalForm.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.cdr.markForCheck())` disappear from every form component. Signal Forms' value signals make the binding reactive natively.
- **REMOVED** — The `effect(() => { ... signalForm.reset(...) ... })` block collapses to direct signal assignment (set / patch) inside an effect, without the projection wrapper for m2m. The m2m read-to-write projection logic stays (the GraphQL boundary still emits denormalized read shape and accepts normalized write shape — see `support-many-to-many-form-widgets`).
- **REMOVED** — `(valueChange)="signalForm.controls['x'].setValue($event); signalForm.markAsDirty()"` and `(touched)="signalForm.controls['x'].markAsTouched()"` redundancy on the Aurora wrapper widgets. With Signal Forms the wrapper exposes a signal-bindable surface that handles touched/dirty automatically.
- **REMOVED** — The distinction between "value-bound widgets" and "formControlName-bound widgets" in the form-component template (`hasValueBoundWidget` and related branches). Every widget becomes signal-bound; the dichotomy disappears.
- **MODIFIED** — Validators emission (`getValidators` in `src/generator/domain/property-validators.ts`) targets Signal Forms' validator signature (function over a field context) instead of `Validators.required` / `Validators.maxLength` / `arrayMinLengthValidator`. The custom `arrayMinLengthValidator` is re-implemented against the new signature; semantics preserved.
- **PRESERVED** — `ToOptionsPipe` (introduced by `introduce-to-options-pipe`). The pipe is API-agnostic; the binding becomes `[options]="<rel>Options() | toOptions:'<displayFieldExpr>'"` regardless of form API.
- **PRESERVED** — `itemLabelOf` for `<hlm-select>` / `<hlm-select-multiple>`. Unrelated to form API.
- **PRESERVED** — `AURORA:FORM-FIELDS-START/END` preservation regions. Custom form bodies survive the migration; users adapt their bodies to the new bindings in a one-off `.origin` review when regenerating after this change.
- **PRESERVED** — The dumb-leaf form-component contract: `initial`, `mode`, `save`, `cancel`, per-relation inputs. The shell still owns mutations.

## Reference implementation (empirical — discovered 2026-05-30)

The canonical Signal Forms + spartan/ui integration already exists in `spartan-ng/spartan-agoge` (Spartan's official "training ground" repo): one demo per control plus a multi-control form, on `@angular/core@^21.2` + `@spartan-ng/brain@0.0.1-alpha.683`. These observations resolve, ahead of `design.md`, the "exact directive names" deferred in _What Changes_ and the wrapper-integration shape deferred in _Impact_.

| Control                                       | Signal Forms binding                                                                          | Codegen impact                                            |
| --------------------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `<input hlmInput>` / `<textarea hlmInput>`    | `[formField]="form.x"`                                                                         | direct swap from `formControlName`                        |
| `<hlm-select [itemToString]>`                 | `[formField]="form.x"`                                                                         | direct + must emit `itemToString`                         |
| `<hlm-radio-group>`                           | `[formField]="form.x"` (on the group)                                                          | direct                                                    |
| `<hlm-switch>` / `<hlm-checkbox>` (boolean)   | `[formField]="form.x"`                                                                         | direct                                                    |
| `<hlm-checkbox>` (array `string[]`)           | manual `[checked]="form.x().value().includes(id)"` + `(checkedChange)` + `form.x().value.update(...)` + `form.x().markAsTouched()` | **special-case partial** — N checkboxes cannot bind to one array field via a directive |

Consequences for this change:

- The "exact directive names" deferred in _What Changes_ are empirically `[formField]` (Angular's `FormField` directive) on **every** control. For the Aurora search-select wrappers this means implementing Angular's `FormValueControl` / `FormCheckboxControl` interface so `[formField]` binds directly — this favors the "signal-bindable surface" option and **rules out** the `bindField` input and the CVA interop alternatives floated in _Impact_.
- Errors are uniform across every field: `@for (e of form.x().errors(); track e) { <hlm-field-error [validator]="e.kind">{{ e.message }}</hlm-field-error> }`. The codegen emits one shape, not per-widget branches.
- Validators move to the declarative schema callback: `form(model, (path) => { required(path.x, { message }); minLength(path.y, 1, { message }); ... })`. Confirms the `property-validators.ts` re-target in _What Changes_.
- Submission: `[formRoot]="form"` (auto `novalidate` + `preventDefault` + `submit()`) or manual `<form novalidate (submit)>` + `submit(this.form, async () => {})`. Reset: `form().reset({ ...defaults })`.
- Field structure: `HlmFieldImports` (`HlmField` + `HlmFieldContent`/`Description`/`Error`/`Group`/`Label`/`Legend`/`Separator`/`Set`/`Title`). `hlmFieldLabel` auto-wires `for` to the control `id` when label and control share an `HlmField` — the form-body partial no longer emits explicit `for=` for the simple case.

Reference files: `src/app/pages/forms/signal-forms--{input,textarea,select,checkbox,switch,radio-group,complex}.demo.ts` and `libs/ui/field/` in `spartan-ng/spartan-agoge`.

## Capabilities

### New Capabilities

(none — Signal Forms is a runtime API choice, not a new generator capability. All emission rules continue to live under `frontend-module-generator`.)

### Modified Capabilities

- `frontend-module-generator`: every requirement that mentions `FormBuilder`, `FormGroup`, `FormControl`, `formControlName`, `valueChanges`, `markAsDirty`, `markAsTouched`, `Validators.*`, `signalForm.reset(...)`, `[value]/(valueChange)` on Aurora wrappers, `inject(ChangeDetectorRef)`, or `hasValueBoundWidget` re-derives against Signal Forms. Includes the form-component contract requirement, the search-select-family requirements (post `introduce-to-options-pipe`), the m2m widget requirements (post `support-many-to-many-form-widgets`), the resolver requirement (shell consumes the form differently), and the shell frame partials.

## Impact

**Codegen surface affected:**

- `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta` — root of the migration.
- `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta` and `__module_name__-list.component.ts.eta` — minor (the shells consume `save`/`cancel` outputs, but the binding to the form is unchanged).
- `src/templates/codegen/partials/form/form-body.eta` — directive bindings change.
- `src/templates/codegen/partials/form/view-frame.eta` and `dialog-frame.eta` — `f.submit()` invocation stays; surrounding markup adjusts if the template ref shape changes under Signal Forms.
- `src/templates/codegen/partials/form/field-label.eta` — `aria-required` rule moves to a signal-based read of the field's required state if Signal Forms exposes it; otherwise unchanged.
- All `src/templates/codegen/partials/fields/*.eta` (every basic-type field partial) — bindings change.
- All `src/templates/codegen/partials/relationships/*.eta` (8 partials, post `support-many-to-many-form-widgets`) — bindings change.
- `src/generator/domain/property-validators.ts` — validator emission targets new API.
- `src/generator/domain/property-pick-model.ts` — pickModel defaults for the form initial value object adapt if Signal Forms uses a different shape for initial state.

**Generator helpers affected:**

- Any helper that emits `formControlName=` strings or `signalForm.controls['x']` lookups.
- Any helper that decides `hasValueBoundWidget` / `hasFormControlNameWidget` branches.

**Runtime / Aurora frontend lib affected:**

- The four Aurora search-select wrappers (`au-search-select`, `au-multiple-search-select`, `au-async-search-select`, `au-async-multiple-search-select`) gain Signal Forms compatibility. Final shape (a `bindField` input, a CVA-like interop, or whatever Angular 22 ships as the canonical wrapper integration) is a `design.md` decision.
- `<aurora-grid-select-element>` and `<au-grid-select-multiple-elements>` (when un-deferred per `support-many-to-many-form-widgets`) follow the same wrapper integration story.
- `arrayMinLengthValidator` (currently at `aurora-catalyst/frontend/src/@aurora/validators/array-min-length.validator.ts`) — rewritten to Signal Forms validator signature.
- `useAggregateShell` composable — if its `save()` consumed `FormGroup.value`, it now consumes the form's `.value()` signal read; surface stays the same.

**Tests affected:**

- Every generator snapshot / integration test that asserts on form-component output.
- New unit tests covering signal-form-native validators emission.
- Aurora frontend wrappers' tests adapt to the new integration.

**Operational impact:**

- A full regen sweep across every bounded context with at least one form will produce `.origin` proposals on every form component. The `.origin` diff is large but mechanical. Expected resolution: `catalyst origin accept` per file.
- `iam/account` (hand-authored per project memo, never regenerated) requires a manual one-pass migration after the change lands. The migration script / playbook for that file lives in the change's eventual `archive-memo.md`.
- Modules with custom form bodies (`AURORA:FORM-FIELDS-START/END` populated by the user) need a one-off body audit — the preservation region keeps the body byte-for-byte, so old `formControlName="x"` bindings survive even though the surrounding generated code switched. Custom bodies will need a hand pass to align with the new API. This is the largest user-facing operational cost of this migration.

**Out of scope (NOT touched by this change):**

- The GraphQL boundary (`*.graphql.ts`, resolvers, mutations) — unchanged.
- The Sequelize repository hooks (`createdAggregateHook`, `updatedByIdAggregateHook`) — unchanged.
- The `aurora.types.ts` codegen-from-GraphQL — unchanged.
- The data-table layer (`<au-data-table>`, columns factories, cells) — unrelated to form API.
- Routes emission (codewriter, not Eta) — unchanged.
- Preservation regions semantics (lockfile hashing, region merge) — unchanged; the migration triggers a `.origin` review per file but the region mechanism itself is API-agnostic.
- Backend modules (NestJS handlers, command/query CQRS, OAS contracts) — unchanged.

**Dependencies / sequencing:**

- This change DEPENDS on `introduce-to-options-pipe` landing first (or the migration absorbs it). The pipe is API-agnostic, so once it ships it survives Signal Forms unchanged.
- This change DEPENDS on `support-many-to-many-form-widgets` landing first (or the migration absorbs the m2m widget surface). The current m2m projection lives in the legacy `effect() + reset()` block; under Signal Forms the projection lives in a different shape but the semantics (read shape ↔ write shape) are identical.
- This change does NOT depend on a `ControlValueAccessor` migration of the Aurora wrappers. The CVA path was considered and rejected — Signal Forms is the destination, and an intermediate CVA migration would be ~4 weeks of throwaway work.
- This change is gated by **two** releases, not one: (1) Angular 22 stable — Signal Forms leaves developer preview; AND (2) `@spartan-ng/brain` ships Signal-Forms-capable controls (`hlm-select` / `hlm-checkbox` / `hlm-switch` / `hlm-radio-group` implementing the `FormField` interface) out of alpha — the reference uses `0.0.1-alpha.683`, and that support is not yet in `spartan/ui` main. Angular going stable does NOT by itself make the Spartan controls bindable; starting the design before gate (2) means the wrappers have no stable surface to bind `[formField]` against.

**Risks (to flesh out in `design.md`):**

- Signal Forms API surface drift between developer preview and stable. Mitigation: defer `design.md` until Angular 22 ships.
- Migration playbook for hand-authored `iam/account`. Mitigation: budget explicit task in the implementation plan.
- Custom-region body audit at user sites. Mitigation: ship release notes with concrete before/after examples.
- Spartan control support for Signal Forms is alpha (`@spartan-ng/brain@0.0.1-alpha.683`) and currently lives only in `spartan-agoge`, not in `spartan/ui` main. Mitigation: gate the design/implementation on a **stable** Spartan release exposing the `FormField`-bindable controls, not merely on Angular 22 shipping (see _Dependencies / sequencing_).
