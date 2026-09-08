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

## Task 8 — deferred, not in scope for groups 1-3

Not addressed by this session (groups 1-3 only). Left for whoever picks up group 8.
