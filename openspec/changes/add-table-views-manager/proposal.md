# Proposal

## Why

T-462 delivered server-side saved views (`tools/table-view`), but no screen uses them: a user cannot
save a filter, a sort and a column layout under a name, share it with the team, or come back to it.
At the same time the working state copy kept in `localStorage` brings back a forgotten search days
later, and users read the resulting empty list as missing data (owner's incident). This change
gives every generated list a views manager and makes the transient working state session-scoped,
so a new session starts from the user's active view instead of from a stale search.

## What Changes

- A views manager next to the search box of every route-owning list: a selector with the groups
  «Mis vistas» and «Del equipo», the active view marked, a virtual and immutable «Vista
  predeterminada», a modified mark, and the actions «Guardar vista actual…», «Guardar cambios en la
  vista» and delete. Embedded lists do not get it.
- A save dialog that asks the name, shows a summary of the content (filter, sort, visible columns),
  offers «Compartir con el equipo» only with `tools.tableView.share`, and shows a tenant selector
  only when the owner has more than one direct tenant.
- Edit and delete shown only to the owner, or to `iam.sudo` on another account's shared view;
  deleting a shared view warns that other users will stop seeing it.
- Choosing a view applies its filter and sort to the URL working state through the strict parser
  (search, page and size untouched) and its columns to the column state; invalid parts are dropped
  with a view-specific notice.
- The `view` URL param stops being inert: it names the active view and is kept in the URL and in
  the session copy. The active view is also kept on the server, in the account's default row of
  the list, so it follows the account across sessions and devices. It is the ONLY thing that
  travels: manual column changes (visibility, order, pinning) last for the browser tab session,
  like the manual filter, sort, search and page (owner decision 2026-12-01).
- **BREAKING (behavior)**: the working-state copy moves from `localStorage` to `sessionStorage`
  (revises T-461 D7), and so does the column layout: the scaffold adapter of
  `DataTableLayoutStore` becomes `SessionStorageDataTableLayoutStore` and `tools` no longer binds a
  server adapter to that port. A new session starts from the active view as it is (filter, sort
  and columns) or, with «Vista predeterminada» or no active view, from the list's declared
  columns; the URL still wins over any stored copy.
- **BREAKING (API)**: the server column path is removed end to end: the
  `toolsSaveDefaultColumnsTableView` mutation, the `tools/table-view/save-default-columns`
  additional API (REST + GraphQL), its handler, service, DTO and specs, the frontend document and
  the `TableViewLayoutToolsStore` adapter. No migration: existing default rows keep an unused
  `state.columns`, which nothing reads.
- Backend `tools/table-view`: a new `activeViewId` property declared in
  `blueprint/tools/table-view.module.yaml` and a new owner operation `set-active` that records the
  account's active view of a list in its default row, which now holds only that pointer. The owner
  operations are five: `get-visible`, `create-own`, `update-own`, `delete-own` and `set-active`.
- Frontend ports: a new `DataTableViewsStore` port in `@aurora` with a scaffold default adapter (no
  views, manager not rendered) and a `tools` adapter bound through `blueprint/packages/tools.yaml`;
  `CurrentAccountService` exposes the account's direct tenants (`iamMeAccount { tenants { id name } }`).
- Generator: the list template mounts the manager in standalone mode and shows the loading state
  while the first fetch waits for the active view. Every bounded context is regenerated and the
  packager mirror republished; the hand-written lists are edited by hand.

## Capabilities

### New Capabilities

- `data-table-views-manager`: the saved-views manager of a route-owning list — selector, groups,
  virtual default view, modified mark, save, update and delete dialogs, who may edit and share,
  applying a view and the notices for invalid or vanished views.

### Modified Capabilities

- `data-table-working-state`: the `view` param becomes owned (it names the active view) and the
  stored copy becomes session-scoped; a new session starts from the active view.
- `tools-table-views`: the default view stores only the account's active view of the list, written
  by a new owner operation; saving default columns on the server no longer exists.
- `data-table-user-pinning`: the column layout lasts for the browser tab session (`sessionStorage`)
  and never reaches the server or `localStorage`.
- `frontend-current-user-display`: the session surface exposes the account's direct tenants.
- `frontend-module-generator`: the list template mounts the views manager next to the search in
  standalone mode and binds the table loading state to the working-state binding.

## Processes affected

None. Saving or choosing a view of a list is a convenience of one screen, not a business end
(`catalyst-processes-guard`); `blueprint/tools/processes.yaml` holds no process over table views.

## Business rules affected

- `BR-TOOLS-TABLE-VIEW-001` — mantiene: the manager lists only what `get-visible` returns, and a
  view that stops being visible falls back to «Vista predeterminada». Its statement and cases do
  not change; its "Implementa" pointer to the removed `save-default-columns` handler is dropped and
  `set-active` takes its place (pointer maintenance, not a semantic change).
- `BR-TOOLS-TABLE-VIEW-002` — mantiene: the share switch is shown only with
  `tools.tableView.share` and a direct tenant; the server keeps enforcing it.
- `BR-TOOLS-TABLE-VIEW-003` — mantiene: edit and delete are shown only to the owner or to
  `iam.sudo` on another account's shared view; the server keeps enforcing it.
- `BR-TOOLS-TABLE-VIEW-004` — deroga: its statement says the default view "solo guarda columnas"
  and describes the operation that saves them; that operation is removed (owner decision
  2026-12-01: column changes are session-scoped) and the default row now holds only the account's
  active view pointer (owner decision D-C). Replaced by the new rule below. Derogation confirmed
  by the owner on 2026-12-01.
- `BR-TOOLS-TABLE-VIEW-002` and `BR-TOOLS-TABLE-VIEW-005` mention «la vista predeterminada» only
  to say it is never shared and that it is deleted with the account — mantiene both; their
  cross-reference to `BR-TOOLS-TABLE-VIEW-004` is repointed by `/business-rules:promote`.
- `BR-TOOLS-TABLE-VIEW-005` — mantiene: deleting the account deletes its default row, active view
  pointer included.
- `BR-REPORT-003`, `BR-REPORT-013`, `BR-REPORT-014`, `BR-REPORT-015` (and the other active
  `BR-REPORT-*` rules indexed under `frontend/src/@aurora/components/data-table/**`) — mantiene: the
  change adds files under that path but does not touch export, the report viewer or report
  execution.
- `BR-IAM-ROLE-001`, `BR-IAM-ROLE-002`, `BR-IAM-ROLE-004` (indexed under
  `current-account.service.ts` and `current-account.adapter.ts`) — mantiene: the port only gains
  a `tenants` signal; landing route, navigation and role writes are untouched.

### Nuevas

- en `tools/table-view` — Hay una sola vista predeterminada personal por cuenta y tabla; guarda
  solo el puntero a la vista activa (sin columnas, filtro ni ordenación), que escribe la operación
  que fija la vista activa
- en `tools/table-view` — La vista activa de una cuenta para un tableId se fija solo desde la cuenta
  del token, con el permiso de lectura de la lista, y nunca afecta a otra cuenta

## Harness rules applicable

- `HR-PORTS-001` — COMPLY: `@aurora` owns only the `DataTableViewsStore` abstraction and its
  scaffold default; the `tools` adapter lives in the app and is bound through the package manifest.
  `DataTableLayoutStore` keeps its single scaffold adapter (session-scoped) and `tools` binds
  nothing to it: absence of a binding is a valid configuration. `CurrentAccountService` stays IAM-free; the tenants
  are populated by the IAM adapter.
- `HR-CODEGEN-001` — COMPLY: generated files (list components, resolvers, `tools/table-view`
  backend and frontend) are edited and regenerated through `.origin` reconciliation, never forked.
- `HR-FLOWS-001` — COMPLY: `set-active` is a YAML `additionalApi` of the aggregate, so it follows
  the generated controller/resolver/handler structure with one handler shared by both transports.
- `HR-PERSISTENCE-001` — COMPLY: `set-active` computes no delta; it upserts one explicit field with
  a conflict-update allowlist.
- `HR-ACL-001` — COMPLY: adapters type their payloads from the generated GraphQL types
  (`@api/graphql`, `aurora.types`) with no `as unknown as` double cast.
- `HR-BARRELS-005` — COMPLY: consumers import the port and the component through the
  `@aurora/components` data-table barrel; the manifest binding names the port's file the same way
  the existing `DataTableLayoutStore` binding does.
- `HR-BARRELS-002` — COMPLY: no `@bridges` barrel is touched.

## Decision record

Owner decision 2026-12-01: column changes are session-scoped; the server column path is removed.
It revises T-462 D13 (the `tools` adapter of `DataTableLayoutStore`), the default-row columns of
T-462, and decisions D2, D3, D5, D6 and D8 of this change's `design.md`.

## Impact

- Frontend `@aurora`: `components/data-table/` (new views-manager component, new port and scaffold
  adapter, `column-toggle` gains a public apply API, `working-state-storage` moves to
  `sessionStorage`, `resolve-list-working-state`), `composables/presets/use-url-working-state.ts`,
  `modules/authentication/shared/` (`CurrentAccountService` and the anonymous adapter), global
  i18n `public/i18n/{en,es}.json`.
- Frontend app: `iam/account` (query and adapter), `tools/table-view/data-access` (new views
  adapter, layout adapter `clear`), `aurora-port.providers.ts` (regenerated), hand-written
  `tools/procedure` and `tools/migration` lists, every regenerated list.
- Backend `tools/table-view`: YAML property `activeViewId`, a Drizzle migration, the `set-active`
  additional API (REST + GraphQL); the `save-default-columns` additional API, its files, specs and
  e2e cases removed.
- CLI `packages/cli`: list template, scaffold default bindings in `frontend-composition.ts`, golden
  fixtures, the packager mirror (`packages/cli/src/templates/frontend/{application,packages}/`).
- Skills: `frontend/.claude/skills/catalyst-data-table-management/SKILL.md`,
  `backend/.claude/skills/catalyst-tools/SKILL.md`, the registry.
- Security surface: permission-gated UI (`tools.tableView.share`, `iam.sudo`) and a new
  authenticated write endpoint.
