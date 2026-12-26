# Proposal

## Why

`business-partner-portal/partner-address` publishes five tenant-scoped additional APIs that nobody
implemented: their handlers still hold the generated scaffold body. The three mutations answer `true`
and persist nothing, so a caller is told that an address was created, updated or deleted when it was
not. Their unused parameters are also 15 of the 17 errors that keep `pnpm back:lint` red (measured
2026-12-26), so a new lint error stays buried.

The same case was decided for `partner-contact` in T-175 (`resolve-scaffold-additional-apis`): retire
an API with no measured present need and declare it again when its flow is really built. Backlog task:
T-532.

## What Changes

- **BREAKING** The five additional APIs `business-partner-portal/partner-address/tenant/{paginate,find-by-id,create,update-by-id,delete-by-id}`
  leave the YAML, the GraphQL schema, the REST routes and the frontend documents. No consumer exists:
  no screen, fetcher, e2e spec, MCP module or business rule uses them, neither in this repository nor
  in the installed `iag7-business-partner-portal` project.
- The standard `partner-address` operations, their permissions and the addresses tab of the business
  partner detail stay exactly as they are.
- The main spec stops stating that `partner-address` is not generated. That requirement described
  phase 1 and has been false since T-171 generated the module.
- Two unused variables leave two specs of the bounded context (`db`, `none`). With the scaffolds gone,
  `pnpm back:lint` exits 0.
- `CONTEXT.md` stops declaring a tenant API for `partner-address`, and the `excludedFiles` example of
  the `catalyst-handler-composer` skill cites two exclusions in use, of `supplier-document`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `business-partner-portal-modules`: the requirement that excludes `partner-address` from generation
  is removed, and a requirement states which operations `partner-address` exposes.

## Processes affected

None.

## Business rules affected

None. No active rule of the `BR-BPP-*` catalog governs the tenant variants of `partner-address`.
BR-BPP-PURCHASE-INVOICE-HEADER-079 reads the billing address of the supplier from its table, and
BR-BPP-SUPPLIER-DOCUMENT-011 and -021 govern the tenant API of `supplier-document`; this change
touches neither.

## Harness rules applicable

- HR-CODEGEN-001 COMPLY — the generated files are edited directly and the YAML stays the source of
  truth: the retired APIs leave `partner-address.module.yaml` first.
- HR-FLOWS-001 COMPLY — the barrel-and-spread wiring keeps its shape with five entries fewer per list.
- HR-BARRELS-002 COMPLY — no `@bridges` barrel is touched.
- HR-BARRELS-005 COMPLY — no import path is added.
- HR-ACL-002 COMPLY — no cast is added.
- HR-PERSISTENCE-001 COMPLY — no persistence delta is computed or changed.

## Impact

- **YAML**: `blueprint/business-partner-portal/partner-address.module.yaml` (`additionalApis` and the
  ten `excludedFiles` entries that only name these APIs).
- **Backend**: 5 handlers, 5 resolvers and 5 controllers deleted; both `partner-address` barrels, the
  module SDL and the generated `backend/src/@api/graphql.ts`.
- **Frontend**: `partner-address.graphql.ts` and the generated `aurora.types.ts` / `aurora.operations.ts`.
- **Tests**: two specs lose one unused variable each. No assertion changes.
- **Documentation**: `blueprint/business-partner-portal/CONTEXT.md` and one skill reference.
- **Installed projects**: a project that installed the solution loses the files it did not
  edit in its next `catalyst upgrade`. No database migration, permission or i18n key changes.
