# Design: form-model-linked-signal

## Context

Both generated form templates already use Angular 22 Signal Forms. The model
that backs `form()` is declared as a plain writable signal and hydrated by a
constructor effect:

```ts
// __module_name__-form.component.ts.eta — lines ~338-346, ~371-392 (verified)
protected readonly model = signal<{
  name: string;
  applicationIds: string[];
  // ...
}>({
  name: '',
  applicationIds: [],
  // ...
});

readonly signalForm = form(this.model, (path) => { /* validators */ });

constructor() {
  effect(() => {
    const init = this.initial();
    if (!init) return;
    this.model.set({
      // scalar:        name: init.name ?? '',
      // scalar-array:  scopeOptions: (init.scopeOptions ?? []).flatMap((v) => (v != null ? [v] : [])),
      // m2m:           applicationIds: (init.applications ?? []).flatMap((item) => (item?.id ? [item.id] : [])),
    });
  });
}
```

The effect body is PURE model hydration — it contains nothing but the
`model.set({...})`. The `if (!init) return` guard short-circuits the set when
`initial()` is null (new mode), leaving the model at the signal's construction
defaults.

`form()` from `@angular/forms/signals` requires a `WritableSignal<T>`.
`linkedSignal` returns a `WritableSignal<T>`. So the model can be expressed as a
`linkedSignal` whose computation derives the model value from `initial()`,
collapsing the construction defaults AND the hydration effect into one
declarative source — and removing the constructor.

The embed template (`__module_name__-form-embed.component.ts.eta`) is
structurally identical, with two differences that DO NOT affect this change:
it excludes m2m controls (`allowManyToManyRelationShip: false`, so its effect
has no m2m branch — only scalar and scalar-array), and it injects the parent FK
at submit via `parentValue()` (in `submit()`, not in the model hydration). The
model-declaration swap is the same for both.

## Goals / Non-Goals

**Goals:**

- Replace the `signal(...) + constructor + effect(() => model.set(...))` model
  hydration with a single declarative `linkedSignal(() => ...)` in both form
  templates.
- Remove the constructor from both form components (it existed only for the
  hydration effect).
- Drop the now-unused `effect` import; drop `signal` from the unconditional core
  import and re-add it ONLY for tabs mode.
- Keep the public component contract, the `form()` schema, validators, tabs, and
  `submit()` byte-for-byte unchanged.
- Bring the two stale `frontend-module-generator` spec requirements current with
  the `linkedSignal` shape.

**Non-Goals:**

- Migrating field/relationship bindings, the frame partials, or the
  field-label partial — out of scope; this change touches only the model
  declaration and the imports it implies.
- Changing default literals or the model value type
  (`property-pick-model.ts`) — they are reused verbatim.
- Touching `useAggregateShell`, the shells, routes, or any backend artifact.
- Repurposing, archiving, or deleting the
  `migrate-codegen-to-signal-forms` stub change (see the dedicated section
  below).

## Decisions

### D1 — `linkedSignal(() => ...)` replaces `signal(...) + constructor effect`

The model becomes:

```ts
protected readonly model = linkedSignal<{
  name: string;
  applicationIds: string[];
  // ...
}>(() => {
  const init = this.initial();
  return {
    name: init?.name ?? '',
    scopeOptions: (init?.scopeOptions ?? []).flatMap((v) => (v != null ? [v] : [])),
    applicationIds: (init?.applications ?? []).flatMap((item) => (item?.id ? [item.id] : [])),
    // ...
  };
});
```

The explicit generic `linkedSignal<{...}>(...)` preserves the model's TYPE block
(the `<...>` between `signal` and `(`) exactly as the current `signal<{...}>`
declaration carries it — so the model type stays in lockstep with the
`form()` schema and the validators, as the template comment already requires.
The body returns the SAME object the effect used to `set`, with one change to
the source read (D2).

**Why `linkedSignal` and not `computed`:** `form()` needs a `WritableSignal`.
`computed` is read-only; `linkedSignal` is writable. Signal Forms writes back
into the model as the user types — a `computed` would break binding. This is the
only correct primitive for "writable state seeded from a source signal."

**Why no cast:** `linkedSignal<T>(...)` is `WritableSignal<T>`. `form()` already
consumed the `signal<T>(...)` `WritableSignal<T>`. The type is identical; the
existing `form(this.model, ...)` call is unchanged and needs no cast.

### D2 — The projection coalesces the SOURCE (`init?.`), not just the field

The current effect guards with `if (!init) return`, so inside the body `init` is
non-null and the projections read `init.<field>` safely. `linkedSignal` has NO
early return — when `initial()` is `null` (new mode) the computation still runs
and `init` is `null`. Reading `init.<field>` would throw / fail strict-null
checks. So every projection coalesces the source itself:

| Field kind            | Effect body (today)                                          | `linkedSignal` body (target)                                 |
| --------------------- | ----------------------------------------------------------- | ------------------------------------------------------------ |
| scalar                | `name: init.name ?? ''`                                      | `name: init?.name ?? ''`                                     |
| scalar-array widget   | `scopeOptions: (init.scopeOptions ?? []).flatMap(...)`      | `scopeOptions: (init?.scopeOptions ?? []).flatMap(...)`      |
| m2m (primary form)    | `applicationIds: (init.applications ?? []).flatMap(...)`    | `applicationIds: (init?.applications ?? []).flatMap(...)`    |

