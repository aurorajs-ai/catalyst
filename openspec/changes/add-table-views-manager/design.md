# Design

## Context

See proposal.md for the motivation. The pieces this change builds on, as they are today:

- **Backend** `tools/table-view` (T-462): five owner operations over `ToolsTableView`
  (`backend/src/@api/tools/table-view/graphql/tools-table-view.graphql:79-152`). The account's
  default row (`isDefault`, deterministic id `uuid('tools.tableView.default:<account>:<tableId>')`)
  is written by `save-default-columns` through `repository.upsert`
  (`INSERT … ON CONFLICT (id) DO UPDATE`). `executeUpsert` updates only the keys present in the
  payload, or the `conflictUpdateFields` allowlist when given
  (`packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.ts:748-880`).
- **Working state** (T-461): the resolver parses the entry once (`resolveListWorkingState`: URL
  params, else the stored copy), the list creates its atoms hydrated, and `useUrlWorkingState`
  keeps URL and copy in sync and follows external query changes. `view` is reserved and inert
  (`OWNED_PARAM_KEYS` at `use-url-working-state.ts:31`, `STORED_PARAM_KEYS` in
  `working-state-storage.ts`). The copy lives in `localStorage`.
- **Column layout**: `au-column-toggle` owns the TanStack column state and persists every change
  through the `DataTableLayoutStore` port (effect at `column-toggle.component.ts:311-329`,
  `persist()` at `:467-480`). Before decision D-H (below) the `tools` adapter read the default
  row from `get-visible` and debounced `save-default-columns`; that adapter and that operation
  are removed.
- **Session**: `CurrentAccountService` exposes `accountId` and `hasPermission`, not tenants.
  `IamAccount.tenants: [IamTenant]` exists in the GraphQL schema
  (`iam-account.graphql:81`) and the principal returned by `iamMeAccount` already carries
  `tenants { id name }` (`iam-account-loader.adapter.ts:323`, `aurora-hub-consumer.adapter.ts:90`),
  so no backend change is needed for the tenants.
- **Generator**: the list template (`__module_name__-list.component.ts.eta`) emits the toolbar
  (`:487-545`), the binding (`:936-963`) and gates embed with `mode() === 'standalone'`. Three
  route lists are hand-written: `tools/procedure` and `tools/migration` (components) and
  `iam/account` (resolver).

## Goals / Non-Goals

**Goals:**

- The manager of the acceptance criteria, with every behavior of `data-table-views-manager`.
- Column changes as session state (decision D-H, owner 2026-12-01): visibility, order and pinning
  last for the browser tab session, like the manual filter, sort, search and page; only the active
  view crosses sessions and devices.
- The active view as part of the table state: URL and session copy in-session, the default row
  across sessions and devices.
- A session-scoped working-state copy.

**Non-Goals:**

- Views on embedded lists, m2m managers, dialogs or the report viewer.
- Validating a saved filter on the server (`catalyst-tools`, "What does NOT belong").
- Migrating `localStorage` copies to `sessionStorage`: they are abandoned, never read again.
- Sharing one `get-visible` request between the layout store and the views store (see Risks).
- A view that carries search, page or page size.

## Decisions

### D1. `DataTableViewsStore` port with a scaffold default and a `tools` adapter (Architectural Artifact, consented)

Consented by the owner as an Architectural Artifact on 2026-12-01 (decision D-A). Allowed new
artifacts: this port with its two adapters, and the views-manager component (D7). Nothing else
new: no new shared helper category, no new skill.

`frontend/src/@aurora/components/data-table/services/data-table-views-store.ts`, abstract class,
exported through the data-table barrel:

```ts
export interface TableViewState { filter?: string; sort?: string; columns?: ColumnLayout }
export interface SavedTableView {
  id: string; name: string; isShared: boolean; tenantId: string | null;
  ownerAccountId: string | null; state: TableViewState;
}
export interface TableViewsSnapshot { views: SavedTableView[]; activeViewId: string | null }

export abstract class DataTableViewsStore {
  /** False: the application has no views; the manager is not rendered and `view` stays inert. */
  abstract readonly available: boolean;
  abstract list(tableId: TableId): Observable<TableViewsSnapshot>;
  abstract create(tableId: TableId, input: { name: string; isShared: boolean; tenantId: string | null; state: TableViewState }): Observable<SavedTableView>;
  abstract update(input: { id: string; name: string; isShared?: boolean; tenantId?: string | null; state: TableViewState }): Observable<SavedTableView>;
  abstract delete(id: string): Observable<void>;
  /** Fire-and-forget like `DataTableLayoutStore.save`: a failure is logged, never thrown. */
  abstract setActive(tableId: TableId, viewId: string | null): void;
}
```

