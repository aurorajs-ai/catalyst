---
name: catalyst-query-dsl
description: >
  Teaches the Aurora Query DSL — the ORM-neutral JSON wire contract for filtering, sorting,
  paginating and aggregating data (`QueryStatement`: `where` / `relations` / `order` / `aggregation`
  / `limit` / `offset`). The SAME types are mirrored in `@aurorajs.dev/core-back` (backend) and
  `@aurora/query-dsl` / core-front (frontend) — this is the ONE canonical reference for the language
  itself, on EITHER stack. Trigger: composing or reading ANY `QueryStatement` or query-DSL object; a
  `where` / `relations` / `order` / `aggregation` block in ANY file; a GraphQL `query` or
  `constraint` argument; importing `WHERE_OPERATOR` / `LOGICAL_OPERATOR` from
  `@aurorajs.dev/core-back` or `@aurora/query-dsl`; filtering, sorting, or paginating data from code
  on EITHER stack; the user mentions "query", "filtro", "criteria", "where clause", or "operator"
  against an Aurora endpoint — EVEN IF the words "DSL" or "QueryStatement" never appear. Does NOT
  cover: frontend wiring of composables/fetchers/`buildSearchWhere` (→ `catalyst-data-layer`);
  backend `FieldSchema`/`@ApplySchema`/`@Format`/`@Sanitize` decorators and the Drizzle translation
  internals — `DrizzleCriteria`, `assertKnownRelationsInWith`, per-BC `relations.ts`, the two-step
  read (→ `catalyst-field-schema`); YAML `aggregateProperties` authoring (→ `catalyst-schema`).
license: MIT
metadata:
  author: aurora
  version: '1.0'
  triggers:
    - QueryStatement
    - WHERE_OPERATOR
    - LOGICAL_OPERATOR
    - query dsl
    - aurora query dsl
    - '@aurora/query-dsl'
    - aggregation dsl
    - where clause
    - criteria de query
---

## What this is

The Aurora Query DSL is the JSON shape every Aurora endpoint (REST or GraphQL) accepts to filter,
sort, paginate, and aggregate a result set. It is **ORM-neutral**: the type is called
`QueryStatement` and its shape is identical whether you're writing a backend handler in NestJS or
composing a `where` object in an Angular component. Both stacks import the same vocabulary:

| Stack    | Package                                                                       |
| -------- | ----------------------------------------------------------------------------- |
| Backend  | `@aurorajs.dev/core-back`                                                     |
| Frontend | `@aurora/query-dsl` (via `core-front`, re-exported from the `@aurora` barrel) |

If you remember an older Sequelize-shaped `include` / `attributes` / bracketed `Operator` enum, that
knowledge is stale — the backend cut over from Sequelize to Drizzle and the wire contract changed
shape (type name `QueryStatement` unchanged, everything else different). See the migration table
near the bottom before trusting instinct on legacy code.

Read this skill whenever you touch the language itself. For the exhaustive per-operator reference —
every leaf operator with an example, full relation-node examples, aggregation details, validation
error shapes — read [`references/query-language.md`](references/query-language.md).

## Top-level shape

```typescript
interface QueryStatement {
  where?: WhereClause;
  relations?: RelationsBlock;
  order?: OrderClause[];
  aggregation?: AggregationBlock;
  limit?: number;
  offset?: number;
}
```

