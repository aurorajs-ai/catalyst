## Context

See `proposal.md` (Why, scope amendment) for the measured oracle. The constraints that shape the
approach:

- The four HUB app read handlers already share one client-statement seam:
  `hubSanitizeEagerLoads` (`@app/hub/app/shared/functions/`), applied to every `query` and
  `constraint` argument. It strips `include`/`relations` and is covered by the sec-1..6 and
  pres-1..5 specs; its contract does not change.
- The oracle vector is `where` (Drizzle `relationsFilterToSQL`, an `EXISTS` through the pivot).
  `order` and `aggregation` dot-paths go through `DrizzleCriteria.resolveColumn`, one hop, to-one
  only, so a `to-many` path through `accounts` already fails later with a 500 in
  `assertJoinableRelations`.
- `QueryDslValidator` runs inside `DrizzleCriteria.implements()`, AFTER the handler, over the
  deep-merged `query` + `constraint` (`mergeQueryConstraintStatement`, lodash `merge`). A merge
  never invents key names, so checking both inputs separately covers the merged statement.
- Handler specs mock `@aurorajs.dev/core-back` to a small shim; any runtime value the new function
  imports from core-back must be added to those mocks.

## Goals / Non-Goals

**Goals:**

- Reject every client reference to `HubApp.accounts` on the four read paths with a named,
  translated 403, before sanitizing and before any service call.
- Keep every statement that does not reference `accounts` byte-identical on its way to the service.

**Non-Goals:**

- Bounding target columns of any other cross-BC relation (including `hubApp.application`).
- Changing `hubSanitizeEagerLoads`, core-back, the DSL validator, YAML, or the generator.
- Covering the update/delete handlers' `constraint` paths.

## Decisions

### D1 — Mechanism A: a pure assertion at the HUB read boundary