- The snapshot never contains the default row: the adapter turns it into `activeViewId`
  (decision D-B: the stored default row is not «Vista predeterminada»).
- **Scaffold default** `NoDataTableViewsStore` (same folder): `available = false`, `list` emits
  `{ views: [], activeViewId: null }`, `setActive` does nothing; `create`/`update`/`delete` return
  an error observable naming the missing `tools` binding. They are unreachable through the UI
  (the manager does not render), so reaching them is a wiring bug that must be visible, not
  absorbed. Bound in the scaffold defaults of `packages/cli/src/generator/domain/frontend-composition.ts`
  next to `SessionStorageDataTableLayoutStore`.
- **`tools` adapter** `TableViewToolsStore` in
  `frontend/src/app/domains/admin/apps/tools/table-view/data-access/table-view-tools-store.ts`,
  over the documents of `table-view.graphql.ts` plus the new `setActiveTableViewMutation`
  (`network-only` reads, as the layout adapter). Bound through `blueprint/packages/tools.yaml`
  `frontend.bindings` (token `DataTableViewsStore`), which re-renders `aurora-port.providers.ts`.
- `available` is a declared property of the binding, not a probe: absence of `tools` is a valid
  configuration (golden rule 1), and the scaffold says so explicitly.

HR-PORTS-001 COMPLY: `@aurora` holds the abstraction and the framework default; the
`tools`-coupled code lives in the app and is reached only through the binding.

*Alternatives rejected:* extending `DataTableLayoutStore` with view operations (mixes two
responsibilities and breaks every existing adapter); injecting the `tools` GraphQL documents into
`@aurora` (violates HR-PORTS-001).

### D2. The active view lives in a new `activeViewId` property of the default row, written by a new `set-active` operation

Decision D-C mandates persisting the active view in the account's `isDefault` row and asks to
decide how. YAML-first: the pointer is a column, so it is declared in
`blueprint/tools/table-view.module.yaml`:

```yaml
- name: activeViewId
  type: id
  nullable: true
  description: |
    Only meaningful on the default view: the id of the view the account last chose for this
    tableId, so a new session starts from it. A plain id with no relationship on purpose: a view
    can stop being visible without being deleted (unshared, moved), so the client resolves the
    pointer against the visible views and falls back to the default view; a foreign key would
    cover only one of those cases. Null means «Vista predeterminada».
```

and a sixth `additionalApis` entry `tools/table-view/set-active` (mutation, `put`), generated
with the CLI, then refined by hand like its siblings: GraphQL
`toolsSetActiveTableView(payload: ToolsSetActiveTableViewInput!): ToolsTableView!` with
`input ToolsSetActiveTableViewInput { tableId: GraphQLString!, viewId: ID }` (inside the
`# AI customization` block of the `.graphql`), REST `PUT tools/table-view/set-active`, `@Auth()`
and `@CurrentAccount()`. The handler:

1. `toolsAssertTableViewTableId(tableId)` and `toolsAssertTableViewReadPermission(account, tableId)`
   (BR-TOOLS-TABLE-VIEW-001).
2. Upserts the default row (deterministic id `uuid('tools.tableView.default:<account>:<tableId>')`) with
   `{ id, tableId, name: 'default', ownerAccountId: account.id, isShared: false, tenantId: null,
   isDefault: true, state: {}, activeViewId: viewId ?? null }` and
   `conflictUpdateFields: ['activeViewId', 'updatedAt']`. The row holds ONLY the pointer (decision
   D-H): `set-active` creates it, `state` stays `{}`, and an old row that still carries an unused
   `state.columns` keeps it untouched (no migration; nothing reads it).
3. Reads the row back and returns it.

There is a single writer of the default row, so there is no concurrent-writer race and nothing
that could clear the pointer by accident.

