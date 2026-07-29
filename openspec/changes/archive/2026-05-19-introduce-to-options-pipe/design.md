## Context

The form-component codegen emits a per-relation `protected readonly <rel>AsOptions = computed<Option[]>(() => this.<rel>Options().map((o) => ({ value: o.id, label: o.name })))` for each property whose `widget.type` is in the search-select family (`search-select`, `multiple-search-select`, `async-search-select`, `async-multiple-search-select`).

Two structural problems live in that emission:

1. **Label key hardcoded to `o.name`**. The schema attribute `front.displayField` (documented in `CLAUDE.md` and resolved by `src/generator/domain/display-field.ts`) accepts BOTH an identifier (`'email'`, `'code'`) and a template (`'{code} - {name}'`). The current `computed` ignores it for search-select-family widgets — the FK accessor-key code path consumes it, the search-select label code path does not. Aggregates whose human label is anything other than `name` end up with wrong labels in the combobox unless the developer accepts `.origin` and hand-edits the form.

2. **Duplication and import bloat**. Every form component with N search-select-family relations declares N near-identical computed properties. Each emission forces `computed` into the Angular core import set and `type Option` into the `@aurora` import set, even though the actual aggregate type and the option type are the only things that differ across instances.

A single declarative pipe used directly from the binding eliminates BOTH problems: the label expression travels with the binding (so the codegen interpolates the correct `displayField` value at emission time, NOT at runtime), and the property + imports disappear from the component.

## Goals / Non-Goals

**Goals:**

- Introduce a pure standalone `ToOptionsPipe` in `@aurora` with `transform<T extends { id?: string | null }>(items, template = '{name}'): Option[]`.
- Make the pipe `displayField`-aware: support both the identifier shape (`'name'`) and the template shape (`'{code} - {name}'`) on the SAME code path, mirroring `getDisplayFieldExpr`.
- Migrate the four search-select-family relationship partials to consume the pipe directly from `[options]=`.
- Remove the `<rel>AsOptions` computed and the conditional `type Option` / `computed` imports it required from the form-component template.
- Add a cross-schema helper `getTargetDisplayFieldExpr(modulePath)` returning the FULL `displayField` value (identifier wrapped or template verbatim) for the target aggregate, sister to the existing `getTargetDisplayField` that returns only the first identifier.
- Update the `frontend-module-generator` spec to reflect the new emission rules and add a normative ToOptionsPipe contract.

**Non-Goals:**

- Changing `select` / `multiple-select` widgets. Those use `<hlm-select>` which consumes `T[]` + `itemLabelOf`; they stay as-is.
- Changing `grid-select-element`. It consumes `T[]` directly via `<aurora-grid-select-element>` — no Option adapter is involved.
- Migrating the Aurora search-select wrappers to `ControlValueAccessor`. That is a separate, larger architectural change tracked elsewhere; this change does NOT depend on it and does NOT preclude it.
- Removing the `signalForm.valueChanges → cdr.markForCheck()` bridge for value-bound widgets. Unrelated concern.
- Localizing labels. The pipe interpolates plain object properties — no Transloco involvement. If aggregates need translated labels, they must compute them upstream (out of scope for this change).

## Decisions

### D1. Pipe over computed

**Chosen**: A pure standalone `ToOptionsPipe` in `@aurora`.

**Alternatives considered**:

- *Keep the computed, parameterize the label key.* Would require codegen to compute `'name' | 'code' | <template>` and emit different `.map(...)` bodies per case. Increases template Eta complexity and still leaks the helper into every component. Rejected — solves only one of the two problems.
- *Local `toOptions` helper function imported per file.* Equivalent boilerplate to a computed (one declaration, one import). The pipe wins because it removes the property from the component entirely AND the binding becomes self-documenting.
- *Build options upstream in the shell/resolver.* The shell would have to know the target schema's `displayField` AND duplicate this logic for every consumer. The form is the actual consumer of `Option[]`; the conversion belongs at the consumer boundary.

**Rationale**:

- A pure pipe memoizes by input reference under OnPush + zoneless. Performance parity with `computed`, which also memoizes by signal-input identity.
- Centralizing the `displayField` interpolation in ONE pipe eliminates a class of bugs where the label expression diverges from the FK accessor-key expression across templates.
- The binding `[options]="xOptions() | toOptions:'{code} - {name}'"` reads as the contract it represents. The `computed` form hides the same contract behind an indirection.

### D2. Template-shape support, not just identifier-shape

The pipe accepts a template string with `{<identifier>}` placeholders and falls back to `'{name}'` when omitted. Non-matching segments are emitted verbatim (mirrors `getDisplayFieldExpr`):

```ts
transform<T extends { id?: string | null }>(
  items: ReadonlyArray<T | null | undefined> | null | undefined,
  template: string = '{name}',
): Option[] {
  return (items ?? []).flatMap(item => {
    if (!item?.id) return [];
    const label = template.replace(
      /\{(\w+)\}/g,
      (match, key) => {
        const value = (item as Record<string, unknown>)[key];
        return value == null ? '' : String(value);
      },
    );
    return [{ value: item.id, label }];
  });
}
```

**Alternatives considered**:

- *Accept only an identifier (`labelKey: keyof T`).* Stronger typing, but does not cover the documented template shape. Rejected — would force template-shape aggregates to bypass the pipe and roll a local computed, defeating the centralization goal.
- *Accept a mapper function `(item: T) => string`.* Maximum flexibility, but the codegen would have to emit per-relation arrow functions inline, regressing to the same per-instance verbosity the pipe is meant to eliminate.

