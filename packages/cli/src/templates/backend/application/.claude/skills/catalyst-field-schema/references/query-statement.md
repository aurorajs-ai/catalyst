# The Aurora Query DSL in the backend (`QueryStatement`)

> **The language itself lives elsewhere.** For the `QueryStatement` shape, the
> `WHERE_OPERATOR`/`LOGICAL_OPERATOR`/`AGGREGATE_FUNCTION` vocabulary, the `relations` block, the
> orthogonality rule (filter parents vs shape children), order/aggregation dot-path rules, and the
> validation caps — read
> [`.claude/skills/catalyst-query-dsl/SKILL.md`](../../../../../.claude/skills/catalyst-query-dsl/SKILL.md)
> and its
> [`references/query-language.md`](../../../../../.claude/skills/catalyst-query-dsl/references/query-language.md)
> first. Those are the canonical reference on EITHER stack; do not re-derive the language here.
>
> This file covers only what is specific to consuming the DSL from the NestJS backend: the
> `queryStatement`/`constraint` handler convention, the Drizzle translation gotchas you will
> actually hit, and real handler-level examples. For validation and formatting decorators
> (`@ApplySchema`, `@Format`, `@Sanitize`) and the `FieldSchema` type, use
> [`field-schema-and-decorators.md`](field-schema-and-decorators.md).

## When it applies

You are composing a `where`, `relations`, `order`, `aggregation`, `limit`, or `offset` clause inside
a handler or service; you are deciding what to pass as `queryStatement` vs `constraint`; you hit an
opaque relation-loading crash; or you are reasoning about how a read executes (the core select
builder for the parent rows, then RQB v2 for the relations — see "One read path" below).

Normative source:
`packages/core-back/src/domain/persistence/query-dsl/{query-statement,operator,query-dsl-validator}.ts`,
`packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts`, and
`openspec/specs/aurora-query-dsl/spec.md`.

## `queryStatement` vs `constraint` — same type, different role

Handlers keep the pre-existing two-parameter convention; nothing about this changed with the
Sequelize→Drizzle cutover:

- **`queryStatement`** — client-facing filter/sort/pagination payload (resolver/controller input).
- **`constraint`** — a SECOND argument the handler also forwards unchanged, merged by the
  service/repository layer via `DrizzleCriteria.mergeQueryConstraintStatement` (deep-merge; a
  non-empty `where` on both sides combines under `and`, never wholesale-replaces — this property
  does not change and the tenant predicate below depends on it).

**`constraint` is caller-supplied by default — it is NOT automatically a server-side scope.** On a
generated endpoint the generated resolver exposes it as `@Args('constraint')` and the generated
controller takes it from the request body, exactly like `queryStatement`. Nothing in the handler,
the merge, or the transport makes it trusted; describing it as "server-side scope" without that
qualification asserts a security property the code does not provide on its own.

**What DOES turn it into a server-side scope**: a decorator on the operation that replaces the
`constraint` argument with a server-composed statement before the method body runs — i.e. before the
caller's own value is ever read. `@TenantConstraint()` is that mechanism for tenant isolation; see
`backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md` for its arguments and
`openspec/specs/tenant-scope-decorators/spec.md` (the `tenant-scope-decorators` capability) for the
full behavioral contract — this file does not restate those scenarios.

Real signature, `reporting-get-reporting-catalog-report.handler.ts`:

```typescript
async main(
  queryStatement?: QueryStatement,
  constraint?: QueryStatement,
  handlerMeta?: HandlerMeta,
) { ... }
```

Both are treated as read-only inputs by the handler — it forwards them unchanged. Never leak
`constraint` back to the client (tenant/permission scope is exactly what an attacker wants to
learn), and never mutate either object in place — if the handler needs a merged criteria object,
build a NEW one; the service layer expects unchanged inputs for its own merging logic.

## Drizzle translation gotchas

These are the backend-specific failure modes and constraints you will actually run into when a
`QueryStatement` gets translated to Drizzle. The DSL shape you write is portable; these mechanics
are not.

### A relation must be declared in the `FieldSchema`, or the read is rejected

A relation you traverse in `relations`, in a `where` key or in a dot-path of `order` / `aggregation`
must be declared as a relation entry in the aggregate's `FieldSchema` (and in each target's, at
every depth). The repository checks this in `translateStatement`, the one seam every statement
crosses, and rejects anything else with a 400 `Errors.RelationNotQueryable`
(`params: { relation, aggregate }`). The reason: `@Format` and the masked-property guard only know
the `FieldSchema`, so a relation that exists in Drizzle but not there would return rows unformatted
and unguarded. Columns the `FieldSchema` omits on purpose (`rowId`) are not relations and stay
filterable. An aggregate with no registered `FieldSchema` fails with a 500 as soon as a statement
references a relation.

