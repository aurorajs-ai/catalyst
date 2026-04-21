## 1. Scaffold fetchers folder

- [x] 1.1 Create `frontend/src/@aurora/modules/graphql/fetchers/` with an empty `index.ts`
- [x] 1.2 Extract shared types into `fetchers/types.ts` (or reuse existing `PaginateVariables` from composables) so fetchers and composables share the same `FetchVariables` shape
- [x] 1.3 Decide final export names in `fetchers/index.ts` (queryPaginate, queryFindById, queryFind, queryGet, mutateCreate, mutateUpdate, mutateDeleteById)

## 2. Implement read fetchers

- [x] 2.1 `fetchers/query-paginate.ts` — port the call body from `use-graphql-paginate.ts` (apollo.query + parseGqlFields + map). No signals. Return `Observable<DataTableData<T>>`.
- [x] 2.2 `fetchers/query-find-by-id.ts` — port from `use-graphql-find-by-id.ts`. Signature `(statement, key, id, fields?, variables?)` returning `Observable<T | null>`.
- [x] 2.3 `fetchers/query-find.ts` — NEW fetcher backing the generated `findQuery` (single `object:` result). Returns `Observable<T | null>`.
- [x] 2.3b `fetchers/query-get.ts` — fetcher backing the generated `getQuery` (plural `objects:` list). Returns `Observable<T[]>`.
- [x] 2.4 Unit tests for the four read fetchers under `fetchers/query-*.spec.ts`, mirroring the existing composable test setup.

## 3. Implement write fetchers

- [x] 3.1 `fetchers/mutate-create.ts` — port the call body from `use-graphql-create.ts`. Return the Observable only (no `lastPayload` signal — that stays in the composable).
- [x] 3.2 `fetchers/mutate-update.ts` — port from `use-graphql-update.ts`.
- [x] 3.3 `fetchers/mutate-delete-by-id.ts` — port from `use-graphql-delete-by-id.ts`.
- [x] 3.4 Unit tests for the three write fetchers under `fetchers/mutate-*.spec.ts`.

## 4. Refactor primitive composables to delegate

- [x] 4.1 Refactor `use-graphql-paginate.ts` to call `queryPaginate` internally and only add `pagination` + `loading` signals via `tap`. Keep the public return shape identical.
- [x] 4.2 Refactor `use-graphql-find-by-id.ts` to call `queryFindById` internally.
- [x] 4.3 Realign `use-graphql-find.ts` to call `queryFind` internally — changes return to `T | null`, method `find()`, signal `item` (was `T[]` / `findAll` / `items`). No consumers exist, so this realignment is safe.
- [x] 4.3b NEW `use-graphql-get.ts` that delegates to `queryGet` — method `get()`, signal `items: T[]`, preserves the plural-read semantics for future consumers.
- [x] 4.4 Refactor `use-graphql-create.ts` to call `mutateCreate` internally. Keep `lastPayload` signal.
- [x] 4.5 Refactor `use-graphql-update.ts` to call `mutateUpdate` internally.
- [x] 4.6 Refactor `use-graphql-delete-by-id.ts` to call `mutateDeleteById` internally.
- [x] 4.7 Verify `use-graphql-list.ts` and `use-graphql-detail.ts` still compose the primitives correctly — no code change expected, just re-run their tests.

## 5. Update public module barrel

- [x] 5.1 Add re-exports of all fetchers to `frontend/src/@aurora/modules/graphql/index.ts`
- [x] 5.2 Verify that `import { queryPaginate } from '@aurora'` resolves correctly from a component
- [x] 5.3 Verify that existing `import { useGraphqlList } from '@aurora'` still resolves unchanged

## 6. Migrate iam/tag resolvers

- [x] 6.1 Edit `frontend/src/app/domains/admin/bounded-contexts/iam/tag/data-access/tag.resolvers.ts`: switch `tagListResolver` to destructure `TAG_LIST_CONFIG` and call `queryPaginate`
- [x] 6.2 Switch `tagDetailResolver` to destructure `TAG_DETAIL_CONFIG` and call `queryFindById`
- [x] 6.3 Remove direct imports of `paginationQuery` / `findByIdQuery` / `fields` from `tag.graphql` inside `tag.resolvers.ts` — they come from the config now

## 7. Verification

- [x] 7.1 `pnpm front:test` — all tests green (87/87 graphql-related tests pass; one pre-existing unrelated failure in `app/app.spec.ts`)
- [x] 7.2 Grep the codebase: no `signal(` or `computed(` call exists inside any `fetchers/*.ts`
- [x] 7.3 Grep the `tag.resolvers.ts`: no `useGraphql` import remains
- [ ] 7.4 Manual smoke: `pnpm front:dev`, navigate to `/iam/tag` list and to a tag detail — both load without console errors
- [x] 7.5 Run `openspec validate query-mutate-layer-separation --strict`

## 8. Handoff note (out of scope for this change)

- [x] 8.1 Capture in a short handoff note what must follow up in `aurora-catalyst-cli`: update the template `*.resolvers.ts.eta` to emit `queryPaginate` / `queryFindById` imports using the config destructuring pattern. This ensures that newly generated modules start with the correct wiring out of the box. → `handoff-cli.md`
