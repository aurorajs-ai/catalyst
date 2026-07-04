# QueryStatement and the Aurora Query DSL operators

> **Prerequisite**: this reference covers the query side of the declarative layer —
> `QueryStatement` shape, the DSL's operator constants, and `relations` for eager-loading. For
> validation and formatting decorators (`@ApplySchema`, `@Format`, `@Sanitize`) and the `FieldSchema`
> type, use [`field-schema-and-decorators.md`](field-schema-and-decorators.md).

## When it applies

You are composing a `where`, `relations`, `order`, `limit`, or `offset` clause inside a handler or
service; or you are reaching for an operator (`iLike`, `in`, `between`, …) to express a filter
predicate; or you are loading a relation via `relations` and need to understand what passes through
the field-schema pipeline and what doesn't.

## `QueryStatement` shape

Exported from `@aurorajs.dev/core-back` (`domain/persistence/query-dsl`). It is the
ORM-neutral wire contract that replaced the Sequelize-shaped `QueryStatement` (F3/F5 cutover) — it
carries NO ORM-specific keys (no `include`, `attributes`, `literal`, `col`, `fn`, `group`, `lock`).

```typescript
interface QueryStatement {
  where?: WhereClause; // filter predicate (bare-operator leaves)
  relations?: RelationsBlock; // eager-loaded relations, SEPARATE from where
  order?: OrderClause[]; // sort order — [{ field, dir }]
  aggregation?: AggregationBlock; // count/sum/avg/min/max + groupBy
  limit?: number;
  offset?: number;
}
```

Catalyst handlers pass `QueryStatement` through two parameters, each with a distinct role:

- **`queryStatement`** — the client-facing filter/sort/pagination payload. Comes from the resolver
  or controller as user input.
- **`constraint`** — the server-side scope (tenant isolation, permission filter). Injected by
  middleware or decorators upstream and forwarded unchanged through the handler.

Real signatures from
`backend/src/@api/library/book/controllers/library-paginate-books.controller.ts`:

```typescript
async main(
  @Body('query') queryStatement?: QueryStatement,
  @Body('constraint') constraint?: QueryStatement,
  @Timezone() timezone?: string,
  @Auditing() auditing?: AuditingMeta,
) {
  return await this.handler.main(queryStatement, constraint, {
    timezone,
    repositoryOptions: { auditing },
  });
}
```

The handler treats both as read-only inputs — it forwards them to services unchanged. Merging them
is the service layer's job.

## Operator constants

Exported from `@aurorajs.dev/core-back` (`domain/persistence/query-dsl/operator.ts`)
as `as const` maps, NOT the old `Operator` enum. Values are **bare strings** — no `[name]`
bracket-wrapping (that was the Sequelize Symbol-operator convention the DSL replaced). **Always use
the typed constant — never a hand-typed string literal.** A typo in a literal (e.g. `'ilike'` with
lowercase `l`) fails silently at runtime because the operator is not recognized and the whole
statement is rejected by the default-deny whitelist validator instead of matching anything.

### Catalog

**`WHERE_OPERATOR`** — field-level (leaf) comparisons:

| Constant                         | Value      | SQL equivalent                       |
| --------------------------------- | ---------- | ------------------------------------- |
| `WHERE_OPERATOR.EQ`         | `eq`       | `= value`                             |
| `WHERE_OPERATOR.NE`         | `ne`       | `!= value`                            |
| `WHERE_OPERATOR.GT`         | `gt`       | `> value`                              |
| `WHERE_OPERATOR.GTE`        | `gte`      | `>= value`                            |
| `WHERE_OPERATOR.LT`         | `lt`       | `< value`                              |
| `WHERE_OPERATOR.LTE`        | `lte`      | `<= value`                            |
| `WHERE_OPERATOR.IN`         | `in`       | `IN (…)`                              |
| `WHERE_OPERATOR.NOT_IN`     | `notIn`    | `NOT IN (…)`                          |
| `WHERE_OPERATOR.BETWEEN`    | `between`  | `BETWEEN min AND max` (2-tuple)       |
| `WHERE_OPERATOR.IS_NULL`    | `isNull`   | `IS NULL` / `IS NOT NULL` (boolean)   |
| `WHERE_OPERATOR.I_LIKE`     | `iLike`    | `ILIKE '%hat%'` (case-insensitive, PG) |
| `WHERE_OPERATOR.CONTAINS`   | `contains` | `@>` (array/range contains)           |
| `WHERE_OPERATOR.OVERLAP`    | `overlap`  | `&&` (arrays have points in common)   |