A relation the server adds itself (the i18n companion, `<module>I18n`) is subject to the same check;
the generator declares it in the parent's `FieldSchema`. A relation declared in the `FieldSchema`
but absent from the Drizzle relations configuration still fails with the clear 500 of
`assertKnownRelationsInWith`, instead of RQB's opaque `targetTable` crash.

### Where relations get declared

Relations are declared per-BC in the generated `<bc>.relations.ts` files, plus hand-written
`crossBcRelations` in `backend/src/@config/drizzle/aurora-drizzle-schema.ts` (built with
`defineRelationsPart`, one `r.one.<targetTable>({ from, to })` / `r.many...` entry per relation,
merged into each table's own `relations` key). If you add a new cross-BC relationship, it goes in
`crossBcRelations`, not in a generated per-BC file.

### One read path — two steps, and what step 1 can't do

Every read runs the same two steps. Step 1 selects the parent rows with Drizzle's **core select
builder** (`DrizzleCriteria.buildSelect`: filter, explicit `leftJoin` for a to-one `order`/
aggregation column, `groupBy`, order, limit, offset). Step 2 (`attachRelations`) loads the requested
`relations` for those rows only, through RQB v2, and a read without `relations` runs step 1 alone. A
read with relations therefore sends two statements. Constraints of step 1 to know before you rely on
it:

- **Dot-path order/aggregation addressing is to-one only, via a single-column FK join.** The core
  builder resolves `role.name` by joining on the FK column pair declared for that relation. It
  cannot join on a composite key. A dot-path `order` whose chain ends in a to-many relation is
  compiled as a correlated subquery instead (see "Scoped to-many order" below) or rejected.
- **You cannot order by an aggregate's `as` alias.** The core builder only accepts `OrderClause[]`
  referencing real columns, not synthesized aggregate aliases — if you need to sort by a computed
  aggregate value, that is a report-engine cube concern, not a handler-local `aggregation` block.

### Scoped to-many order — a correlated subquery in the same select

`DrizzleCriteria.classifyOrderClause` walks every `order` dot-path over the relations registry. A
path of at most one to-one hop then exactly one to-many hop then a column (e.g.
`country.countryI18n.name`) compiles in the core builder as a correlated scalar subquery built hop
by hop with `relationToSQL` (join conditions) and `relationsFilterToSQL` (the scoping filter, every
value bound as a parameter, never interpolated) — no extra `join` on the root query, no `limit` on
the subquery (`drizzle.criteria.ts`, `buildOrderExpressions`). A to-one path compiles as a
`leftJoin`.

The subquery is scoped by the `where` of the SAME relation node the caller already wrote into
`relations` to select the displayed row (the node `CoreAddI18nConstraintService.add()` or
`rewriteI18nFieldReferences()` writes for a `table`-i18n companion). That is not incidental: a
to-many order with no such node, or a node with no `where`, fails loudly naming the field — there is
no single row to sort by, and the classifier refuses to guess one. Two to-many hops, or a to-one hop
after the to-many one, fail the same way. These checks apply to EVERY `order` list, not only to one
that carries a to-many clause: a to-one dot-path with more than one hop, an unknown relation or an
unknown column is rejected with an error naming the field instead of ordering by nothing. A
many-to-many (`through`/pivot) relation anywhere in the dot-path is rejected outright:
`relationToSQL` needs the pivot table as a fourth argument the classifier never supplies, so
compiling one would silently drop the pivot join condition. This is the mechanism behind the query
DSL's "order — dot-path rules" scoped to-many shape (`.claude/skills/catalyst-query-dsl/SKILL.md`);
read it first for the wire-level contract, this section only adds the execution path.

## Relation formatting — recursive pipeline (requires core-back@>=1.1.0)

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
in eager-loaded relations (e.g., `account.user.password`) leaked raw bcrypt hashes to the client.
The canonical workaround was a direct `formatRecord()` call on the related record inside the
handler. That workaround is no longer needed — if you find one in the codebase, delete it and verify
the generated `*.field-schema.ts` now declares the corresponding `relation` entry. See
`openspec/changes/archive/2026-04-24-emit-relation-field-schema-entries/` for the closure of
SPEC-07.

## Real backend usage examples

Simple load, `true` —
`backend/src/@app/dashboard/layout/application/my-layout/dashboard-my-layout-layout.handler.ts`:

```typescript
const layout = await this.findLayoutService.main(
  {
    where: {
      accountId: { eq: accountId },
      roleId: { isNull: true },
    },
    relations: { items: true },
  } satisfies QueryStatement,
  undefined,
  handlerMeta,
);
```

Multiple relations, mixed `true` —
`backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts`:

```typescript
const account = await this.findAccount.main({
  where: { id: { eq: accountId } },
  relations: { user: true, roles: true, tenants: true },
} satisfies QueryStatement);
```

Nested relation shaping (a relation of a relation), same file — loading `permissions` only for the
roles already selected:

```typescript
rolesWithPermissions = await this.getRoles.main({
  where: { id: { in: roleIds } },
  relations: { permissions: true },
} satisfies QueryStatement);
```

Constant `relations`-only constraint,
`backend/src/@app/reporting/report/application/get-reporting-catalog/reporting-get-reporting-catalog-report.handler.ts`
— GraphQL field selection alone does NOT trigger eager-loading; `relations` must be passed
explicitly for the field to reach the wire:

```typescript
const CATALOG_CONSTRAINT = {
  relations: { category: true },
} satisfies QueryStatement;
```

`and`/`or` composition,
`backend/src/@app/tools/procedure/application/run-scripts/tools-run-scripts-procedure.handler.ts`
(shape: `isActive=true AND (isExecuted=false OR isUpdated=true)`):

```typescript
const pendingQuery: QueryStatement = {
  where: {
    and: [
      { isActive: { eq: true } },
      { or: [{ isExecuted: { eq: false } }, { isUpdated: { eq: true } }] },
    ],
  },
  order: [
    { field: 'name', dir: 'asc' },
    { field: 'version', dir: 'desc' },
  ],
};
```

Dynamically-built `or`,
`backend/src/@app/iam/account/application/create/iam-create-account.handler.ts` (uniqueness check
across three optional fields):

```typescript
import type { WhereClause } from '@aurorajs.dev/core-back';

const orClauses: WhereClause[] = [{ username: { eq: payload.username } }];
if (payload.email) orClauses.push({ email: { eq: payload.email } });
if (payload.code) orClauses.push({ code: { eq: payload.code } });

const existingAccounts = await this.getAccountsService.main({
  where: { or: orClauses },
});
```

## Backend-specific anti-patterns

- **Leaking `constraint` back to the client.** `constraint` encodes server-side security scope
  (tenant id, permission filter). Do not echo it in responses or error messages — it can reveal the
  multi-tenant structure or permission boundaries.
- **Mutating `queryStatement` or `constraint` inside the handler.** Treat both as read-only inputs.
  If the handler needs to build a merged criteria object, build a NEW object; don't reassign keys on
  the incoming ones. The service layer expects unchanged inputs for its own merging logic
  (`DrizzleCriteria.mergeQueryConstraintStatement`).
- **Using a query-level key to mask a sensitive field.** There is no `attributes` projection key in
  the DSL to begin with — field masking is exclusively the field schema's `format` (via `@Format` /
  `@ApplySchema`), enforced on every read regardless of how the query is constructed.
