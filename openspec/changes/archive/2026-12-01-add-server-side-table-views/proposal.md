# Proposal

## Why

A list's configuration lives only in the browser today: the column layout is a `localStorage`
entry, and there is no place to keep a named view of a list (filters, columns, sort) or to share one
with a team. T-461 gave every table a stable `tableId` and a URL working state; this change adds the
server side that the view manager of T-463 builds on. The account's `meta` cannot hold it:
`iamAddMeMetaItems` never replaces an item and only the owner reads it (BR-IAM-ACCOUNT-019,
BR-IAM-ACCOUNT-009), so a shared view has nowhere to live.

## What Changes

- New module `tools/table-view` (`blueprint/tools/table-view.module.yaml`, generated with the
  catalyst CLI): one row per saved view with `tableId`, `name`, `ownerAccountId`, `isShared`,
  `tenantId`, `isDefault` and a `state` jsonb holding filters, columns (visibility, order, pinned)
  and sort, never search, page or size. `hasTenant: false`: visibility is a hand-written rule, not
  the generated tenant scope.
- Owner-facing operations, all bound to the token's account and authenticated without a fixed
  permission: list the views an account may see for one `tableId`, create, update and delete its
  own views, and save the columns of its default view. Every operation derives the list's read
  permission `<bc>.<module>.get` from the `tableId` and checks it at runtime; the client never sends
  it.
- Visibility: an account sees its personal views of the `tableId` and the shared views whose tenant
  is one of its direct tenants or an ancestor of one of them.
- Sharing needs a new global permission `tools.tableView.share`; a shared view belongs to one direct
  tenant of its owner, chosen by the owner when it has several.
- Only the owner edits or deletes a view; `iam.sudo` also edits and deletes shared views of other
  accounts, never their personal views.
- One default personal view per account and `tableId`, saved automatically with the columns only.
- Deleting an account deletes its personal views and keeps its shared views with no owner
  (`@OnEvent('iam.account.deleted')` in `tools`).
- The generated admin screen of the module is read-only: every generated write is excluded so the
  ownership rules above cannot be bypassed.
- New persisted, read-only column `iam_account.dAncestorTenants`: every ancestor of the account's
  direct tenants, walked in memory with a visited set so a `parentId` cycle terminates. Same
  lifecycle as `dTenants` (account create, account update, every token issuance, written only when
  changed, fail-soft at token issuance). It is NOT an authorization boundary: it only decides which
  shared views an account sees, never which data it reads.
- `AuthenticatedAccount` carries `dAncestorTenants`; the IAM account loader maps it and the Aurora
  Hub consumer requests it in its `iamMeAccount` query, so a satellite needs no local tenant rows.
- Frontend: the column toggle persists its layout through a layout-store port; the `tools` package
  binds an adapter that saves the default view's columns on the server, debouncing changes, and the
  scaffold keeps `localStorage`. **BREAKING (user data)**: column layouts stored in `localStorage`
  are not migrated to the server.
- The previously planned tenant-hierarchy reader port in `@bridges/iam/tenant/` is dropped; the
  ancestors come from the account instead (design D3).

## Capabilities

### New Capabilities

- `tools-table-views`: saved views of a list — storage contract, visibility by permission and
  tenant, sharing, edit and delete ownership, the default personal view, and the cleanup when an
  account is deleted.

### Modified Capabilities

- `iam-account-tenant-denormalization`: adds the `dAncestorTenants` denormalization (derivation,
  cycle safety, shared function, not an authorization boundary).
- `account-loader-permission-refresh`: the tenant refresh also recomputes `dAncestorTenants`, with
  the same write-only-if-changed and fail-soft contract, and the per-request path still never
  recalculates.
- `backend-authentication`: every principal-building path carries `dAncestorTenants`, including the
  Aurora Hub consumer's `iamMeAccount` query.
- `data-table-user-pinning`: the column layout persists through a layout-store port instead of
  `localStorage` directly; with `tools` installed it is the default view on the server.

## Processes affected

None. `tools` declares only `set-up-custom-field`, and saving a list view reaches no business end
of its own: it is a convenience on every list screen, narrated in the manual, not a process.
`iam.grant-access` keeps its steps and rules; `dAncestorTenants` changes no screen of it.