A new pure function `hubAssertNoAccountsReference(statement: QueryStatement | undefined): void` in
`backend/src/@app/hub/app/shared/functions/hub-assert-no-accounts-reference.function.ts`, exported
through `shared/functions/index.ts` (and therefore `shared/index.ts`). It walks the statement and
either returns or throws; it never mutates or strips. Placement and naming follow the
`hub-validate-redirect-uri.function.ts` precedent (`catalyst-project-structure`, "Auxiliary /
helper functions": one module consumes it). Handlers import it through the `@app/hub/app/shared`
barrel (`HR-BARRELS-004`), and the generated handlers are edited in place (`HR-CODEGEN-001`).

Why reject instead of strip: silently dropping a `where` branch changes the meaning of the query
(a filter that disappears widens the result) and hides the attempt. A 403 is explicit.

Alternatives considered:

- **B — core-back per-call relation restriction** (an option on the repository or criteria call
  listing relations a caller may reference). Rejected: it adds a new concept to the query contract
  (architectural artifact gate), touches a published package for a single demonstrated case, and
  the seam where it would naturally sit (`resolveColumn`) is not on the `where` path.
- **C — general cross-BC key-only rule** (a cross-BC relation may be referenced only through its key
  column). Rejected: it breaks eight live admin columns that filter or sort by a non-key cross-BC
  column (billing-run `launchedByAccount.email`, report favorites `email`, bpp `tenant.name` ×3,
  partner-contact `account.email`, production-planning `account(s).email`), and it needs a runtime
  aggregate→bounded-context map that does not exist.
- **D — accept and document the surface.** Rejected: the case is demonstrated, reachable by every
  authenticated user, and cheap to close locally.

### D2 — Coverage

| Location | Rejected shape | Named path |
| --- | --- | --- |
| `where` root | `{ accounts: { email: { iLike } } }` | `accounts.email` |
| `where` inside `and`/`or`/`not`, any depth | `{ or: [{ not: { and: [{ accounts: {...} }] } }] }` | `accounts.<first column>` |
| `where` multi-hop | `{ accounts: { user: { name: { eq } } } }` | `accounts.user.name` |
| `where` existence form | `{ accounts: {} }` | `accounts` |
| `where` literal dotted key | `{ 'accounts.email': { eq } }` | `accounts.email` |
| `order[].field` | `accounts` or `accounts.*` | the field |
| `aggregation.fields[].field` | `accounts` or `accounts.*` | the field |
| `aggregation.groupBy[]` | `accounts` or `accounts.*` | the entry |

Only the HubApp level of `where` is inspected: root keys and the clauses nested under the logical
operators (`LOGICAL_OPERATOR` from core-back). A key named `accounts` under another relation
(for example `application: { accounts: ... }`) belongs to that relation's target, not to `HubApp`.
`relations` and `include` are NOT inspected: `hubSanitizeEagerLoads` strips them, and a `where`
inside a relations node filters children, never parent rows, so it is no oracle.

The named path descends the `accounts` subtree along its first entry: a key whose value is an
object is a segment, a logical operator is transparent, and a key whose value is NOT an object ends
the path. The descent tests the SHAPE of the value, not membership in `WHERE_OPERATOR`, so a
well-formed clause (`{ email: { eq: 'x' } }` → `accounts.email`) names the column, while an
operand that is itself an object (`{ email: { eq: { … } } }` → `accounts.email.eq`) leaks the
operator key into the path. Measured, not inferred. The rejection still fires with its 403; only
the reported path is less precise, and such an operand is invalid input that `QueryDslValidator`
rejects on any statement that survives. Adding a `WHERE_OPERATOR` membership check would buy
accuracy on input that never reaches SQL, so the shape test stays.

### D3 — Depth cap

Both walks (the HubApp-level `where` walk and the path descent) stop at core-back's
`DEFAULT_MAX_DEPTH` (10), counted exactly as `QueryDslValidator` counts `where` depth (root clause
at depth 1, each logical or relation nesting +1). A clause deeper than that is rejected by the
validator before any SQL is built, so every level the validator accepts is walked. This reuses the
same convention as core-back's masked-property guard.

### D4 — Error shape

`ForbiddenException` with the body shape of core-back `MaskedPropertyQueryError`:

```ts
{
  statusCode: 403,
  error: 'Forbidden',
  message: `Query on relation path "${path}" of HubApp is not allowed.`,
  translation: 'Errors.HubAppAccountsNotQueryable',
  params: { path, aggregate: 'HubApp' },
}
```

`statusCode` inside the body is required for the GraphQL transport to publish the original error
to the frontend. The key lives in the root `Errors` scope next to `MaskedPropertyNotQueryable`
because it is the same family of rejection (a query reference that is not allowed), and the
frontend interpolates `{{path}}` and `{{aggregate}}`. The message carries only key names from the
statement, never a filter value.

### D5 — Ordering in the handlers

Each handler calls the assertion on every client statement argument (`queryStatement` and
`constraint`; only `constraint` on find-by-id) as its first statement, before
`hubSanitizeEagerLoads` and before the service call. Sanitizing does not touch `where`, `order`,
or `aggregation`, so the order does not change what is detected; asserting first guarantees that a
rejected request never reaches the service.

### D6 — Test strategy

TDD with `pnpm --filter aurora-back test` scoped to `@app/hub/app/`:

- Function spec: one rejection test per D2 row (asserting status 403 and the path in `message` and
  `params`), negative controls (`isActive` where, `name` order, `application.name` dot-path, and the
  nested `application` where) that must not throw and must leave the input deep-equal to a
  pre-call clone, and `undefined`.
- Handler specs (four): a statement referencing `accounts` rejects with 403 and the service mock is
  not called, for `query` and for `constraint` where the handler takes both. Existing sanitize and
  per-app filter specs stay green.

## Risks / Trade-offs

- [General cross-BC surface stays open for the other 17 relations, including `hubApp.application`]
  → Documented in `proposal.md` and PRD section 5 as an open risk without guarantee; a second
  demonstrated case reopens the general design.
- [Update/delete HUB handlers accept a `constraint` that is not checked] → Out of scope, but NOT
  because there is no failure: the narrowing IS the oracle. Both handlers feed the client
  `constraint` to `findByIdService` and branch on found/not-found before mutating, so a no-delta
  update answers `404` vs `200` — the same EXISTS probe over `IamAccount.email`, priced at
  `hub.app.update` / `hub.app.delete` (admin, `roleIds: []` in `hub.seed.ts`) instead of the
  universal `hub.launchpad.access`. Narrower blast radius, same mechanism. Deferred to a follow-up
  task; the fix is one call per handler.
- [A future frontend column that filters HubApp by an account column would get a 403] → Intended:
  the bound is the decision. Such a column needs its own read path with its own authorization.
- [No cross-side contract test pins `Errors.HubAppAccountsNotQueryable` to the i18n catalog]
  → The key is added to both locales in this change; a contract test under `scripts/contracts/` is
  outside this change's files and can follow the `masked-property-i18n.test.ts` pattern later.
- [The function depends on core-back's `LOGICAL_OPERATOR` and `DEFAULT_MAX_DEPTH`] → Reusing the
  DSL's own constants keeps the walk aligned if the DSL changes; handler spec mocks re-export the
  actual values instead of copying literals.

## Migration Plan

No data migration. Deploys with the backend; rollback is reverting the handler calls.
