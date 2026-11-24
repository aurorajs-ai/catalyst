## Context

The frontend module generator's relationship dispatch is broken in three layered
ways (see proposal). The smoke test of SPEC-08 (regenerate `iam/permission`,
which has `boundedContextId` declared as `webComponent.type: select`) made the
combined breakage visible: dialog wraps correctly but the dropdown never
renders. SPEC-09 fixes the breakage and extends the dispatch to the SPEC-06
component family.

Relevant current state observed in the codebase:

- `src/templates/codegen/partials/form/form-body.eta` line 77: filter drops
  every `id`-typed property before the dispatch loop. Predates SPEC-08.
- `form-body.eta` lines 117 and 119: `include('/partials/relationships/select-field', ...)`
  and `multiple-select-field` — neither file exists. Predates SPEC-08.
- `src/templates/codegen/partials/relationships/`:
  - Material legacy: `select-web-component.eta`, `multiple-select-web-component.eta`,
    `grid-elements-manager-web-component.eta`,
    `async-search-multiple-select-web-component.eta`,
    `grid-select-element-web-component.eta`,
    `grid-select-multiple-elements-web-component.eta`.
  - Spartan-migrated: none.
- `aurora-catalyst/frontend/src/@aurora/components/`: 4 Spartan components
  delivered by SPEC-06 (`async-select-search`, `grid-select-element`,
  `grid-select-multiple-elements`, `grid-elements-manager`).
- `aurora-catalyst/frontend/src/@aurora/lib/use-aggregate-shell.ts`: composable
  delivered by SPEC-08, used by both view and dialog shells. Today it only
  fetches the aggregate detail; SPEC-09 needs the resolver (not the composable)
  to handle option lists.
- `src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta`:
  already exists. Today it loads only the aggregate-by-id (or the paginated list
  for the index route). SPEC-09 extends it to also load relational options.

Out of scope (deferred):

- `grid-elements-manager` (one-to-many CRUD nested) → SPEC-10 (needs nested
  writes in core-back, verified missing).
- `catalyst-form-composer-auditor` skill sync → SPEC-11.

## Goals / Non-Goals

**Goals:**

- Dispatch all 5 read-only relational `webComponent.types` from `form-body.eta`
  to Spartan-migrated partials.
- Decouple presentation from data: the form is dumb regarding options
  (input signals only); the resolver loads them; the shell forwards.
- Zero regression for non-relational aggregates: pivot tables and flat aggregates
  produce the same output as pre-SPEC-09 (sans the bug fixes that didn't render
  anything anyway).
- Migrate Material legacy partials to Spartan as part of the rename, not as a
  separate parallel effort.

**Non-Goals:**

- `grid-elements-manager` partial (deferred — needs backend nested writes).
- Skill update (deferred — separate review surface).
- New schema fields. The dispatch reads existing `webComponent.type` values; no
  YAML changes.
- Automatic heuristics (e.g. "if relation has > 50 rows, use grid-select"). The
  YAML decides, period.
- Backwards compatibility shims for the renamed partials. Anyone still
  referencing `*-web-component.eta` paths from outside the generator was already
  broken (those files were never wired correctly).

## Decisions

### Decision 1 — Rename partials, drop legacy

**Chosen:** Final names under `src/templates/codegen/partials/relationships/`:
`select.eta`, `multiple-select.eta`, `async-search-select.eta`,
`grid-select-element.eta`, `grid-select-multiple-elements.eta`. Delete the
Material legacy partials in the same change. Update `form-body.eta` include
paths to match.

**Alternatives considered:**

- *Keep `-field` suffix.* Coherent with the broken paths in `form-body.eta`
  (would be a smaller diff there). Rejected — the suffix added no information,
  was inherited from a half-migration, and tying ourselves to it now would
  cement the inconsistency.
- *Keep `-web-component` suffix.* Same reasoning, plus it implies these are web
  components in the W3C sense (they aren't — they're Angular components).
- *Keep both for backwards compat.* Rejected — the legacy paths were never
  successfully wired (broken includes). Nothing to be backwards-compatible with.

**Rationale:** Cleanest possible naming, removes dead Material code in one
sweep, smallest mental model.

### Decision 2 — Form receives `<rel>Options` inputs, resolver loads them

**Chosen:** For each property with a relational `webComponent.type`, emit an
`input<TargetAggregate[]>()` on the form named after the relation's singular
name (`<relSingularName>Options`). The form is dumb regarding fetching — the
shell binds the input to a value the resolver pre-loaded. This is option A from
the explore-mode discussion (hilo 3).

**Alternatives considered:**

