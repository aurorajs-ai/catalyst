# Complete Examples & Common Patterns

All examples use the `Operator` enum for type safety:

```typescript
import { Operator, QueryStatement } from '@aurorajs.dev/core-common';
```

## Common Patterns (Context-Agnostic)

These patterns produce the same `QueryStatement` objects regardless of context.

### Paginated List

```typescript
const queryStatement: QueryStatement = {
  where: { deletedAt: { [Operator.is]: null } },
  order: [{ createdAt: 'desc' }],
  offset: (page - 1) * pageSize,
  limit: pageSize,
};
```

### Search Across Multiple Fields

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

### Date Range Filter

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

### Active Records Only

```typescript
const queryStatement: QueryStatement = {
  where: {
    [Operator.and]: [
      { isActive: true },
      { deletedAt: { [Operator.is]: null } },
    ],
  },
};
```

### Filter + Search Combined

```typescript
const queryStatement: QueryStatement = {
  where: {
    [Operator.and]: [
      { status: 'PRODUCTION' },
      { year: { [Operator.gte]: 2020 } },
      {
        [Operator.or]: [
          { name: { [Operator.iLike]: `%${term}%` } },
          { code: { [Operator.iLike]: `%${term}%` } },
        ],
      },
    ],
  },
  order: [{ year: 'desc' }, { name: 'asc' }],
  offset: 0,
  limit: 10,
};
```

### With Relations and Field Selection

```typescript
const queryStatement: QueryStatement = {
  where: { status: 'PRODUCTION' },
  attributes: ['id', 'name', 'year', 'status'],
  include: [{ association: 'units' }],
  order: [{ year: 'desc' }],
};
```

### Constraint Pattern (Security)

```typescript
// User query — controlled by the caller
const query: QueryStatement = {
  where: { name: { [Operator.startsWith]: 'Model' } },
};

// System constraint — always applied, never user-controlled
const constraint: QueryStatement = {
  where: {
    isActive: true,
    deletedAt: { [Operator.is]: null },
  },
};
```

## Backend-Specific Usage

In the backend, QueryStatement is passed through CQRS queries and consumed by
repositories:

```typescript
import { Operator, QueryStatement } from '@aurorajs.dev/core-common';

// Handler builds the statement
const queryStatement: QueryStatement = {
  where: { year: { [Operator.gte]: 2020 } },
  order: [{ year: 'desc' }],
  limit: 10,
};

// Passed to service/query → repository
await this.queryBus.ask(new FindModelsQuery(queryStatement, constraint));
```

## Frontend-Specific Usage

### queryStatementHandler (Builder Pattern)

The frontend provides a fluent builder via `queryStatementHandler()`:

```typescript
import { queryStatementHandler } from '@aurora'; // frontend utility
import { QueryStatement } from '@aurorajs.dev/core-common';

const queryStatement: QueryStatement = queryStatementHandler({
  columnsConfig: myColumnsConfig(),
})
  .setColumFilters(columnFilters)
  .setSort(sortState)
  .setPage(pageState)
  .setSearch(searchState)
  .getQueryStatement();
```

Builder methods:

| Method              | Effect on QueryStatement                                         |
| ------------------- | ---------------------------------------------------------------- |
| `setColumFilters()` | Builds `where` clauses from grid column filters using `Operator` |
| `setSort()`         | Sets `order` array from grid sort state                          |
| `setPage()`         | Sets `offset` (pageIndex \* pageSize) and `limit` (pageSize)     |
| `setSearch()`       | Adds `[Operator.or]` across searchable columns with `iLike`      |

### Grid Resolver Pattern

```typescript
import { queryStatementHandler } from '@aurora'; // frontend utility
import { QueryStatement } from '@aurorajs.dev/core-common';

export const itemPaginationResolver: ResolveFn<GridData<Item>> = (
  route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot,
) => {
  const gridFiltersStorageService = inject(GridFiltersStorageService);
  const gridStateService = inject(GridStateService);
  const itemService = inject(ItemService);

  const gridId = 'myModule::item.list.mainGridList';

  return itemService.pagination({
    query: queryStatementHandler({ columnsConfig: itemColumnsConfig() })
      .setColumFilters(gridFiltersStorageService.getColumnFilterState(gridId))
      .setSort(gridStateService.getSort(gridId))
      .setPage(gridStateService.getPage(gridId))
      .setSearch(gridStateService.getSearchState(gridId))
      .getQueryStatement(),
  });
};
```

### Direct QueryStatement in Frontend Services

```typescript
import { Operator, QueryStatement } from '@aurorajs.dev/core-common';

// Build a manual filter for a custom component
const queryStatement: QueryStatement = {
  where: {
    [Operator.or]: [{ id: selectedIds }, { code: selectedCodes }],
  },
};

this.myService.find({ query: queryStatement });
```

### GraphQL Variables

When building GraphQL variables in TypeScript, use the `Operator` enum as usual.
The enum values resolve to bracket strings at runtime automatically:

```typescript
import { Operator, QueryStatement } from '@aurorajs.dev/core-common';

const variables = {
  query: {
    where: {
      year: { [Operator.gte]: 2020 },
      status: { [Operator.in]: ['PRODUCTION', 'PREPRODUCTION'] },
    },
    order: [{ year: 'desc' }],
    limit: 10,
  } satisfies QueryStatement,
};
```

### Async Select with Pagination

```typescript
import { queryStatementHandler } from '@aurora'; // frontend utility

const queryStatement = queryStatementHandler()
  .setPage({ pageIndex: 0, pageSize: 10 })
  .setColumFilters(filters)
  .getQueryStatement();

this.paginationService.pagination({
  query: queryStatement,
  constraint: paginationConstraint,
});
```