- **Adding a manual `formatRecord()` call on a relation loaded via `relations`.** With
  `core-back@>=1.1.0`, the pipeline recurses automatically via the `relation` entries emitted by the
  CLI. A manual `formatRecord(account.user, IamUserFieldSchema, ...)` was the pre-fix workaround; it
  now double-formats (harmless for most handlers, but it hides real bugs in your generated schema —
  the fact that it is "working" may be masking a missing `relation` entry). Delete the manual call
  and verify the generated `IamAccountFieldSchema` declares the `user` relation entry.
- **Calling `formatRecord` or `sanitizeRecord` directly instead of via a decorator.** The decorator
  resolves the options from `handlerMeta` and picks the direction for you. A direct call duplicates
  that wiring and drifts away from it. No exceptions remain — the pre-1.1.0 "manual format on
  included relation" workaround is obsolete.

## Cross-references

- **DSL language reference** (operators, orthogonality rule, validation caps, migration table):
  `.claude/skills/catalyst-query-dsl/SKILL.md` and
  `.claude/skills/catalyst-query-dsl/references/query-language.md`.
- **`@aurora/query-dsl`** (frontend) re-exports `WHERE_OPERATOR`/`LOGICAL_OPERATOR` for building
  `where`/`order` objects client-side; see `frontend/.claude/skills/catalyst-data-layer/SKILL.md`
  for the frontend builders (`buildSearchWhere`, `buildFilterWhere`, `buildSortOrder`) that produce
  this exact DSL shape.
- **Normative spec**: `openspec/specs/aurora-query-dsl/spec.md`.
- **Translation seam**:
  `packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts`
  (`DrizzleCriteria`) — the ONLY place that knows about the RQB v2 `where`/`with` shapes and the
  core select builder; read it if you need to understand exactly how an `order` dot-path is
  classified and compiled.
- **Validator**: `packages/core-back/src/domain/persistence/query-dsl/query-dsl-validator.ts` — the
  default-deny whitelist walker; read it if you hit an unexpected validation rejection and need to
  see exactly which shape is accepted.
