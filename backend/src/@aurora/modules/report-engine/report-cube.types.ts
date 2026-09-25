/**
 * Core type definitions for the Report Engine.
 * HR-PORTS-001 COMPLY: no imports from @app or @api; the only external import is the
 * `@aurorajs.dev/core-back` package (the Aurora Query DSL operator vocabulary).
 */
import { WHERE_OPERATOR } from '@aurorajs.dev/core-back';

// ---------------------------------------------------------------------------
// Filter contract (D3) — one typed filter shared by engine, GraphQL and frontend
// ---------------------------------------------------------------------------

/**
 * Operator vocabulary for report filters. `eq`/`gte` reuse the Aurora Query DSL
 * (`WHERE_OPERATOR`) so the wire value equals the DSL/engine literal; `within` is a
 * report-engine-only operator (a half-open interval over TWO expressions — the DSL
 * `between` is an inclusive tuple on ONE field and is not reused, see design D5).
 */
export const REPORT_FILTER_OPERATOR = {
  EQ: WHERE_OPERATOR.EQ,
  GTE: WHERE_OPERATOR.GTE,
  WITHIN: 'within',
} as const;

export type ReportFilterOperator =
  (typeof REPORT_FILTER_OPERATOR)[keyof typeof REPORT_FILTER_OPERATOR];

/**
 * One flat value object (not a per-operator union) because GraphQL input types cannot
 * express unions — the operator registry entry validates which fields are present.
 */
export interface ReportFilterValue {
  text?: string;
  number?: number;
  boolean?: boolean;
  /** ISO-8601 instant with an explicit offset. */
  from?: string;
  /** ISO-8601 instant with an explicit offset. */
  to?: string;
}

/** A single effective filter — replaces the removed `ColumnFilter` (D3). */
export interface ReportFilter {
  id: string;
  operator: ReportFilterOperator;
  value: ReportFilterValue;
}

/** A single sort clause — replaces the removed `SortingState` (D3; the engine type is ONE item). */
export interface ReportSort {
  id: string;
  desc: boolean;
}

/** Pagination input from the caller — replaces the removed `PaginationInput` (D3). */
export interface ReportPagination {
  page: number;
  pageSize: number;
}

/** Runtime-only parameters passed to `executeReport` — no open-ended `params` map (D9). */
export interface ExecuteReportParams {
  filters?: ReportFilter[];
  sort?: ReportSort[];
  pagination?: ReportPagination;
}

// ---------------------------------------------------------------------------
// Cube definition types
// ---------------------------------------------------------------------------

export type ResultMode = 'client' | 'server';

export const RESULT_MODE = {
  CLIENT: 'client',
  SERVER: 'server',
} as const;

export type JoinType = 'inner' | 'left' | 'right';

export const JOIN_TYPE = {
  INNER: 'inner',
  LEFT: 'left',
  RIGHT: 'right',
} as const;

/** Cardinality of a join: one = the joined table does NOT multiply rows; many = it does. */
export type JoinCardinality = 'one' | 'many';

export const JOIN_CARDINALITY = {
  ONE: 'one',
  MANY: 'many',
} as const;

export type AggregateFunction = 'COUNT' | 'SUM' | 'AVG' | 'MIN' | 'MAX';

export const AGGREGATE_FUNCTION = {
  COUNT: 'COUNT',
  SUM: 'SUM',
  AVG: 'AVG',
  MIN: 'MIN',
  MAX: 'MAX',
} as const;

export type ColumnType = 'dimension' | 'measure';

export const COLUMN_TYPE = {
  DIMENSION: 'dimension',
  MEASURE: 'measure',
} as const;

/** Tenant column declaration for a single table/join alias. */
export interface TenantColumnDeclaration {
  /** The actual SQL column name for the tenant filter. */
  column: string;
  /** True when the column is uuid[] (array), false when scalar uuid FK. */
  isArray: boolean;
  /**
   * True when NULL means "visible to everyone" (global records).
   * Generates: `col IS NULL OR col && :dTenants` instead of just `col && :dTenants`.
   */
  nullable?: boolean;
}