**`LOGICAL_OPERATOR`** — combine nested `where` nodes:

| Constant                    | Value | Purpose                        |
| ---------------------------- | ----- | ------------------------------- |
| `LOGICAL_OPERATOR.AND` | `and` | All sub-clauses must match.     |
| `LOGICAL_OPERATOR.OR`  | `or`  | Any sub-clause matches.        |
| `LOGICAL_OPERATOR.NOT` | `not` | Negate a sub-clause.            |

**`AGGREGATE_FUNCTION`** — used inside `aggregation.fields[].fn`:

| Constant                       | Value   |
| -------------------------------- | ------- |
| `AGGREGATE_FUNCTION.COUNT` | `count` |
| `AGGREGATE_FUNCTION.SUM`   | `sum`   |
| `AGGREGATE_FUNCTION.AVG`   | `avg`   |
| `AGGREGATE_FUNCTION.MIN`   | `min`   |
| `AGGREGATE_FUNCTION.MAX`   | `max`   |

**`ORDER_DIRECTION`** — used inside `order[].dir`: `ORDER_DIRECTION.ASC` (`asc`) /
`ORDER_DIRECTION.DESC` (`desc`).

MySQL-only fossils from the old `Operator` enum (`indexHints`, `values`, `placeholder`, `join`, the
PG range-adjacency family) were **not** carried over — the DSL's default-deny validator rejects any
key outside this catalog, so there is no raw-SQL or ORM-specific escape hatch.

### Synthesized usage example

The catalyst backend has no real usage of these operators today — CRUD handlers rely on the
generator's default filters. Expect this pattern as custom business rules land. The example below is
SYNTHESIZED and labeled as such; update this reference when the first real usage lands.

```typescript
// SYNTHESIZED — no real anchor in catalyst backend today.
import {
  WHERE_OPERATOR,
  LOGICAL_OPERATOR,
  ORDER_DIRECTION,
  QueryStatement,
} from '@aurorajs.dev/core-back';

async main(
  query: IamFindActiveTagsByPrefixInput,
  handlerMeta?: HandlerMeta,
): Promise<IamTag[]> {
  const queryStatement: QueryStatement = {
    where: {
      [LOGICAL_OPERATOR.AND]: [
        { isActive: { [WHERE_OPERATOR.EQ]: true } },
        { name: { [WHERE_OPERATOR.I_LIKE]: `${query.prefix}%` } },
      ],
    },
    order: [{ field: 'createdAt', dir: ORDER_DIRECTION.DESC }],
    limit: query.limit ?? 50,
  };

  return await this.getService.main(queryStatement, undefined, handlerMeta);
}
```

Notice the values are still bare strings (`'and'`, `'eq'`, `'iLike'`) — the constants exist purely so
TypeScript catches a typo (`WHERE_OPERATOR.I_LIKe` is a compile error; `'ilike'` is not).

## `relations` — loading relations

Catalyst queries support eager-loading relations declared in the YAML's `relationship` properties.
The relation's `field` in the YAML (e.g., `field: tenant`) becomes the key used in `relations`. This
block is **separate from `where`** — placing a relation key in `relations` shapes/loads the children
WITHOUT filtering the parent rows (filtering parents by a relation goes in `where`, see the DSL doc
comment on `QueryStatementInput` in `core.graphql` for the full contract):

```typescript
const queryStatement: QueryStatement = {
  where: { id: { eq: accountId } },
  relations: { user: true, tenant: true },
};
```

You can nest relations for graph loading, and shape the loaded children (filter/order/paginate them)
without touching which parent rows come back:

```typescript
{
  relations: {
    user: {
      relations: { preferences: true },
      order: [{ field: 'createdAt', dir: 'desc' }],
    },
  },
}
```

### Relation formatting — recursive pipeline (requires core-back@>=1.1.0)

**Since `@aurorajs.dev/core-back@1.1.0`** (capability `schema-pipeline`), `formatRecord` and
`sanitizeRecord` recurse through relation entries automatically. The `FieldSchema` contract became a
discriminated union `scalar | relation`, and the CLI-generated schemas emit `relation` entries for
every declared `relationship` block in the YAML. The pipeline resolves each relation target through
a `target: () => <Target>FieldSchema` thunk at request-time, applying every handler (including
`PasswordTypeHandler.format()` → `undefined`) to nested sub-records.

