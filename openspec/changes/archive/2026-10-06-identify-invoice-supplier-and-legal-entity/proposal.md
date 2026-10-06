## Why

After extraction (T-147) a purchase invoice reaches `EXTRACTED` carrying only what the OCR read: the
supplier and customer tax ids (CIF) as printed, `businessPartnerId` NULL and `legalEntityId` copied
from the receiving channel. PRD ACME F7 requires a programmatic step that identifies the supplier by
its CIF against the master and the receiving legal entity by the customer CIF, and blocks the
invoice for review when the supplier is unknown. Nothing does this today: no code resolves either
id, nothing sends the `BLOCKED_WITHOUT_SUPPLIER` notice, and a supplier that arrives later never
releases a blocked invoice. Backlog task: **T-142** (owner decisions of 2026-10-06 in its notes).

## What Changes

- New **CIF normalizer**: uppercase, remove every character that is not an ASCII letter or digit;
  every CIF yields two keys (full, and without its first two characters when both are letters); two
  CIFs match when they share a key.
- New **`business-partner.tinKeys`** (owner decision, measured): the keys of the partner's tin,
  system-computed on every create and update, read-only in the API, GIN-indexed and backfilled; the
  supplier search by CIF is an indexed array overlap instead of loading every supplier.
- New **identification pipeline** in two steps:
  - **resolve**: assigns `businessPartnerId` and `legalEntityId` and copies the master's fiscal data
    onto the header (the *volcado*); it never moves the invoice and never notifies;
  - **verdict**: moves the invoice (`BLOCKED_WITHOUT_SUPPLIER` or `IN_REVIEW`, or leaves it in
    `EXTRACTED`), sends the notices and writes the review trace lines.
  The seam between the two is where T-135 will later insert the CIF-equivalence association rules
  (PRD F8); this change ships no rules-engine code.
- The pipeline runs, by explicit call, at four entry points: when extraction completes (unless the
  document was doubtful or a listener failed), on every **manual** transition into `EXTRACTED`, when
  a user assigns a supplier to a `BLOCKED_WITHOUT_SUPPLIER` invoice, and when the business-partner
  master creates or updates a supplier whose CIF matches blocked invoices. Re-running never repeats
  the OCR or the AI.
- **Volcado** (copy from the master on assignment): supplier → `supplierLegalName` = the partner's
  tenant name, `supplierTin` = master tin, address untouched, `fiscalPositionId` =
  `purchasesFiscalPositionId` only when the header has none; legal entity → `legalEntityLegalName` =
  `legalName ?? name`, `legalEntityTin` = tin. A later master change never touches an assigned
  invoice.
- **Manual assignment** in the update-by-id handler: the volcado runs only when `businessPartnerId` or
  `legalEntityId` differs from the stored value and wins over the `supplier*`/`legalEntity*` values of
  the same payload; a `BLOCKED_WITHOUT_SUPPLIER` invoice that receives a supplier returns to
  `EXTRACTED` by the automatic transition and runs the pipeline.
- **PORTAL divergence**: when the read CIF does not match the channel supplier, a new notice type
  `SUPPLIER_TIN_MISMATCH` is sent to the legal entity's contacts and a trace line is written.
- New **trace event types** (`purchase-invoice-trace.eventType`): `SUPPLIER_DATA_COPIED`,
  `LEGAL_ENTITY_DATA_COPIED` (origin `IDENTIFICATION`, `MANUAL_ASSIGNMENT` or `RE_IDENTIFICATION`,
  previous and new value per field), `SUPPLIER_TIN_MISMATCH`, `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY`.
- **OCR supplier address**: the OCR port header gains the supplier address, the Azure adapter maps
  `VendorAddress`, and extraction writes it into `supplierAddressLine1/2`, `supplierCity`,
  `supplierPostalCode`, `supplierProvince`, `supplierCountryCode` (country only when it is a
  two-letter value).
- YAML enum changes (trace `eventType`, contact `notificationTypes`) and header field descriptions,
  followed by `catalyst generate` (backend + frontend) and `.origin` reconciliation. The enum changes need no
  migration (varchar columns); `business-partner.tinKeys` adds a schema migration and a backfill.

Out of scope: rules-engine field/action registration and CIF-equivalence rules (T-135), duplicate
control (T-143), supplier billing address from the master (T-157), mandatory legal entity on portal
upload (T-243), the SAP projector into business-partner (T-156/T-157), the invoice detail screen
(T-154), technical auditing (the `auditing` BC stays disabled).

## Capabilities

### New Capabilities

- `business-partner-portal-purchase-invoice-identification`: CIF normalization, the resolve and
  verdict steps, the volcado and its freeze, the four entry points, the manual assignment, the PORTAL
  divergence notice and the business trace lines of identification.

### Modified Capabilities

- `business-partner-portal-invoice-ocr`: the normalized header gains the supplier address read by
  the provider.

## Business rules affected

- BR-BPP-PURCHASE-INVOICE-HEADER-002 — extiende. Its scope ends when the invoice reaches `EXTRACTED`
  ("el punto de entrega a la identificación"); a new sibling rule describes the identification that
  runs after its cases 1 and 5. Cases 2–4 (doubtful or listener failed → `IN_REVIEW`) skip
  identification, unchanged.
