# Implementation notes

## Task 1.1 — `upsertBcRelationsFile`'s three AST anchors

`packages/cli/src/generator/utils/relations-file.ts` (136 lines) upserts one module's entry into
the per-bounded-context relations assembly file (`@app/<bc>/<bc>.relations.ts`) across exactly
three structural ts-morph anchors, none of them a text/comment marker (the file's own header
records the amendment that dropped the old `// AURORA:*` markers in favour of these):

1. **The barrel import** bringing the module's `pgTable` into scope — `ImportDriver.createImportItems(sourceFile, entry.importPath, [entry.tableSymbol])`. Anchored by import specifier text, not position.
2. **The module's property inside the `<bc>Schema` object literal** — resolved by
   `getBcSchemaObjectLiteralOrThrow` (anchors the `<bc>Schema` variable declaration's inline
   object-literal initializer) and written via `ObjectDriver.upsertProperty(schemaObj, entry.key, entry.tableSymbol)`.
3. **The module's property inside the `defineRelations(...)` callback's returned object
   literal** — resolved by `getBcRelationsObjectLiteralOrThrow` (anchors the `defineRelations`
   call expression by name via `CallExpressionDriver.findCallExpression`, then unwraps its second
   argument's arrow-function body down to the object literal, handling both the parenthesized
   `=> ({...})` and bare `=> {...}` arrow-body shapes) and written via
   `ObjectDriver.upsertProperty(relationsObj, entry.key, buildRelationsObjectLiteralText(entry.relations))`.

`ObjectDriver.upsertProperty` (`engine/code-writer/drivers/object.driver.ts`) is the shared
replace-or-append primitive both anchors 2 and 3 use — it is what makes the whole upsert
idempotent per key: same entry twice → `setInitializer` writes the same text twice → byte-identical
output; a different entry for a registered key replaces only that property's initializer, touching
no sibling property.

Task 3 (the merged assembly point at `@config/drizzle/aurora-drizzle-schema.ts`) extends this same
primitive (`ObjectDriver.upsertProperty`) over two NEW anchors — the `crossBcRelations` const's
nested per-owner-module object literal, and the named union override property in
`auroraDrizzleRelations` — rather than inventing a new upsert mechanism.

## Task 8 — the BR-HUB-APP-003 vs `application.name`-as-sortable-column inconsistency

**Question:** BR-HUB-APP-003 (`active`, `blocking`) states `hubSanitizeEagerLoads()` strips
`relations`/`include` from the four HUB read paths (`hubFindAppById`, `hubFindApp`, `hubGetApps`,
`hubPaginateApps`), so a client can never eager-load `OAuthApplication` (and its one-shot `secret`)
through any of them. The field investigation found `application.name` consumed by the frontend as a
sortable, filterable, searchable column on those same reads. Both cannot be true if "strips
`relations`" means "no cross-BC column is ever usable" — settle which one is wrong, or whether
neither is, by measurement, not by reading either side again.

**Method:** `backend/src/@app/hub/app/shared/functions/hub-sanitize-eager-loads-vs-relation-order.measurement.spec.ts`
(new file, added for this measurement) exercises the REAL `hubSanitizeEagerLoads()` and the REAL
`DrizzleCriteria` (`@aurorajs.dev/core-back`) — the exact composition `HubPaginateAppsHandler.main()`
runs in production — with a `QueryStatement` that requests BOTH an eager-load of `application`
(`relations: { application: true }`) AND a cross-BC sort/filter (`order: [{ field: 'application.name' }]`,
`where: { application: { name: {...} } }`), the realistic shape of the column definition's request.
3 tests, all passing against the code as it stands today (no code change made or needed):

1. Sanitisation strips `relations`/`include` but leaves `order`/`where` untouched — confirms
   `hubSanitizeEagerLoads()`'s own doc comment ("`where`/`order`/`limit`/`offset` are preserved;
   only the eager-load keys drop") is accurate.
2. A statement with ONLY the cross-BC `order` (no `relations` key at all) translates to
   `{ engine: 'core', reason: 'order-by-relation', with: undefined }` — the sort resolves via
   `DrizzleCriteria`'s core-builder fallback, which `leftJoin`s the related table SOLELY to
   resolve the ORDER BY column; its SELECT list is always `getColumns(baseTable)` (confirmed by
   reading `buildCoreFallbackSelect`'s own doc comment, not asserted from this test alone) — the
   joined table's columns are never selected.
3. The full realistic request (eager-load + sort + filter together), once sanitised, keeps
   `engine: 'core'`/`reason: 'order-by-relation'` (the sort/filter still works) with `with`
   permanently `undefined` (no relation shaping requested — the ONLY key that could have produced
   `with`, `queryStatement.relations`, was already deleted).

**Conclusion: no gap in either BR-HUB-APP-003 or `hubSanitizeEagerLoads()`.** They govern two
independent mechanisms in `DrizzleCriteria` (`packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts`):

- **Relation SHAPING** (`translateRelationsBlock` → RQB v2 `with`, the mechanism that puts an
  `application: {...}` object, and therefore the `secret` field, on the response) is built ONLY
  from `QueryStatement.relations` — exactly the key `hubSanitizeEagerLoads` deletes. This is what
  BR-HUB-APP-003 is actually about, and it is intact.
- **Relation-aware ORDER BY / WHERE** (`hasRelationOrderColumn` → the core-builder fallback,
  `engine: 'core'`) is a SEPARATE code path keyed off a dot-path `field` string, independent of
  `relations`. It `leftJoin`s the related table purely as a SQL-level dependency for
  sorting/filtering — it never shapes or returns the joined row. This is what the frontend column
  definition's `sortable`/`filterable`/`searchable` flags exercise.

Both statements in the "Why" investigation were correct; they describe two different things that
happen to touch the same related table without conflicting. No follow-up task is needed — this is
recorded as a closed measurement, not a deferred gap.

**Scope note:** this measurement read `packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts`
(a dependency `backend/` consumes, not `backend/` itself) to understand the mechanism precisely
enough to write a test that actually exercises it — read-only, no edit made there. The only backend
write for this task is the new spec file named above.
