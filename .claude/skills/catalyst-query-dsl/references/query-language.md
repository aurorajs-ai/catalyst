# Aurora Query DSL — exhaustive language reference

> Read [`../SKILL.md`](../SKILL.md) first for the essentials (shape, orthogonality rule,
> validation caps, migration table). This file is the deep per-operator, per-block reference —
> load it when you need a concrete example to copy, not to learn the concept for the first time.

The examples below cite real call sites from the Aurora Catalyst backend (handler paths included
as ground truth), but the DSL shape they demonstrate is identical on any consuming stack — the
same `where` / `relations` / `order` object works whether it is built in a NestJS handler or an
Angular component before being sent over GraphQL.

## `where` — leaf operators, one example each

| Operator   | Example                                        | Notes                                                 |
| ---------- | ------------------------------------------------ | -------------------------------------------------------- |
| `iLike`    | `{ name: { iLike: '%admin%' } }`                | Case-insensitive pattern match. Value must be a string.  |
| `eq`       | `{ id: { eq: accountId } }`                     | Scalar equality.                                          |
| `ne`       | `{ status: { ne: 'archived' } }`                | Scalar inequality.                                        |
| `gt`       | `{ createdAt: { gt: '2026-01-01' } }`           | Scalar `>`.                                                |
| `gte`      | `{ age: { gte: 18 } }`                          | Scalar `>=`.                                               |
| `lt`       | `{ price: { lt: 100 } }`                        | Scalar `<`.                                                |
| `lte`      | `{ price: { lte: 100 } }`                       | Scalar `<=`.                                               |
| `in`       | `{ id: { in: roleIds } }`                       | Array of scalars.                                          |
| `notIn`    | `{ status: { notIn: ['deleted', 'banned'] } }`  | Array of scalars.                                          |
| `between`  | `{ price: { between: [10, 20] } }`              | Exactly a 2-element scalar tuple.                          |
| `isNull`   | `{ roleId: { isNull: true } }`                  | Boolean. `isNull: false` → `IS NOT NULL`.                 |
| `contains` | `{ tags: { contains: 'admin' } }`               | Set/array containment (PG `@>`). Scalar auto-wrapped.     |
| `overlap`  | `{ tags: { overlap: ['admin', 'ops'] } }`       | Set/array intersection (PG `&&`).                          |

`ScalarValue = string | number | boolean | null` — no dates-as-objects, no raw SQL fragments.
`between` has no direct equivalent in every relational query builder — a translation layer may
decompose it internally (e.g. into `gte` + `lte`), but you never see that decomposition from the
DSL side; you always compose and read `between` as one operator.

## `where` — logical connectors

`and` / `or` take an array of nested `WhereClause`; `not` takes a single nested `WhereClause`.

Real usage — a backend handler composing `isActive=true AND (isExecuted=false OR isUpdated=true)`
(`backend/src/@app/tools/procedure/application/run-scripts/tools-run-scripts-procedure.handler.ts`):

```typescript
const pendingQuery: QueryStatement = {
  where: {
    and: [
      { isActive: { eq: true } },
      { or: [{ isExecuted: { eq: false } }, { isUpdated: { eq: true } }] },
    ],
  },
  order: [
    { field: 'name', dir: 'asc' },
    { field: 'version', dir: 'desc' },
  ],
};
```

Dynamically-built `or`, from a uniqueness check across three optional fields
(`backend/src/@app/iam/account/application/create/iam-create-account.handler.ts`):

```typescript
import type { WhereClause } from '@aurorajs.dev/core-back';

const orClauses: WhereClause[] = [{ username: { eq: payload.username } }];
if (payload.email) orClauses.push({ email: { eq: payload.email } });
if (payload.code) orClauses.push({ code: { eq: payload.code } });

const existingAccounts = await this.getAccountsService.main({
  where: { or: orClauses },
});
```

`RAW`, `AND`, `OR`, `NOT` (uppercase) are RESERVED and explicitly rejected as field/relation names
at every depth — defense-in-depth against a translation layer's own reserved filter keys.

## Relation key inside `where` — EXISTS on the parent, never child-shaping

A relation name used as a key inside `where` filters the **parent** rows via an EXISTS-style
predicate. It does not shape which children get loaded — that is the separate `relations` block.
Same recursive tree shape; the validator recurses into it exactly like a nested `where`:

```typescript
// Only parent rows that have at least one related `role` named like '%admin%'.
where: { role: { name: { iLike: '%admin%' } } }
```

## `relations` block — shapes loaded children without filtering parents

`relations: Record<string, true | RelationNode>` is the eager-load mechanism. `true` loads the
relation with no extra shaping; a `RelationNode` restricts/orders/paginates the loaded children:

