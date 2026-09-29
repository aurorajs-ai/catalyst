## Why

The ACME supplier portal (PRD F4) reads every received document with Azure Document Intelligence to
decide whether it is an invoice and to extract its header, lines and taxes, but no OCR client exists
anywhere in `backend/src` or `packages/`. The owner decided on 2026-09-18 that OCR is product of the
supplier portal and must sit behind a port with a hand-wired provider adapter: Azure today, another
provider later, with no change to the consumers (T-146 queue job, T-147 structured invoice, T-167
client extension).

## What Changes

- New OCR **port** in the `business-partner-portal` BC core
  (`backend/src/@app/business-partner-portal/shared/invoice-ocr/`): an abstract class that doubles as
  the DI token, plus provider-neutral input/result types. Re-exported by the BC core barrels.
- The port takes the file bytes and a generic, possibly empty list of extra field names, and returns a
  **normalized result**: classification `{ isInvoice, confidence }`, header, lines, taxes read, extra
  fields found, tables read, and the full original provider response as an opaque JSON value.
- New **Azure adapter submodule** `backend/src/@app/business-partner-portal/azure/` (own barrel,
  `infrastructure/`, `shared/functions/`), NEVER re-exported by the BC core barrels. It calls the
  `prebuilt-invoice` model on API `2024-11-30` through `@azure-rest/ai-document-intelligence`, adds the
  paid `queryFields` feature only when extra fields are requested, and fails with a clear error above
  20 extra fields.
- Invoice **classification rule** owned by the adapter: a document is an invoice when the result
  carries `InvoiceId`, `InvoiceTotal` and `InvoiceDate`; confidence is the minimum of those three
  fields' confidences, `0` when any is absent. One pure function, field names in a constant at its
  top. The adapter applies no discard/review threshold.
- New **composition point** `backend/src/@config/business-partner-portal/` binding the port to the
  Azure adapter with a fixed `useClass` (no env read, no ternary), re-exported from
  `@config/index.ts` and spread into `providers:` of `BusinessPartnerPortalModule`.
- Azure credentials (`AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT`, `AZURE_DOCUMENT_INTELLIGENCE_KEY`) read
  from the SOPS-encrypted `.env` by a fail-closed credential function. NOT key-value.
- New backend dependency `@azure-rest/ai-document-intelligence` `^1.1.0`.
- Guard specs: SDK-isolation spec for the BC core barrels and a composition-point spec, per
  `catalyst-provider-composition`.

Out of scope: Azure custom classifier, LLM calls, discard/review thresholds, synonym grouping of extra
fields, persistence of `ocrData`, the queue job, client-specific fields (locator, cost-allocation
code), a second provider, automatic splitting of more than 20 extra fields into several calls.

## Capabilities

### New Capabilities

- `business-partner-portal-invoice-ocr`: the provider-neutral OCR port, its normalized result
  (classification, header, lines, taxes, extra fields, tables, raw response), the Azure adapter's
  classification rule and extra-field behavior, and the boundary that keeps every Azure type inside
  the adapter submodule.
- `business-partner-portal-ocr-provider-selection`: the hand-wired `@config` composition point, the
  SDK isolation of the BC core barrels, and the fail-closed SOPS credential resolution for the Azure
  adapter.

### Modified Capabilities

None.

## Business rules affected

- BR-BPP-SUPPLIER-DOCUMENT-005 — mantiene. The port returns the original provider response so that a
  consumer can store it in `supplier-document.ocrData`, but this change writes nothing to `ocrData`;
  the write-once guard is untouched (the write belongs to T-146).

## Harness rules applicable

- HR-BARRELS-004 — COMPLY. Consumers import the port through the `shared` barrel; `@config` imports
  the adapter through the `azure/` submodule barrel; no deep-path import of an implementation file.
- HR-BARRELS-002 — COMPLY. Matches `@app/**` by glob but governs `@bridges` module barrels only; this
  change creates no `@bridges` module.
- HR-BRIDGES-002 — COMPLY. The adapter implements its own BC's port and lives at
  `@app/business-partner-portal/azure/`, so every import stays inside the same `@app` BC; there is no
  cross-BC dependency to route through `@bridges`. (HR-BRIDGES-001 is `derogated` and superseded by
  HR-BRIDGES-002.)
- HR-PORTS-001 — COMPLY (not governing by path). It covers `@aurora` ↔ app dependencies; this change
  touches no `@aurora` path. The intra-BC port/adapter shape follows `catalyst-provider-composition`
  instead.
- HR-MODULES-001 — COMPLY. The binding array is spread into the existing generated
  `BusinessPartnerPortalModule` inside its customizations region; no parallel module is created.
- HR-CODEGEN-001 — COMPLY. The generated `business-partner-portal.module.ts` is edited in place inside
  `#region customizations`.
- HR-FLOWS-001 — COMPLY. The change adds no hand-written protocol flow (no controller, resolver or
  endpoint); the port is an injectable service.
- HR-PERSISTENCE-001 — COMPLY. The change adds no write handler and computes no persistence delta.
- HR-ACL-001 — COMPLY. The Azure response is mapped field by field into the neutral types; no
  `as unknown as` double cast.

## Impact

- New code: `backend/src/@app/business-partner-portal/shared/invoice-ocr/`,
  `backend/src/@app/business-partner-portal/azure/`, `backend/src/@config/business-partner-portal/`,
  `backend/src/@app/business-partner-portal/business-partner-portal-azure-sdk-isolation.spec.ts`.
- Edited: `backend/src/@app/business-partner-portal/shared/index.ts`, `backend/src/@config/index.ts`,
  `backend/src/@api/business-partner-portal/business-partner-portal.module.ts`,
  `backend/package.json` and `pnpm-lock.yaml` (new dependency — the reason the task is supervised).
- Configuration: both Azure variables must exist in the local `backend/.env` and in every
  environment's SOPS-encrypted `.env` (`BACK_DOT_ENV_ENC`, decrypted by `deploy-unified.yml` before
  `test` and `test:e2e`). The wired adapter fails closed at construction, so the backend does not boot
  without them.
- Cost: every `analyze` call is a paid Azure request; `queryFields` is a paid add-on sent only when
  extra fields are requested. The free F0 tier throttles and reads only the first two pages.
- Security surface: secrets in env/SOPS and invoice data sent to a third party → `/security-review`
  runs before the final verification gate.