## Business rules affected

- BR-IAM-ACCOUNT-015 — mantiene: the `dTenants` derivation and its caller-scope checks are
  untouched; `dAncestorTenants` is a sibling denormalization with its own rule (below).
- BR-IAM-ACCOUNT-007 — mantiene: the per-request path never recalculates; `dAncestorTenants` is
  refreshed only through the same token-issuance door.
- BR-IAM-ACCOUNT-012 — mantiene: `dAncestorTenants` is declared `readOnly`, so it joins the derived
  columns the client cannot write.
- BR-IAM-ACCOUNT-009 and BR-IAM-ACCOUNT-019 — mantiene: views are not stored in the account's
  `meta`.

### Nuevas

- en `iam/account` — `dAncestorTenants` se deriva de los antecesores de los tenants directos, termina ante un ciclo en `parentId`, se recalcula como `dTenants` y no es frontera de autorización
- BR-TOOLS-TABLE-VIEW en `tools/table-view` — Una cuenta ve sus vistas personales y las compartidas de sus tenants directos o sus antecesores, solo con el permiso de lectura derivado del tableId
- en `tools/table-view` — Compartir exige el permiso global y un tenant directo del propietario
- en `tools/table-view` — Solo el propietario edita y elimina sus vistas; iam.sudo edita y elimina las compartidas ajenas y nunca las personales ajenas
- en `tools/table-view` — Hay una sola vista predeterminada personal por cuenta y tabla, y solo guarda columnas
- en `tools/table-view` — Al eliminar una cuenta se borran sus vistas personales y sus vistas compartidas quedan sin propietario

## Harness rules applicable

- HR-CODEGEN-001 — COMPLY: the module, the iam account column and the admin screens come from
  `catalyst generate`; generated files are edited in place and every `.origin` is reconciled file
  by file, never a parallel module.
- HR-BRIDGES-004 — COMPLY: `tools` imports nothing from `@app/iam`; it reads the principal from the
  framework `AuthenticatedAccount`, consumes `iam.account.deleted` as an event with a locally typed
  payload, and stores `ownerAccountId` and `tenantId` as plain ids with no foreign key.
- HR-PORTS-001 — COMPLY: `@aurora` gains only the field on `AuthenticatedAccount` and an abstract
  layout-store port; the `tools` adapter lives in app code and is bound through the package manifest.
- HR-PERSISTENCE-001 — COMPLY: the update delta of a view is computed with `Obj.diffAtomic`; the
  loader's change detection on `dAncestorTenants` compares sorted copies and never persists a diff.
- HR-FLOWS-001 — COMPLY: the owner operations are `additionalApis` of the module (generated
  controller, resolver and handler refined by hand), not a hand-written flow module.
- HR-BARRELS-002 / HR-BARRELS-005 — COMPLY: consumers import through module and sub-barrels.
- HR-ACL-001 — COMPLY: the event payload and the state are typed locally; no `as unknown as` cast.

## Impact

- Backend: `blueprint/tools/table-view.module.yaml` (new), `backend/src/@app/tools/table-view/`,
  `backend/src/@api/tools/table-view/`, `backend/src/@app/tools/tools.seed.ts` (permission
  `tools.tableView.share`), a Drizzle migration for `tools_table_view`,
  `blueprint/packages/tools.yaml` (aggregate and frontend binding),
  `backend/test/acceptance/tools/`.
- IAM: `blueprint/iam/account.module.yaml`, the account create/update handlers, a new shared
  function next to `iamResolveAccountTenants`, `IamAccountLoaderAdapter`, a Drizzle migration for
  `iam_account.d_ancestor_tenants`.
- Authentication (`@aurora`, security surface): `AuthenticatedAccount`, every principal-building
  path, the Aurora Hub consumer's `iamMeAccount` selection.
- Frontend: `frontend/src/@aurora/components/data-table/` (layout-store port, scaffold
  `localStorage` adapter, column toggle wiring), `frontend/src/app/domains/admin/apps/tools/table-view/`
  (generated admin screen plus the `tools` adapter), regenerated `iam/account` GraphQL fields.
- Not touched: `packages/core-back`, `packages/core-front`.
- Out of scope: the view manager in the list UI (pick, save, rename, share) — T-463.
