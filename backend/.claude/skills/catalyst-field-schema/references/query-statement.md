# QueryStatement and Operator

> **Prerequisite**: this reference covers the query side of the declarative layer — `QueryStatement`
> shape, the `Operator` enum, `include` for relations. For validation and formatting decorators
> (`@ApplySchema`, `@Format`, `@Sanitize`) and the `FieldSchema` type, use
> [`field-schema-and-decorators.md`](field-schema-and-decorators.md).

## When it applies

You are composing a `where`, `include`, `order`, `limit`, or `offset` clause inside a handler or
service; or you are reaching for an operator (`iLike`, `in`, `between`, …) to express a filter
predicate; or you are loading a relation via `include` and need to understand what passes through
the field-schema pipeline and what doesn't.

## `QueryStatement` shape

Exported from `@aurorajs.dev/core-common`. The main fields used in catalyst handlers:

```typescript
class QueryStatement {
  where?: any; // filter predicate
  include?: any; // eager-loaded relations
  order?: any; // sort order
  limit?: number;
  offset?: number;
  attributes?: any; // projection (columns to select)
  group?: any; // GROUP BY
  lock?: any; // SELECT … FOR UPDATE / SHARE
  // … plus a few less-used fields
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

## `Operator` enum

Exported from `@aurorajs.dev/core-common`. Each value is a string tag of the form `'[name]'`.
**Always use the typed enum — never the string literal.** The string literal pattern is a typo/drift
trap: a typo in `'[iLike]'` (e.g., `'[ilike]'` with lowercase `l`) fails silently at runtime because
the operator is not recognized and the filter is treated as a literal value comparison.

### Catalog grouped by purpose

**Comparison**

| Operator     | SQL equivalent   |
| ------------ | ---------------- |
| `eq`         | `= value`        |
| `ne`         | `!= value`       |
| `gt` / `gte` | `> value` / `>=` |
| `lt` / `lte` | `< value` / `<=` |

**Inclusion**

| Operator | SQL equivalent |
| -------- | -------------- |
| `in`     | `IN (…)`       |
| `notIn`  | `NOT IN (…)`   |

**Text patterns**

| Operator     | SQL equivalent                          |
| ------------ | --------------------------------------- |
| `like`       | `LIKE '%hat'`                           |
| `notLike`    | `NOT LIKE '%hat'`                       |
| `iLike`      | `ILIKE '%hat'` (case-insensitive, PG)   |
| `notILike`   | `NOT ILIKE '%hat'` (PG)                 |
| `startsWith` | `LIKE 'hat%'`                           |
| `endsWith`   | `LIKE '%hat'`                           |
| `substring`  | `LIKE '%hat%'`                          |
| `regexp`     | `REGEXP/~ '^[h\|a\|t]'` (MySQL/PG)      |
| `notRegexp`  | `NOT REGEXP/!~ '^[h\|a\|t]'`            |
| `iRegexp`    | `~* '^[h\|a\|t]'` (case-insensitive PG) |
| `notIRegexp` | `!~* '^[h\|a\|t]'` (PG)                 |

**Ranges**

| Operator     | SQL equivalent          |
| ------------ | ----------------------- |
| `between`    | `BETWEEN 6 AND 10`      |
| `notBetween` | `NOT BETWEEN 11 AND 15` |

**Logical / meta**

| Operator     | Purpose                       |
| ------------ | ----------------------------- |
| `and` / `or` | Compose predicates.           |
| `not`        | Negate (e.g., `IS NOT TRUE`). |
| `is`         | `IS NULL` / `IS TRUE` / …     |
| `col`        | Reference a column by name.   |
| `join`       | Implicit join shorthand.      |

**PG-specific range / array ops**

| Operator        | SQL equivalent                                     |
| --------------- | -------------------------------------------------- |
| `overlap`       | `&&` (have points in common)                       |
| `contains`      | `@>` (PG range contains element, or range ⊇ range) |
| `contained`     | `<@` (contained by)                                |
| `adjacent`      | `-\|-` (ranges touch)                              |
| `strictLeft`    | `<<` (strictly left of)                            |
| `strictRight`   | `>>` (strictly right of)                           |
| `noExtendRight` | `&<` (does not extend to the right of)             |
| `noExtendLeft`  | `&>` (does not extend to the left of)              |

**Array / quantifier**

| Operator      | Purpose                        |
| ------------- | ------------------------------ |
| `any`         | `= ANY (array)`                |
| `all`         | `= ALL (array)`                |
| `values`      | Value list in `VALUES` clause. |
| `placeholder` | Parameter placeholder marker.  |

### Synthesized usage example

The catalyst backend has no real usage of `Operator` today — CRUD handlers rely on the generator's
default filters. Expect this pattern as custom business rules land. The example below is SYNTHESIZED
and labeled as such; update this reference when the first real usage lands.

```typescript
// SYNTHESIZED — no real anchor in catalyst backend today.
import { Operator, QueryStatement } from '@aurorajs.dev/core-common';

