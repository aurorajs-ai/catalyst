## Why

The business-partner portal creates IAM tenants (one per business partner) and IAM accounts (one per portal-enabled contact), but IAM does not record which module governs those rows. Any IAM admin can edit or delete them from the IAM screens or API, which orphans or desynchronizes the portal's source record (T-201).

## What Changes

- New nullable `varchar(64)` property `managedBy` (column `managed_by`) on `iam/account` and `iam/tenant`, declared `readOnly: true` in both YAMLs and migrated with drizzle-kit. `iam/role` does not change. No data backfill (nothing deployed).
- Semantics: `null` = IAM manages the record. A value (e.g. `business-partner-portal`) = only a caller that declares that same value may update or delete the record.
- New convention: the caller identity of an in-process write travels in `HandlerMeta.meta.managedBy`. Transports (REST controllers, GraphQL resolvers) build `HandlerMeta` server-side and never set it, so a client cannot claim it.
- The create handlers `IamCreateAccountHandler` and `IamCreateTenantHandler` write `managedBy` from `meta.managedBy` only; the client payload can never supply it (rejected with `400` by the `readOnly` field-schema mechanism on create and update).
- A write guard inside the 8 update/delete handlers of account and tenant (by-id and bulk) rejects the operation when `record.managedBy != null && record.managedBy !== meta.managedBy`. A bulk update/delete fails as a whole if its filter matches ANY such record — no silent filtering.
- The portal's IAM write ports (`IIamAccountProvisioner`, `IIamTenantWriter`) take the caller identity as an explicit argument; the portal passes its own constant `business-partner-portal` on every create/update/delete, so it keeps full control of its own rows.
- IAM screens (account and tenant lists) show the origin column and hide Edit/Delete row actions for managed rows; the account detail does not allow saving a managed record.

## Capabilities

### New Capabilities
- `iam-managed-records`: the `managedBy` property on IAM accounts and tenants, how it is written, the update/delete guard (single and bulk), and the IAM UI behavior for managed rows.

### Modified Capabilities
- `business-partner-portal-iam-provisioning`: the portal declares itself as the manager of the tenants and accounts it provisions, and declares the same identity on every later update and delete of those rows.

## Business rules affected

### Existentes

- mantiene BR-IAM-ACCOUNT-002 — type immutability keeps living in the same update handlers; the new guard runs before it and does not change it.
- mantiene BR-IAM-ACCOUNT-003 — `managedBy` follows the same "not client-writable, written server-side through the internal payload type" pattern as a new sibling column; the three derived columns are untouched.
- mantiene BR-IAM-ACCOUNT-004 — the tenant-scope guards are untouched; a managed record is rejected before they run.
- mantiene BR-BPP-001 — the atomic tenant provisioning also records `managedBy`; the transaction shape does not change.
- mantiene BR-BPP-002 — the cascade deprovisioning keeps working because the portal declares its identity on both deletes; the `clientId` provenance guard stays.
- mantiene BR-BPP-003 — the `isUser` lifecycle is unchanged; provisioned accounts record `managedBy`.

### Nuevas

- en `iam/account` — Una cuenta con `managedBy` informado solo la modifica o borra el módulo que la gestiona
- BR-IAM-TENANT en `iam/tenant` — Un tenant con `managedBy` informado solo lo modifica o borra el módulo que lo gestiona

## Harness rules applicable

- `HR-CODEGEN-001` — COMPLY: the field enters through the YAML and `catalyst generate --force`; `.origin` files are reconciled hunk by hunk, adopting only the `managedBy` hunks.
- `HR-PERSISTENCE-001` — COMPLY: the update handlers keep their existing `Obj.diffAtomic` delta; the guard only reads the persisted row before it.
- `HR-ACL-001` — COMPLY: the ports keep reusing `@api/graphql` types; `meta.managedBy` is narrowed with a type check, no double cast.
- `HR-BRIDGES-002` — COMPLY: the portal reaches IAM only through the existing `@bridges/iam` write ports and adapters; no `@app` cross-BC import is added.
- `HR-BARRELS-002` — COMPLY: port contracts stay in the `ports` barrel and adapters in their `adapters` sub-barrel.
- `HR-BARRELS-004` — COMPLY: new imports go through the module or public sub-barrels.
- `HR-FLOWS-001` — COMPLY: no hand-written protocol flow is added; the guard lives in existing generated handlers.

## Impact

- YAML: `blueprint/iam/account.aurora.yaml`, `blueprint/iam/tenant.aurora.yaml`.
- Backend generated code (regen + `.origin` reconciliation): `@app/iam/{account,tenant}` field schemas, Drizzle schemas, payload types (tenant gains `iam-tenant.payload-types.ts`), `@api/iam/{account,tenant}` DTOs and GraphQL schema, `@api/graphql.ts`.
- Backend hand-written logic: 2 create handlers, 8 update/delete handlers, one shared guard function in `@app/iam/shared/functions/`, the two `@bridges/iam` ports and adapters, `business-partner-portal-iam-provisioning.service.ts`.
- Migration: one new drizzle-kit migration adding `managed_by` to `iam_account` and `iam_tenant`.
- API: `managedBy` appears on the `IamAccount`/`IamTenant` read types; it is absent from every write input. IAM update/delete of a managed record now answers `409` with a translated error (`backend/src/i18n/{en,es}/iam.json`).
- Frontend: `frontend/src/app/domains/admin/apps/iam/account/` and `.../iam/tenant/` (columns, row actions cell, account detail, i18n).
- Security surface: IAM write handlers and bridges (authorization boundary) — `/security-review` applies.