// ---------------------------------------------------------------------------
// Column display config (serializable — crosses GraphQL as JSON)
// ---------------------------------------------------------------------------

/**
 * Column data type values for display hints.
 * Mirrors the data-table ColumnDataType enum VALUES as a string union
 * so the backend cube can reference them WITHOUT importing frontend types.
 * HR-PORTS-001 COMPLY: no import from @app or frontend.
 */
export type ColumnDisplayType = 'BOOLEAN' | 'DATE' | 'ENUM' | 'NUMBER' | 'STRING' | 'TIMESTAMP';

/**
 * Serializable per-column presentation config declared by the cube author.
 *
 * ALL fields are optional and data-only (no functions).
 * This object crosses the GraphQL wire as a JSON scalar and is interpreted
 * by the frontend `buildReportColumns`. The backend MUST NOT import frontend
 * or TanStack types; the frontend owns all function-typed parts.
 *
 * Design principle: `DataTableColumnDef` is the source of truth; `display` is its
 * serializable projection. Non-serializable parts (functions like `cell`) are
 * referenced by name via `cellRenderer`.
 *
 * Excluded fields and rationale:
 * - `hidden`: removed — was never a `DataTableColumnDef` field and was never wired.
 *   The real mechanism is the table's `columnVisibility` (out of scope). Dead hint.
 * - `relation`: not applicable to reports. Report rows are positional `unknown[][]`
 *   with engine-assigned accessors by index; there is no Sequelize `include` to derive.
 * - `sticky`: deferred — depends on the column-pinning quirk; add when a wide report needs it.
 *
 * D1 (design.md): never add function-typed fields here.
 */
export interface ColumnDisplay {
  /**
   * Human-readable header label for this column.
   * Moved here from the top-level `CubeDimension.label`/`CubeMeasure.label` so that
   * all presentational config lives in one place. `buildColumnMeta` resolves
   * `ColumnMeta.label` as `display?.label ?? key`.
   */
  label?: string;
  /** Column data type for cell renderer selection. */
  columnType?: ColumnDisplayType;
  /** Preferred column width in pixels. */
  size?: number;
  /** Minimum column width in pixels. */
  minSize?: number;
  /** Whether the column is sortable. Default: true. */
  sortable?: boolean;
  /** Whether the column is filterable. Default: true. */
  filterable?: boolean;
  /** Whether the column is exportable. Default: true. */
  exportable?: boolean;
  /** Whether the column participates in full-text search. Mirrors DataTableColumnDef.searchable. */
  searchable?: boolean;
  /**
   * Header and cell text alignment.
   * Only 'left' and 'right' are supported; 'center' is not a data-table mechanism.
   */
  align?: 'left' | 'right';
  /**
   * Key of a registered frontend cell renderer.
   * The frontend registry resolves this key to a CellFactory (dependency inversion by name).
   * When the key is not registered, falls back to columnType/role rendering (D4).
   */
  cellRenderer?: string;
}

/** A dimension column declaration inside a cube. */
export interface CubeDimension {
  /** Alias used in selections and result columns. */
  key: string;
  /** SQL expression (e.g. `orders.status`, `date_trunc('month', orders.created_at)`). */
  expression: string;
  /** Table alias this dimension belongs to. Used for cardinality checks. */
  tableAlias: string;
  /**
   * Optional declarative display config. Absent = current role-based rendering (D5).
   * The human-readable header label is declared as `display.label` (moved from top-level).
   */
  display?: ColumnDisplay;
}

/**
 * A measure that compiles `FN(expression)` over one table's column — today's shape,
 * discriminated by `kind: 'aggregate'` (D7 in design.md).
 */
