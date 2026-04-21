# Downstream handoff — aurora-catalyst-cli template update

This change ships with a corresponding **out-of-scope** follow-up on the
`aurora-catalyst-cli` repo (`/Users/carlos/Projects/aurora/aurora-catalyst-cli`).
Until that follow-up lands, newly generated modules will emit the pre-refactor
`useGraphqlPaginate` / `useGraphqlFindById` imports in their `*.resolvers.ts`
file and will have to be migrated manually after generation.

## What must change in the CLI

Template file: `templates/frontend/**/*.resolvers.ts.eta` (the exact path in
`aurora-catalyst-cli` — confirm by grepping for `useGraphqlPaginate` in
templates).

### List resolver — before

```ts
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  useGraphqlFindById,
  useGraphqlPaginate,
  type DataTableData,
} from '@aurora';
import { fields, findByIdQuery, paginationQuery } from './<%= moduleName %>.graphql';

export const <%= moduleName %>ListResolver: ResolveFn<DataTableData<<%= entityType %>>> = () => {
  return useGraphqlPaginate<<%= entityType %>>(paginationQuery, 'pagination', fields).paginate({
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};
```

### List resolver — after

```ts
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { <%= MODULE_UPPER %>_DETAIL_CONFIG } from './<%= moduleName %>.detail-config';
import { <%= MODULE_UPPER %>_LIST_CONFIG } from './<%= moduleName %>.list-config';

export const <%= moduleName %>ListResolver: ResolveFn<DataTableData<<%= entityType %>>> = () => {
  const { queryPagination, paginationKey, fields } = <%= MODULE_UPPER %>_LIST_CONFIG;
  return queryPaginate<<%= entityType %>>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};
```

### Detail resolver — after

```ts
export const <%= moduleName %>DetailResolver: ResolveFn<<%= entityType %> | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = <%= MODULE_UPPER %>_DETAIL_CONFIG;
  return queryFindById<<%= entityType %>>(queryObject, objectKey, id, fields);
};
```

## Summary of the rules the template must encode

1. Import `queryPaginate` / `queryFindById` from `@aurora` — not the `useGraphql*` composables.
2. Import `{ MODULE }_LIST_CONFIG` / `{ MODULE }_DETAIL_CONFIG` from the sibling
   `*.list-config.ts` / `*.detail-config.ts` files (already emitted by the
   generator).
3. Destructure `{ queryPagination, paginationKey, fields }` from the list config
   inside the resolver body.
4. Destructure `{ queryObject, objectKey, fields }` from the detail config
   inside the resolver body.
5. Do **not** import the raw GraphQL documents (`paginationQuery`,
   `findByIdQuery`, `fields`) from `*.graphql.ts` — the config files are the
   single source of truth.

## Complete fetcher catalog (for any future resolver the CLI emits)

| Generated GraphQL | Fetcher | Return | Consumers today |
| --- | --- | --- | --- |
| `paginationQuery` (key `pagination`) | `queryPaginate<T>` | `Observable<DataTableData<T>>` | list resolver |
| `findByIdQuery` (key `object`) | `queryFindById<T>` | `Observable<T \| null>` | detail resolver |
| `findQuery` (key `object`, with filter) | `queryFind<T>` | `Observable<T \| null>` | — |
| `getQuery` (key `objects`, plural) | `queryGet<T>` | `Observable<T[]>` | — |
| `createMutation` | `mutateCreate` | `Observable<FetchResult<...>>` | detail form (via composable) |
| `updateByIdMutation` | `mutateUpdate` | `Observable<FetchResult<...>>` | detail form (via composable) |
| `deleteByIdMutation` | `mutateDeleteById` | `Observable<FetchResult<...>>` | list row delete (via composable) |

If the CLI later generates resolvers that pre-load filter-based finds or plural
lists (uncommon, but possible), prefer `queryFind` / `queryGet` over their
composable wrappers for the same one-shot reasoning that applies to the list
and detail resolvers today.

## Why this is out of scope for this change

The cross-repo work is intentionally decoupled. The frontend refactor is
fully backwards-compatible for every released composable (`useGraphql*` still
exists and still works), so the CLI can ship its template update independently.
New modules generated before the template update will simply require a one-time
manual migration of their `*.resolvers.ts` to match the pattern above.

## Reference — iam/tag migration diff

See `frontend/src/app/domains/admin/bounded-contexts/iam/tag/data-access/tag.resolvers.ts`
for the canonical in-tree example the CLI template should produce.
