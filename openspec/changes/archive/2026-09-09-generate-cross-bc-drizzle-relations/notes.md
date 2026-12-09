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

Task 3 (the merged assembly point at `@config/drizzle/aurora-drizzle-schema.ts`) applies the same
replace-or-insert semantics over two NEW anchors — the `crossBcRelations` const's nested
per-owner-module object literal, and the named union override property in `auroraDrizzleRelations` —
rather than inventing a new upsert mechanism. It does NOT call `ObjectDriver.upsertProperty`: that
primitive APPENDS a new property wherever generation reached it first, and this file has an
acceptance property the per-BC file does not (design.md D4) — "generate A then B" and "generate B
then A" must converge to a byte-identical file. Task 3 therefore uses a local
`upsertPropertySorted` (`utils/relations-file.ts`), same replace-in-place behaviour for a registered
key, alphabetical insertion for a new one.

## Task 8 — the BR-HUB-APP-003 vs `application.name`-as-sortable-column inconsistency

**Question:** BR-HUB-APP-003 (`active`, `blocking`) states `hubSanitizeEagerLoads()` strips
`relations`/`include` from the four HUB read paths (`hubFindAppById`, `hubFindApp`, `hubGetApps`,
`hubPaginateApps`), so a client can never eager-load `OAuthApplication` (and its one-shot `secret`)
through any of them. The field investigation found `application.name` consumed by the frontend as a
sortable, filterable, searchable column on those same reads. Both cannot be true if "strips
`relations`" means "no cross-BC column is ever usable" — settle which one is wrong, or whether
neither is, by measurement, not by reading either side again.

**Method:** `backend/src/@app/hub/app/shared/functions/hub-sanitize-eager-loads-vs-relation-order.spec.ts`
(new file, added for this measurement) exercises the REAL `hubSanitizeEagerLoads()` and the REAL
`DrizzleCriteria` (`@aurorajs.dev/core-back`) — the exact composition `HubPaginateAppsHandler.main()`
runs in production — with a `QueryStatement` that requests BOTH an eager-load of `application`
(`relations: { application: true }`) AND a cross-BC sort/filter (`order: [{ field: 'application.name' }]`,
`where: { application: { name: {...} } }`), the realistic shape of the column definition's request.
5 tests (3 at the time of the original measurement, 2 added by Judgment Day round 2 to assert the
SELECT list the original only quoted a comment about), all passing against the code as it stands
today (no code change made or needed):

1. Sanitisation strips `relations`/`include` but leaves `order`/`where` untouched — confirms
   `hubSanitizeEagerLoads()`'s own doc comment ("`where`/`order`/`limit`/`offset` are preserved;
   only the eager-load keys drop") is accurate.
2. A statement with ONLY the cross-BC `order` (no `relations` key at all) translates to
   `{ engine: 'core', reason: 'order-by-relation', with: undefined }` — the sort resolves via
   `DrizzleCriteria`'s core-builder fallback, which `leftJoin`s the related table SOLELY to
   resolve the ORDER BY column. **Corrected in Judgment Day round 2**: this point used to claim
   the SELECT list is "always `getColumns(baseTable)`", on the strength of
   `buildCoreFallbackSelect`'s doc comment rather than an assertion. That is true only WITHOUT an
   `aggregation` block; with one, `buildAggregationSelection` resolves a dot-path `groupBy` entry
   through `relationJoins` and the JOINED table's column does land in the SELECT list. The spec
   now asserts BOTH cases instead of quoting a comment. The conclusion below is unaffected — see
   the third bullet of "Conclusion".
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
- **The `aggregation` path** — the one the corrected point 2 above exposes — CAN put a joined
  column in the SELECT list, and `hubSanitizeEagerLoads` never strips `aggregation`. It is still
  not a BR-HUB-APP-003 gap, for two independent reasons, each sufficient on its own:
  `MaskedPropertyQueryGuard.assertAggregationSafe` (`core-back`) walks `aggregation.groupBy[]`
  and `aggregation.fields[].field` across relation hops and REJECTS a dot-path resolving to a
  masked property — `OAuthApplication.secret` is `type: password`; and
  `blueprint/hub/app.aurora.yaml` excludes `count`/`max`/`min`/`sum`, so hub/app emits no aggregation
  endpoint at all. The residual — a NON-masked joined column reaching a SELECT list keyed by its
  literal dot-path, which `@Format` then skips — is the MEDIUM finding already deferred to T-22.

Both statements in the "Why" investigation were correct; they describe two different things that
happen to touch the same related table without conflicting. No follow-up task is needed — this is
recorded as a closed measurement, not a deferred gap.

**Scope note:** this measurement read `packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts`
(a dependency `backend/` consumes, not `backend/` itself) to understand the mechanism precisely
enough to write a test that actually exercises it — read-only, no edit made there. The only backend
write for this task is the new spec file named above.

## Known limitations — recorded, deliberately NOT fixed in this change

Raised by the Judgment Day round-2 review. Each is real and reproducible; none is a regression
introduced here, and each would widen this change past the capability it exists to deliver. They
are written down so the next reader inherits the measurement rather than re-discovering it.

### 1. The two `buildRelationEntry` throws have project-wide blast radius

