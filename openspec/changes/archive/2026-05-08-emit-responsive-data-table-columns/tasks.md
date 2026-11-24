## 1. Generator helper — `column-width.ts`

- [x] 1.1 Create `src/generator/domain/column-width.ts` with `ColumnSizing` interface and `getColumnSizingForProperty(property, options?)` function. Implement the heuristic table from the spec: rigid rows (boolean → 100; date/timestamp → 140; enum → 120; int/bigint/smallint/decimal/float → 100; id → 280) and elastic rows (varchar/char short → 200/120; varchar/char long → 300/160; text → 300/160; password → 200/120; FK label → 220/140; default unmatched → 200/120).
- [x] 1.2 Inside the helper, branch on `options.isFkLabel === true` first (returns FK-label sizing). Then dispatch by `property.type` over the Aurora `PropertyType` union. For `varchar`/`char`, inspect `property.maxLength ?? property.length`: `> 100` → long, else (or absent) → short. For `text` return long unconditionally. Provide an explicit default branch returning elastic short-form (200/120) for any unmatched type.
- [x] 1.3 Locate the existing filter-registration site that wires `display-field.ts` helpers to `it.filters.*` (check `src/generator/runtime/template-context.ts` and `src/generator/domain/filters.ts` — pin during implementation). Register `getColumnSizingForProperty` under `it.filters.getColumnSizingForProperty` following the same pattern.
- [x] 1.4 Add unit tests under `test/generator/domain/column-width.test.ts` covering: each rigid row (boolean, date, timestamp, enum, int, id), each elastic row (varchar short, varchar long, text, password, FK label), the `maxLength ?? length` precedence, the `length: undefined` fallback, the `isFkLabel` override beating the underlying `id` type, and the unmatched-type default branch.

## 2. Template — `<mod>.columns.ts.eta` width emission

- [x] 2.1 In `src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta`, the FK branch (currently lines 51-61): compute `const sizing = it.filters.getColumnSizingForProperty(property, { isFkLabel: true });` before the column literal, and emit `size: <%= sizing.size %>,` and `minSize: <%= sizing.minSize %>,` inside the entry (always elastic for FK).
- [x] 2.2 In the boolean branch (currently lines 62-71): compute `const sizing = it.filters.getColumnSizingForProperty(property);` and emit `size: <%= sizing.size %>,` only (boolean is rigid — no `minSize`).
- [x] 2.3 In the scalar non-boolean / non-ID branch (currently lines 72-84): compute `const sizing = it.filters.getColumnSizingForProperty(property);`. Emit `size: <%= sizing.size %>,`. Conditionally emit `minSize: <%= sizing.minSize %>,` only when `sizing.minSize !== undefined`.

## 3. Template — `<mod>.columns.ts.eta` cell nullish fallback

- [x] 3.1 In the scalar non-boolean / non-ID branch of `<mod>.columns.ts.eta` (currently line 83): change `cell: (info) => \`${info.getValue<string>()}\`,` to `cell: (info) => \`${info.getValue<string>() ?? ''}\`,`. The FK branch (line 60) already has the correct pattern — leave it.

## 4. Template — `<mod>-list.component.ts.eta` sticky pinning

- [x] 4.1 In `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta`, the `actions` column literal (currently lines 455-468): add `sticky: 'left',` between `id: 'actions',` and `size: 50,`.
- [x] 4.2 In the same file, the `select` column literal (currently lines 469-476): add `sticky: 'left',` between `id: 'select',` and `size: 40,`.

## 5. Regeneration verification

- [x] 5.1 Run the codegen entry point against `aurora-catalyst/blueprint/iam/*.aurora.yaml` so the seven `iam/*` modules regenerate (`tag`, `user`, `role`, `bounded-context`, `account`, `tenant`, `permission`).
- [x] 5.2 Inspect the diff per module: every scalar and FK column gained `size` (and optionally `minSize`) per the heuristic; every scalar non-boolean cell function ends in `?? ''}\``; the `actions` and `select` columns in each list-component gained `sticky: 'left'`.
- [ ] 5.3 Visual smoke-test in the running frontend: load `iam/permission` (FK + boolean + multi-string) at narrow viewport, verify `actions` + `select` remain anchored left and only data columns scroll horizontally; paginate through pages and confirm the table width does not jitter; load a dataset row with a `null` scalar field and confirm the cell renders empty (not `"null"`).

## 6. Documentation

- [x] 6.1 Update `CLAUDE.md` under "Frontend module emission matrix" or a dedicated "Column width emission" subsection: document that `<mod>.columns.ts` is emitted with rigid/elastic sizing per type, that the heuristic lives in `src/generator/domain/column-width.ts`, that the helper is reachable via `it.filters.getColumnSizingForProperty`, and that `actions` / `select` are emitted sticky-left unconditionally.
- [x] 6.2 No changes required to the consumer-side documentation (the `<au-data-table>` API was already in place).