**Rationale**: The template shape is already part of the system's vocabulary. Reusing it keeps the codegen helpers consistent (`getDisplayFieldExpr` for the binding, `getDisplayFieldFirstIdentifier` for the FK accessor-key — both unchanged). The `(\w+)` regex matches a JS identifier; anything that does not match is left verbatim, which preserves separators (` - `, `:`, ` / `) in templates.

### D3. Cross-schema helper

A new generator helper `getTargetDisplayFieldExpr(modulePath)` resolves the target aggregate's schema and returns:

- The value verbatim if it contains `{<identifier>}` placeholders (template shape).
- The value wrapped as `'{<value>}'` if it is a bare identifier (identifier shape).
- `'{name}'` as default when unset.

Lives next to the existing `getTargetDisplayField` (which returns only the first identifier and is kept untouched — FK accessor-key and delete-toast property access continue to use it).

**Alternatives considered**:

- *Reuse `getTargetDisplayField` and wrap at the partial level.* Loses the template-shape branch — the partial would always see an identifier. Rejected.
- *Resolve the displayField inside `ToOptionsPipe` from a global registry.* The pipe would need to know the target type at runtime, which is the kind of indirection codegen is meant to avoid. Rejected.

### D4. Imports rules

The form-component template MUST:

- Add `ToOptionsPipe` to the `@aurora` import set when `hasAnySearchSelectField` is true.
- Add `ToOptionsPipe` to the `@Component.imports[]` array under the same condition.
- Drop `type Option` from the `@aurora` import set when the ONLY consumer was the computed adapter (the `<rel>AsOptions` block disappears). Re-evaluation rule: `type Option` is kept only if any OTHER branch in the template still references `Option` (today, none do — the search-select-family was the sole consumer).
- Drop `computed` from `@angular/core` when no remaining branch needs it. Today the only other consumer is `useFormTabs` (tab-error computeds); the condition becomes `useFormTabs` alone.

The Eta `importManager` (per the codegen philosophy memo) handles the inclusion; no hardcoded import strings.

### D5. Regeneration policy

This is a code-shape change, not a contract change. Regenerated aggregates with at least one search-select-family widget WILL produce `.origin` files. The expected resolution is `catalyst origin accept`. The `.origin` diff is mechanical:

- One property removed from the class body.
- One token added inside the `@Component.imports[]` array.
- One import line adjusted.
- N binding expressions changed (`xAsOptions()` → `xOptions() | toOptions:'<expr>'`).

No FormControl shape, no GraphQL boundary, no public component API is touched.

The previously-flagged module `iam/account` (per memory: never regen — fully custom form) is EXCLUDED from the regen sweep. Anyone running `catalyst generate` against it will get the standard `.origin` proposal and MUST `catalyst origin reject` (or `ignore`) per existing convention.

## Risks / Trade-offs

- **Risk**: Template-shape interpolation at runtime loses static type checking on the identifier names (the template is a string). → **Mitigation**: The codegen emits the template at generation time from a validated schema; consumers do not hand-write the string. A typo in `displayField` is caught by schema validation, not by the pipe. For hand-edited bindings in custom form bodies (preservation region), the developer accepts the same trade-off they already do with `displayField` strings elsewhere.

- **Risk**: Empty interpolation when a target property is `null` produces empty-string labels. → **Mitigation**: The pipe coerces `null`/`undefined` to empty string. The visual artifact (an empty chip / blank combobox row) is the correct surfacing — the upstream fix is for the schema to declare a non-nullable `displayField` field, not for the pipe to hide nulls.

- **Risk**: Existing snapshot tests for the form component will break. → **Mitigation**: The change is mechanical; snapshot updates are part of the implementation tasks. New unit tests for `ToOptionsPipe` make the contract explicit and stable.

- **Risk**: Pipe transform runs on every CD pass under non-pure scenarios. → **Mitigation**: The pipe is declared `pure: true`. Under OnPush + signal inputs, the binding re-evaluates only when `xOptions()` returns a new reference. This is the same characteristic the computed enjoys.

- **Trade-off**: Bindings become slightly longer (`xOptions() | toOptions:'<expr>'` vs `xAsOptions()`). → Accepted. The binding now CARRIES the label contract; reducing it to an opaque method call was hiding information.

## Migration Plan

1. Land the pipe in `aurora-catalyst/frontend/src/@aurora/pipes/to-options.pipe.ts` with unit tests. Export from the `@aurora` barrel.
2. Land the codegen changes in `aurora-catalyst-cli`:
   - Generator helper additions.
   - Template Eta changes (form component + four partials).
   - Generator unit / integration test updates.
3. Run `catalyst generate` against the canonical test project once for each bounded context with search-select-family widgets; review `.origin` proposals; accept them.
4. Manually edit `iam/account` if any search-select-family widget there has a non-`name` displayField — the form is hand-authored, so the migration is a localized find-replace from `xAsOptions()` to `xOptions() | toOptions:'<expr>'`.
5. Update the archive memo when archiving this change to document the regen sweep and the `iam/account` exception.

**Rollback**: Reverting the codegen changes restores the previous emission. The `ToOptionsPipe` file can remain — unused pipes are harmless. No data shape changes, no migrations.
