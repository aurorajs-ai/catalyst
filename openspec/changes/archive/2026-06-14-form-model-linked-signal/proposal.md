# Proposal: form-model-linked-signal

## Why

The generated Angular form components hold their Signal Forms model in a plain
`signal(...)` that is hydrated imperatively from `initial()` by a
`constructor() { effect(() => { ... model.set(...) }) }` block. This is the
classic "writable state derived from a source signal" shape — and Angular 22
ships a first-class primitive for exactly that: `linkedSignal`.

The current pattern has three costs:

- **It is imperative where it could be declarative.** The model's value IS a
  function of `initial()`. Expressing it as a side-effecting `effect` that
  reaches back into the same component to `model.set(...)` hides that
  data-flow behind a manual write. A reader has to trace the constructor to
  understand that the model derives from `initial()`.
- **It costs a constructor.** The form component is a dumb leaf; the ONLY reason
  it owns a constructor is to run this one effect. `linkedSignal` removes the
  constructor entirely.
- **It imports `effect` and `signal` to do what one `linkedSignal` does.** The
  `effect` import exists solely for hydration; `signal` is needed only for the
  model (and, separately, for `activeTab` in tabs mode).

The effect body in BOTH form templates contains EXCLUSIVELY `model.set({...})` —
no logging, no second signal, no conditional side effect beyond the
`if (!init) return` guard. That makes it a mechanical, fully reversible swap to
`linkedSignal`, with no behavior change in the flows that actually run (see the
null-source note in `design.md`).

This is a Framework-mode refinement of the generator `.eta` templates. It is
narrow and self-contained: it touches the two form templates, drops two imports,
removes the constructor, and updates two stale spec requirements. It propagates
to every emitted form (~14 across the consuming repo) as a `.origin` proposal on
the next regen.

## What Changes

- **MODIFIED** — `__module_name__-form.component.ts.eta` and
  `__module_name__-form-embed.component.ts.eta`: the model declaration changes
  from `protected readonly model = signal<{...}>({ ...defaults })` plus a
  `constructor() { effect(() => { const init = this.initial(); if (!init) return; this.model.set({ ...projections }) }) }` block, to a single declarative
  `protected readonly model = linkedSignal<{...}>(() => { const init = this.initial(); return { ...projections }; })`.
- **MODIFIED** — the constructor block is REMOVED from both templates. The
  `linkedSignal` computation is the only place `initial()` is read for
  hydration.
- **MODIFIED** — the projection body becomes null-safe on the source. The
  current effect guards with `if (!init) return`, so its projections may read
  `init.<field>` directly. `linkedSignal` has no early return — `init` can be
  `null` (new mode) — so every projection coalesces the source itself:
  `init?.<field> ?? <default>` for scalars, `(init?.<field> ?? []).flatMap(...)`
  for scalar-array and m2m. Same projection logic, one extra `?` on the source
  read.
- **MODIFIED** — the Angular core import array: `effect` and `signal` are
  dropped, `linkedSignal` is added. `signal` is re-added ONLY for tabs mode
  (`activeTab = signal<string>(...)`), so the import line becomes
  `['Component', 'input', 'linkedSignal', 'output']` with
  `if (useFormTabs) angularCoreItems.push('computed', 'signal')`.
- **PRESERVED** — the public component contract (`initial`, `mode`, `save`,
  `cancel`, per-relation `<rel>Options`, `parentValue` for embed, `submit()`)
  is byte-for-byte unchanged. `linkedSignal` returns a `WritableSignal<T>`,
  which is exactly what `form()` from `@angular/forms/signals` already consumes;
  no cast, no signature change.
- **PRESERVED** — the m2m read-to-write projection (`init.<plural>: T[]` →
  `<singular>Ids: string[]`), the scalar-array null-filter, and every default
  literal. The mapping moves verbatim from the effect body into the
  `linkedSignal` computation.
- **PRESERVED** — the Signal Forms `form()` schema, validators, tabs
  (`activeTab`, per-tab `*HasErrors` computeds, `findFirstTabWithErrors`), and
  `submit()`.

## Capabilities

### New Capabilities

(none — this is an internal authoring change to how the form model is hydrated.
No new generator capability; all emission rules stay under
`frontend-module-generator`.)

### Modified Capabilities

