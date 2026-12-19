/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> =
  T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/**
 * Payload of the resolve operation: the item, a positive whole quantity and one photo (JPEG, PNG or
 * WebP, at most 10 MB, checked from its bytes). The state is never sent: the server moves the item to
 * READY from the state stored on the item.
 */
export type FixtureResolveStatefulItemInput = {
  id: string | number;
  photo: File;
  quantity: number;
};

/**
 * -----------------------------------------------------------------------------
 * # QueryStatementInput → the Aurora Query DSL (How-To)
 * -----------------------------------------------------------------------------
 * The Aurora Query DSL is the ORM-neutral wire contract for querying aggregates.
 * It replaced the Sequelize-shaped `QueryStatement` (F3 cutover): it is
 * isomorphic to Drizzle's Relational Query Builder v2 and carries NO
 * ORM-specific keys — no `include`, `attributes`, `literal`, `fn`, or `col`.
 *
 * ```graphql
 * input QueryStatementInput {
 *   where: JSON
 *   relations: JSON
 *   order: JSON
 *   aggregation: JSON
 *   limit: GraphQLInt
 *   offset: GraphQLInt
 * }
 * ```
 *
 * ## GENERAL NOTES
 * - **Four blocks, each with ONE job**: `where` filters rows (parent rows,
 *   including via a relation-key EXISTS check); `relations` shapes which
 *   children get loaded and how, WITHOUT touching which parent rows come back;
 *   `order` sorts, including by a relation column via dot-path; `aggregation`
 *   routes count/sum/avg/min/max/group queries to the core select builder.
 *   This is a deliberate split from Sequelize's `include`, which conflated
 *   "load this association", "filter parents by it", and "shape the joined
 *   rows" into one option bag — the DSL never lets you accidentally do two of
 *   those at once.
 * - **No raw escape hatch**: there is no `literal`, `fn`, `col`, or raw-SQL key
 *   anywhere in the DSL. Every query is validated by a default-deny whitelist
 *   walker before translation — an operator or key that is not on the
 *   whitelist is rejected before it reaches the database. This closes the
 *   injection surface the old `attributes: { literal: ... }` escape hatch
 *   opened.
 * - **Operator names are Aurora-owned**, not Sequelize Symbol operators: no
 *   `[Op.gte]`/`"[gte]"` bracket-stringified keys — a leaf comparison is a
 *   plain object, e.g. `{ "age": { "gte": 18 } }`.
 *
 * # WHERE — Filtering
 * A nested filter tree. Each key is either a logical connector (`and`/`or`/
 * `not`) or a field/relation name mapped to a leaf comparison (or, for a
 * relation name, a nested `where` node evaluated as an EXISTS check against
 * that relation).
 *
 * ### Logical combinations
 * ```json
 * {
 *   "where": {
 *     "and": [
 *       { "status": { "eq": "active" } },
 *       { "age": { "gte": 18 } }
 *     ]
 *   }
 * }
 * ```
 *
 * Other forms:
 * ```json
 * { "where": { "or": [ { "role": { "eq": "admin" } }, { "role": { "eq": "editor" } } ] } }
 * { "where": { "not": { "deletedAt": { "isNull": false } } } }
 * ```
 *
 * Supported: `and`, `or`, `not`.
 *
 * ### Filtering parents by a relation (EXISTS, not a join)
 * A relation key placed inside `where` filters the PARENT rows by an EXISTS on
 * that relation — it does NOT shape or load the related rows. To also load
 * the relation's data, add it (independently) to the `relations` block below.
 *
 * ```json
 * { "where": { "role": { "name": { "iLike": "%admin%" } } } }
 * ```
 * Only parent rows that have at least one related `role` whose `name` matches
 * are returned. This is the DSL's answer to Sequelize's
 * `{ "include": [...], "where": { "$role.name$": "..." } }` path-syntax
 * join-filter — no `$...$` qualification needed, no ambiguity about which
 * table a bare column name belongs to (the relation key already scopes it).
 *
 * ### Equality & nulls
 * ```json
 * { "where": { "id": { "eq": 123 } } }
 * { "where": { "tenantId": { "ne": "public" } } }
 * { "where": { "deletedAt": { "isNull": true } } }
 * ```
 *
 * Supported: `eq`, `ne`, `isNull`.
 *
 * ### Comparisons (numbers/dates)
 * ```json
 * { "where": { "price": { "gt": 10 } } }
 * { "where": { "price": { "gte": 10 } } }
 * { "where": { "createdAt": { "lt": "2025-01-01T00:00:00Z" } } }
 * ```
 *
 * Supported: `gt`, `gte`, `lt`, `lte`.
 *
 * ### Ranges
 * ```json
 * { "where": { "score": { "between": [70, 90] } } }
 * ```
 *
 * Supported: `between` (two-element tuple `[min, max]`).
 *
 * ### Sets (IN / NOT IN)
 * ```json
 * { "where": { "status": { "in": ["draft", "published"] } } }
 * { "where": { "status": { "notIn": ["archived"] } } }
 * ```
 *
 * Supported: `in`, `notIn`.
 *
 * ### Pattern matching (strings)
 * ```json
 * { "where": { "name": { "iLike": "%madrid%" } } }
 * ```
 *
 * Supported: `iLike` (case-insensitive `LIKE`, dialect-specific to Postgres —
 * the DSL keeps the name close to the operator most APIs already use).
 *
 * ### Arrays
 * ```json
 * { "where": { "tags": { "overlap": ["react", "node"] } } }
 * { "where": { "tags": { "contains": ["graphql"] } } }
 * ```
 *
 * Supported: `contains`, `overlap`.
 *
 * # RELATIONS — Shaping Loaded Children
 * `relations` is a SEPARATE block from `where`. It declares, per relation,
 * either `true` (load with no extra shaping) or a recursive query node that
 * restricts/orders/paginates the LOADED CHILDREN without touching which parent
 * rows come back.
 *
 * Load with no shaping:
 * ```json
 * { "relations": { "role": true } }
 * ```
 *
 * Shape the loaded children (parents are untouched — a parent with no
 * matching child still appears, with an empty relation):
 * ```json
 * {
 *   "relations": {
 *     "role": {
 *       "where": { "active": { "eq": true } },
 *       "order": [{ "field": "name", "dir": "asc" }],
 *       "limit": 5
 *     }
 *   }
 * }
 * ```
 *
 * Nested relations (recursive):
 * ```json
 * {
 *   "relations": {
 *     "fleetAircraft": {
 *       "relations": {
 *         "aircraftModel": true
 *       }
 *     }
 *   }
 * }
 * ```
 *
 * Many-to-many relations use the same shape as any other relation — the DSL
 * does not expose a pivot-table option bag (`through`); pivot columns, if
 * needed, are modeled as their own aggregate/relation.
 *
 * ---
 *
 * # ORDER — Sorting
 * An array of `{ field, dir }` entries. `field` accepts a dot-path to a
 * relation column; `dir` is `"asc"` or `"desc"`.
 *
 * ```json
 * { "order": [{ "field": "createdAt", "dir": "desc" }] }
 * { "order": [{ "field": "name", "dir": "asc" }, { "field": "id", "dir": "desc" }] }
 * ```
 *
 * Order by a relation column (dot-path):
 * ```json
 * { "order": [{ "field": "role.name", "dir": "asc" }] }
 * ```
 * When the RQB v2 engine cannot express ordering the parent by a relation
 * column, the query transparently routes to the core select builder (a join)
 * — the caller receives the same DSL result shape either way.
 *
 * ### KNOWN LIMITATION — cannot order by an `aggregation` alias
 * `order.field` must name a REAL column (own table, or `relation.column` via
 * dot-path) — it is resolved with a plain column lookup against the base table
 * (or the joined relation table), never against the `SELECT` list. It CANNOT
 * name an `aggregation.fields[].as` alias:
 * ```json
 * {
 *   "aggregation": { "fields": [{ "fn": "count", "field": "id", "as": "total" }], "groupBy": ["status"] },
 *   "order": [{ "field": "total", "dir": "desc" }]
 * }
 * ```
 * `total` is not a column on the base table, so this resolves to an undefined
 * column and fails at the core select builder — the aggregate function is never
 * re-materialized in the `ORDER BY` clause the way it is in the `SELECT` clause.
 * This differs from the report-engine's cube query builder
 * (`ReportServerMode.buildOrderBy`), which sidesteps the problem entirely by
 * re-expanding the full aggregate expression (e.g. `COUNT(o.amount) DESC`)
 * instead of referencing the alias — that path has no equivalent limitation.
 * Until the DSL/`DrizzleCriteria` core select builder gains the same
 * re-expansion, order by one of the `groupBy` fields (a real column) instead of
 * an aggregation alias.
 *
 * ---
 *
 * # AGGREGATION — count / sum / avg / min / max / group
 * The aggregation block is ALWAYS routed to Drizzle's core select builder
 * (RQB does not support aggregations). It is Aurora-owned keys only — never a
 * raw SQL string.
 *
 * ```json
 * {
 *   "aggregation": {
 *     "fields": [
 *       { "fn": "count", "field": "*", "as": "total" },
 *       { "fn": "avg", "field": "salary", "as": "avgSalary" }
 *     ],
 *     "groupBy": ["status"]
 *   }
 * }
 * ```
 *
 * Supported functions: `count`, `sum`, `avg`, `min`, `max`.
 *
 * ---
 *
 * # LIMIT / OFFSET — Pagination
 * ```json
 * { "limit": 20, "offset": 40 }
 * ```
 * - `limit` → maximum number of rows to return.
 * - `offset` → number of rows to skip before returning results.
 *
 * Unlike Sequelize, there is no `distinct`/`col` pair to de-duplicate
 * root-row counts inflated by a join: the DSL's `relations` block never joins
 * in a way that duplicates parent rows (it is a separate query per relation
 * level, RQB-style), so no manual de-duplication flag is needed.
 *
 * ---
 *
 * # VALIDATION CAPS — hard limits enforced by `QueryDslValidator`
 * Every statement is walked by the default-deny whitelist validator BEFORE
 * translation. Two structural caps apply regardless of the caller's own
 * pagination or nesting choices (`@aurorajs.dev/core-back`,
 * `domain/persistence/query-dsl/query-dsl-validator.ts`,
 * `DEFAULT_MAX_LIMIT` / `DEFAULT_MAX_DEPTH`):
 * - **`limit` ≤ 10000** — a `limit` above this value is rejected outright
 *   (closes the unbounded-pagination hole a huge `limit` would otherwise open).
 * - **Nesting `depth` ≤ 10** — applies to the `where` tree (including nested
 *   `and`/`or`/`not` and relation-EXISTS nesting) and to the `relations` block
 *   (including nested `relations.<name>.relations...`). Crafted JSON deeper than
 *   10 levels is rejected with a validation error instead of risking a stack
 *   overflow.
 *
 * Both are process-wide defaults, not per-request configurable from the wire —
 * a statement that violates either cap never reaches the database.
 *
 * ---
 *
 * # END-TO-END EXAMPLES
 * ### Example 1 — Active accounts with roles ordered by role name
 * ```json
 * {
 *   "where": { "status": { "eq": "active" } },
 *   "relations": {
 *     "role": { "order": [{ "field": "name", "dir": "asc" }] }
 *   },
 *   "order": [{ "field": "role.name", "dir": "asc" }],
 *   "limit": 50,
 *   "offset": 0
 * }
 * ```
 *
 * ### Example 2 — Case-insensitive search + range + nested relation
 * ```json
 * {
 *   "where": {
 *     "and": [
 *       { "name": { "iLike": "%aion%" } },
 *       { "createdAt": { "between": ["2025-01-01", "2025-12-31"] } }
 *     ]
 *   },
 *   "relations": {
 *     "engineModel": true,
 *     "fleetAircraft": {
 *       "relations": { "aircraftModel": true }
 *     }
 *   },
 *   "order": [{ "field": "createdAt", "dir": "desc" }]
 * }
 * ```
 *
 * ### Example 3 — Aggregation with group
 * ```json
 * {
 *   "aggregation": {
 *     "fields": [{ "fn": "count", "field": "*", "as": "total" }],
 *     "groupBy": ["status"]
 *   },
 *   "order": [{ "field": "status", "dir": "asc" }]
 * }
 * ```
 *
 * ---
 *
 * # OPERATOR REFERENCE
 * - **Logical**:      and, or, not
 * - **Equality**:     eq, ne, isNull
 * - **Comparison**:   gt, gte, lt, lte
 * - **Ranges**:        between
 * - **Sets**:         in, notIn
 * - **Patterns**:     iLike
 * - **Arrays**:       contains, overlap
 * - **Aggregation**:  count, sum, avg, min, max (with optional groupBy)
 *
 * Any operator or key NOT in this list is rejected by the default-deny
 * whitelist validator before the query is translated — including MySQL-only
 * fossils Sequelize used to accept (`IndexHints`) and any raw-SQL escape hatch
 * (`literal`, `fn`, `col`). See `openspec/specs/aurora-query-dsl/spec.md` for
 * the full normative contract.
 */
