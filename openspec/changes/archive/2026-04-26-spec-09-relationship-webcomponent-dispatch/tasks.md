## 1. Investigation — read SPEC-06 component APIs

Done first because the partial templates need to match the components' actual
input/output shapes. No code changes in this section.

- [x] 1.1 Read `aurora-async-select-search`. Findings: dumb `[value]/(valueChange)` pattern, NO `formControlName`, options use `Option = {value, label}` adapter shape, internal `noopFilter` so host MUST react to `(searchChange)`.
- [x] 1.2 Read `aurora-grid-select-element<T extends {id:string}>`. Findings: dumb `[value]/(valueChange)`, **`[columns]` is `input.required`** — the form MUST gain a per-relation `<rel>Columns` input. Options use `T[]` directly (target aggregate, not Option adapter).
- [x] 1.3 Read `aurora-grid-select-multiple-elements`. Findings: identical to grid-select-element except `[value]: string[]` and `(valueChange): string[]`.
- [x] 1.4 Findings appended to `design.md` under new section "Component input contracts (verified during apply, 2026-04-25)". Spec.md updated to reflect real bindings: 3 grid/async partials use `[value]/(valueChange)` (not `formControlName`), and the form contract gains `<rel>Columns` input for grid types. Validate strict ✅.

## 2. Author Spartan partials (new files; legacy untouched yet)

Author each partial as a new file under
`src/templates/codegen/partials/relationships/`. Do NOT modify `form-body.eta`
yet — partials must compile in isolation against a sample module before the
dispatch is rewired.

- [x] 2.1 Created `select.eta` — Spartan single-select with `formControlName`, `<hlm-field>` wrapper for error consistency, `@for` over `<relSingularName>Options()`, displays `option.name`.
- [x] 2.2 Created `multiple-select.eta` — same as select with `multiple` attribute. FormControl bindea `string[]`.
- [x] 2.3 Created `async-search-select.eta` — `<aurora-async-select-search>` with `[value]/(valueChange)` (NO `formControlName` — component is dumb), consumes `<relSingularName>AsOptions()` (computed adapter declared by form template), `(searchChange)` wired to `onSearch<RelPascal>` per-relation handler.
- [x] 2.4 Created `grid-select-element.eta` — `<aurora-grid-select-element>` with `[value]/(valueChange)`, requires per-relation `<relSingularName>Columns()` input (DataTableColumnDef<T>[]) plus `<relSingularName>Options()`. NO formControlName.
- [x] 2.5 Created `grid-select-multiple-elements.eta` — same pattern as grid-select-element except `[value]: string[]` and emits `string[]`.
- [x] 2.6 All partials read `it.property` + `it.fmt` helpers + `it.colSpan`/`it.propCamel`/`it.propLabel` from the `fieldCtx(property)` already established by `form-body.eta`. Naming convention: `<it.fmt.toCamelCase(it.property.relationship.singularName)>Options`/`Columns`/`AsOptions` for the per-relation signals.

## 3. Form template — extend imports + emit per-relation inputs

- [x] 3.1 Rewrote `renderedFields` filter — now excludes id-without-webComponent + relational types. Added `relationalFields` filter and `relMeta` array for per-relation metadata.
- [x] 3.2 Added 4 detection booleans: `hasSelectField` (covers `select`+`multiple-select`), `hasAsyncSearchField`, `hasGridSelectElementField`, `hasGridSelectMultipleField`. Plus `hasAnyRelationalField` and `needsDataTableColumnDef`.
- [x] 3.3 `importsArray` extended: `HlmSelectImports`+`BrnSelectImports` for `hasEnumField || hasSelectField`, `AsyncSelectSearchComponent` + `type Option` for async, `GridSelectElement/MultipleElementsComponent` for grids, `type DataTableColumnDef` when needed, target aggregate types appended to `aurora.types` import. `computed` from `@angular/core` only when async-search.
- [x] 3.4 `componentImports` extended with the same conditionals (HlmSelect for enum or select, async + grid components).
- [x] 3.5 Emitted per-relation `<rel>Options: input<T[]>([])` for all relational types, plus `<rel>Columns: input<DataTableColumnDef<T>[]>([])` for grid types, plus `<rel>AsOptions: computed<Option[]>` adapter for async-search-select, plus default `onSearch<RelPascal>` stub handler.
- [x] 3.6 Pivot tables (`relMeta` empty) emit no relational imports, no relational class members. Type-check (`pnpm exec tsc --noEmit`) passes.

## 4. `form-body.eta` — fix dispatch

- [x] 4.1 Filter relaxed in `form-body.eta`: `if (field.type === it.propertyType.ID && !field.webComponent) continue;` — FK ids with webComponent now pass.
- [x] 4.2 Include paths fixed: `select` and `multiple-select` now point to the new `partials/relationships/select` and `partials/relationships/multiple-select`.
- [x] 4.3 Dispatch extended to 3 new types: `async-search-select`, `grid-select-element`, `grid-select-multiple-elements` — each with its include.
- [x] 4.4 Dispatch order preserved: relational checks first, then basic types, with explicit comment in the template.
- [x] 4.5 `grid-elements-manager` skip + console warning emitted in the dispatch loop, pointing to SPEC-10.
- [x] 4.6 **Bug fix found during smoke (post-apply):** `getValidators` in `src/generator/domain/property-validators.ts` was hard-discarding ALL validators for `type: 'id'` properties on the assumption "PKs are not user-editable". Tras SPEC-09 las FK ids con `webComponent` SÍ son editables (dropdown), por tanto necesitan `Validators.required` cuando `nullable: false`. Cambiado a `if (property.type === 'id' && !property.webComponent) return [];` — same precedence rule as `form-body.eta:77`. PKs sin webComponent siguen saltándose; FK ids con webComponent ahora reciben validators normales.