export interface CubeAggregateMeasure {
  kind: 'aggregate';
  /** Alias used in selections and result columns. */
  key: string;
  /** SQL expression for the value BEFORE applying the aggregate function. */
  expression: string;
  /** Table alias this measure belongs to. */
  tableAlias: string;
  /** The aggregate function to apply. */
  aggregateFunction: AggregateFunction;
  /** Optional unit label (e.g. '€', '%') for display purposes. */
  unit?: string;
  /**
   * Optional declarative display config. Absent = current role-based rendering (D5).
   * The human-readable header label is declared as `display.label` (moved from top-level).
   * Note: `unit` stays here (out of scope for the label-move; it is a data annotation,
   * not a column presentation hint).
   */
  display?: ColumnDisplay;
}

/**
 * A measure that compiles `(numerator)::numeric / NULLIF((denominator)::numeric, 0)` over
 * two `aggregate` measures of the SAME cube (D7 in design.md). `numerator` and
 * `denominator` are measure KEYS, not SQL expressions — no nested ratios (registration
 * rejects a ratio referencing another ratio).
 */
export interface CubeRatioMeasure {
  kind: 'ratio';
  /** Alias used in selections and result columns. */
  key: string;
  /** Key of an `aggregate` measure of this cube. */
  numerator: string;
  /** Key of an `aggregate` measure of this cube. */
  denominator: string;
  /** Optional unit label (e.g. '€', '%') for display purposes. */
  unit?: string;
  /** Optional declarative display config. Absent = current role-based rendering (D5). */
  display?: ColumnDisplay;
}

/** A measure column declaration inside a cube — either `aggregate` or `ratio` (D7). */
export type CubeMeasure = CubeAggregateMeasure | CubeRatioMeasure;

// ---------------------------------------------------------------------------
// Declared cube filters (D4) — separate from dimensions, never enter GROUP BY
// ---------------------------------------------------------------------------

/** The only widget today is `dateRange`, which emits the `within` operator. */
export const REPORT_FILTER_WIDGET = {
  DATE_RANGE: 'dateRange',
} as const;

export type ReportFilterWidget = (typeof REPORT_FILTER_WIDGET)[keyof typeof REPORT_FILTER_WIDGET];

/** Widget → the operator it emits. Boot validation checks the widget's operator is declared. */
export const REPORT_FILTER_WIDGET_OPERATOR: Record<ReportFilterWidget, ReportFilterOperator> = {
  dateRange: 'within',
};

/** A single SQL expression predicate target (`eq`, `gte`). */
export interface ReportExpressionTarget {
  kind: 'expression';
  /** Alias-qualified SQL expression, e.g. `evt.status`. */
  sql: string;
}

/** A half-open interval over two SQL expressions (`within`). */
export interface ReportIntervalTarget {
  kind: 'interval';
  /** Alias-qualified SQL expression for the interval start. */
  startSql: string;
  /** Alias-qualified SQL expression for the interval end. */
  endSql: string;
}

export type ReportFilterTarget = ReportExpressionTarget | ReportIntervalTarget;

/**
 * A cube-declared filter (D4): separate from dimensions — it contributes only a
 * `WHERE` predicate, never `GROUP BY` / `SELECT` / result columns.
 */
export interface CubeFilter {
  /** Alias used in selections; must be unique across dimensions ∪ measures ∪ filters. */
  key: string;
  /** Display label for the filter bar control. */
  label: string;
  /** Which frontend widget renders this filter. */
  widget: ReportFilterWidget;
  /** Operators allowed for this filter — each entry's registry acceptance is checked at boot. */
  operators: ReportFilterOperator[];
  /** The SQL target this filter's operator compiles against. */
  target: ReportFilterTarget;
}

/**
 * A curated system-report instance declared by the cube author.
 *
 * Colocated with the cube (not a separate DI token/registry) because the instance
 * is conceptually owned by its cube: it travels through `ReportRegistry.listAll()`,
 * already injected by `ReportingSystemReportLoaderService` — zero new DI wiring.
 *
 * `selection` is validated at registration time (`validateCubeRegistration`) against
 * the cube's own whitelist and the cardinality guard, so an invalid instance fails
 * the boot instead of failing at execution time.
 */