**Concrete behaviour after the fix:**

```typescript
const queryStatement: QueryStatement = {
  where: { id: { eq: accountId } },
  relations: { user: true },
};
const account = await findByIdService.main(accountId, queryStatement, meta);

// @Format(IamAccountFieldSchema) ran on `account`.
// IamAccountFieldSchema contains `{ name: 'user', type: 'relation',
//   cardinality: 'one', target: () => IamUserFieldSchema }`.
// The pipeline recurses into account.user with IamUserFieldSchema.
// account.user.password === undefined   ← masked correctly
```

Same behaviour on input: a POST with `{ ..., user: { password: 'raw' } }` (nested payload) runs
`sanitizeRecord` recursively and hashes `user.password` via `PasswordTypeHandler.sanitize()`.

**Requirements:**

- Consumer runtime: `@aurorajs.dev/core-back@>=1.1.0`.
- Generated code: must be regenerated with a CLI that emits `relation` entries (the current one).
  Older regenerated output has only scalar entries; the runtime falls back to flat formatting
  silently.

If a project is pinned to core-back pre-1.1.0 or has schemas generated by an older CLI, the old
limitation still applies: relations come back unformatted. Upgrade both ends and regenerate
(`catalyst generate`) to activate the fix.

#### Historical note

Before `core-back@1.1.0`, `formatRecord` iterated only top-level schema fields, so sensitive fields
in included relations (e.g., `account.user.password`) leaked raw bcrypt hashes to the client. The
canonical workaround was a direct `formatRecord()` call on the related record inside the handler.
That workaround is no longer needed — if you find one in the codebase, delete it and verify the
generated `*.field-schema.ts` now declares the corresponding `relation` entry. See
`openspec/changes/archive/<fecha>-emit-relation-field-schema-entries/` in `aurora-catalyst-cli` for
the closure of SPEC-07.

## Archetype-specific anti-patterns

- **String-literal operators** (`'iLike'`, `'eq'`, `'and'`, …) typed by hand instead of imported. →
  Import the constant map from `@aurorajs.dev/core-back` and use `WHERE_OPERATOR.I_LIKE`,
  `WHERE_OPERATOR.EQ`, `LOGICAL_OPERATOR.AND`. A hand-typed literal bypasses
  TypeScript's type system; a typo becomes a silent runtime bug (the whole statement is rejected by
  the whitelist validator instead of matching anything).
- **Bracket-wrapped operator keys** (`'[iLike]'`, `'[eq]'`) — this was the Sequelize Symbol-operator
  convention the DSL replaced. The DSL's leaves are plain bare-string keys; a bracketed key is not on
  the whitelist and the statement is rejected.
- **Reaching for `include`, `attributes`, `group`, `lock`, or `literal`/`fn`/`col`.** None of these
  exist in the Aurora Query DSL — use `relations` for eager-loading and `aggregation` for
  count/sum/avg/min/max + group-by. There is no raw-SQL escape hatch.
- **Adding a manual `formatRecord()` call on an included relation.** With `core-back@>=1.1.0`, the
  pipeline recurses automatically via the `relation` entries emitted by the CLI. A manual
  `formatRecord(account.user, IamUserFieldSchema, ...)` was the pre-fix workaround; it now
  double-formats (harmless for most handlers, but it hides real bugs in your generated schema — the
  fact that it is "working" may be masking a missing `relation` entry). Delete the manual call and
  verify the generated `IamAccountFieldSchema` declares the `user` relation entry.
- **Leaking `constraint` back to the client.** `constraint` encodes server-side security scope
  (tenant id, permission filter). Do not echo it in responses or error messages — it can reveal the
  multi-tenant structure or permission boundaries.
- **Mutating `queryStatement` or `constraint` inside the handler.** Treat both as read-only inputs.
  If the handler needs to build a merged criteria object, build a NEW object; don't reassign keys on
  the incoming ones. The service layer expects unchanged inputs for its own merging logic.
- **Using a projection to mask a sensitive field.** The DSL has no `attributes` projection option at
  all — field masking is the field schema's `format` (via `@Format` / `@ApplySchema`) job, enforced
  on every read regardless of how the query is constructed.