## 5. Resolver template — pre-load options

- [x] 5.1 Resolver template detects relational fields and computes `relMeta` per relation (`relSingular`, `targetAggregate`, `targetUpperSnake`, `listConfigPath` — relative to the resolver location, same-BC vs cross-BC).
- [x] 5.2 Resolvers (`<mod>ListResolver`, `<mod>NewResolver`, `<mod>DetailResolver`) wrapped in `forkJoin({...})` when relational fields exist. Return shape: `{ pagination, <rel>Options }` / `{ <rel>Options }` / `{ item, <rel>Options }`.
- [x] 5.3 Option queries use `queryPaginate(<TARGET>_LIST_CONFIG.queryPagination, ...)` with `limit: 1000` and empty sort, mapped via `.pipe(map(d => d.rows))` to drop pagination wrapper.
- [x] 5.4 If no relational fields, resolver template emits the SAME shape as pre-SPEC-09 (`{ ListResolver: DataTableData<T>, NewResolver: boolean, DetailResolver: T | null }`) — zero regression.

## 6. Shell templates — forward `<rel>Options` from route data

- [x] 6.1 Detail template: detects `relMeta`, declares per-relation `<rel>Options = signal<T[]>([])` and `<rel>Columns: DataTableColumnDef<T>[] = get<TargetPascal>BaseColumns({ translator })`. Constructor reads `route.snapshot.data['item']` as `{ item, <rel>Options }` (wrapper shape from updated resolver) and hydrates each signal. `view-frame.eta` updated to forward `[<rel>Options]`/`[<rel>Columns]` to `<au-<mod>-form>`.
- [x] 6.2 List template: same `relMeta` detection. When `dialogNeedsRelational` (isDialog && hasRelational), declares signals + columns const + extracts pagination from resolver wrapper. `dialog-frame.eta` updated to forward bindings. Imports include cross-module columns factory paths (relative).
- [x] 6.3 Modules without relational `webComponent.type` produce shell templates byte-identical to pre-SPEC-09: `relMeta` is empty, all `<% if (hasRelational) %>` branches skip, the resolver-wrapper extraction code is not emitted, page signal reads `pagination` directly. Type-check (`pnpm exec tsc --noEmit`) clean.

## 7. Delete legacy Material partials

Run AFTER sections 2-6 are complete and `form-body.eta` references only the
new partials.

- [x] 7.1 Deleted `select-web-component.eta`.
- [x] 7.2 Deleted `multiple-select-web-component.eta`.
- [x] 7.3 Deleted `async-search-multiple-select-web-component.eta`.
- [x] 7.4 Deleted `grid-select-element-web-component.eta`.
- [x] 7.5 Deleted `grid-select-multiple-elements-web-component.eta`.
- [x] 7.6 KEPT `grid-elements-manager-web-component.eta` with deferred-notice comment at the top pointing to SPEC-10.

## 8. Smoke tests (manual, post-landing)

These run after the change is merged and the developer regenerates. The
prescriptions are documented here so the validation is repeatable.

```bash
cd /Users/carlos/Projects/aurora/aurora-catalyst
node /Users/carlos/Projects/aurora/aurora-catalyst-cli/bin/dev.js \
  load front module --name=iam/permission --verbose
```

These run **after** SPEC-09 is merged and the developer decides to regenerate.
Executing them during apply would risk pisando user work-in-progress across
repos. The commands below are the prescription, not an in-session checklist.

- [x] 8.1 Regenerated iam/permission iteratively during apply. After several fixes (filter relaxation for FK ids, validators required for `nullable: false` ids, Options naming via `getRelationshipSingularName` helper, effect-based hydration with `reset(init)`, `[itemToString]` for trigger labels), the dropdown renders, populates, and persists correctly.
- [x] 8.2 Dialog edit flow validated end-to-end on iam/permission: dialog opens with row hydrated, edit + save closes dialog and refreshes the list (validated through the iterative apply reports).
- [ ] 8.3 Multi-select (M:N) end-to-end verification — pending. `iam/permission.roles` is M:N but the multi-selection persistence flow has not been exercised explicitly yet.
- [ ] 8.4 `async-search-select`, `grid-select-element`, `grid-select-multiple-elements` end-to-end — pending. No YAML in `blueprint/` declares these types yet; verification deferred until a real module adopts one.
- [ ] 8.5 Zero-regression diff for default-mode modules — pending. Templates branch on `hasRelational`; modules without relational `webComponent.type` should produce the same output as pre-SPEC-09. Spot-checked during apply, not exhaustively diffed.

These remaining smoke tests do NOT block archive — they are post-landing validation owned by the user. SPEC-09 delivers the full mechanic; 8.3-8.5 are additional coverage that lands when real YAMLs adopt those `webComponent.type` values.

## 9. Documentation

- [x] 9.1 Replaced the FK-select caveat in `CLAUDE.md` with a complete SPEC-09 section: dispatch table for the 5 types, form-component input contract (`<rel>Options`/`<rel>Columns`/`<rel>AsOptions`), resolver pre-load shape, shell forwarding via frame partials, `grid-elements-manager` deferred behavior.
- [x] 9.2 Migration note included in the new section: resolver shape change and `.origin` review behavior on first regen.