export interface CubeSystemReport {
  /** Human-readable name. Becomes the seeded report row's `name` (find-or-create key). */
  name: string;
  /** Short description. Falls back to the cube's `description` when absent. */
  description?: string;
  /** The dimensions/measures/filters/sort selection for this instance. */
  selection: ReportSelection;
  // No `visibility` field on purpose: seeded rows are always isSystem:true with
  // accountId:null, and the catalog ignores `visibility` for system rows — the
  // seeder always writes 'public'.
}

/** A join descriptor inside a cube definition. */
export interface CubeJoin {
  /** Alias for the joined table. Used to look up tenantColumns. */
  tableAlias: string;
  /** SQL for the JOIN clause, e.g. `LEFT JOIN iam.accounts a ON a.id = orders.account_id`. */
  sql: string;
  /** Join type. */
  type: JoinType;
  /**
   * Cardinality relative to the primary (fact) table.
   * `one` = does not multiply rows (safe for all aggregations).
   * `many` = multiplies rows (SUM/AVG on the fact table become unsafe).
   */
  cardinality: JoinCardinality;
}

/** The cube definition — the compile-time whitelist for one report type. */
export interface ReportCube {
  /** Unique identifier string, e.g. `reporting.pilot`. */
  key: string;
  /**
   * Catalog category for the seeded report rows of this cube (e.g. 'IAM', 'Sales').
   * If absent, falls back to 'System'.
   */
  category?: string;
  /**
   * Short description of what this cube measures. Falls back to a report
   * instance's own `description` when declared there; otherwise used as the
   * cube-level default description for its seeded system reports.
   */
  description?: string;
  /**
   * Result delivery mode.
   * - `client`: single full query up to hard cap; client-side sort/filter.
   * - `server`: server-side paginated query + COUNT query.
   * Default: `client`.
   */
  resultMode: ResultMode;
  /**
   * The primary (fact) table alias. May or may not have a `tenantColumns` entry
   * (D1: an entry per alias is optional — `tenantColumns` MAY be `{}` entirely).
   */
  primaryTableAlias: string;
  /** SQL fragment for the primary table / FROM clause (e.g. `orders o`). */
  primaryTableSql: string;
  /** Dimension whitelist. */
  dimensions: CubeDimension[];
  /** Measure whitelist. */
  measures: CubeMeasure[];
  /** Optional joins. */
  joins?: CubeJoin[];
  /**
   * Declared filters (D4): separate from dimensions — narrow rows without adding a
   * result column. Absent or empty means the cube declares no filter beyond dimension
   * `eq` and measure `gte` filters resolved through the whitelist.
   */
  filters?: CubeFilter[];
  /**
   * Fixed WHERE predicates applied to EVERY execution of this cube.
   *
   * Each entry is a raw SQL fragment written by the cube author (a developer, reviewed via PR).
   * These are NOT user-supplied values and carry NO bind parameters — they are developer-trusted
   * fixed conditions, analogous to the JOIN clauses in `cube.joins`.
   *
   * Typical use: permanent scoping conditions that should never be overridable at runtime —
   * e.g. excluding system/internal rows (`'acc.type != 'system''`), restricting to a status,
   * or a soft-delete guard IF the table is paranoid. (Aurora currently uses hard delete, so a
   * deleted_at guard is not needed today, but the engine bypasses Sequelize hooks via raw SQL,
   * so any such guard must be expressed here explicitly.)
   *
   * Predicate ordering in the generated WHERE clause:
   *   tenantPredicates → baseFilter → extraWhere (caller-supplied runtime filters)
   *
   * @example
   * baseFilter: ["acc.type != 'system'"]
   */
  baseFilter?: string[];
  /**
   * Tenant column mapping by table alias. MAY omit any alias (D1): declare an entry
   * exactly for the tables that carry a tenant column in their owning bounded context —
   * a table without its own tenant column (a pivot, a lookup, or a BC with
   * `hasTenant: false`) gets no entry and no tenant predicate. The fail-closed account
   * checks (absent account, empty `dTenants`) still run regardless of how many entries
   * are declared, including none (supersedes BR-REPORT-001).
   */
  tenantColumns: Record<string, TenantColumnDeclaration>;
  /**
   * Permissions of the SOURCE DATA that this report exposes (AND semantics: the account
   * must hold ALL of them to execute this cube).
   *
   * This is a SECURITY BOUNDARY — it must be declared by the cube author (developer) and
   * is immutable at runtime. Absence or empty array means no extra requirement beyond the
   * general `reporting.report.get` permission already checked by the catalog/execute handler.
   *
   * @example
   * requiredPermissions: ['iam.account.get']
   */
  requiredPermissions?: string[];
  /**
   * Curated system-report instances to seed for this cube. REQUIRED — every
   * registered cube MUST declare at least one entry (BR-REPORT:
   * system-report-required) so it stays discoverable in the catalog. There is no
   * runtime fallback: a cube with zero declared instances fails registration
   * (`validateCubeRegistration` throws) instead of falling back to a fabricated
   * minimal instance.
   *
   * Seeded (find-or-create by `{ definitionKey, name, isSystem: true }`) by the
   * `ReportingSystemReportLoaderService` invoked from `reporting.seeder.ts`.
   *
   * Each entry's `selection` is validated against this cube's whitelist and the
   * cardinality guard at registration time — see `validateCubeRegistration`.
   */
  systemReports: CubeSystemReport[];
}

