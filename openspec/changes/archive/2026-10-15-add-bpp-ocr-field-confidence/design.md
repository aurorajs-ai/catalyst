## Context

See proposal.md (Why) for the motivation. Current state that shapes the approach:

- The port types (`backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts`)
  define `Header`, `Address`, `Line`, `Tax` with scalar `T | null` values and no confidence; only
  `Classification.confidence` and `ExtraField.confidence` exist. The only implementation is the Azure
  adapter (`BusinessPartnerPortalAzureInvoiceOcrService`, bound in
  `backend/src/@config/business-partner-portal/business-partner-portal.providers.ts`). There are no
  fakes: consumer specs build result literals by hand.
- The Azure mapper (`azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.ts`)
  reads every value through scalar helpers (`readString`, `readDate`, `readAmount`, inline
  `Quantity`, `parseRate`) that drop `field.confidence`, although the structural Azure field type
  already declares `confidence?: number`.
- The extraction mapper (`shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts`)
  builds the invoice rows and, from the SAME objects, the `extractedData` snapshot
  `{ header, positions: { position, taxes }[], taxBreakdowns }`. The create-from-extraction service
  spreads `mapped.header`, each `position`, each position `tax` and each `breakdown` straight into the
  create services, so any key added to those objects would reach the inserts.
- Readers of `extractedData` (`purchase-invoice-header/shared/services/*review-context.service.ts`,
  the frontend through a JSON scalar) pick fields by name; an added sibling key is invisible to them.
- Step 2 (T-276) runs after supplier identification, which runs after the invoice is created (event
  flow), so the invoice and its snapshot exist when step 2 needs the confidence.

## Goals / Non-Goals

**Goals:**

- Per-field confidence travels from the SDK to the port result and from the port result to
  `extractedData`, typed so that a value field without its confidence does not compile.
- Zero behavior change for every current consumer (rows written, classification, extra fields, event
  payload, review readers, `ocrData`).

**Non-Goals:**

- Using the confidence anywhere (thresholds, step 2 selection, UI): that is T-276 and later.
- Changing the `classification.confidence` / `extraFields[].confidence` convention (absent → 0).
- Confidence for `tables` or for the classification beyond what exists.
- The Anthropic adapter on branch `task/T-271` (see Risks).

## Decisions

### D1 — Port shape: a sibling `confidence` object per entity, derived from its keys

`Header`, `Line` and `Tax` each gain `confidence`, an object with one key per value field of the
entity and values `number | null` (0..1; `null` = the OCR gave none). The confidence type is derived
from the entity type with a mapped type over its value keys (excluding `confidence` itself), so adding
a value field without a confidence is a compile error, not a silent gap.

The supplier address is one nested object on `Header`, and Azure gives ONE confidence for
`VendorAddress`, so `header.confidence.supplierAddress` is a single `number | null` (the mapped type
maps every key, nested object or not, to `number | null`). `Address` gets no confidence object of its
own: a per-part confidence would repeat the same number six times and invent a precision the provider
does not give.

Rejected alternatives:

- **B — wrap every field as `{ value, confidence }`.** Breaks about twenty scalar reads in the
  extraction mapper, `reconcile-invoice-line-amounts`, `deduce-breakdown-tax-rate`,
  `create-from-extraction` and their specs, for no gain to any current consumer; it contradicts goal 2.