`relations-builder.ts::buildRelationEntry` throws — rather than skipping — for a cross-BC
one-to-many with no `relationship.key`, and for a cross-BC one-to-one INVERSE (no `field`). That
is the correct behaviour for the module being generated: the alternative is a bare accessor the
spec forbids.

The blast radius is the problem. `discoverDeclaredCrossBcRelations` (`cross-bc-relations-discovery.ts`)
scans EVERY `blueprint/**/*.aurora.yaml` in the project, and `declareBackSchemaInBcRelations` calls it
on every generation. So one badly-shaped declaration ANYWHERE in `blueprint/` aborts
`catalyst generate` for EVERY module, including modules that have nothing to do with it.

**Trigger:** author a cross-BC `one-to-many` without `key`, or a cross-BC `one-to-one` without
`field`, in any `blueprint/<bc>/<module>.aurora.yaml`. No YAML in this repository has that shape
today (2026-09-08 sweep, 30 declared cross-BC references, all carry `key`/`field`), which is why
this is latent rather than live.

**Shape of a fix, when it is wanted:** the project-wide SCAN should degrade to a reported skip
(`[CROSS-BC RELATION SKIPPED]`, the mechanism already built for the resolution gate) while the
module ACTUALLY BEING GENERATED keeps the loud throw. Same predicate, two different call sites,
two different failure modes.

### 2. No pruning: a renamed or removed relation leaves a stale cross-BC entry

`upsertCrossBcRelationEntry` only ever adds or replaces. Rename `hubApp.application` to
`hubApp.oauthApp` in YAML and regenerate, and the merged assembly point ends up carrying BOTH — the
new entry AND the orphan, which now names a relation the schema no longer declares. Delete the
relation entirely and the orphan is all that is left.

This is ASYMMETRIC with the per-BC path: `upsertBcRelationsFile` rewrites a module's whole
relations block, so the per-BC file self-heals on regen while the cross-BC one does not. A reader
who knows the per-BC behaviour will reasonably assume the same here, and be wrong.

**Trigger:** any rename or removal of a cross-BC `relationship` in `blueprint/**`, followed by a
regen. **Cost of the miss:** a `defineRelationsPart` entry pointing at a column or table that no
longer exists — the same class of failure this change exists to remove, arriving from the other
direction.

**Shape of a fix:** the upsert would need the full set of cross-BC entries the owner module
declares (it already has it — `buildCrossBcRelationCandidates` returns exactly that per schema) and
replace the owner's whole block rather than one property, mirroring `upsertBcRelationsFile`.

### 3. A CLI test reaches out of its own package into the consumer's `blueprint/`

`packages/cli/test/codegen/backend/cross-bc-navigation-field.test.ts` reads the monorepo's real
`blueprint/` schemas. Every other test in the package builds its own fixtures. It buys real-shape
coverage at the price of a test that cannot run against `packages/cli` alone and that changes
meaning whenever a consumer YAML changes. Recorded, not restructured — untangling it is a test-
architecture decision, not part of this capability.

### 4. `module-resolution.ts` treats the module barrel as proof the module is generated

`isModuleGenerated` (the resolution gate's only evidence) checks for
`src/@app/<bc>/<module>/index.ts`. `generateBackModule` can abort AFTER writing that barrel and
BEFORE writing the relations entry — an aborted regen therefore leaves the gate answering "yes"
for a module whose relations file is incomplete. Consistent with the pre-existing measurement
"a regen aborted midway leaves silent gaps; a clean `git status` is NOT evidence". Recorded here
because the resolution gate now DEPENDS on that signal, which it did not before.

### 5. A self-referencing many-to-many loses its only direction signal

`findPivotForeignKeys` splits the pivot's two FK columns by matching each side's `modulePath`.
When the two sides differ that is exact, and it is what fixes the `singularName` defect. When they
are the SAME — a self-referencing many-to-many — both predicates match the same set and the split
degenerates to declaration order: own takes the first match, target the second. A pivot declaring
`childId` before `parentId` inverts the relation, and because both sides emit
`r.<key>.id.through(...)`, nothing downstream can notice.

`relationship.singularName` would be the only per-relation disambiguator for that shape, and it is
a presentation name — the very reason it was rejected as a source of truth about a column. So there
is no correct answer available at this point, and inventing one would be a second heuristic.

Latent, not live: all 12 many-to-many declarations in `blueprint/**` target a different module. Found
independently by both judges of this change's dual review. The limit is now stated in
`findPivotForeignKeys`'s own doc comment rather than implied, so the first person to declare a
self-referencing many-to-many reads it before it bites them.

### 6. The security collectors enumerate their mocks by hand

`constraintsPassedToEveryService()` in `hub-update-app-by-id.handler.spec.ts` and
`hub-delete-app-by-id.handler.spec.ts` lists the constraint-taking mocks explicitly, so its length
pin counts calls to THOSE mocks rather than every service call the handler makes. Both are complete
for the handlers as they stand, and each would fail today if either call forwarded the raw
`constraint` — that is the gap they were written for. But a NEW constraint-taking service call added
later would sit outside the collector and go unguarded, which is the same exposure shifted to a
future edit. Both judges raised it. The comment above each collector says so; enforcing it by
construction would need a convention this repo does not have.