export type QueryStatementInput = {
  aggregation?: any;
  limit?: number | null | undefined;
  offset?: number | null | undefined;
  order?: any;
  relations?: any;
  where?: any;
};

export type IamMeAccountPermissionsQueryVariables = Exact<{ [key: string]: never }>;

export type IamMeAccountPermissionsQuery = {
  iamMeAccount: {
    id: string;
    dPermissions: any;
    user: { id: string; langId: string | null } | null;
  };
};

export type CoreLangsQueryVariables = Exact<{ [key: string]: never }>;

export type CoreLangsQuery = { coreGetLangs: Array<{ id: string; iso6392: string } | null> };

export type FixtureItemResolutionErrorStateQueryVariables = Exact<{
  query?: QueryStatementInput | null | undefined;
}>;

export type FixtureItemResolutionErrorStateQuery = {
  automationFindStateMachineState: { id: string; code: string } | null;
};

export type FixtureItemResolutionPaginateQueryVariables = Exact<{
  query?: QueryStatementInput | null | undefined;
}>;

export type FixtureItemResolutionPaginateQuery = {
  fixturePaginateStatefulItems: { total: number; count: number; rows: Array<any> };
};

export type FixtureItemResolutionFindQueryVariables = Exact<{
  id?: string | number | null | undefined;
}>;

export type FixtureItemResolutionFindQuery = {
  fixtureFindStatefulItemById: {
    id: string;
    code: string;
    channel: string | null;
    stateId: string;
  } | null;
};

export type FixtureItemResolutionResolveMutationVariables = Exact<{
  payload: FixtureResolveStatefulItemInput;
}>;

export type FixtureItemResolutionResolveMutation = {
  fixtureResolveStatefulItem: {
    id: string;
    stateId: string;
    quantity: number | null;
    photo: any;
  } | null;
};
