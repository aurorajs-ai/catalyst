# Design

## Context

Motivation and scope: `proposal.md`. Requirements: the five delta specs under `specs/`. The
`tableId` format, the URL working state and the frontend allow-list parser come from the archived
change `2026-11-29-add-table-identity-and-url-working-state` and are not reopened here.

Facts from the current code that shape the approach:

- `AuthenticatedAccount` (`backend/src/@aurora/modules/authentication/domain/ports/account-loader.port.ts:23-62`)
  carries `tenants` (the direct assignment, `{ id, name }[]`) and `dTenants` (direct plus, with
  `hasAddChildTenants`, current descendants). It carries no ancestor.
- `IamAccountLoaderAdapter.refreshTenants` (`backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:161-230`)
  reads the whole tenant table only when `hasAddChildTenants` is true, derives `dTenants` with
  `iamResolveAccountTenants` (BFS with a visited set), compares sorted copies, writes only on change,
  evicts the cached principal and is fail-soft unless `'strict'` (BR-IAM-ACCOUNT-015). The account
  create and update handlers derive `dTenants` with the same function (`iam-create-account.handler.ts:142-151`,
  `iam-update-account-by-id.handler.ts:247-262`).
- `iam/tenant.parentId` has no FK and admits cycles; tenant create and update never recompute
  accounts, the next token issuance does.
- The Aurora Hub consumer builds the principal from the hub's `iamMeAccount` selection
  (`aurora-hub-consumer.adapter.ts:70-104`); a satellite has no local tenant rows. No hub is deployed
  today.
- `@Auth()` with no permission authenticates only (`iamMeAccount`); `AuthorizationPermissionsGuard`
  has no sudo bypass (`authorization-permissions.guard.ts:12-19`).
- Precedent for an owner-bound `tools` module: `tools/assistant-conversation` (plain `accountId` with
  no FK, generated writes excluded, `additionalApis` refined so the account comes from the token,
  `ToolsUpdateOwnAssistantConversationService` passing the account as a repository constraint so a
  foreign row is a plain not-found).
- `IamDeleteAccountByIdHandler` emits `iam.account.deleted` with `{ payload: IamAccount, meta }`
  (`iam-delete-account-by-id.handler.ts:33`); every delete path goes through it. Listeners are
  fire-and-forget and run outside the delete transaction.
- An unknown column in a `where` makes Drizzle throw a 500 (`Unknown relational filter field`,
  measured in the T-461 design): the backend is not an allow-list for saved filters.
- `uuid(seed)` of `@aurorajs.dev/core-back` returns a deterministic UUID v5 for a seed
  (`packages/core-back/src/domain/functions/uuid.function.ts`), consumed, not changed.
- The column toggle writes its layout to `localStorage` under `au-data-table-state:<tableId>`
  (`column-toggle.component.ts:431-472`). Framework ports are bound per package in the generated
  `frontend/src/app/aurora-port.providers.ts` from `blueprint/packages/*.yaml` `frontend.bindings`;
  `tools` already binds `CustomFieldCatalogService` and `HelpAssistantEntry` that way.

## Goals / Non-Goals

**Goals:**

- One server-side store of list views that T-463 can drive without new backend work.
- Visibility, sharing and ownership enforced by the server, whatever the client sends.
- Tenant ancestors available on every principal, in local and hub mode, at no per-request cost.

**Non-Goals:**

- The view manager UI (pick, save, rename, share, apply a view to the URL) — T-463.
- Validating a saved filter against the list's columns on the server (D9).
- Recomputing `dAncestorTenants` when a tenant is re-parented (it follows `dTenants`: next token
  issuance).
- Migrating `localStorage` layouts to the server.

## Decisions

### D1. Module `tools/table-view`, generated, with hand-written visibility

`blueprint/tools/table-view.module.yaml`, aggregate `ToolsTableView`, `hasOAuth: true`,
`hasTenant: false`, `hasAuditing: false`. Properties, in the mandatory order:

| Property | Type | Notes |
| --- | --- | --- |
| `id`, `rowId` | id, bigint | standard |
| `tableId` | varchar(255), index | `<bc>.<module>.<variant>[.<dataKey>]` |
| `name` | varchar(128) | label shown in the view manager |
| `ownerAccountId` | id, nullable, index | plain id, no relationship (precedent `assistant-conversation.accountId`); null only for a shared view whose owner was deleted |
| `isShared` | boolean, default false | |
| `tenantId` | id, nullable, index | plain id, no relationship; set iff `isShared` |
| `isDefault` | boolean, default false | the account's automatic personal view |
| `state` | jsonb | see D4 |
| `createdAt`, `updatedAt`, `deletedAt` | dateTime | standard; real DELETE |

- `hasTenant: false` on purpose. `hasTenant: true` would make the generator emit
  `@TenantConstraint`, which scopes by `dTenants` (direct plus descendants). The rule here is direct
  plus ANCESTORS, and personal views carry no tenant at all, so the generated scope is the wrong
  rule. Golden rule 1: the YAML declares `false` and the visibility is written by hand (D5).
- `ownerAccountId` and `tenantId` are plain ids. A real FK to `iam_account` would need
  `onDelete` to tell personal from shared rows, which it cannot (D11); a FK to `iam_tenant` would
  make `tools` schema import IAM tables for a rule that does not need integrity. HR-BRIDGES-004
  COMPLY: no behavioral cross-BC import.
- The module description states that rows are written only through the owner operations, the
  admin screen is read-only, and visibility is not the generated tenant scope.

Alternative rejected: storing views in `iam_account.meta` — BR-IAM-ACCOUNT-019 never replaces an
item and BR-IAM-ACCOUNT-009 lets only the owner read it, so a shared view cannot live there.

### D2. API surface: generated reads for the admin, `additionalApis` for the owner

- `excludedOperations`: every generated write (`create`, `createBatch`, `update`, `updateById`,
  `updateAndIncrement`, `upsert`, `delete`, `deleteById`) plus `getRaw`. The generated reads stay
  behind `tools.tableView.get` and feed a read-only admin screen. Same shape as
  `tools/assistant-conversation`. Reason: a generated `updateById` behind `tools.tableView.update`
  would let an administrator edit any personal view, which the ownership rule forbids.
- `additionalApis` (names follow the generator's `<path-verb><Module>` convention; final GraphQL
  names are whatever the generator emits from these paths):

| Path | Kind | Purpose |
| --- | --- | --- |
| `tools/table-view/get-visible` | query, GET | views of one `tableId` the account may see |
| `tools/table-view/create-own` | mutation, POST | create a personal or shared view |
| `tools/table-view/update-own` | mutation, PUT | update name, state, sharing of an own view (or a shared view of another account, as sudo) |
| `tools/table-view/delete-own` | mutation, DELETE | delete an own view (or a shared view of another account, as sudo) |
| `tools/table-view/save-default-columns` | mutation, PUT | create or replace the default view's columns |

- Every resolver and controller is `@Auth()` (authenticated, no fixed permission) and passes
  `@CurrentAccount()` to the handler. The handler never reads an owner from the payload: the
  payload types carry no `ownerAccountId`.
- HR-FLOWS-001 COMPLY: these are `additionalApis` of an aggregate, scaffolded by the CLI and
  refined (handler-composer five phases), not a hand-written flow.

### D3. Tenant ancestors come from the account (`dAncestorTenants`), not from a tenant reader port

New `iam_account.dAncestorTenants` (`array` of `id`, `nullable: false`, `readOnly: true`,
`defaultValue: []`) in `blueprint/iam/account.module.yaml`, with the exact lifecycle of `dTenants`:
recalculated on account create, on account update that touches the tenant scope, and on every
token issuance; written only if changed; fail-soft at token issuance.

