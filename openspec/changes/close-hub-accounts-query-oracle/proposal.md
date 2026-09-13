## Why

`hubGetApps` is gated by `hub.launchpad.access`, a permission seeded for every user, and it accepts
a client `query` and `constraint`. A caller can send
`where: { accounts: { email: { iLike: "..." } } }`: Drizzle compiles that relation key through
`relationsFilterToSQL` (`packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts`,
`whereToSql`, lines 341-358) into an `EXISTS` through the `HubAppAccount` pivot. The presence or
absence of rows is a binary oracle over `IamAccount.email`, and one hop further
(`accounts.user.*`) over the unmasked columns of `IamUser`. The four HUB read handlers
(`hub-get-apps`, `hub-find-app`, `hub-find-app-by-id`, `hub-paginate-apps`) only pass client
statements through `hubSanitizeEagerLoads`, which strips `include` and `relations` and nothing
else. The masked-property guard only rejects `secret`/`password` properties. The oracle is bounded
(the per-app permission filter runs after the query, so it is observed only over apps the caller
can already see), but it leaks account membership to every authenticated user. This is the concrete
case behind Backlog task T-22.

### Scope amendment: core-back → HUB read boundary

T-22 originally located the fix in `packages/core-back` (`resolveColumn` and the masked-property
guard). The diagnosis measured otherwise:

- `DrizzleCriteria.resolveColumn` (`drizzle.criteria.ts`, lines 541-556) serves only `order` and
  `aggregation` dot-paths, one hop, to-one relations. `hubApp.accounts` is to-many, so `order` or
  `aggregation` through it already fails later (`assertJoinableRelations`, a 500).
- The live oracle vector is `where`, which compiles through `relationsFilterToSQL` and never
  reaches `resolveColumn`. A core-back fix at that seam would not close the case.

The fix therefore moves to the HUB read boundary. The contract amendment changed only the task's
`Files to touch`; its acceptance criteria and Definition of Done are unchanged. The amendment and
the mechanism were agreed under **supervisor delegated technical authority**; this is not a literal
human consent record.

## What Changes

- The four HUB app read paths (`hubGetApps`, `hubFindApp`, `hubFindAppById`, `hubPaginateApps`)
  reject, with HTTP 403, any client statement (`query` or `constraint`) that references the
  `accounts` relation of `HubApp` from `where` (root, inside `and`/`or`/`not` at any depth,
  multi-hop, existence form, literal dotted key), from `order[].field`, or from
  `aggregation.fields[].field` / `aggregation.groupBy[]`.
- The rejection body names the offending path and carries the translation key
  `Errors.HubAppAccountsNotQueryable` with `params: { path, aggregate: 'HubApp' }`, in the same
  body shape as the core-back masked-property rejection.
- The rejection happens before eager-load sanitizing and before any service call.
- `en`/`es` translations for the new key in `frontend/public/i18n`, mirrored in the CLI frontend
  application template.
- The HUB backend package mirror in `packages/cli` is regenerated for the changed files.
- `.backlog/docs/PRD-RELACIONES-CRUZADAS.md` section 5 (and the T-22 row in section 10) describes
  the resolution.

Legitimate statements are forwarded unchanged: no frontend caller sends `accounts` on these reads
(the hub `app.columns.ts` and `app.graphql.ts` definitions, and the launchpad, which sends only
`where: { isActive }`).

### Explicitly out of scope

- The update and delete HUB handlers (`hubUpdateAppById`, `hubDeleteAppById`) and their
  `constraint` paths: no demonstrated failure there.
- Any other bounded context, `packages/core-back`, any `*.aurora.yaml`, the generator and its
  `.eta` templates, SDL/GraphQL files, and the business-rules catalog.
- A general rule bounding which target column a cross-BC relation may reference.
- Retiring the `accounts` SDL field, the BR-HUB-APP-003 layer count, and the silent `undefined` of
  `resolveColumn` on an unknown column.

### Open general risk (documented, not closed)