The `?? <default>` and the `flatMap` null-filters are unchanged. The ONLY
difference is one `?` on the source read. When `init` is `null`, every field
falls back to its default — which is precisely the construction-defaults state
the `signal<{...}>({ ...defaults })` used to provide. The defaults come from
`getPickModelDefault` (`''`, `false`, `null`, `[]`), unchanged.

### D3 — Imports: drop `effect`, conditionalize `signal`, add `linkedSignal`

Today (both templates):

```ts
const angularCoreItems = ['Component', 'effect', 'input', 'output', 'signal'];
if (useFormTabs) angularCoreItems.push('computed');
```

`signal` is used by TWO things: the model (dropped — now `linkedSignal`) and, in
tabs mode only, `activeTab = signal<string>(...)`. `effect` is used ONLY by the
hydration effect (dropped). So:

```ts
const angularCoreItems = ['Component', 'input', 'linkedSignal', 'output'];
if (useFormTabs) angularCoreItems.push('computed', 'signal');
```

`signal` MUST stay available in tabs mode — `activeTab` still needs it. A module
without tabs no longer imports `signal` at all (zero dead imports). The import
list is kept alphabetically ordered to match the existing `importManager`
output and avoid spurious diff churn.

### D4 — Remove the constructor entirely

The constructor's only statement was the hydration effect. With the effect gone,
the constructor is empty and is removed from both templates (the `constructor() {
... }` block at lines ~371-392 in the primary template, ~371-387 in the embed).
The form component is a dumb leaf with no other constructor need.

### D5 — Whitespace discipline (eta-templating)

The model declaration and the (removed) constructor are emitted by `<% for %>`
loops over `emittedFields` with `<% -%>` / `<%_ _%>` trim tags. The swap keeps
the same loop structure: a `linkedSignal<{ ... type lines ... }>(() => { const
init = this.initial(); return { ... projection lines ... }; });` block where the
type-lines loop and the projection-lines loop reuse the existing two loops
(today: the `signal<{...}>` type loop and the `model.set({...})` projection
loop). Control-only lines (`for`/`if`/`}`) use `<% -%>`; no comment or control
tag may leave a blank line. The generated output must read as hand-written —
verify the rendered form has no stray blank line where the constructor used to
be. Run `npm run format -- <file>` posture applies to any regenerated consuming
file, but the TEMPLATE itself is validated by the existing Mocha render tests,
which assert against the rendered string.

### D6 — Behavioral equivalence in practice (the null-source note)

There is ONE semantic difference between the two patterns, and it is benign:

- **Today:** when `initial()` transitions to `null`, the effect's `if (!init)
  return` leaves the model at whatever it currently holds (it does NOT reset).
- **`linkedSignal`:** when `initial()` becomes `null`, the computation re-runs
  and the model resets to defaults.

In the real flows the form is used in, `initial()` goes `null` (new) → value
(edit hydrate) → save, and never transitions back to `null` while mounted (a new
component instance is created per route entry). So the two behaviors are
observationally identical in every flow the codegen targets. Where they DO
differ — a hypothetical `initial()` → `null` while mounted — the `linkedSignal`
behavior (reset to the new-mode defaults) is arguably MORE correct than the
stale-retain behavior of the guarded effect. This is recorded here so a future
reader does not mistake the difference for a regression.

## Relationship to the migrate-codegen-to-signal-forms stub

`openspec/changes/migrate-codegen-to-signal-forms/` is an UN-archived,
UN-applied change with a `proposal.md` (shell) and a `.openspec.yaml`, no
`design.md` / `specs/` / `tasks.md`. Its premise — migrating the codegen FROM
legacy `ReactiveFormsModule` (`FormBuilder` / `FormGroup` / `FormControl`) TO
Signal Forms — has ALREADY SHIPPED: the live templates use `form()`,
`FormField`, `submit()`, and the model signal. The stub's body therefore
describes a state of the world that no longer exists.

That stub's "What Changes" even anticipates this very effect collapse — but
with a DIFFERENT target: it says the `effect(() => { ... signalForm.reset(...)
})` block "collapses to direct signal assignment (set / patch) inside an effect,
WITHOUT the projection wrapper for m2m." Two facts make that line obsolete: (1)
the templates already collapsed `reset()` to `model.set()` AND kept the m2m
projection (it was never dropped); (2) this change goes one step further than
the stub envisaged — to `linkedSignal`, which removes the effect AND the
constructor, while STILL keeping the projection.

Decision: this change does NOT repurpose, edit, archive, or delete the stub. It
is a distinct, narrower, already-actionable refinement against the live (already
Signal-Forms) templates, whereas the stub is a broad, now-stale migration shell.
Cleaning up or formally closing the stub is a separate disposition for the user
to make. This is flagged, not actioned.

## Rejected alternatives

### A1 — Keep `signal` + effect, only rename `reset` references in the spec

Just fix the two stale spec requirements (the spec mentions `signalForm.reset`,
the templates use `model.set`) and leave the imperative pattern. Rejected: it
documents the status quo without taking the available improvement. The
constructor + effect is the only reason this dumb leaf has a constructor;
`linkedSignal` is the idiomatic Angular 22 expression of derived writable state
and removes real surface (a constructor, two imports, a manual write). The spec
sync is necessary either way; doing it WITH the `linkedSignal` swap is the same
spec edit aimed at the correct target.

### A2 — `computed` for the model

Rejected: `form()` requires a `WritableSignal`; `computed` is read-only. Signal
Forms must write back into the model as the user edits. `computed` would make
the form non-editable.

### A3 — `linkedSignal` with the `{ source, computation }` two-arg form

`linkedSignal` has a richer overload `linkedSignal({ source, computation,
equal })` that gives the computation the PREVIOUS value. Rejected: this form has
no previous-value dependency — the model is purely a function of `initial()`.
The single-callback form `linkedSignal(() => ...)` is the smallest, clearest
expression. The two-arg overload would add ceremony for no behavior.

### A4 — Drop the `if (!init)` semantics by keeping an effect guard

Keep an effect that early-returns on null but still `set`s. Rejected: that is
the current pattern; the whole point is to remove the constructor + effect. The
null-source behavior difference (D6) is benign and, where it differs, more
correct.

## Risks / Trade-offs

- **[`captureSignalForm()` regex breaks]** → INTENDED red signal. The regex
  `/model = signal<.../` will not match `linkedSignal<`. Update it to
  `linkedSignal<` in `one-to-one.test.ts`; this is the TDD red phase, not a
  regression.
- **[scalar-array projection assertion changes from `init.` to `init?.`]** →
  `scalar-array-options-input.test.ts` test (c) asserts the literal `(init.
  scopeOptions ?? []).flatMap(...)`. The null-safe source read makes it
  `(init?.scopeOptions ?? []).flatMap(...)`. Update the assertion. The
  `flatMap` body is unchanged, so tests (a), (b), (b2), (b3) stay green.
- **[Null-source semantic difference (D6)]** → Benign in every targeted flow;
  more correct where it differs. Documented, not mitigated away.
- **[Whitespace regression where the constructor was]** → Guard with the
  eta-templating trim discipline (D5); the existing render tests assert the
  emitted string, so a stray blank line surfaces in the diff and in any added
  "no `constructor()`" assertion.
- **[`pnpm build` needed for a dev-runner smoke of the consuming regen]** →
  Render tests under `test/**` run from `src/` with NO build. Per repo rule
  ("Never build after changes"), the template change is validated by the Mocha
  render tests; regenerating the consuming repo (which DOES need `dist/`) is the
  apply agent's call — flagged as a task note, not assumed here.

## Migration Plan

1. **Red tests** (`test/codegen/frontend/*`, Mocha + Chai, run from `src/`, no
   build): update `captureSignalForm()` in `one-to-one.test.ts` to expect
   `linkedSignal<`; add assertions that the rendered form contains NO `effect(`
   and NO `constructor()`. Update `scalar-array-options-input.test.ts` test (c)
   to the `init?.scopeOptions` form. See them fail RED before editing templates.
2. **Green** (templates): edit both form templates — swap `signal<{...}>({
   ...defaults })` + constructor effect for `linkedSignal<{...}>(() => { const
   init = this.initial(); return { ...null-safe projections }; })`; remove the
   constructor; update the core-import array (drop `effect`, conditionalize
   `signal`, add `linkedSignal`). Tests from step 1 go green.
3. **Import gate**: confirm a non-tabs module imports NEITHER `effect` NOR
   `signal`, and a tabs module imports `signal` (for `activeTab`) but NOT
   `effect`; `linkedSignal` present in both. Add/assert in tests.
4. **Spec sync**: apply the two MODIFIED requirements from
   `specs/frontend-module-generator/spec.md` onto the live spec.
5. **Regenerate the consuming repo's ~14 forms + reconcile** via `.origin`
   (`catalyst origin diff` / `accept`). This step needs `dist/` (the dev/prod
   runner resolves templates from `dist/templates/`), so it requires a build —
   the apply agent decides whether/when to build; it is NOT done as part of the
   template change.
6. **Verification gate**: one `/code-review` pass in fresh context over the
   diff (Medium tier). Judge TEST QUALITY: each new assertion must FAIL if the
   template reverted to `signal + effect`. Fix confirmed findings.

Rollback: revert the two templates and the import-array lines. Already-emitted
projects that regenerated keep working — `linkedSignal` is a valid
`WritableSignal`, the `form()` call is unchanged, and the public contract is
identical.

## Open Questions

(none — the primitive choice (`linkedSignal` vs `computed` vs the two-arg
overload) is resolved in D1/A2/A3; the null-safe source read is resolved in D2;
the null-source behavior difference is resolved as benign in D6; the stub
disposition is resolved as "flag, do not action" above.)