- Derivation: a new pure function `iamResolveAccountAncestorTenants(directTenantIds, tenantRows)`
  in `backend/src/@app/iam/shared/functions/`, beside `iamResolveAccountTenants` and reusing its
  `IamTenantTreeRow` shape. It indexes `parentId` by id once, then walks up from each direct tenant
  with one visited set shared across the walk, stops at a missing parent or a visited id, and
  finally removes the direct tenants. Independent of `hasAddChildTenants`.
- Call sites: the create handler, the update handler (only inside `touchesTenantScope`, like
  `dTenants`) and `IamAccountLoaderAdapter.refreshTenants`. The tenant table read changes condition
  from "`hasAddChildTenants` and any direct tenant" to "any direct tenant", because ancestors are
  needed whatever the flag. One read serves both derivations.
- Loader write: one `updateAccountById` with only the changed columns (`dTenants`,
  `dAncestorTenants` or both), each compared as sorted copies like today; one cache eviction.
  BR-IAM-ACCOUNT-007 COMPLY: no refresh flag means no read and no recompute.
- HR-PERSISTENCE-001 COMPLY: the loader's comparison is change detection; the handlers compute
  their persistence delta with `Obj.diffAtomic` as today.
- Description of the YAML property (D4 of the owner decisions) says verbatim that it is NOT an
  authorization boundary: it decides only which shared table views an account sees, never which
  data it reads; using it as a data scope would open each account to its parent tenants' data.
- Migration: `pnpm db:generate --name add-iam-account-d-ancestor-tenants` after regenerating
  `iam/account`; the column is `uuid[] NOT NULL DEFAULT '{}'`, so existing rows stay valid and fill
  at their next token issuance.

### D4. `dAncestorTenants` is visibility data, not an authorization boundary

Nothing outside `tools/table-view` reads it. `@TenantConstraint`/`@TenantPolicy`, the report tenant
scoper and every `hasTenant` module keep reading `dTenants`. A spec scenario pins it
(`iam-account-tenant-denormalization`, "Ancestors do not widen tenant-scoped data access").

### D5. The principal carries `dAncestorTenants` on every path

`AuthenticatedAccount` gains `dAncestorTenants: string[]` (required, so the type checker flags any
principal builder that forgets it). `mapToAuthenticatedAccount` maps it
(`iam-account-loader.adapter.ts:~296`), the anonymous principal and the scaffold's framework-default
loader carry `[]`, and the Aurora Hub consumer adds it to its `iamMeAccount` selection. The hub's
`iamMeAccount` returns the field because it resolves from the same principal (`iam-me-account`
spec), and the generated `IamAccount` GraphQL type gains it from the YAML.

No version-ordering concern: no hub is deployed today, so no satellite can query a hub that lacks
the field. This closes the hub-mode gap the dropped port had (a satellite has no tenant rows).

### D6. Dropped: the tenant-hierarchy reader port in `@bridges/iam/tenant/`

The task's allowed artifacts included a reader port (consumer `tools`, adapter in
`@bridges/iam/tenant/`). It is dropped:

- In hub mode the satellite has no tenant rows, so the port would answer nothing there.
- It would read the whole tenant table on every `get-visible` call; `dAncestorTenants` costs one
  read per token issuance, already paid for `dTenants`.
- The principal already carries the direct tenants; carrying their ancestors beside them keeps
  `tools` free of any IAM port.

### D7. Visibility query

`get-visible(tableId)`: validate the `tableId` (D9), check the derived permission (D8), then one
repository read:

```
where: { and: [
  { tableId: { eq: tableId } },
  { or: [
    { and: [ { isShared: { eq: false } }, { ownerAccountId: { eq: account.id } } ] },
    { and: [ { isShared: { eq: true } }, { tenantId: { in: [...directTenantIds, ...account.dAncestorTenants] } } ] },
  ] },
] }
order: [isDefault desc, name asc]
```

`directTenantIds` is `account.tenants.map(t => t.id)`, never `dTenants`. An empty tenant list
yields an `in: []` branch that matches nothing (fail-closed, never "all"). Returned rows are the
generated output type; nothing else filters them afterwards.