- *Single `[relations]` bag input.* `<au-form [relations]="{ boundedContext: [...], role: [...] }">`. Rejected — weak typing (Record<string, T>), harder for IDE autocomplete and refactors, no compile-time guarantee that all required option lists are passed.
- *Form fetches options itself via `useGraphqlList`.* Rejected — couples the
  form to Apollo, breaks the dumb-form contract from SPEC-08, makes embedding
  in `grid-elements-manager` (SPEC-10) harder, and duplicates work the resolver
  already does for the route.
- *Wrap each select in a smart "relationship-select" component that fetches
  internally.* Rejected — would require a new `@aurora` component (out of
  scope); also re-couples data fetching to the leaf widget, the very pattern we
  rejected at the form level.

**Rationale:** Strongest separation of presentation from data. The resolver is
the canonical pre-load point in the Aurora architecture; reusing it costs no
new infrastructure. Per-relation typed inputs play well with TypeScript and
make the form's contract self-documenting.

### Decision 3 — Resolver pre-loads options in parallel

**Chosen:** Extend the resolver template to issue option queries in parallel
with the aggregate-by-id query (e.g. `forkJoin([aggregate$, opts1$, opts2$])`)
and return a structured object (`{ item, <relSingularName>Options, ... }`) on
`route.snapshot.data`. The shell reads each `<rel>Options` and forwards.

**Alternatives considered:**

- *Sequential awaits.* Rejected — N+1 latency for free reason.
- *Lazy load options after the form mounts.* Rejected — form would render with
  empty dropdowns then re-render once options arrive; UX flicker, edge cases
  with `initial` already set when options arrive late, and complicates the
  contract (the form input would default to `[]` and "fill later").
- *Resolver doesn't change; shell fetches options on `ngOnInit`.* Rejected —
  same UX problem as lazy load, plus the shell becomes data-loader, blurring the
  separation we just established.

**Rationale:** Aggregate fetch and option lists have no ordering dependency.
Parallelism is the obvious win. The route already waits for resolvers — adding
more parallel calls is invisible to the user.

### Decision 4 — `select.eta` is wrapped in `<hlm-field>` for error consistency

**Chosen:** Each relationship partial wraps its widget in `<hlm-field>` +
`<label hlmFieldLabel>` so field-level validation messages render the same way
as for basic-type fields (varchar, int, etc.). The error rendering uses
`<hlm-field-error>` plus `validationMessage` pipe (already part of the form
template's optional imports).

**Alternatives considered:**

- *No `<hlm-field>` wrapper.* Rejected — visual inconsistency with the rest of
  the form. Spartan's `<hlm-field>` provides the layout, label alignment, and
  error slot that match the basic-type partials.

**Rationale:** Visual consistency. Adds one wrapper element per partial.

### Decision 5 — Dispatch order: relations BEFORE basic types

**Chosen:** `form-body.eta` checks `webComponent.type` for the 5 relational
values BEFORE checking `property.type`. A property with both `type: 'id'` and
`webComponent.type: 'select'` (the canonical FK case) is rendered as a select.

**Alternatives considered:**

- *Check `property.type` first.* Rejected — would need explicit case to skip
  `id` after the new filter relaxation; clutters the dispatch chain.
- *Add a property `isRelation` derived in the eta header.* Rejected — extra
  derivation step for no real benefit; the order itself is the simplest
  encoding of the precedence rule.

**Rationale:** Order encodes precedence. The relational dispatch is the more
specific test (looks at both type and webComponent); checking it first is the
correct precedence by convention.

### Decision 6 — Conditional imports include only what's used

**Chosen:** Form template's import builder (eta header section that builds
`importsArray`) gains 4 conditional branches:

```eta
const hasSelectField = renderedFields.some(p =>
  p.webComponent?.type === 'select' || p.webComponent?.type === 'multiple-select'
);
const hasAsyncSearchField = renderedFields.some(p => p.webComponent?.type === 'async-search-select');
const hasGridSelectElementField = renderedFields.some(p => p.webComponent?.type === 'grid-select-element');
const hasGridSelectMultipleField = renderedFields.some(p => p.webComponent?.type === 'grid-select-multiple-elements');
```

Each branch pushes the corresponding imports. The `renderedFields` filter
introduced in SPEC-08 (which excluded `select` and `multiple-select` types from
the basic-field count) is **rewritten** here: relational types are now
counted, but routed to their own conditionals.

**Alternatives considered:**

- *Import everything always.* Rejected — pivot tables would gain dead imports
  and Angular's lint warnings (NG8113 — same problem we fixed in SPEC-08).
- *Defer detection to runtime via `inject()`.* Rejected — overkill, and
  imports must be resolved statically anyway.

**Rationale:** Mirrors the pattern SPEC-08 introduced for basic-type imports.
Pivot tables stay clean. Imports are tree-shakeable at the bundler level.