No visibility check on `viewId`: the pointer lives only in the caller's own row, it never grants
reading another view (`get-visible` keeps deciding that), and the client must handle a pointer
that went stale anyway (decision D-C). A server check would be a second, partial copy of the
visibility rule with no incident behind it (golden rule 3). `viewId` is a UUID by its GraphQL/DTO
type.

The default row is still never listed as a view (D1) and still never shared
(BR-TOOLS-TABLE-VIEW-002); `get-visible` and its order are unchanged.

*Alternatives rejected:*

- **A `view` key inside the default row's `state`.** It contradicts the state contract ("only
  filter, sort and columns", `toolsAssertTableViewState` exact keys) with a key valid on one kind
  of row only.
- **A self-referencing relationship (FK with `ON DELETE SET NULL`).** Covers deletion only, not a
  view that stops being visible, and adds a self-relation to the generator for no gain.

Business rules: BR-TOOLS-TABLE-VIEW-004 says the default view "solo guarda columnas" and
describes the operation that saves them; D-C and D-H make the row hold only the pointer, so the
proposal derogates it and declares a replacement (crystallized by `/business-rules:promote` after
archive). The new handler cites the rules it implements with `@rule` in the same task.

### D3. REMOVED (decision D-H): no server column path, no `tools` layout adapter

D3 used to keep the default row alive when the column toggle reset. With D-H the `tools` package
binds nothing to `DataTableLayoutStore`: `TableViewLayoutToolsStore`, the
`toolsSaveDefaultColumnsTableView` mutation, the `tools/table-view/save-default-columns`
additional API and its handler, service, DTO, controller, resolver, specs and e2e cases are
deleted, and the frontend document with them. The `data-table-user-pinning` requirement becomes
session-scoped (delta spec).

### D4. `useUrlWorkingState` owns the active view, the views snapshot and how a view is applied

Decision D-C makes the active view part of the table state, and that binding already owns the
table state's URL, copy, parsing and notices. It grows, in the same file:

- `view` joins the owned params (URL and copy) when `viewsStore.available`; otherwise it stays
  out of both, inert as before.
- `activeViewId: Signal<string | null>` — from the entry's `view` param, then from choices.
- `views: Signal<TableViewsSnapshot | undefined>` — loaded once when the binding is enabled and
  the store is available; `reloadViews()` re-reads it after a create, update or delete.
- `params: Signal<WorkingStateParams>` — the current serialized state (no `view`), the single
  source the manager uses for the modified mark and for saving.
- `applyView(view: SavedTableView | null)` — builds
  `{ search, page, size } (current) + { filter: view.state.filter, sort: view.state.sort }`
  (`null`: no filter, no sort) and runs the SAME path `followQuery` runs today, extracted into one
  internal `applyParams(params, origin)`: parse → notify → set the deferred state → hydrate →
  refetch unless deferred. Then it sets `activeViewId`, calls `store.setActive` and lets the
  write effect put `view`, `filter` and `sort` in the URL and the copy. Search, page and size are
  never touched (`hydrate` does not reset the page, unlike `setFilters`/`setSort` at
  `use-paginated-data-table.ts:91-102`).
