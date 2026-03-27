---
name: aurora-criteria
description:
  'Aurora Criteria Pattern - Complete guide for QueryStatement and Operator enum
  usage across backend and frontend. Trigger: When implementing queries,
  filters, searches, pagination, or complex data retrieval.'
license: MIT
metadata:
  author: aurora
  version: '2.0'
  auto_invoke:
    'Building QueryStatement filters, implementing pagination, creating search
    queries, grid filters, criteria pattern'
---

## When to Use

Use this skill when:

- Building filters for any data retrieval (queries, grids, selects, lists)
- Using `where` clauses with the `Operator` enum
- Implementing pagination with `offset` / `limit`
- Adding search functionality across fields
- Sorting, grouping, or selecting specific fields
- Working with `QueryStatement` in any context

## What is the Criteria Pattern?

Aurora's Criteria Pattern provides a **unified, context-agnostic interface** for
expressing data queries. The same `QueryStatement` structure and `Operator` enum
work identically in backend services, frontend components, GraphQL variables,
and REST payloads.

### Core Structure

```typescript
interface QueryStatement {
  where?: any; // Filtering conditions
  attributes?: any; // Field selection
  include?: any; // Relations to eager load
  order?: any; // Sorting
  group?: any; // Grouping
  limit?: number; // Max results
  offset?: number; // Skip results (pagination)
  distinct?: boolean; // Unique results only
  col?: string; // Column operations
}
```

### Import

The `Operator` enum and `QueryStatement` type live in a shared package used by
both backend and frontend:

```typescript
import { Operator, QueryStatement } from '@aurorajs.dev/core-common';
```

## The Operator Enum (CRITICAL!)

**ALWAYS use the `Operator` enum** for computed property keys. Never use raw
strings.

```typescript
// CORRECT - Use Operator enum
{ where: { age: { [Operator.gte]: 18 } } }
{ where: { name: { [Operator.startsWith]: 'Carlos' } } }
{ where: { date: { [Operator.gte]: startDate, [Operator.lte]: endDate } } }

// INCORRECT - Raw strings are error-prone
{ where: { age: { '[gte]': 18 } } }    // DON'T: raw bracket string
{ where: { age: { gte: 18 } } }        // DON'T: will NOT work at all
```

### Available Operators

| Category       | Operators                                                                          |
| -------------- | ---------------------------------------------------------------------------------- |
| Logical        | `Operator.and`, `Operator.or`, `Operator.not`                                      |
| Equality       | `Operator.eq`, `Operator.ne`, `Operator.is`                                        |
| Comparison     | `Operator.gt`, `Operator.gte`, `Operator.lt`, `Operator.lte`                       |
| Range          | `Operator.between`, `Operator.notBetween`                                          |
| Set            | `Operator.in`, `Operator.notIn`                                                    |
| String         | `Operator.like`, `Operator.notLike`, `Operator.iLike`, `Operator.notILike`         |
| String helpers | `Operator.startsWith`, `Operator.endsWith`, `Operator.substring`                   |
| Regex          | `Operator.regexp`, `Operator.notRegexp`, `Operator.iRegexp`, `Operator.notIRegexp` |
| Column         | `Operator.col`                                                                     |
| PG arrays      | `Operator.overlap`, `Operator.contains`, `Operator.contained`, `Operator.any`      |

## Building QueryStatements

### Simple Filter

```typescript
const queryStatement: QueryStatement = {
  where: {
    isActive: true,
    year: { [Operator.gte]: 2020 },
  },
};
```

### Multiple AND Conditions

```typescript
const queryStatement: QueryStatement = {
  where: {
    [Operator.and]: [
      { status: { [Operator.in]: ['PRODUCTION', 'PREPRODUCTION'] } },
      { name: { [Operator.iLike]: '%model%' } },
      { deletedAt: { [Operator.is]: null } },
    ],
  },
};
```

### OR Conditions

```typescript
const queryStatement: QueryStatement = {
  where: {
    [Operator.or]: [
      { name: { [Operator.iLike]: `%${searchTerm}%` } },
      { sku: { [Operator.iLike]: `%${searchTerm}%` } },
      { description: { [Operator.iLike]: `%${searchTerm}%` } },
    ],
  },
};
```