## Risks / Trade-offs

- **[Risk]** `aurora-async-select-search`, `grid-select-element`, and
  `grid-select-multiple-elements` SPEC-06 components have specific input
  signatures (columns config, search handlers, etc.) that we may not fully model
  with a single `<rel>Options` input. → **Mitigation:** read the components'
  public APIs (`@Input()` / `input()` declarations) before authoring each
  partial; if the component requires more than just `options + control`, declare
  additional inputs on the form (e.g. `<rel>SearchHandler`, `<rel>Columns`)
  using the same naming convention. The spec leaves room for this — it requires
  "the partial passes options/search handlers from the form's input signals" —
  not just options. Investigate during apply.

- **[Risk]** Resolver template currently emits a flat shape
  (`{ item }` for detail, `{ pagination }` for list). Extending to add
  `<rel>Options` keys may collide with existing module customizations if a dev
  has manually edited the resolver. → **Mitigation:** the resolver IS a
  generated file with lockfile tracking; manual edits already trigger the
  `.origin` review flow. Document the new shape in CLAUDE.md so devs know
  what to expect.

- **[Risk]** `grid-elements-manager` deferral creates a sharp edge: a YAML that
  declares `webComponent.type: 'grid-elements-manager'` will cause `form-body.eta`
  to fall through (no dispatch matches) and the field disappears silently,
  same as today. → **Mitigation:** add a generator-level warning when this
  type is encountered, pointing to SPEC-10. Cheap warning, no blocker.

- **[Trade-off]** Renaming partials and updating `form-body.eta` paths in the
  same change is a single-commit refactor, but it means anyone hand-editing
  the legacy `*-web-component.eta` files (unlikely, since they were broken)
  loses those edits. Acceptable risk — git restores them if needed.

- **[Trade-off]** The decision to rename partials drops the `-field` suffix
  used by basic-type partials (`varchar-field.eta`, etc.). After this change,
  basic-type partials still carry `-field` and relational partials don't. This
  is intentional — the `-field` suffix in basic types disambiguates from
  inputs (`varchar-input.eta` exists too) — but creates a small naming
  asymmetry between the `fields/` and `relationships/` directories. Acceptable.

## Migration Plan

1. **Author the 5 Spartan partials** as new files (`select.eta`,
   `multiple-select.eta`, `async-search-select.eta`, `grid-select-element.eta`,
   `grid-select-multiple-elements.eta`). Don't touch `form-body.eta` yet — keep
   the broken state stable while the new partials are being written.

2. **Update `form-body.eta`** in one shot: relax the id filter, change the
   include paths to the new names, ensure dispatch order has relations before
   basic types.

3. **Extend the form template**: add the relational filter for imports and
   declare the per-relation `<rel>Options` inputs.

4. **Extend the resolver template**: add option pre-loads in parallel.

5. **Update the detail shell template** to forward each `<rel>Options` from
   `route.snapshot.data` to the form. Same change in the dialog-mode list shell.

6. **Delete legacy Material partials** (`*-web-component.eta`) in the same
   commit, except `grid-elements-manager-web-component.eta` (kept as historical
   reference for SPEC-10, but `form-body.eta` does NOT reference it).

7. **Smoke test** by regenerating `iam/permission` and verifying the FK
   dropdown renders correctly. Then test each `webComponent.type` against a
   representative module from `blueprint/`.

8. **Update CLAUDE.md**: move the FK-select caveat from "known caveat" to
   "historical context", document the 5 partials and the form's
   `<rel>Options` contract.

**Rollback strategy:** Revert the change. Modules with relational FKs go back
to silently broken (which is the pre-SPEC-09 state). Modules without relations
are unaffected.

## Component input contracts (verified during apply, 2026-04-25)

Read of the 3 SPEC-06 components in `aurora-catalyst/frontend/src/@aurora/components/`:

### `aurora-async-select-search`

```typescript
readonly value = input<string | null>(null);
readonly options = input<Option[]>([]);  // Option = { value, label, disabled? }
readonly loading = input<boolean>(false);
readonly placeholder = input<string>('Search...');
readonly disabled = input<boolean>(false);
readonly emptyMessage = input<string>('No results');
readonly errorMessage = input<string | null>(null);
readonly debounce = input<number>(300);

readonly valueChange = output<string | null>();
readonly searchChange = output<string>();
```

Adapter shape: options use `Option = { value: string, label: string }`, NOT
the target aggregate directly. The shell converts `T[]` → `Option[]` (e.g.
`{ value: client.id, label: client.name }`).