async main(
  query: IamFindActiveTagsByPrefixInput,
  handlerMeta?: HandlerMeta,
): Promise<IamTag[]> {
  const queryStatement: QueryStatement = {
    where: {
      [Operator.and]: [
        { isActive: true },
        { name: { [Operator.iLike]: `${query.prefix}%` } },
      ],
    },
    order: [['createdAt', 'DESC']],
    limit: query.limit ?? 50,
  };

  return await this.getService.main(queryStatement, undefined, handlerMeta);
}
```

Notice `Operator.and` as the key (not the string `'[and]'`), `Operator.iLike` instead of
`'[iLike]'`. TypeScript's type checker cannot catch a typo in a string literal; it will in
`Operator.iLikE`.

## `include` — loading relations

Catalyst queries support eager-loading relations declared in the YAML's `relationship` properties.
The relation's `field` in the YAML (e.g., `field: tenant`) becomes the association key used in
`include`:

```typescript
const queryStatement: QueryStatement = {
  where: { id: accountId },
  include: [{ association: 'user' }, { association: 'tenant' }],
};
```

You can nest includes for graph loading:

```typescript
{
  include: [
    {
      association: 'user',
      include: [{ association: 'preferences' }],
    },
  ],
}
```

### ⚠ Security gap — include does NOT apply field-schema formatting to relations

**This is a current runtime limitation you must work around.** The `formatRecord` implementation in
`@aurorajs.dev/core-back/dist/modules/type-handlers/functions/format-record.functions.js` iterates
only the top-level schema:

```typescript
function formatRecord(record, schema, timezone) {
  const result = JSON.parse(JSON.stringify(record));
  for (const field of schema) {
    if (!(field.name in result)) continue;
    const handler = typeHandlers[field.type];
    if (!handler?.format) continue;
    result[field.name] = handler.format(result[field.name], options);
  }
  return result;
}
```

Relations loaded via `include` appear as object keys on `result` (e.g., `result.user`,
`result.tenant`) but their fields are NOT in the root schema, so `handler.format()` never runs on
them.

**Concrete leak:**

```typescript
// IamAccount queried with include → user
const queryStatement: QueryStatement = {
  where: { id: accountId },
  include: [{ association: 'user' }],
};
const account = await findByIdService.main(accountId, queryStatement, meta);

// @Format(IamAccountFieldSchema) ran on `account` — top-level fields were formatted.
// But `account.user` passed through untouched.
// account.user.password === '$2b$10$...'   ← LEAKS THE BCRYPT HASH
```

`PasswordTypeHandler.format()` returns `undefined` to protect top-level password fields, but it is
never invoked on `account.user.password` because `user` is not in `IamAccountFieldSchema`.

The same applies to any field with a protective `format()` (tokens, secrets, signed blobs) in any
entity loaded via `include`.

### Workaround until SPEC-07 lands

The upstream fix — recursive `formatRecord` that applies each relation's own field-schema — is
tracked as **SPEC-07 in `aurora-catalyst-cli/ROADMAP.md`** (P0 security). Until it ships, two viable
patterns:

**Option A: manual format call on the related record** (preferred when `include` is required for the
use case):

```typescript
import { formatRecord } from '@aurorajs.dev/core-back';
import { IamUserFieldSchema } from '@app/iam/user/domain';

async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<IamAccount> {
  const account = await this.findByIdService.main(id, {
    ...constraint,
    include: [{ association: 'user' }],
  }, handlerMeta);

  if (account.user) {
    account.user = formatRecord(account.user, IamUserFieldSchema, handlerMeta?.timezone);
  }

  return account;
}
```

This is one of the rare cases where calling `formatRecord` directly is justified — the decorator
does not know about the included relation. Flag it as a temporary workaround with a code comment
pointing to SPEC-07 so future regeneration-era refactors can drop it.

**Option B: avoid `include` for entities with masked fields.** Load the account without the user,
and only load the user on a separate endpoint that handles it as a root entity (where
`@Format(IamUserFieldSchema)` will mask `password` correctly).

Pick Option A when the client needs the related record atomically. Pick Option B when a separate
lookup is acceptable — it is the safer default.

## Archetype-specific anti-patterns

- **String-literal operators** (`'[iLike]'`, `'[eq]'`, `'[and]'`, …). → Import `Operator` from
  `@aurorajs.dev/core-common` and use `Operator.iLike`, `Operator.eq`, `Operator.and`. The literal
  form bypasses TypeScript's type system; a typo becomes a silent runtime bug.
- **Assuming `include` applies field-schema formatting to relations.** It does not; see the security
  gap above. Apply `formatRecord` manually or avoid the include.
- **Leaking `constraint` back to the client.** `constraint` encodes server-side security scope
  (tenant id, permission filter). Do not echo it in responses or error messages — it can reveal the
  multi-tenant structure or permission boundaries.
- **Mutating `queryStatement` or `constraint` inside the handler.** Treat both as read-only inputs.
  If the handler needs to build a merged criteria object, build a NEW object; don't reassign keys on
  the incoming ones. The service layer expects unchanged inputs for its own merging logic.
- **Using `attributes` for field masking.** `attributes` is a projection (which columns to SELECT),
  not a sensitive-field filter. Relying on it to hide a password column is fragile because any
  consumer who forgets to set `attributes` will leak the column. Use the field schema's `format`
  (via `@Format` / `@ApplySchema`) instead, which is enforced on every read regardless of how the
  query is constructed.