// ---------------------------------------------------------------------------
// Selection / Instance types (the runtime jsonb "what to query")
// ---------------------------------------------------------------------------

/**
 * The INSTANCE / selection — the runtime subset of a cube chosen by the report definition.
 * Every field here must be validated against the cube's whitelist before SQL construction.
 */
export interface ReportSelection {
  /** Keys of dimensions to include. */
  dimensions: string[];
  /** Keys of measures to include. */
  measures: string[];
  /** Default filters to apply — `{ id, operator, value }`, ids resolve against the union
   * of dimensions ∪ measures ∪ declared filters. */
  filters?: ReportFilter[];
  /** Default sort. */
  sort?: ReportSort[];
}

// ---------------------------------------------------------------------------
// Result types
// ---------------------------------------------------------------------------

/** Metadata for a single column in the query result. */
export interface ColumnMeta {
  /** Dimension or measure key. */
  key: string;
  /** Column type for rendering hints. */
  type: ColumnType;
  /** Display label. */
  label?: string;
  /** Unit suffix for measures (e.g. '€', '%'). */
  unit?: string;
  /** Optional serializable display config declared by the cube author (D1). */
  display?: ColumnDisplay;
}

/** Metadata about the query execution result. */
export interface ResultMeta {
  /**
   * Total number of groups (server mode: for pagination).
   * null in client mode (no pagination).
   */
  total: number | null;
  /** The result mode used for this execution. */
  mode: ResultMode;
}

/** Normal execution result. */
export interface ExecuteReportResult {
  columns: ColumnMeta[];
  rows: unknown[][];
  meta: ResultMeta;
}

/** Sentinel returned when client-mode result exceeds the hard row cap. */
export interface TooLargeResult {
  tooLarge: true;
  columns: [];
  rows: [];
  meta: { total: null };
}

export type ReportResult = ExecuteReportResult | TooLargeResult;

/** The authenticated account shape as seen by the engine (port-facing minimal interface). */
export interface ReportAccount {
  dTenants: string[];
  /**
   * The account's effective permissions (flattened from all assigned roles).
   * Maps to `dPermissions.all` on IamAccount.
   * Required for the engine to enforce cube-level `requiredPermissions`.
   */
  permissions: string[];
}