- **C — a flat `Result.fieldConfidence` map keyed by string paths** (`'lines[2].unitPrice'`). Loses
  typing (a typo is a silent `undefined`) and locality (a line's confidence lives away from the line).

### D2 — Azure adapter: copy `field.confidence` exactly; absent → `null`

Each value keeps its current reader; the confidence of the same source field is read beside it as
`field?.confidence ?? null`, with no rounding and no default. A value that comes out `null` (the field
was absent, or present without a usable value) gets confidence `null`, so a confidence never describes
a value that does not exist. Edge cases:

| Port value | Confidence source |
| --- | --- |
| `header.supplierAddress` (all parts) | `VendorAddress.confidence`; `null` when the address is `null` |
| `header.currencyCode` | `CurrencyCode.confidence` when the value came from `CurrencyCode`; `InvoiceTotal.confidence` when it fell back to `InvoiceTotal.valueCurrency.currencyCode`; else `null` |
| `line.quantity` | `Quantity.confidence` |
| `line.taxRate` | `TaxRate.confidence`, `null` when `parseRate` yields `null` |
| `tax.rate` | `Rate.confidence`, `null` when `parseRate` yields `null` |
| `tax.taxableAmount` | always `null`: Azure never sends a base, the value is hard-coded `null` |
| `tax.taxAmount` | `Amount.confidence` |

`classification` and `extraFields` are untouched (D4). HR-ACL-001: the confidence is read from the
structural `BusinessPartnerPortalAzureField` type field by field; no cast.

### D3 — Persistence: `purchase-invoice-header.extractedData`, in Aurora field names

The snapshot is the place step 2 can read after the invoice exists, and step 2's field dictionary
(PRD decision 5) speaks Aurora names. Shape A applied to every snapshot row:

- `extractedData.header.confidence` — keys of the header fields the mapper writes.
- `extractedData.positions[i].confidence` — keys of the position row (sibling of `position` and
  `taxes`, as the owner set it).
- `extractedData.positions[i].taxes[j].confidence` — `{ percentage }`. Shape A applied to the
  position-tax row; without it the line's `TaxRate` confidence would be lost, and step 2 needs it.
- `extractedData.taxBreakdowns[i].confidence` — keys of the breakdown row.

Rule for every key: a value copied from an OCR value carries that value's confidence; a value the
mapper computes, deduces or sets without reading (constants, foreign keys, converted amounts) carries
`null`; a value the OCR did not read carries `null`.

| Aurora field | Confidence |
| --- | --- |
| header `supplierLegalName`, `supplierTin`, `legalEntityTin`, `supplierInvoiceNumber`, `invoiceDate`, `dueDate`, `currencyCode`, `subtotal`, `taxAmount`, `totalAmount` | the OCR header key they come from (`supplierName`, `supplierTaxId`, `customerTaxId`, `invoiceNumber`, `invoiceDate`, `dueDate`, `currencyCode`, `subtotal`, `totalTax`, `total`) |
| header `supplierAddressLine1/2`, `supplierCity`, `supplierPostalCode`, `supplierProvince`, `supplierCountryCode` | `confidence.supplierAddress` when the column has a value; `null` when it is `null` (including a country that is not an alpha-2 code) |
| header `discountAmount`, `paidAmount`, `legalEntityId` | `null` (set, not read) |
| position `positionNumber`, `discountPercent`, `discountAmount` | `null` (set, not read) |
| position `description`, `quantity`, `unitPrice` | the line's confidence for that key |
| position `subtotal` | `null` when computed as quantity × unitPrice; the line's `amount` confidence when the printed amount stands in |
| position `positionTotal` | the line's `amount` confidence when the reconciliation reads `AS_READ` or `UNMATCHED`; `null` when `TAX_INCLUSIVE` converted it (BR-BPP-SUPPLIER-DOCUMENT-018) |
| position tax `percentage` | the line's `taxRate` confidence when it came from the line; `null` when deduced |
| breakdown `percentage`, `base` | the tax's `rate` / `taxableAmount` confidence; `null` when deduced (BR-BPP-SUPPLIER-DOCUMENT-016) |
| breakdown `amount` | the tax's `taxAmount` confidence |

The snapshot is built from NEW row objects (`{ ...row, confidence }`) and `BusinessPartnerPortalPurchaseInvoiceExtractedData`
gets its own row types with `confidence`; `mapped.header`, `mapped.positions` and `mapped.taxBreakdowns`
stay exactly as today, so the create-from-extraction spreads insert no unknown key. The header
confidence keys are derived from the header fields the mapper writes (not from the whole generated
create input, which carries optional keys the extraction never sets), so a new written field without a
confidence does not compile. The snapshot header still excludes `hasManualTaxAmounts` and
`extractedData` (BR-BPP-PURCHASE-INVOICE-HEADER-017, case 2).

No migration and no regeneration: `extractedData` is already `jsonb` and a JSON scalar in GraphQL. The
YAML `extractedData` description and `blueprint/business-partner-portal/CONTEXT.md` gain one sentence each
on the confidence (present state only). HR-CODEGEN-001 and HR-PERSISTENCE-001: no generated file is
regenerated and no update/delta path changes; the snapshot is written only on create, in the existing
transaction.

Rejected alternatives:

- **`supplier-document.ocrData`.** It is the raw Azure-shaped provider response, write-once
  (BR-BPP-SUPPLIER-DOCUMENT-005); step 2 would couple to Azure's field names and to its JSON layout.
- **A new column.** YAML + `catalyst generate` + migration for no gain over a jsonb that already holds
  the read values, row by row.

Business rule trade-off: BR-BPP-PURCHASE-INVOICE-HEADER-017 is extended, not derogated. Its statement
(shape, writer, snapshot semantics) and its case table stay true; the new sibling rule declared in the
proposal only adds what the confidence holds and when it is `null`.

### D4 — No behavior change for existing consumers

`classification.confidence` and `extraFields[].confidence` keep "missing → 0". The worker
(`supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts`)
keeps writing `rawResponse` to `ocrData`; it changes only if compilation requires it (it does not read
header, lines or taxes). Spec literals of the result (`create-from-extraction.service.spec.ts`,
`map-invoice-ocr-result-to-purchase-invoice.function.spec.ts`, `deduce-breakdown-tax-rate.function.spec.ts`)
gain the new key so they compile; their assertions do not change.

### D5 — Test strategy (TDD)

Runner: `pnpm --filter aurora-back test src/@app/business-partner-portal/`. Test-first for both
mappers:

- Azure mapper spec (`business-partner-portal-azure-map-invoice-result.function.spec.ts`): its fixtures
  carry confidence 0.9 everywhere; the new tests give each field a DISTINCT confidence so a test fails
  if the adapter copies the wrong field's confidence or rounds it. Cases: every header key, the address
  (one value; `null` without address), currency from `CurrencyCode` and from the `InvoiceTotal`
  fallback, line keys, tax keys with `taxableAmount` `null`, a field without confidence → `null`, an
  unread field → `null`, an unparseable rate → `null`.
- Extraction mapper spec: snapshot confidence per Aurora key from distinct OCR confidences; computed
  subtotal → `null` vs printed-amount fallback → amount confidence; `TAX_INCLUSIVE` → `positionTotal`
  `null`; deduction → breakdown `percentage`/`base` `null`, `amount` kept; constants → `null`; and the
  invoice rows (`mapped.header`, `positions`, `taxBreakdowns`) carry no `confidence` key.
- The existing suites stay green unchanged (acceptance criterion #4).

## Risks / Trade-offs

- [The Anthropic adapter on the local branch `task/T-271` (commit `86f9803e1`, not on `main`)
  implements the same port and will not compile once the port requires `confidence`] → When that
  branch integrates, its mapper emits the confidence objects, `null` wherever the model gives none
  (a model's confidence is not calibrated: PRD decision 1). No work in this change.
- [Rows extracted before this change have no `confidence` in `extractedData`] → Step 2 (T-276) must
  treat a missing confidence object like an invoice without a snapshot. Recorded here for T-276; this
  change adds no fallback.

## Migration Plan

None: no schema change, no data backfill. Deploy is a normal backend release; rollback is reverting
the commit (existing snapshots with `confidence` stay valid JSON that the readers ignore).