No `include`, no `attributes`, no `group` (folded into `aggregation.groupBy`), no `lock`, no
`literal`/`fn`/`col` escape hatch. Every removed key is a deliberate security boundary (see "Design
decision" below), not an oversight.

| Block         | Purpose                                                                                      |
| ------------- | -------------------------------------------------------------------------------------------- |
| `where`       | Filter predicate on the queried rows (and, via relation keys, on parents by their children). |
| `relations`   | Eager-load children and shape what loads for them — never filters parents.                   |
| `order`       | Sort clauses; array of `{ field, dir }`.                                                     |
| `aggregation` | `count`/`sum`/`max`/`min`/`avg` with optional `groupBy`.                                     |
| `limit`       | Max rows, capped.                                                                            |
| `offset`      | Row offset for pagination.                                                                   |

## Operators — bare lowercase keys

A leaf comparison is `{ <field>: { <operator>: <value> } }`. Operators are **bare lowercase keys** —
never `[Op.x]`, never `'[eq]'`, never a `$dollar$`-wrapped path.

**13 leaf (`WHERE_OPERATOR`)**:

| Operator   | Shape                           | Notes                                        |
| ---------- | ------------------------------- | -------------------------------------------- |
| `iLike`    | `{ iLike: '%admin%' }`          | Case-insensitive pattern match. String only. |
| `eq`       | `{ eq: value }`                 | Scalar equality.                             |
| `ne`       | `{ ne: value }`                 | Scalar inequality.                           |
| `gt`       | `{ gt: value }`                 | Scalar `>`.                                  |
| `gte`      | `{ gte: value }`                | Scalar `>=`.                                 |
| `lt`       | `{ lt: value }`                 | Scalar `<`.                                  |
| `lte`      | `{ lte: value }`                | Scalar `<=`.                                 |
| `in`       | `{ in: [a, b] }`                | Array of scalars.                            |
| `notIn`    | `{ notIn: [a, b] }`             | Array of scalars.                            |
| `between`  | `{ between: [10, 20] }`         | Exactly a 2-element scalar tuple.            |
| `isNull`   | `{ isNull: true }`              | Boolean; `isNull: false` → `IS NOT NULL`.    |
| `contains` | `{ contains: 'admin' }`         | Set/array containment; scalar auto-wrapped.  |
| `overlap`  | `{ overlap: ['admin', 'ops'] }` | Set/array intersection.                      |

`ScalarValue = string | number | boolean | null` — no dates-as-objects, no raw SQL fragments.

**3 logical connectors**: `and` / `or` take an array of nested `WhereClause`; `not` takes a single
nested `WhereClause`. `RAW`, `AND`, `OR`, `NOT` (uppercase) are RESERVED and rejected as
field/relation names at every depth.

**5 aggregate functions (`AggregationBlock.fields[].fn`)**: `count` | `sum` | `max` | `min` | `avg`.

**2 sort directions (`OrderClause.dir`)**: `asc` | `desc`.

## The key orthogonality rule: filter parents vs shape children

This is the single most important concept in the DSL. A relation name means two different things
depending on WHERE it appears:

| Location                            | Meaning                                                                 |
| ----------------------------------- | ----------------------------------------------------------------------- |
| Relation key inside **`where`**     | EXISTS-style filter on the **parent** rows. Does not change what loads. |
| Relation key inside **`relations`** | Shapes what loads for the children. Does NOT filter the parent set.     |

```typescript
// Only parent rows that have at least one related role named like '%admin%'
// (relation as a WHERE filter — parents narrowed, children NOT loaded)
where: { role: { name: { iLike: '%admin%' } } }

// Every parent loads, and every parent's roles are eager-loaded
// (relation inside `relations` — parents untouched, children shaped)
relations: { role: true }

// Combine both: only parents with a matching role, AND eager-load that relation
where: { role: { name: { iLike: '%admin%' } } },
relations: { role: true }
```

Sequelize's `include` used to conflate "load this," "filter parents by this," and "only load
matching children" into one option bag. The DSL splits it into these two orthogonal blocks on
purpose — pick based on intent, they are never interchangeable.

A `RelationNode` (the value type inside `relations`) can itself carry `where` — but that inner
`where` filters WHICH CHILDREN load, it never removes a parent from the result set:

```typescript
interface RelationNode {
  where?: WhereClause; // filters which children load — parent set untouched
  order?: OrderClause[]; // dot-path NOT accepted here
  limit?: number;
  offset?: number;
  relations?: RelationsBlock; // nested, recursive, depth-capped
}
```

## `order` — dot-path rules

Each clause is `{ field: string, dir: 'asc' | 'desc' }` — never a Sequelize-style
`[['createdAt', 'DESC']]` tuple.

- **Top-level `order` accepts a single dot-path** (`{ field: 'role.name', dir: 'asc' }`) to sort the
  parent by a to-one relation's column.
- **A top-level dot-path may also end in a to-many relation, scoped to one row per parent by that
  relation's OWN node in `relations`.** At most one to-one hop, then exactly one to-many hop, then a
  column (`{ field: 'country.countryI18n.name', dir: 'asc' }`). The scoping node is the SAME
  `relations` node that shapes what loads for that relation — a to-many order with no such node, or
  with a node that carries no `where`, is REJECTED with an error naming the field: there is no
  single row to sort by. Two to-many hops, or a to-one hop after the to-many one, are REJECTED the
  same way. Every to-one dot-path in ANY `order` list is capped at ONE relation hop, and an unknown
  relation or column is REJECTED with an error naming the field. A many-to-many (`through`/pivot)
  relation anywhere in an order dot-path is REJECTED outright, in any list: neither compiled shape
  can express the pivot join condition. This is not a general "order by any to-many relation"
  feature — it is the shape a language-scoped companion needs; see the backend skill's "Scoped
  to-many order" section for the execution path.
- **Inside a `relations` node's own `order`, a dot-path is REJECTED** at validation time — a
  relation node's `order` is scoped to that relation's own columns only.

## Validation caps — default-deny

Every `QueryStatement` is walked by the DSL validator BEFORE translation or execution. This is a
**default-deny whitelist**: any key or operator not explicitly recognized is REJECTED, never
silently ignored.

- **Top-level keys**: only `where`, `relations`, `order`, `aggregation`, `limit`, `offset`.
- **Operators**: only the 13 leaf keys as leaves, `and`/`or`/`not` as logical keys. An empty leaf
  object `{}` is explicitly rejected.
- **Reserved names**: `RAW` / `AND` / `OR` / `NOT` (uppercase) denied as field/relation names at
  every depth.
- **`limit`**: ≤ `DEFAULT_MAX_LIMIT` (10000) — both top level and per relation node. Above the cap
  is REJECTED, not clamped.
- **Nesting depth**: `where` / `relations` recursion capped at `DEFAULT_MAX_DEPTH` (10).

## Design decision: no raw SQL, no subqueries

There is no `literal`, `fn`, `col`, or `RAW` key reachable from JSON, anywhere in the DSL. This
closes the injection surface the legacy contract opened via `attributes: { literal: ... }` — a
caller cannot express a raw SQL fragment even if they try, by design, not by omission.

If a query needs multi-level rollups, curated KPIs, cross-cube analytics, or anything an
`aggregation` block cannot express — that need belongs in the **report-engine cubes** (see the
`catalyst-report-creator` skill), not a raw-query bypass or a bespoke escape hatch. The `where` /
`aggregation` blocks in a `QueryStatement` are for narrow, call-site-local filtering and aggregates
— not a general reporting engine.

## Legacy → current migration table

Use this when reading OLD code, docs, or your own training-data instincts about Sequelize-shaped
queries — every row on the left is REJECTED by the current validator.

| Legacy (Sequelize-shaped, REMOVED)                                         | Current (Aurora Query DSL)                                                                                                                                  |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `include: [{ association: 'role' }]`                                       | `relations: { role: true }`                                                                                                                                 |
| `include: [{ association: 'role', where: {...} }]` (conflated filter+load) | `relations: { role: { where: {...} } }` (shapes children) **or** `where: { role: {...} } }` (filters parents) — pick based on intent, they are NOT the same |
| `order: [['createdAt', 'DESC']]`                                           | `order: [{ field: 'createdAt', dir: 'desc' }]`                                                                                                              |
| `'$role.name$': { [Op.iLike]: '%x%' }` (dollar-path)                       | `where: { role: { name: { iLike: '%x%' } } }` (nested relation where)                                                                                       |
| `attributes: ['id', 'name']` / `attributes: { exclude: [...] }`            | REMOVED — no projection key. Field masking is `@Format`/`FieldSchema`, not a query projection.                                                              |
| `group: ['status']`, `Sequelize.fn('COUNT', ...)`                          | `aggregation: { fields: [{ fn: 'count', field: 'id' }], groupBy: ['status'] }`                                                                              |
| `lock: true` / `Transaction.LOCK.UPDATE`                                   | REMOVED — no DSL key. Locking is a repository/transaction concern, not expressible from the wire.                                                           |
| `{ [Op.and]: [...] }`, `{ [Op.iLike]: '%x%' }` (bracketed enum tag)        | `{ and: [...] }`, `{ iLike: '%x%' }` — bare lowercase keys, no `Operator` enum, no brackets                                                                 |
| `attributes: { include: [[literal('...'), 'alias']] }`                     | REMOVED — no `literal`/`fn`/`col`. No raw SQL escape hatch exists in the DSL.                                                                               |

## Anti-patterns

- **Any bracketed/`$`-wrapped operator string** (`'[iLike]'`, `'[eq]'`, `'$role.name$'`). Rejected
  by the validator as a hard error, not silently ignored.
- **Using `include` anywhere.** The key does not exist; fails the top-level `unknown key` check.
- **Filtering parents by putting a `where` predicate inside a `relations` node.** A
  `RelationNode.where` filters children only. If the intent is "only return parents that have a
  matching child," the predicate belongs in the outer `where` under the relation's name.
- **Expecting `order` on a relation node to accept a dot-path.** Only the TOP-LEVEL `order` does.
- **Reaching for raw SQL to express something the DSL can't.** There is no escape hatch by design —
  the answer is report-engine cubes, not a bypass.
- **Passing an empty `{}` as a leaf value expecting "no filter."** Rejected explicitly — omit the
  key entirely instead.

## Cross-references

- **Exhaustive reference**: [`references/query-language.md`](references/query-language.md) — every
  operator with an example, full relation-node examples, aggregation details, validation error
  shapes.
- **Frontend wiring** — turning a TanStack Table state / search box into a `where`/`order` object,
  the `useGraphqlX` / fetcher layer: `frontend/.claude/skills/catalyst-data-layer/SKILL.md`.
- **Backend application** — `queryStatement` vs `constraint` in handlers, Drizzle translation
  gotchas, `FieldSchema` formatting over loaded relations:
  `backend/.claude/skills/catalyst-field-schema/references/query-statement.md`.
- **YAML authoring** of the fields a query can filter/sort on: `catalyst-schema` (monorepo root).
- **Normative spec**: `openspec/specs/aurora-query-dsl/spec.md`.