- `markActive(viewId | null)` — after saving a new view (it becomes active, its state is already
  the list's) or deleting the active one (`null`, list state unchanged): sets the id, the URL and
  calls `store.setActive`, with no parse and no fetch.
- **Notice origin.** `applyParams` receives `'link' | 'view'`; for `'view'` a discarded filter
  shows `TableViews.InvalidFilterDiscarded` instead of `InvalidFilterDiscarded` ("the link
  filter"). The origin is kept with the deferred state, so a relation id found missing later in
  the lookup (`finish`) shows the right notice. The relation path is the existing one
  (`pendingRelationIds` → `findByIds`), unchanged.
- **Fallback.** When `views()` arrives (or is reloaded) and `activeViewId()` is set but not in
  `views().views`, the binding applies `applyView(null)` without the column part, shows
  `TableViews.ActiveViewUnavailable` and calls `setActive(null)`. Columns are not touched: the
  column state is the account's own and prevails over views until the USER picks one (decision
  D-D); «Vista predeterminada» resets columns only when chosen (D7).

*Alternative rejected — apply a view by navigating with merged `filter`/`sort`/`view` params*
(the recommended path of D-G). It works only because `writeUrl` keeps `search` and `page` in the
URL (`followQuery` hydrates `''`/`0` when they are absent, `:150-173`), and `followQuery` cannot
tell a chosen view from a pasted link, so the notice would say "the link filter". Calling the
same internal path directly removes both problems and keeps one parse-notify-hydrate path. The
navigation that follows the write is recognized as an echo by `knownParams`, as today. A test pins
"search and page survive a view choice".

*Alternative rejected — the manager component owns the views and the bootstrap.* A route list
whose template lacks the manager (a hand-written one) would wait forever for an active view that
nobody loads; the binding exists on every route list.

### D5. The working-state copy moves to `sessionStorage` (revises T-461 D7)

Decision D-E. `working-state-storage.ts` swaps `localStorage` for `sessionStorage`; the key
(`au-data-table-working-state:<tableId>`), the URL form and the "every access degrades to no
copy" rule stay; `view` joins the stored keys (D4). A copy is per browser tab session: a new tab
or a new browser session starts from the active view, which is the intended behavior. Existing
`localStorage` copies are abandoned, never read and not migrated (same treatment T-461 gave the
old router-URL keys). The column layout key of the scaffold store (`au-data-table-state:<tableId>`)
moves to `sessionStorage` too: `SessionStorageDataTableLayoutStore` (renamed from
`LocalStorageDataTableLayoutStore`) is the only adapter, in every application (decision D-H).
Layouts left in `localStorage` are abandoned and not migrated.

### D6. A new session waits for the active view before the first fetch

`resolveListWorkingState` keeps its synchronous signature (no resolver template or hand-written
resolver changes). It injects `DataTableViewsStore` (it already runs inside a `ResolveFn`
injection context) and, when there are no owned URL params, no session copy and
`store.available`, returns the defaults with `awaitsActiveView: true` and `skipFetch: true`.

`useUrlWorkingState` treats `awaitsActiveView` as pending (the existing `pending` signal, which
the template now binds to the loading state for every list, D9). When `views()` arrives:
`activeViewId` from the snapshot; found → `applyParams` with its filter and sort (origin
`'view'`, no `setActive` call: the server already holds it) and `entryView` is set to that view so
the manager applies its columns (D7); missing → fallback (D4); null → just
`refetch()`. Exactly one fetch runs, as with a deferred filter today. The URL wins: any owned
param, or a session copy, skips this path entirely (`data-table-working-state`, "A shared link
wins over the active view").

### D7. The views manager component `au-data-table-views`

`frontend/src/@aurora/components/data-table/components/data-table-views.component.ts`, exported
through the barrel (consented artifact, D1). One component; its save dialog and its delete
confirmation are inline Spartan templates inside it (`hlm-dialog`, `hlm-alert-dialog`, the
delete pattern of `iam/tag/features/tag-list.component.ts:186-219`), not separate components.

Inputs: `tableId`, `workingState` (the `UrlWorkingStateBinding`), `columnToggle` (the
`ColumnToggle` instance, passed by template reference), `columns` (the `FilterableColumn[]` the
filter control already receives) and optional `relationSources`. It renders nothing when
`DataTableViewsStore.available` is false. It injects `CurrentAccountService` and
`DataTableViewsStore`.

- **Groups.** «Mis vistas»: «Vista predeterminada» then `!isShared` views; «Del equipo»:
  `isShared` views (own ones included). Order as the server returns them (name).
- **Choosing.** A stored view: `workingState.applyView(view)` and, when the view has `columns`,
  `columnToggle.applyLayout(view.state.columns)`; dropped ids → `TableViews.UnknownColumnsDropped`.
  «Vista predeterminada»: `workingState.applyView(null)` and `columnToggle.reset()`. The column
  toggle's own effect then keeps the applied layout for the session through
  `DataTableLayoutStore`, with no extra code.
- **New-session entry.** The binding exposes `entryView`, the stored view it applied when the
  list started from the server's active view (D6). The manager reacts to it with the same
  `applyLayout` path as a choice (dropped ids included), so the entry applies filter, sort AND
  columns. With «Vista predeterminada» or no active view nothing is applied: the toggle starts
  from the declared columns, because a new session has no kept layout.
- **Who may edit.** `view.ownerAccountId === account.accountId()` OR
  (`account.hasPermission('iam.sudo')` AND `view.isShared`) — BR-TOOLS-TABLE-VIEW-003. Owner-only
  fields (share switch, tenant) for the owner only.
- **Who may share.** `hasPermission('tools.tableView.share')` AND `account.tenants().length > 0`;
  the tenant selector only when `tenants().length > 1`, else the single tenant is sent
  (BR-TOOLS-TABLE-VIEW-002).
- **Summary.** Filter through `describeFilterNode` with the same columns and relation sources the
  filter control uses; sort by column label and direction; the number of visible columns from the
  toggle's current layout.
- **Save.** «Guardar vista actual…»: `store.create(tableId, { name, isShared, tenantId,
  state: buildViewState(params, layout) })` → `reloadViews()` → `markActive(created.id)`.
  «Guardar cambios en la vista»: `store.update({ id, name, [isShared, tenantId]: owner only,
  state })` → `reloadViews()`. Server errors surface through the app's GraphQL error handling;
  the dialog stays open.
- **Delete.** Confirmation (`TableViews.DeleteConfirm`, plus `TableViews.DeleteSharedWarning` for
  a shared view) → `store.delete` → `reloadViews()`; when it was the active view,
  `markActive(null)` (state unchanged).

### D8. The modified mark and the saved state come from one pure module

`frontend/src/@aurora/components/data-table/lib/table-view-state.ts` (the existing `lib/`
category):

- `buildViewState(params, layout): TableViewState` — `filter` and `sort` from the serialized
  params (never search, page, size), `columns` from the toggle's current layout.
- `isViewModified(params, layout, reference): boolean` — the reference is the active view's
  state, or for «Vista predeterminada» `{ columns: toggle.declaredLayout() }`. Filters compare as
  `encodeFilterTree(decode(view.filter))` vs the current param (so a non-canonical stored string
  does not read as modified; an undecodable one reads as modified); sorts as strings; columns as
  the toggle's serialized form `[pinning, visibility, order]`, only when the reference has
  `columns` (decision D-F).

`ColumnToggle` gains a public surface, and nothing else changes in it:
`declaredLayout(): ColumnLayout` (the snapshot it already takes for `reset`), `reset()` (made
public), `applyLayout(layout): readonly string[]` — filters every id against
`table.getAllColumns()`, merges visibility over the declared visibility (declared columns missing
from the view keep their declared state), keeps declared sticky columns pinned (hard locks,
`data-table-user-pinning`), applies pinning, visibility and order, and returns the dropped ids.

### D9. Generator and the lists

List template (`__module_name__-list.component.ts.eta`):

- `<au-column-toggle #columnToggle …>` and, wrapped with `<au-table-search>` in one flex group,
  `<au-data-table-views [tableId]="…" [workingState]="urlState" [columnToggle]="columnToggle"
  [columns]="filterableColumns()" [relationSources]="relationFilterSources" />` — the last input
  only when `hasFilterSources`. Embed-capable modules wrap it in `@if (mode() === 'standalone')`.
- `[loading]="paginated.loading() || urlState.pending()"` for every module (today only with custom
  fields), because a new session now waits for the active view.
- The resolver template does not change (D6).

Template test: extend `packages/cli/test/codegen/frontend/list-table-id-and-url-state.test.ts`
(standalone module emits the manager bound to its `tableId`; embed-capable module gates it;
loading binds `urlState.pending()` without custom fields); update the golden fixtures; the
rendered-frontend typecheck helper keeps compiling.

Then regenerate the frontend modules of every bounded context with `--force`, reconcile each
`.origin` per `catalyst-cli` (relevance first: adopt only the toolbar, the loading binding and
their imports; reject drift), revert the BC-scope files the regen rewrites with no `.origin`
(navigation, icons). Hand-written lists `tools/procedure` and `tools/migration` get the same
toolbar edit by hand. Then `node scripts/packager/publish.mjs` mirrors `@aurora` and the package
templates. `tools/table-view` itself is regenerated from its YAML for `activeViewId` (backend and
frontend, plus the new additional API).

### D10. Direct tenants on `CurrentAccountService`

`tenants: Signal<readonly { id: string; name: string }[]>` on the port; the IAM adapter maps it
from `meAccountQuery`, which adds `tenants { id name }` (direct assignments, never `dTenants`);
the anonymous adapter returns `[]`. The dashboard specs that stub the port get the member. No
backend change (verified in Context). HR-PORTS-001 COMPLY.

### D11. i18n

Global keys in `frontend/public/i18n/{en,es}.json` under a `TableViews` group: `MyViews` («Mis
vistas»), `TeamViews` («Del equipo»), `DefaultView` («Vista predeterminada»), `SaveCurrent`
(«Guardar vista actual…»), `SaveChanges` («Guardar cambios en la vista»), `ShareWithTeam`
(«Compartir con el equipo»), `Name`, `Tenant`, `Content`, `Modified`, `Edit`, `Delete`,
`DeleteConfirm`, `DeleteSharedWarning`, `InvalidFilterDiscarded` (the view's filter, not the
link's), `UnknownColumnsDropped`, `ActiveViewUnavailable`, `Saved`. The packager mirrors them.
Backend: the `set-active` operation reuses the existing `tools.error.tableView*` keys.

### D12. Test strategy and runners

TDD is active; every hand-written logic file gets its failing spec first.

| Area | Specs | Runner |
| --- | --- | --- |
| Backend `set-active`, `save-default-columns` | handler specs beside the handlers | `pnpm --filter aurora-back test src/@app/tools/table-view/` |
| Backend end to end | `backend/test/acceptance/tools/table-view.e2e-spec.ts` (pointer survives a column save and vice versa; 403; one row) | `pnpm --filter aurora-back test:e2e test/acceptance/tools/table-view.e2e-spec.ts` |
| `@aurora` lib, storage, resolver, binding, toggle, component | `*.spec.ts` beside each file | `pnpm --filter aurora-front test --include=src/@aurora/**/*.spec.ts --watch=false` (scope `--include` to the file under work) |
| `tools` and IAM adapters | `table-view-tools-store.spec.ts`, `table-view-layout-tools-store.spec.ts`, `current-account.adapter` spec | `pnpm --filter aurora-front test --include=src/app/domains/admin/apps/{tools/table-view,iam/account}/**/*.spec.ts --watch=false` |
| Generator | `.eta` template test, golden fixtures, scaffold binding test | `pnpm cli:test` (after `pnpm --dir packages/cli install`) |

CLI-generated files are not TDD'd: the template carries the test. Each new test must fail when
the logic it covers is broken (no assertion on a mock's own return).

## Risks / Trade-offs

- [Existing default rows keep an unused `state.columns`] → Harmless; nothing reads it and the
  row is deleted with its account (BR-TOOLS-TABLE-VIEW-005). No cleanup code (golden rule 3).
- [A colleague's deletion clears the user's filter and sort on the next entry] → It is the
  owner's rule (D-C) and it comes with a notice; the session's columns are kept.
- [`sessionStorage` is per tab: opening a list in a new tab starts from the active view, not from
  the other tab's search] → Intended by D-E; a shared link with params still wins.
- [A `view` param pointing to a view the account cannot see] → Same fallback as a deleted view;
  nothing about that view is revealed (the server never returns it).
- [The regeneration of every bounded context drags template drift] → Reconcile `.origin` hunk by
  hunk with relevance first (`catalyst-cli`); never accept a directory.
- [Stale `localStorage` copies stay in users' browsers] → Never read; a few hundred bytes per
  table; no cleanup code (golden rule 3).

## Migration Plan

1. Deploy the backend: the Drizzle migration (`pnpm db:generate --name
   add-tools-table-view-active-view`) adds the nullable `active_view_id` column to
   `tools_table_view`; existing rows read as «Vista predeterminada». An installed application
   receives the column with its next `catalyst upgrade` of the `tools` package and runs the
   `pnpm db:generate` the upgrade banner names.
2. Deploy the frontend. Users lose their `localStorage` working-state copy once (D5).
3. Rollback: the frontend can roll back alone (the column is ignored by the previous code); a
   backend rollback leaves the nullable column in place, unused.
