# Cube authoring walkthrough (Path B)

Read this when the triage landed on L3-extend or L4-new-cube. The canonical productive
example is `backend/src/@app/iam/shared/cubes/accounts-by-role.cube.ts`, registered via
`ReportEngineModule.forFeature` in `backend/src/@api/iam/iam.module.ts` — open it side by
side with this guide; every rule below is visible there.

## 1. Naming and placement

- **Key**: `reporting.<context>.<name>` — e.g. `reporting.iam.accounts-by-role`. `reporting`
  is a FIXED namespace prefix for every report cube key (not tied to file placement); the
  second segment names the domain context the data comes from — usually the same BC that
  owns the file (see below), but the key does not move if that ever diverges.
- **File** (design D14): `backend/src/@app/<bc>/shared/cubes/<name>.cube.ts`, where `<bc>`
  is the bounded context that owns the cube's FACT table — NOT necessarily `reporting`, and
  NOT necessarily the BC named in the key's second segment (`accounts-by-role`'s fact table
  is `iam_account`, so the file lives in `@app/iam/`, not `@app/reporting/`). Export through
  `shared/cubes/index.ts`, re-exported from `shared/index.ts` (two-barrel rule of
  `backend/.claude/skills/catalyst-project-structure/SKILL.md`), a single
  `const <name>Cube: ReportCube`.