```typescript
interface RelationNode {
  where?: WhereClause;    // filters WHICH children load — parent set is untouched
  order?: OrderClause[];  // dot-path NOT accepted here (see "Order" below)
  limit?: number;
  offset?: number;
  relations?: RelationsBlock;  // nested — recursive, depth-capped
}
```

This resolves the ambiguity a Sequelize-style `include` option bag used to conflate: one bag did
double duty as "load this" AND "filter parents by this" AND "only load matching children." The DSL
splits it into two orthogonal blocks:

- **`where.role` (relation key inside where)** → filters the PARENT set (EXISTS).
- **`relations.role` (relations block)** → shapes what loads for EVERY parent, parent set
  untouched.

Simple load, `true` (`backend/src/@app/dashboard/layout/application/my-layout/dashboard-my-layout-layout.handler.ts`):

```typescript
const layout = await this.findLayoutService.main(
  {
    where: {
      accountId: { eq: accountId },
      roleId: { isNull: true },
    },
    relations: { items: true },
  } satisfies QueryStatement,
  undefined,
  handlerMeta,
);
```

Multiple relations, mixed `true` (`backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts`):

```typescript
const account = await this.findAccount.main({
  where: { id: { eq: accountId } },
  relations: { user: true, roles: true, tenants: true },
} satisfies QueryStatement);
```

Nested relation shaping (a relation of a relation), same file — loading `permissions` only for
the roles already selected:

```typescript
rolesWithPermissions = await this.getRoles.main({
  where: { id: { in: roleIds } },
  relations: { permissions: true },
} satisfies QueryStatement);
```

Constant `relations`-only constraint
(`backend/src/@app/reporting/report/application/get-reporting-catalog/reporting-get-reporting-catalog-report.handler.ts`)
— field selection on the read side (e.g. a GraphQL query's field set) does NOT by itself trigger
eager-loading; `relations` must be passed explicitly for a relation to reach the wire:

```typescript
const CATALOG_CONSTRAINT = {
  relations: { category: true },
} satisfies QueryStatement;
```

**Relation names must be declared** in the underlying schema's relation configuration — passing a
name that doesn't exist there is rejected (pre-validated before it ever executes, so the failure
is a clear error rather than an opaque runtime crash). How relations get declared, and exactly
where that pre-validation happens, is a backend/Drizzle implementation detail — see
`backend/.claude/skills/catalyst-field-schema/references/query-statement.md` for the concrete
mechanics (`assertKnownRelationsInWith`, generated `<bc>.relations.ts`, `crossBcRelations`).

## `order`

`order: OrderClause[]`, each `{ field: string, dir: 'asc' | 'desc' }` — never a Sequelize-style
`[['createdAt', 'DESC']]` tuple.

```typescript
order: [
  { field: 'name', dir: 'asc' },
  { field: 'version', dir: 'desc' },
]
```

**Dot-path is allowed only at the TOP level** (`order: [{ field: 'role.name', dir: 'asc' }]`),
where it orders the parent by a to-one relation's column. A translation layer may need to route
this shape through a different internal execution path to support the join — same DSL, same
result shape, different execution path under the hood; the backend-specific mechanics (and its
narrower fallback constraints) live in the backend skill.

A top-level dot-path may also end in a to-many relation, scoped to one row per parent by that
relation's own node in `relations` — at most one to-one hop, then exactly one to-many hop, then a
column:

```typescript
relations: { country: { relations: { countryI18n: { where: { langId: { eq: langId } } } } } },
order: [{ field: 'country.countryI18n.name', dir: 'asc' }]
```

This is not a general "order by any to-many relation" capability: the accepted shape is exactly
the one a language-scoped companion table needs. A to-many order with no scoping node, a node with
no `where`, two to-many hops, or a to-one hop after the to-many one are all REJECTED with an error
naming the field — there is no single row to sort by. Once an `order` list carries a clause like
this, every OTHER to-one clause in the SAME list is capped at ONE relation hop. Independently of
that, a many-to-many (`through`/pivot) relation anywhere in an order dot-path is REJECTED outright,
in any list: neither compiled path can express the pivot join condition. The backend skill's "Core-builder
fallback" section explains which shape routes through the core-builder join and which through this
scoped subquery path.

**Inside a `relations` node's own `order`, a dot-path is REJECTED** at validation time
(`allowRelationPath: false`) — there is no fallback there; a relation node's own `order` is scoped
to that relation's columns only.

## `limit` / `offset`

Non-negative safe integers, both at the top level and inside any `RelationNode`. `limit` is
capped at `DEFAULT_MAX_LIMIT = 10000` by the validator (10x today's largest legitimate caller —
frontend list prefetch uses 1000 — closing the "limit 1e12 → full table dump" hole). A `limit`
above the cap is REJECTED, not clamped.