- BR-BPP-SUPPLIER-DOCUMENT-012 — deroga. Its statement lists exactly which OCR values the invoice
  copies; the invoice now also copies the supplier address. Replaced by a new rule with the same
  statement plus the address fields.
- BR-BPP-SUPPLIER-DOCUMENT-003 — mantiene. Resolve reads the channel data through the 1:1
  document ↔ invoice link.
- BR-BPP-SUPPLIER-DOCUMENT-005 — mantiene. `ocrData` is only read, never written.
- BR-AUTOMATION-STATE-MACHINE-003 — mantiene. Releases (master listener, manual assignment) use the
  seeded automatic edge `BLOCKED_WITHOUT_SUPPLIER → EXTRACTED`; a manual transition stays
  role-checked.
- BR-AUTOMATION-STATE-MACHINE-007 — mantiene. Every state change goes through the transition port.

### Nuevas

- en `business-partner-portal/purchase-invoice-header` — Dos CIF coinciden si comparten una de sus dos claves normalizadas (completa y sin las dos primeras letras)
- en `business-partner-portal/purchase-invoice-header` — El paso «resolver» asigna proveedor y sociedad por CIF, con el canal PORTAL y la sociedad del canal como excepciones derivadas de los datos, sin bloquear ni avisar
- en `business-partner-portal/purchase-invoice-header` — El paso «veredicto» bloquea sin proveedor, manda a revisión con varios proveedores o CIF de cliente sin sociedad, y el proveedor tiene prioridad
- en `business-partner-portal/purchase-invoice-header` — Al asignar proveedor o sociedad se vuelcan los datos fiscales del maestro y un cambio posterior del maestro no toca la factura
- en `business-partner-portal/purchase-invoice-header` — Los pasos programáticos se repiten en cada entrada manual a `EXTRACTED`, en la asignación manual desde `BLOCKED_WITHOUT_SUPPLIER` y cuando el maestro trae el proveedor
- en `business-partner-portal/purchase-invoice-header` — Un CIF leído distinto del proveedor del canal PORTAL emite el aviso `SUPPLIER_TIN_MISMATCH` y deja traza
- en `business-partner-portal/supplier-document` — Sustituye a BR-BPP-SUPPLIER-DOCUMENT-012 añadiendo la dirección del proveedor leída a los valores que copia la factura

## Harness rules applicable

- HR-CODEGEN-001 — COMPLY. Generated handlers (update-by-id, transition) and the module are edited in
  place; YAML changes go through `catalyst generate --force` and per-file `.origin` reconciliation.
- HR-MODULES-001 — COMPLY. New providers are listed in the existing generated
  `BusinessPartnerPortalModule` inside its customizations region; no parallel module.
- HR-PERSISTENCE-001 — COMPLY. The update-by-id handler keeps `Obj.diffAtomic`; the volcado fields
  are merged on top of that delta.
- HR-FLOWS-001 — COMPLY. No new transport, controller or resolver: manual assignment rides the
  existing update-by-id operation and manual entry rides the existing transition operation.
- HR-ACL-001 — COMPLY. The Azure address is mapped field by field; no `as unknown as`.
- HR-BRIDGES-002 — COMPLY. No new cross-BC dependency: every collaborator is inside
  `business-partner-portal` or behind the existing `automation` state-machine ports; the tenant name
  is read through the business partner's existing generated `tenant` relation.
- HR-BARRELS-002 — COMPLY. No `@bridges` module is created or changed.
- HR-BARRELS-004 — COMPLY for new barrels; the new pipeline services are imported by leaf path where
  a barrel import would close the require cycle already documented in
  `shared/purchase-invoice-extraction/index.ts`. Recorded as an informational VIOLATE of the existing,
  documented kind; it does not halt.

## Impact

- New code: `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/`
  (normalizer, resolve, verdict, pipeline, volcado, master listener),
  `purchase-invoice-header/shared/services/` (state mover).
- Edited: extraction completion service, transition handler, update-by-id handler and its resolver and
  controller (forward the current account), OCR types, Azure
  types and mapper, extraction mapper, notice-type catalog function,
  `@api/business-partner-portal/business-partner-portal.module.ts`, `backend/src/i18n/{en,es}/businessPartnerPortal.json`.
- YAML + regen: `purchase-invoice-trace`, `legal-entity-contact`, `purchase-invoice-header`
  (descriptions only), backend and frontend; `@api/graphql.ts`, `frontend/src/app/aurora.types.ts`.
- Behavior: a manual transition into `EXTRACTED` can return an invoice that is already in
  `BLOCKED_WITHOUT_SUPPLIER` or `IN_REVIEW`. Assigning a supplier to a blocked invoice releases it
  without the transition's role check (owner decision, automatic edge).
- Security surface: that release path bypasses a role check from a user-triggered operation →
  `/security-review` runs before `judgment-day`.
- Migrations: a drizzle-kit migration (column `tin_keys` + GIN index) and a drizzle-kit `--custom`
  migration backfilling it, both applied by migrate-on-boot. No new dependency.