- `frontend-module-generator`: two requirements re-derive against the
  `linkedSignal` computation. The requirement currently titled "Form effect
  projects m2m read shape to FormControl write shape on edit" describes a
  `effect(() => { ... signalForm.reset(init); })` block that no longer exists
  in the templates (the body was already a `model.set(...)`, not a
  `signalForm.reset(...)`); it is updated to describe the declarative
  `linkedSignal` projection. The requirement "Form component receives one
  `<rel>Options` input per relational property" references "the constructor
  `effect`" for its scalar-array null-filter scenario; it is updated to
  reference the `linkedSignal` computation body and the null-safe-on-source
  projection.

## Impact

**Codegen surface affected:**

- `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`
  — primary template; model declaration (lines ~338-346), constructor + effect
  block (lines ~371-392), and the core-import array (line ~157). Carries the
  m2m projection branch.
- `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta`
  — embed template; model declaration (lines ~338-346), constructor + effect
  block (lines ~371-387), and the core-import array (line ~168). Scalar-array
  null-filter only (no m2m — `allowManyToManyRelationShip: false`).

**Generator helpers affected:**

- None. `getPickModelDefault` and `getControlValueType`
  (`src/generator/domain/property-pick-model.ts`) are unchanged — the defaults
  and the model value type are the same; only the place that consumes them
  (`linkedSignal` body vs `signal` default + effect) moves.

**Spec affected:**

- `openspec/specs/frontend-module-generator/spec.md` — two MODIFIED
  requirements (the m2m projection requirement ~line 1447 and the `<rel>Options`
  requirement ~line 468/472). Both are stale relative to the SHIPPED Signal
  Forms templates and are brought current with the `linkedSignal` shape.

**Tests affected:**

- `test/codegen/frontend/one-to-one.test.ts` — `captureSignalForm()` uses the
  regex `/model = signal<([\s\S]*?)\n {2}\}\);/`. It will NOT match
  `model = linkedSignal<...`; the regex must be updated to `linkedSignal<`.
  This is the natural red test. Add a guard that the emitted form contains NO
  `effect(` and NO `constructor()`.
- `test/codegen/frontend/scalar-array-options-input.test.ts` — test `(c)`
  asserts the exact projection string `(init.scopeOptions ?? []).flatMap((v) =>
  (v != null ? [v] : []))` inside the effect. Under `linkedSignal` the source
  read becomes null-safe — `(init?.scopeOptions ?? []).flatMap(...)` — so this
  assertion must be updated to the `init?.` form. The `flatMap` projection
  itself is unchanged.

**Consumer effect (regen across the solution repo):**

- Regenerating any module with a form rewrites that form component's model
  declaration and removes its constructor. The `.origin` diff is small and
  mechanical (one declaration block + one constructor removed + two import
  symbols). Expected resolution: `catalyst origin accept` per file. ~14 forms
  in the `aurora-catalyst/frontend` consuming repo.
- Modules with custom form BODIES are unaffected — this change does not touch
  `form-body.eta` or any field/relationship partial. Custom bodies sit in
  preservation regions inside the template body, not in the model declaration.

**Out of scope (NOT touched by this change):**

- `form-body.eta`, `view-frame.eta`, `dialog-frame.eta`, `field-label.eta`, and
  every `partials/fields/*.eta` / `partials/relationships/*.eta` — the field
  bindings, frame, and buttons are unchanged.
- The Signal Forms `form()` call, validator emission
  (`property-validators.ts`), `getSignalFormValidators` /
  `getSignalFormValidatorNames` — unchanged.
- Tabs emission (`activeTab`, `*HasErrors` computeds,
  `findFirstTabWithErrors`) — unchanged except that `signal` is now imported
  only when tabs are present.
- The detail/list shell components, `useAggregateShell`, routes, columns, the
  data-table layer, the GraphQL boundary, and all backend templates.
- The orphaned stub change `openspec/changes/migrate-codegen-to-signal-forms/`
  — see `design.md` "Relationship to the migrate-codegen-to-signal-forms stub".
  This change does NOT repurpose, archive, or delete it; that disposition is
  left to the user.

**Dependencies / sequencing:**

- DEPENDS on Angular 22 being the target (it is — `linkedSignal` is stable in
  Angular 22, the project's framework version). No other change ordering.
- DISJOINT from `barrel-export-hierarchy` (archived 2026-06-14): that change
  touched the detail component's cross-module import; this change touches the
  form components' model declaration. No overlap.