## `aggregation` block

```typescript
interface AggregationBlock {
  fields: { fn: 'count' | 'sum' | 'max' | 'min' | 'avg'; field: string; as?: string }[];
  groupBy?: string[];
}
```

Many relational query builders (including the one this codebase's backend uses) have no native
declarative aggregation support, so ANY `aggregation` key routes the whole query to whatever
alternate execution path the translation layer provides for aggregates — regardless of whether
`order` or `relations` would otherwise fit the primary path. `groupBy` and aggregate `field`
accept the same dot-path relation-column addressing as top-level `order`.

For anything beyond a single grouped aggregate — multi-level rollups, curated KPIs, dashboard
widgets — reach for the report-engine cubes (`catalyst-report-creator` skill), not a bespoke
`aggregation` block in application code. This block exists for narrow, call-site-local aggregates,
not as a general reporting engine. Backend-specific fallback constraints (to-one-only dot-path,
single-column FK, no ordering by an aggregate's `as` alias) live in the backend skill.

## Validation and security model — default-deny

Every `QueryStatement` that arrives from the wire is walked by the DSL validator BEFORE
translation or execution. This is a **default-deny whitelist**: any key or operator not
explicitly recognized is REJECTED, not ignored or passed through.

Concretely enforced:

- **Top-level keys**: only `where`, `relations`, `order`, `aggregation`, `limit`, `offset`.
  Anything else → `unknown key` error.
- **Operators**: only the 13 leaf operator values as leaf keys, `and`/`or`/`not` as logical
  keys. An empty leaf object `{}` is explicitly rejected (would otherwise silently pass validation
  and only explode later at execution time with an opaque "unknown field" error).
- **`RAW` / `AND` / `OR` / `NOT`** (uppercase) are denied as field/relation names at every depth —
  defense-in-depth against a translation layer's own reserved filter keys.
- **`limit`**: ≤ `DEFAULT_MAX_LIMIT` (10000), both top level and per relation node.
- **Nesting depth**: `where`/`relations` recursion capped at `DEFAULT_MAX_DEPTH` (10) — a deeply
  crafted JSON payload must fail validation, never blow the stack.
- **No raw SQL escape hatch, period.** There is no `literal`, no `fn`, no `col`, no `RAW` key
  reachable from JSON. This closes the injection surface the legacy contract opened via
  `attributes: { literal: ... }` — a caller cannot express a raw SQL fragment even if they try.

If you find yourself wanting to bypass validation "just this once" for a report or an edge case,
that is a sign the query belongs in the report-engine cubes, not in a hand-rolled raw query.

## Anti-patterns (exhaustive)

- **Any bracketed/`$`-wrapped operator string** (`'[iLike]'`, `'[eq]'`, `'$role.name$'`). These
  are the legacy Sequelize wire shape and are REJECTED by the validator — not silently ignored, a
  hard validation error before the query ever reaches the database.
- **Using `include` anywhere.** The key does not exist in the DSL; passing it fails the top-level
  `assertKnownKeys` check (`unknown key "include"`).
- **Filtering parents by putting a `where` predicate inside a `relations` node.** A
  `RelationNode.where` filters which CHILDREN load — it never removes a parent from the result
  set. If the intent is "only return parents that have a matching child", the predicate belongs
  in the outer `where` under the relation's name, not inside `relations`.
- **Expecting `order` on a relation node to accept a dot-path.** It is validated with
  `allowRelationPath: false` — only the TOP-LEVEL `order` gets a fallback path for joins.
- **Reaching for raw SQL (`literal`, `fn`, `col`, string-interpolated conditions) to express
  something the DSL can't.** There is no escape hatch by design (security boundary). If the DSL
  genuinely cannot express the need (multi-level aggregation, cross-cube analytics), the answer is
  the report-engine cubes (`catalyst-report-creator`), not a raw query bypass.
- **Passing an empty `{}` as a leaf value expecting it to mean "no filter".** The validator
  rejects it explicitly (`must not be an empty object`) — omit the key entirely instead.

## Cross-references

- **Frontend builders** — `buildSearchWhere`, `buildFilterWhere`, `buildSortOrder` produce this
  exact DSL shape from TanStack Table state:
  `frontend/.claude/skills/catalyst-data-layer/SKILL.md`.
- **Backend application** — `queryStatement` vs `constraint`, Drizzle translation gotchas, real
  handler examples with paths:
  `backend/.claude/skills/catalyst-field-schema/references/query-statement.md`.
- **Normative spec**: `openspec/specs/aurora-query-dsl/spec.md`.
