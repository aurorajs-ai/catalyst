# @aurorajs.dev/core-back 5.0.0

Hardens `@TenantConstraint` against relation traversal. A tenant-scoped read can no longer reach an
untenanted relation through the query statement.

## BREAKING CHANGES

- **`@TenantConstraint` rejects every relation path the aggregate did not declare.** Before the
  tenant predicate is composed, the caller's `queryStatement`, the client `constraint` and, on
  `sum`/`max`/`min`, the aggregated `field` argument are classified against the aggregate's
  `FieldSchema`. A relation key in `where`, the `relations` block, a dotted `order`, a dotted
  `aggregation.fields[].field` or `groupBy`, and a dotted aggregated `field` are rejected with
  `TenantScopeQueryRejectedError` (400, translation key `Errors.TenantScopeQueryRejected`,
  `params.path` = the offending path in the caller's input). A relation is crossed only when it is
  named in the new `allowedRelations` option, and then one hop. An unknown key or a malformed
  statement is rejected too. Nothing is stripped. A module that declares no relation now rejects
  every relation in its tenant-scoped reads: a screen that sent `relations`, a dotted `order` or a
  relation search answers 400 until its relations are declared.
- **The options object of `@TenantConstraint` is mandatory and has two new required members.**
  `fieldSchema: FieldSchema[]` and `queryStatementIndex: number | null` (`null` when the signature
  has no query argument) have no default, so a call site that omits them fails type-checking instead
  of leaving a query unchecked. `allowedRelations?: readonly string[]` (default `[]`) and
  `aggregateFieldIndex?: number` (only for `sum`/`max`/`min`) are optional.
- **The Query DSL validator rejects `relations` together with `aggregation`.** A statement with a
  non-empty `relations` block and an `aggregation` block fails with `QueryDslError` at
  `$.relations`, on every read. An aggregated row has no row identity, and the caller-chosen `as`
  alias decided the id the relations were loaded from. An empty `relations: {}` is still accepted.
  Drop `relations` from any aggregation statement; `max`/`min`/`sum` ignore a caller `relations`.
- **Every Drizzle read runs the same two steps, and the translation types collapse into one shape.**
  `DrizzleRqbTranslation`, `DrizzleCoreFallbackTranslation`, `DrizzleOrderByCallback` and
  `DrizzleOrderByOperators` are removed. `DrizzleQueryTranslation` loses its `engine` and `reason`
  discriminants and carries the classified `orderPlans` instead.
  `DrizzleCriteria.buildCoreFallbackSelect` is renamed `buildSelect`. `IRepository` and every
  repository method signature are unchanged. Step 1 selects the parent rows with the core select
  builder (filter, order, limit, offset); step 2 loads the requested relations for those rows only,
  so a read with relations sends two statements instead of one, and a read without relations still
  sends one. The to-one dot-path order checks now apply to every `order` list, not only to one that
  also carries a to-many clause: a path with more than one to-one hop, an unknown relation or an
  unknown column throws an error naming the field instead of ordering by nothing.

## Migration

- Code that reads `translation.engine`, `translation.reason` or one of the removed types, or calls
  `buildCoreFallbackSelect`, switches to `DrizzleQueryTranslation.orderPlans` and `buildSelect`. The
  repositories and the generated code are not affected.
- Declare the relations each tenant-scoped screen traverses with
  `relationship.traversableInTenantScope: true` in the module YAML, regenerate with `--force` and
  reconcile the `.origin` files. The generator emits `fieldSchema`, `allowedRelations` and the
  statement indices into every `@TenantConstraint` it writes.
- Hand-written call sites pass `fieldSchema` (the aggregate's `*FieldSchema`) and
  `queryStatementIndex` explicitly, and `aggregateFieldIndex` on `sum`/`max`/`min`.
- Add the `Errors.TenantScopeQueryRejected` translation to the consuming frontend's i18n files.
- Generated `*.field-schema.ts` files list `autoIncrement` properties (for example `rowId`) as
  `readOnly: true` scalars once their module is regenerated, so the field schema covers every
  queryable column and ordering by `rowId` passes the classification.