- Import the type from `@aurora/modules` (see the example's import) — the cube is plain
  data, no NestJS decorators, no DI.

## 2. Header comment (documentation contract)

The example cube opens with a header documenting: key, dimensions, measures, join
cardinalities, result mode, and the D1-bis note. Reproduce that structure. Two clauses
matter especially:

- **D1-bis**: a cube may SQL-join tables owned by another BC. That is a deliberate,
  documented relaxation for read-only aggregation — it does NOT violate HR-BRIDGES-001,
  which governs TypeScript imports, not SQL. State it in the header when the cube crosses
  BC tables, and keep HR-PORTS-001 compliance (no cross-`@app` TS imports).
- **Soft-delete note**: Aurora IAM uses hard deletes (no `paranoid` models); `deleted_at`
  is vestigial. If your fact table follows the same pattern, say so; if it does NOT,
  a `baseFilter` excluding soft-deleted rows is your responsibility.

## 3. Fact table and grain

`primaryTableAlias` + `primaryTableSql` define the FROM clause (`'iam_account acc'`).
Before writing anything, answer: **what does one row of the fact table represent?** That
grain decides which measures make sense and whether an existing cube could be extended
instead (same grain = extendable).

## 4. Dimensions and measures

- `CubeDimension`: `key` (what selections reference), `expression` (SQL, alias-qualified),
  `tableAlias`, optional `display`.
- `display` (`ColumnDisplay`) is **serializable only**: `label`, `columnType`, `size`,
  `minSize`, `sortable`, `filterable`, `align`, `cellRenderer`… `cellRenderer` is a string
  key resolved by the frontend registry (`report-cell-renderer.registry.ts`) with a
  graceful fallback — never a function. Labels are plain strings (Spanish, like the rest
  of the seed content); there is no per-cube i18n today.

### Measure kinds — `aggregate` and `ratio`

`CubeMeasure` is a discriminated union on `kind`:

- **`kind: 'aggregate'`** — today's shape: `expression` (SQL, alias-qualified) +
  `aggregateFunction: 'COUNT' | 'SUM' | 'AVG' | 'MIN' | 'MAX'`, optional `unit`. Compiles to
  `FN(expression)`.
- **`kind: 'ratio'`** — a derived measure over two OTHER `aggregate` measures of the SAME
  cube, named by key: `numerator` and `denominator` (never SQL, never another ratio —
  registration rejects both). Compiles to
  `(numerator)::numeric / NULLIF((denominator)::numeric, 0)` — the `::numeric` casts are
  load-bearing: `COUNT`/`SUM` on an integer column return `bigint`, and `bigint / bigint`
  is INTEGER division in Postgres (silently truncates), while `NULLIF` turns a zero
  denominator into `NULL` instead of a division-by-zero error.

```ts
measures: [
  { kind: 'aggregate', key: 'kilos', expression: 'evt.total_weight / 1000.0', tableAlias: 'evt', aggregateFunction: 'SUM' },
  { kind: 'aggregate', key: 'hours', expression: 'evt.total_duration / 3600.0', tableAlias: 'evt', aggregateFunction: 'SUM' },
  { kind: 'ratio', key: 'kg_per_hour', numerator: 'kilos', denominator: 'hours' },
],
```

A ratio can be selected, filtered (`gte`), and sorted WITHOUT selecting its base measures —
the engine renders the SAME compiled expression in `SELECT`/`HAVING`/`ORDER BY`
(`compileMeasureExpression`, the one place a measure is ever rendered). The cardinality
guard checks a ratio through its two bases: if either is fan-out-unsafe, the ratio is
unsafe too, and the error names the ratio (not the base) so you act on the field you
actually selected.

### Declared filters (`CubeFilter`) — separate from dimensions

Reach for a declared filter only when the need is NOT already a plain `eq` on a
dimension or `gte` on a measure (both work on any whitelisted dimension/measure with no
extra declaration). A declared filter narrows rows without adding a `SELECT`/`GROUP BY`
column:

```ts
filters: [
  {
    key: 'period',
    label: 'Periodo',
    widget: 'dateRange',
    operators: ['within'],
    target: { kind: 'interval', startSql: 'evt.start_at', endSql: 'evt.end_at' },
  },
],
```

- `target` is either `{ kind: 'expression', sql }` (one SQL expression — `eq`/`gte`
  territory) or `{ kind: 'interval', startSql, endSql }` (two expressions — `within`
  territory). `startSql`/`endSql` must be alias-qualified, exactly like a dimension's
  `expression`.
- The only widget today is `dateRange`, which always emits `within` — registration
  rejects a `dateRange` filter whose `operators` doesn't list `within`, and rejects any
  operator that doesn't accept the declared `target.kind`.
- **NULL end-expression gotcha**: `within` compiles `startSql >= $from AND endSql < $to`
  — a row whose `endSql` is NULL (an in-progress event) never matches, because
  `NULL < $to` is never true in SQL. Ask the user explicitly whether an in-progress row
  should count as "still ongoing" (excluded, the default) or needs a
  `COALESCE(end_at, now())` wrapped into `endSql` — never assume either way.
- Filter keys share the SAME namespace as dimensions and measures — registration rejects
  a cube where any two of dimensions/measures/declared-filters collide on `key`.

## 5. Joins and cardinality (data-security decision)

Each join declares the complete SQL fragment plus `cardinality` relative to the fact
table:

- `one` — does not multiply fact rows (FK lookup, 1:1).
- `many` — multiplies fact rows (pivot tables, 1:N).

Get this right by reading the owning BC's models/constraints, not by intuition. The
cardinality guard uses it to reject fan-out-unsafe aggregations:

- A `many` join makes `SUM`/`AVG` on "one"-side columns (including the fact table) unsafe.
- With **two or more** `many` joins, `SUM`/`AVG` even on the `many` side becomes unsafe
  (cross fan-out). `COUNT` is always safe.

Write a one-line comment on each join justifying the cardinality (see the example). If you
cannot justify it from the schema, stop and ask the user — golden rule of the skill.

## 6. tenantColumns (declare only where a tenant column actually exists — D1)

`tenantColumns` is **optional per alias** (supersedes the old "every table must declare an
entry" rule, BR-REPORT-001 derogated): declare an entry ONLY for a table that carries its
OWN tenant column in its owning bounded context. A table with none — a pivot, a lookup, or
a whole BC declaring `hasTenant: false` in its YAML (e.g. `production-planning`) — gets NO
entry and the engine adds NO predicate for it. This is what makes a cube over a
tenant-less BC expressible at all (the whole point of this rule: a cube joining
`production-planning` tables, which have no tenant column anywhere, needs `tenantColumns: {}`
or an entry only for the tables that do have one).

| Declaration | Generated predicate |
| ----------- | ------------------- |
| `isArray: false` | `col = ANY($tenants)` |
| `isArray: true` (uuid[], GIN index) | `col && $tenants` |
| `nullable: true` (either) | wrapped in `(col IS NULL OR …)` — global rows stay visible |

The fail-closed account checks (absent account → 401, empty `dTenants` → 403) run
regardless of how many entries are declared, including zero — declaring no entries never
weakens authentication, only whether a tenant PREDICATE is added to the SQL.

Verify per table, never guess: open the owning BC's Drizzle schema / YAML and check whether
it actually has a tenant column (`d_tenants` is `uuid[]` on IAM tables, but other BCs may
differ or have none at all). A pivot or lookup that DOES have its own tenant column still
needs its own entry; one that does NOT gets none — do not fabricate a "transitive" entry
pointing at another table's column (the old convention): with the current rule, an alias
you don't scope simply gets no predicate, and the primary table's own entry (if it has one)
already scopes the join through the SQL join condition.

## 6a. Declared filters and the operator registry

A cube MAY declare filters separate from its dimensions (`CubeFilter[]`, on `cube.filters`).
Unlike a dimension, a declared filter NEVER enters `GROUP BY` or the result columns — it
only contributes a `WHERE` predicate. Reach for one when the need is "narrow rows by X" and
X is not something you also want to group by (a date range is the canonical case: grouping
by a raw timestamp is meaningless, but filtering rows to a period is common).

```ts
filters: [
  {
    key: 'period',
    label: 'Periodo',
    widget: 'dateRange',
    operators: ['within'],
    target: { kind: 'interval', startSql: 'evt.start_at', endSql: 'evt.end_at' },
  },
],
```

`target` is either `{ kind: 'expression', sql }` (one column/expression — for `eq`/`gte`) or
`{ kind: 'interval', startSql, endSql }` (two expressions — for `within`). Every filter key
must be unique across dimensions ∪ measures ∪ declared filters — registration throws
otherwise.

### Operator registry — today's three entries

| Operator | Target kind | Value shape | Compiles to | Used for |
| -------- | ----------- | ----------- | ----------- | -------- |
| `eq` | `expression` | exactly one of `text`/`number`/`boolean` | `(<sql>) = $v` | A dimension filter (also usable on a declared expression filter) |
| `gte` | `expression` | `number` (finite) | `(<sql>) >= $v` | A measure filter (also usable on a declared expression filter) |
| `within` | `interval` | `from` + `to`, both ISO-8601 instants WITH an explicit offset (`Z` or `±HH:MM`) — a date-only string like `'2026-09-01'` is rejected | `(<start>) >= $from AND (<end>) < $to` | The `dateRange` widget's declared filter |

A dimension filter's operator is fixed to `eq`; a measure filter's is fixed to `gte` — the
selection validator enforces this, so a selection cannot smuggle `within` onto a plain
dimension. `within` compiles a HALF-OPEN interval containment (`start >= from AND end <
to`), never a plain SQL `BETWEEN` — the DSL's `between` is inclusive on ONE field and does
not model "does this event's own [start, end) window fall inside the picked period", so it
is not reused here.

**Adding a new operator is a deliberate three-piece extension, never a default**: one const
member in `REPORT_FILTER_OPERATOR` (`report-cube.types.ts`), one entry in
`REPORT_FILTER_OPERATORS` (`report-filter-operators.ts`, with `targetKinds`, `assertValue`,
`compile`), and — if it needs a new dimension/measure grouping — an addition to
`DIMENSION_FILTER_OPERATORS`/`MEASURE_FILTER_OPERATORS`. Do this only when a real report
needs it; do not pre-add operators speculatively.

### `dateRange` semantics — the one gotcha that bites

The frontend widget converts two picked days into instants in the user's OWN timezone:
`from` = local start of the picked "from" day, `to` = local start of the day AFTER the
picked "to" day (so the whole "to" day is included). The backend then compiles
`start_at >= $from AND end_at < $to`.

**A row whose end column is `NULL` (still in progress) never matches `within`**: `NULL <
$to` is never true in SQL three-valued logic. Decide per report whether an in-progress row
should count — if it must, the cube needs a different filter shape (e.g. `COALESCE(end_at,
now())`), which is a cube-author decision, not something the operator can decide for you.

### systemReports selection filters — the current shape

`{ id, operator, value }` — `value` is a flat object whose fields depend on the operator
(never a bare scalar):

```ts
selection: {
  dimensions: ['status'],
  measures: ['total'],
  filters: [{ id: 'is_active', operator: 'eq', value: { boolean: true } }],
},
```

## 7. requiredPermissions

Declare the read permissions of every BC whose tables the cube touches, e.g.
`['iam.account.get', 'iam.role.get']` — a user who cannot read accounts directly must not
see aggregated account data either. Use **only permissions already seeded** by the owning
BC's generated seed (`<bc>.seed.ts`): the CLI seeds the CRUD set
(`get/create/update/delete/upsert/access`); a custom permission string is never seeded, so
everyone would get 403 until a manual insert. Remember permission→role assignment is
manual via the IAM panel — tell the user which permissions the new cube requires.

## 8. baseFilter and resultMode

- `baseFilter?: string[]` — fixed, developer-trusted WHERE fragments (no binds). Use for
  structural exclusions (status flags, soft-delete guards), not for anything derived from
  user input.
- `resultMode`: `client` ships all rows up to `REPORT_CLIENT_ROW_CAP` (default 50 000;
  beyond it → `tooLarge` sentinel, no partial data) — right for aggregated outputs with a
  bounded group count. `server` paginates — right for fine-grained rows. Default `client`.

## 9. Category

`category` is a NAME resolved to a `categoryId` FK by the seed, falling back to `System`.
Existing palette (in the `reportCategories` array of `@app/reporting/reporting.seed.ts`):
Ventas, Finanzas, RRHH, Operaciones, Marketing, System, IAM. A new category needs a
`reportCategories` entry with a fixed id (uuidv5 of `reporting.reportCategory.<name>`,
same determinism convention as `boundedContexts`/`permissions`) and a color — ask the user
for the name, propose a color. Seeding is INSERT-ONLY: it never overwrites an operator's
color edit on reboot.

## 10. systemReports (the curated instances, MANDATORY)

`systemReports` is **REQUIRED** — every registered cube MUST declare at least one entry.
`validateCubeRegistration` throws at boot for a cube with zero declared instances
(BR-REPORT: system-report-required); there is no runtime fallback to a fabricated minimal
instance. For a brand-new cube with no explicit instance requested yet, emit the same
useful default as before — now visible in the file at authoring time — using the first
declared dimension and measure:

```ts
systemReports: [
  { name: '<Display name>', selection: { dimensions: ['<firstDimensionKey>'], measures: ['<firstMeasureKey>'] } },
],
```

See Path A in SKILL.md for the full shape and the seed semantics (find-or-create by
`definitionKey + name`, orphan cleanup on rename/removal — renaming an entry deletes the
old row and its favorites, so treat `name` as identity).

## 11. Registration (design D13/D14 — single registry, per-BC contributions)

Register the cube with `ReportEngineModule.forFeature([...])` in the generated `@api` module
of the SAME bounded context that owns its file (step 1) — e.g. `accounts-by-role` (file in
`@app/iam/shared/cubes/`) is registered in `backend/src/@api/iam/iam.module.ts`, NOT in
`reporting.module.ts`:

```ts
ReportEngineModule.forFeature([accountsByRoleCube, yourNewCube]),
```

The cube import and the `forFeature` line live in the header's "MANUALLY MAINTAINED —
re-apply after regen" section: edit the generated file directly; `.origin` reconciliation
preserves your change across regenerations.

`ReportEngineModule.forRoot()` is imported EXACTLY ONCE, by
`backend/src/@api/reporting/reporting.module.ts` — it owns the single `ReportRegistry`,
`ExecuteReportService`, the read-only pool and its boot preflight. Your BC's `forFeature`
module has NO import relationship with reporting's `forRoot()` module: at boot, the registry
finds every BC's contribution by discovery (`DiscoveryService` scans the whole application
graph, not just modules reachable through imports) and rejects two cubes sharing a `key`,
even across different BCs, naming the key.

**If you forget this step**, the cube compiles and its file sits on disk, but nothing
discovers it — `ReportRegistry.listAll()` never returns it, so the system-report loader
treats every existing row under its `definitionKey` as an orphan and DELETES it (with its
favorites) at the very next boot (D12). This is silent until someone notices the report is
gone from the catalog — there is no boot warning for "a cube file exists but nothing
registers it".

## 12. Verify

Boot the backend (`pnpm --filter aurora-back start:dev`): registration validates key
uniqueness, ratio measure references, declared filters, and every `systemReports` selection
fail-fast, then the seed logs the created instances. `tenantColumns` is NOT part of this
validation (Non-Goal) — a cube with a wrong or missing tenant predicate boots cleanly and
looks correct until it leaks or over-filters data. Verify every table with a tenant column
by hand against the owning BC's model before registering the cube; review is the control
here, not boot validation. Run the reporting suites
(`pnpm --filter aurora-back test -- src/@aurora/modules/report-engine/ src/@app/reporting/`)
and execute the report from `/reporting` to smoke the real SQL against real data.