### Combining AND + OR (Search with Filters)

```typescript
const queryStatement: QueryStatement = {
  where: {
    [Operator.and]: [
      { isActive: true },
      {
        [Operator.or]: [
          { name: { [Operator.iLike]: `%${term}%` } },
          { code: { [Operator.iLike]: `%${term}%` } },
        ],
      },
    ],
  },
};
```

### Date Range

```typescript
const queryStatement: QueryStatement = {
  where: {
    createdAt: {
      [Operator.gte]: startDate,
      [Operator.lte]: endDate,
    },
  },
};
```

### Pagination

```typescript
const queryStatement: QueryStatement = {
  where: { deletedAt: { [Operator.is]: null } },
  order: [{ createdAt: 'desc' }],
  offset: (page - 1) * pageSize,
  limit: pageSize,
};
```

## Other QueryStatement Properties

### Field Selection (attributes)

```typescript
{
  attributes: ['id', 'name', 'status'];
}
{
  attributes: {
    exclude: ['deletedAt', 'createdAt'];
  }
}
```

### Eager Loading (include)

```typescript
{
  include: [{ association: 'model' }, { association: 'units' }];
}
```

### Sorting (order)

```typescript
{
  order: [{ createdAt: 'desc' }, { name: 'asc' }];
}
```

### Grouping & Distinct

```typescript
{
  group: ['status', 'year'];
}
{
  distinct: true;
}
```

## The `constraint` Parameter

Both backend and frontend support a **separate** `constraint` QueryStatement for
system-enforced filters (security, soft-deletes). It is always applied
server-side, independently of user-provided filters.

```typescript
// User-controlled filters
const query: QueryStatement = {
  where: { name: { [Operator.startsWith]: 'Model' } },
};

// System-enforced filter (always applied, never user-controlled)
const constraint: QueryStatement = {
  where: {
    isActive: true,
    deletedAt: { [Operator.is]: null },
  },
};
```

## GraphQL Variables

When building GraphQL variables in TypeScript, use the `Operator` enum as usual.
The enum values resolve to bracket strings at runtime automatically:

```typescript
const variables = {
  query: {
    where: {
      year: { [Operator.gte]: 2020 },
      status: { [Operator.in]: ['PRODUCTION', 'PREPRODUCTION'] },
    },
    order: [{ year: 'desc' }],
    limit: 10,
  },
};
```

## Decision Tree

```
Need to filter data?
├─ Single condition         → { field: value }
├─ Multiple AND conditions  → Implicit AND or [Operator.and]: [...]
├─ Multiple OR conditions   → [Operator.or]: [...]
├─ Range (min/max)          → { [Operator.gte]: min, [Operator.lte]: max }
├─ List of values           → [Operator.in]: [...]
└─ Pattern matching         → Operator.iLike, Operator.startsWith, etc.

Need to sort?
└─ order: [{ field: 'asc' | 'desc' }]

Need pagination?
└─ offset + limit

Need specific fields?
└─ attributes: [...]

Need relations?
└─ include: [...]

Need system-enforced filters?
└─ Use constraint parameter (separate from query)
```

## Best Practices

### DO

- Always import from `@aurorajs.dev/core-common` and use the `Operator` enum
- Use computed property syntax: `{ [Operator.gte]: value }`
- Separate user filters (`query`) from system filters (`constraint`)
- Combine operators in the same field:
  `{ year: { [Operator.gte]: 2020, [Operator.lte]: 2024 } }`
- Use `Operator.iLike` for case-insensitive searches
- Always paginate large datasets with `offset` + `limit`

### DON'T

- Don't use raw string operators: `'[gte]'` — use `Operator.gte` instead
- Don't use unquoted operators: `{ gte: 18 }` — will NOT work
- Don't trust user-provided `constraint` (always set server-side)
- Don't use `Operator.like` with unsanitized user input

## Detailed References

- [WHERE Operators Reference](operators.md) — All operators with usage examples
- [Complete Examples & Patterns](examples.md) — Common patterns,
  context-specific usage, advanced combinations

## Related Skills

- `aurora-project-structure` — Understand where queries live
- `typescript` — Type-safe QueryStatement construction