The other 17 cross-BC relation entries registered by the generator keep the general surface: whoever
holds the parent aggregate's read permission can reference any unmasked column of the target
aggregate from `where`. This includes `hubApp.application` (hub → o-auth). It stays open because no
second case is demonstrated; that is NOT a guarantee that those relations are safe. A module `.get`
permission and frontend visibility do not prove that the caller is authorized to probe the target
context's columns.

### Acceptance criteria mapping (T-22)

| AC | Resolution |
| --- | --- |
| AC1 — written decision on whether and how the target column is bounded | Bounded only for `hubApp.accounts`, at the HUB read boundary, by a pure assertion called from the four read handlers. No general bound: there is no second demonstrated case, and the general mechanism (design, alternative C) breaks eight live admin columns and needs a runtime aggregate→BC map that does not exist. |
| AC2 — a declared cross relation does not allow referencing a target column outside what is allowed, and the rejection names the column | APPLIES literally for `hubApp.accounts`: no target column of `accounts` is allowed on the HUB read paths, and the 403 names the full path (`accounts.email`, `accounts.user.name`, or `accounts` for the existence form). |
| AC3 — the account-directory existence oracle via `hubGetApps` is closed or accepted with its reason | Closed. |
| AC4 — any new query or generation contract concept passes the architectural artifact gate | No new concept: one function inside an existing module folder (`@app/hub/app/shared/functions/`), following the `hub-validate-redirect-uri.function.ts` pattern, exported through the existing barrels. No core-back, YAML, or generator change. Per the root `CLAUDE.md` gate definition this is a file following an existing module's established pattern, not an architectural artifact. |
| AC5 — PRD section 5 updated with the resolution | Done in this change (section 5 and the T-22 row of section 10). |

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `hub-app-registry`: adds a requirement to its query surface — the HUB app read operations reject
  client statements that reference the `accounts` relation.

## Business rules affected

None. No rule of the catalog is derogated, extended, or created by this change.

Context only (untouched, `mantiene`): `BR-HUB-APP-003` (the four HUB read paths never return the
OAuth application secret; its layered defence is unchanged) and `BR-HUB-APP-016` (the launchpad read
strips eager-load keys through `hubSanitizeEagerLoads`; that stripping is unchanged and still runs,
now after the new rejection). The new rejection is a query-surface bound, not a domain invariant, so
no catalog entry is declared.

## Harness rules applicable

- `HR-BARRELS-004` — COMPLY: handlers import the new function through the `@app/hub/app/shared`
  barrel, and the function is exported through `shared/functions/index.ts`.
- `HR-CODEGEN-001` — COMPLY: the generated read handlers are edited in place, keeping their headers
  and security divergence blocks; no shadow file or module.
- `HR-MODES-001` — COMPLY: targeted fix on the one demonstrated relation; no general mechanism.
- `HR-ACL-001` — COMPLY: no `as unknown as` double cast in the new code.
- `HR-PERSISTENCE-001` — COMPLY (not exercised): no persistence delta is computed.
- `HR-FLOWS-001` — COMPLY (not exercised): no hand-written protocol flow is added.

## Impact

- `backend/src/@app/hub/app/shared/functions/` — new assertion function, its spec, and the barrel
  export.
- `backend/src/@app/hub/app/application/{get,find,paginate}/` — the four read handlers call the
  assertion; their specs cover the rejection.
- `frontend/public/i18n/{en,es}.json` — new `Errors.HubAppAccountsNotQueryable` key.
- `packages/cli/src/templates/backend/packages/hub/src/@app/hub/app/` and
  `packages/cli/src/templates/frontend/application/public/i18n/{en,es}.json` — mirror counterparts.
- `.backlog/docs/PRD-RELACIONES-CRUZADAS.md` — sections 5 and 10.
- Observable API change: a client statement referencing `accounts` on the four HUB app reads now
  receives a 403 instead of a result set (or a 500 for `order`/`aggregation`). No shipped caller
  sends such a statement.
- Security surface: yes (a query-authorization boundary on a read gated by a universal permission).
