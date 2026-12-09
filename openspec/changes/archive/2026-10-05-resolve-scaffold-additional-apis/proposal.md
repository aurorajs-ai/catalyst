## Why

Backlog task **T-175**. Fourteen `additionalApis` declared in `blueprint/*.aurora.yaml` still ship the
CLI scaffold body `TODO: implement business logic` (measured 2026-10-05; 4 of the original 18 were
implemented by other tasks and `check-password-me` no longer exists). They answer with empty data
(`[]`, `true`) behind real permissions, their invented contracts (`query, constraint -> [Entity]!`,
`Update<X>ByIdInput -> Boolean!`) mislead every reader, and their unused parameters are most of the
`no-unused-vars` errors that make `pnpm back:lint` exit 1. The portal also lacks a supplier-document
read scoped to the caller's tenant, and the tenant upload is guarded by an admin permission (T-128
security-review finding).

## What Changes

- **Retire 12 scaffolds with no measured present need** (owner decision 2026-10-05, superseding the
  2026-09-20 "keep all 18"): remove each from its YAML and remove by hand every artifact the CLI
  emitted for it — handler, resolver, controller, barrel entries, SDL block, frontend document,
  generated types, `excludedFiles` entries. **BREAKING** for any external client of these GraphQL
  operations / REST routes (none is known in this repo):
  - `business-partner-portal/partner-contact/tenant/{paginate,find-by-id,create,update-by-id,delete-by-id}`
  - `business-partner-portal/supplier-document/tenant/{create,delete-by-id}`
  - `common/country/administrative-areas`
  - `iam/accounts/paginate-with-tenant-constraint`
  - `iam/tenants/{get,paginate}-with-tenant-constraint`
  - `iam/role/inherit-permissions-role`
- **Implement the 2 supplier-document tenant reads** (`tenant/paginate`, `tenant/find-by-id`): scoped
  to the caller's `dTenants` with `@TenantConstraint` (`nullable: false`), excluding other tenants and
  documents with no tenant; signatures mirror the standard paginate (`Pagination`) and find-by-id
  (`id`, NotFound when out of scope); find-by-id keeps signing `file.url`; both reads omit the internal
  `notes` column and reject it in `where`/`order` (design D8). **BREAKING** for the two
  scaffold operations' wire shape (no consumer exists).
- **Separate portal permissions** `businessPartnerPortal.tenantSupplierDocument.{get,create}`,
  hand-written in the BC seed; the tenant reads use `.get`, `tenant/upload-files` moves from
  `businessPartnerPortal.supplierDocument.update` to `.create` (closes the T-128 finding).
- Re-anchor the `catalyst-handler-composer` skill's `additionalApis` example (it cites the retired
  `iam/role/inherit-permissions-role` scaffold) and regenerate the packager mirror.
- Close T-175's acceptance criteria: no backend handler keeps `TODO: implement business logic`, and
  `pnpm back:lint` exits 0.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `business-partner-portal-modules`: the supplier-document `additionalApis` set shrinks (tenant
  create/delete-by-id retired, all remaining handlers implemented); new requirements for the
  tenant-scoped supplier-document reads and their separate portal permissions.

## Business rules affected

- `BR-BPP-SUPPLIER-DOCUMENT-004` — **mantiene**. Case 9 (tenant find-by-id signs `file.url`) stops
  being inert because the read is implemented; the Enunciado already required signing on every read,
  so only the `### Asunciones a verificar`, `### Implementa` and `### Tests` pointers and the case-9
  status note are refreshed (no semantic change).
- `BR-BPP-005` — **mantiene**. The standard, tenant-scoped partner-contact endpoints stay the only
  partner-contact path; the retired `-tenant` variants never enforced it.
- `BR-IAM-ROLE-003` — **mantiene**. Retiring `inherit-permissions-role` removes a write path that a
  legacy port would have opened past this rule's escalation guard.

### Nuevas

- en `business-partner-portal/supplier-document` — Las lecturas tenant de supplier-document devuelven solo documentos del tenant del llamante; excluyen los de otros tenants y los que no tienen tenant, y solo admiten en la `query` y el `constraint` filtros y ordenaciones sobre columnas propias del documento: rechazan `relations` y cualquier filtro sobre una relación porque las relaciones no se acotan por tenant
- en `business-partner-portal/supplier-document` — Los endpoints tenant de supplier-document se autorizan con permisos de portal propios (`tenantSupplierDocument.*`), separados de los de administración

## Harness rules applicable

- `HR-CODEGEN-001` — COMPLY: generated resolvers, controllers, handlers, barrels and SDL are edited
  in place (`#region customizations` kept); no shadow module.
- `HR-ACL-001` — COMPLY: types come from `@api/graphql`; no `as unknown as` double cast in new
  production code.
- `HR-BARRELS-002` — COMPLY: the find-by-id handler keeps importing the `STORAGE_ACCOUNT_SIGNED_URL`
  contract from the `@bridges/storage-account/signed-url` module barrel; no adapter is imported.
- `HR-BARRELS-004` — COMPLY: resolvers/controllers import handlers through the module barrel
  (`@app/business-partner-portal/supplier-document/index.js`).
- `HR-FLOWS-001` — COMPLY: no new hand-written flow; the reads stay generated `additionalApis`.
- `HR-PERSISTENCE-001` — COMPLY: the change adds reads only; no persistence delta is computed.

## Impact

- **YAML**: `blueprint/business-partner-portal/{partner-contact,supplier-document}.aurora.yaml`,
  `blueprint/common/country.aurora.yaml`, `blueprint/iam/{account,tenant,role}.aurora.yaml`.
- **Backend**: `@app`/`@api` of `business-partner-portal/{partner-contact,supplier-document}`,
  `common/country`, `iam/{account,tenant,role}`; `business-partner-portal.seed.ts`;
  `@api/graphql.ts` (regenerated); new e2e under `backend/test/acceptance/business-partner-portal/`.
- **Frontend**: `data-access/*.graphql.ts` of the six modules; `aurora.types.ts` (regenerated). No
  component consumes any retired operation (measured).
- **Packager mirror** under `packages/cli/src/templates/` (iam modules, handler-composer skill copy),
  regenerated with `node scripts/packager/publish.mjs`.
- **Security surface**: `@Auth` permissions, tenant scoping and new permission seeds —
  `/security-review` applies.
- **Roles**: the two new permissions are seeded with `roleIds: []`; assigning them to the portal
  role is a manual step in the IAM panel.