The internal `noopFilter = () => true` disables client-side filtering — the
host MUST react to `(searchChange)` and re-load filtered options. For SPEC-09
default we don't paginate server-side; the host filters the in-memory list.

### `aurora-grid-select-element<T extends { id: string }>`

```typescript
readonly value = input<string | null>(null);
readonly options = input<T[]>([]);                      // target aggregate, NOT Option
readonly columns = input.required<DataTableColumnDef<T>[]>();  // REQUIRED
readonly placeholder = input<string>('Select...');
readonly loading = input<boolean>(false);
readonly disabled = input<boolean>(false);
readonly dialogTitle = input<string>('');
readonly searchPlaceholder = input<string>('Filter...');
readonly emptyMessage = input<string>('No results');
readonly displayWith = input<(entity: T) => string>((e) => e.id);

readonly valueChange = output<string | null>();
readonly searchChange = output<string>();
```

Crucially `columns` is `input.required` — the form MUST receive the columns
config from outside. Naming convention: form gains a second per-relation
input `<relSingularName>Columns` of type `DataTableColumnDef<T>[]`. The
shell sources this from the existing `get<modPascal>BaseColumns(...)` factory
that SPEC-06's list view uses.

### `aurora-grid-select-multiple-elements<T extends { id: string }>`

Identical input shape to `grid-select-element` except:

```typescript
readonly value = input<string[]>([]);   // string[] not string|null
readonly valueChange = output<string[]>();
```

Same `[columns]` required input.

### Implications for partial authoring

1. **NO `formControlName` for any of the 3 grid/async partials.** The components
   are dumb pure input/output. The partial emits explicit two-way binding:
   ```html
   <aurora-async-select-search
     [value]="signalForm.controls.boundedContextId.value"
     [options]="boundedContextOptions()"
     (valueChange)="signalForm.controls.boundedContextId.setValue($event); signalForm.markAsDirty()"
     (searchChange)="onBoundedContextSearch($event)"
   />
   ```

2. **`select.eta` and `multiple-select.eta` continue to use `formControlName`.**
   Spartan-ng's `<hlm-select>` integrates with ReactiveForms via NG_VALUE_ACCESSOR
   (the prototype's `customer-dialog.ts` confirms this).

3. **`<hlm-field>` wrapper applies only to `select.eta` and `multiple-select.eta`.**
   The 3 grid/async components already render their own error feedback (e.g.
   async-search-select's `errorMessage` input + `<p class="text-destructive">`).
   Wrapping them in `<hlm-field>` would be redundant.

4. **Form gains a per-relation `<rel>Columns` input** when the relation uses
   `grid-select-element` or `grid-select-multiple-elements`. Naming:
   `<relSingularName>Columns: input<DataTableColumnDef<T>[]>([])`. The shell
   passes the result of `get<TargetPascal>BaseColumns({ translator: this.transloco })`.

5. **Adapter for async-search-select.** The form OR shell needs to convert
   `T[]` (target aggregate) into `Option[]` (`{ value: id, label: name }`).
   Cleanest place: the shell. It receives `boundedContextOptions: T[]` from
   the resolver and exposes a `computed()` that maps to `Option[]` before
   passing to the form. Alternative — keep the form receiving `T[]` directly
   and have the partial inline the adapter:
   ```html
   [options]="adaptToOptions(boundedContextOptions())"
   ```
   where `adaptToOptions` is a static helper at the form template level. The
   shell-adapter approach is cleaner; the partial-adapter approach keeps the
   shell simpler. Decision during apply.

   **Selected during apply: shell-adapter.** Rationale: the partial stays
   independent of `Option` shape; the shell is already the integration point.

## Open Questions

- **Component-specific input signatures.** Do `aurora-grid-select-element` and
  `aurora-grid-select-multiple-elements` accept a single `[options]` input or
  do they require separate `[columnsConfig]` + `[rows]` like the legacy
  `au-grid-elements-manager`? **Answer during apply by reading the components.**
  If the latter, the form template emits per-relation
  `<rel>ColumnsConfig` inputs in addition to `<rel>Options`.

- **Search handler for `aurora-async-select-search`.** Does the component
  accept a `(searchChange)` output or expect a `[searchFn]` input? Affects
  whether the shell wires the handler or the form does. **Answer during apply
  by reading the component.**

- **`displayField` convention.** Today the legacy partials hardcode `option.name`
  as the display value. Relations may have a different display field
  (`title`, `label`, etc.). Should the YAML declare `relationship.displayField`?
  **Defer to SPEC-09 apply or a follow-up.** For SPEC-09 default, hardcode
  `option.name` and let devs edit via preservation regions if they need a
  different field — preservation region semantics work inside the generated
  form once SPEC-08 relocated `AURORA:FORM-FIELDS` there.