### D8. Read permission derived from the `tableId`

A pure function `toolsTableViewReadPermission(tableId)` returns `` `${seg0}.${seg1}.get` ``. A
shared assertion `toolsAssertTableViewReadPermission(account, tableId)` throws `ForbiddenException`
(403) when `account.dPermissions.all` lacks it. Every owner handler calls it first, including
`update-own` and `delete-own` (with the stored row's `tableId`) and `save-default-columns`. `iam.sudo`
does not bypass it, consistent with the `@Auth` guard.

### D9. `tableId` and `state` validation

- `tableId`: `^[a-z][A-Za-z0-9]*\.[a-z][A-Za-z0-9]*\.[a-z][A-Za-z0-9]*(\.[A-Za-z0-9_-]+)?$`,
  ≤ 255 characters; otherwise 400 `tools.error.tableViewInvalidTableId`.
- `state` is the URL form T-461 already stores in its working-state copy (archived design D7), so a
  saved view goes through the very same parser as the URL with no adapter:

```
{
  filter?: string,   // base64url filter tree, exactly the `filter` URL param, ≤ 2000 chars
  sort?: string,     // `col` or `-col`, exactly the `sort` URL param, ≤ 255 chars
  columns?: { columnPinning, columnVisibility, columnOrder }   // the column-toggle layout shape
}
```

  The server checks the exact key set (any other key, `search`, `page`, `size` included, is a 400
  `tools.error.tableViewInvalidState`), the types and lengths above, and a 16 KB cap on the
  serialized state. It does NOT check column names: the backend does not know a list's columns, and
  an unknown column in a `where` is a 500 (Context). The frontend MUST pass a saved view's `filter`
  and `sort` through `parseWorkingState` before using them (T-463, AC #8 of that task); this design
  only guarantees the stored form is the one the parser takes.
- One pure validator `toolsAssertTableViewState(state)` in `@app/tools/table-view/domain/`, used by
  create, update and save-default.

### D10. Sharing, edit and delete rules

- Share permission: `tools.tableView.share`, added to `tools.seed.ts` under
  `#region tools.tableView` with a fixed id and `roleIds: []` (assigned by hand, as every seeded
  permission).
- Create/update with `isShared: true`: 403 without `tools.tableView.share`; 400 when `tenantId` is
  missing or not in `account.tenants` ids (direct tenants only). With several direct tenants the
  client sends the one the owner chose; the server never picks.
- `isShared: false` forces `tenantId: null`. A default view is always personal.
- Update and delete load the row with a repository constraint built from the caller:
  owner → `ownerAccountId = account.id`; sudo → `or(ownerAccountId = account.id, isShared = true)`.
  A row outside that constraint is a 404 (same as `ToolsUpdateOwnAssistantConversationService`), so
  a foreign personal view never leaks.
- Sudo acting on a view it does not own may change `name` and `state` only; a payload that changes
  `isShared` or `tenantId` there is a 400 (a sudo cannot pick a tenant for someone else's view, and
  an ownerless view has nobody to unshare it to).
- `isDefault` is never writable through create or update.
- The sudo permission name: `tools` cannot import `IamPermissions` from `@app/iam` (HR-BRIDGES-004),
  so `@app/tools/table-view/domain/` declares `TOOLS_TABLE_VIEW_SUDO_PERMISSION = 'iam.sudo'` with a
  comment naming its owner. It is a permission string, like the literals in `@Auth(...)`, not a code
  dependency. Check: `(account.dPermissions as { all?: string[] })?.all?.includes(...)`.
- Update delta with `Obj.diffAtomic` (HR-PERSISTENCE-001); `state` is replaced whole, never merged.

### D11. Account deletion: an event listener in `tools`

`ToolsTableViewAccountDeletedListener` (`@app/tools/table-view/application/` or `shared/services/`,
registered with the module's services) handles `@OnEvent('iam.account.deleted')`:

1. delete every row with `ownerAccountId = id AND isShared = false` (personal and default views);
2. update every row with `ownerAccountId = id AND isShared = true` to `ownerAccountId = null`.

- The payload is typed locally (`{ payload: { id: string } }`), precedent
  `business-partner-portal-partner-contact-account-updated.listener.ts:44`: no IAM import.
- Why not a FK `onDelete`: one action per FK cannot cascade personal rows and null shared ones.
- Accepted: the event is fire-and-forget and not transactional. If the listener fails after the
  account is gone, the personal rows stay orphaned and invisible (their owner can no longer sign
  in); the failure is logged by the event loader. No compensating job without an incident.
- Hub mode: a satellite never receives `iam.account.deleted` from the hub, so its views of a
  deleted hub account are not cleaned. No hub is deployed; recorded under Risks.

### D12. Default view: deterministic id and an upsert

`save-default-columns({ tableId, columns })` computes `id = uuid(\`tools.tableView.default:${account.id}:${tableId}\`)`
(UUID v5 via `@aurorajs.dev/core-back`) and upserts on `id`, writing `isDefault: true`,
`isShared: false`, `tenantId: null`, `ownerAccountId: account.id`, `name: 'default'` and
`state.columns`, keeping `state.filter` and `state.sort` of an existing row. One statement, so two
concurrent saves converge on one row (spec "Concurrent saves keep a single default view").

Alternatives rejected: a partial unique index `(ownerAccountId, tableId) WHERE isDefault` cannot be
declared in YAML and would be a hand edit of a generated schema; a find-then-insert races.

### D13. Frontend: layout-store port, scaffold adapter, `tools` adapter

**Consented by the owner on 2026-12-01 (Architectural Artifact Gate).** Design:

- Port `DataTableLayoutStore` (abstract class) in `frontend/src/@aurora/components/data-table/`:
  `load(tableId): Observable<ColumnLayout | null>`, `save(tableId, layout): void`,
  `clear(tableId): void`. HR-PORTS-001 COMPLY: `@aurora` owns the contract only.
- Scaffold adapter `LocalStorageDataTableLayoutStore` in the same folder: today's key
  `au-data-table-state:<tableId>` and today's `try/catch` behavior, moved out of the column toggle.
  Bound by the scaffold, so every list keeps working without `tools`.
- `tools` adapter `TableViewLayoutToolsStore` in
  `frontend/src/app/domains/admin/apps/tools/table-view/data-access/`, bound through
  `blueprint/packages/tools.yaml` `frontend.bindings` (the last binding wins, as with the other
  `tools` ports). `load` calls `get-visible` and takes the row with `isDefault`; `save` debounces per
  `tableId` (500 ms) and calls `save-default-columns` with the last layout; `clear` deletes the
  default view by id. A failed save shows no blocking UI and logs; the next change retries.
- `au-column-toggle` injects the port; it applies the declared defaults, then the loaded layout when
  it arrives, and persists through the port on every change. `reset()` calls `clear`.
- No migration of `localStorage` layouts (spec scenario). No change to the list templates or to
  `packages/cli/src/templates/codegen/` — that is T-463's surface.

### D14. Scope boundary with T-463 (assumption)

Reading T-463 (`Allowed new artifacts: componente gestor de vistas en @aurora/components/data-table/`,
files under the list templates and `@aurora/composables/`): T-462 ships the backend, the IAM
changes, the generated admin screen, the `tools` GraphQL documents for the owner operations and the
layout store that AC #8 needs. T-463 ships the view selector, the save dialog (with the tenant
picker and the share switch), applying a view to the URL through the parser, and the skill
documentation of the manager. Assumption recorded: the GraphQL documents of the five owner
operations live in T-462's `tools/table-view/data-access/` so T-463 consumes them.

### D15. Framework packages untouched

Nothing here changes `packages/core-back` or `packages/core-front`; `uuid` is consumed through the
package's public API. The `@aurora` files touched (`backend/src/@aurora/modules/authentication/`,
`frontend/src/@aurora/components/data-table/`) are application code mirrored by the packager, which
is rerun (`node scripts/packager/publish.mjs`) so `cli-template-drift-check` stays green.

### D16. Test strategy (test-first)

Runner: `pnpm --filter aurora-back test src/@app/tools/table-view/ src/@app/iam/` for unit specs,
plus `src/@bridges/iam/account/` and `src/@aurora/modules/authentication/` for the loader and the
principal; e2e `pnpm --filter aurora-back test:e2e test/acceptance/tools/table-view.e2e-spec.ts`;
frontend `pnpm --filter aurora-front test --include=<spec> --watch=false`.

- Pure, table-driven: `iamResolveAccountAncestorTenants` (chain, shared ancestor, direct excluded,
  flag-independent, empty, self-parent, two-cycle, dangling parent); `toolsTableViewReadPermission`;
  `toolsAssertTableViewState` (every rejected key, lengths, cap).
- Handlers with mocked services: each owner handler asserts the derived-permission 403, the owner
  from the token, the share rules, the sudo constraint and the 404 for foreign rows; the default
  handler asserts the deterministic id and `upsert`.
- Loader: extend `iam-account-loader.adapter.spec.ts` (ancestors refreshed with the flag false;
  unchanged → no write; only-ancestors changed → one write; fail-soft and strict).
- Account create/update handler specs: ancestors persisted / recomputed / untouched.
- Hub consumer spec: the query selects `dAncestorTenants` and the principal carries it.
- E2E (`backend/test/acceptance/tools/table-view.e2e-spec.ts`): raw-SQL tenants P ← C and siblings
  S1, S2; accounts seeded with `d_permissions` and `d_ancestor_tenants`; a sibling does not see a
  sibling's shared view; a child sees its parent's; plus the 403 without the derived permission and
  the account-deletion cleanup.
- Each test must fail if the logic it covers is broken (no assertion on a mock's echo).
- Generated files (`@aurora-catalyst-generated`) are not TDD'd.

## Risks / Trade-offs

- [Every token issuance of an account with direct tenants now reads the tenant table] → Today it is
  read only with `hasAddChildTenants`. The table is small (tens to hundreds of rows) and one read
  serves both derivations; measure only if login latency is reported.
- [Re-parenting a tenant leaves `dAncestorTenants` stale until the next token issuance] → Same
  lifecycle as `dTenants`; the effect is only which shared views are listed, never data access.
- [Listener failure leaves orphan personal views] → Invisible to everyone (owner gone); logged.
- [Hub mode never cleans views of a deleted hub account] → No hub deployed; revisit with the first
  satellite that installs `tools`.
- [A saved filter names a column that no longer exists] → The frontend parser discards it (T-463);
  the backend never compiles a saved filter itself.
- [A list whose read permission is not `<bc>.<module>.get` cannot save views] → That is the naming
  rule T-461 fixed for `tableId`; a table that breaks it surfaces as a visible 403, fixed at its id.
- [Users lose their `localStorage` column layouts when `tools` is installed] → Accepted (proposal,
  BREAKING user data).
- [Initial layout flash: the server layout arrives after the first render] → The toggle applies it
  on arrival; preloading in the resolver would touch the list templates (T-463 surface).

## Migration Plan

1. IAM: YAML, regenerate `iam/account`, Drizzle migration `add-iam-account-d-ancestor-tenants`,
   derivation and call sites, principal and hub query.
2. `tools/table-view`: YAML, regenerate back and front, Drizzle migration
   `add-tools-table-view`, owner handlers, listener, seed permission, package manifest.
3. Frontend layout store.
4. Packager publish.

Deploy order: one release; migrations run at boot. Rollback: revert the release; the two migrations
only add a column and a table, and the old code ignores both. `dAncestorTenants` of existing accounts
fills at their next login; until then they see only shared views of their direct tenants.

## Open Questions

None. The `DataTableLayoutStore` port (D13) was consented by the owner on 2026-12-01; it replaces
the dropped tenant reader port in T-462's allowed artifacts.
