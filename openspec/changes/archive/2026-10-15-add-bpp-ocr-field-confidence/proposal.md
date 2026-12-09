## Why

Step 2 of the two-step invoice extraction (PRD doc-12, decision 1; the model pass of T-276) must
re-check the fields that step 1 (Azure Document Intelligence OCR) read with low reliability. Today the
normalized OCR result drops the per-field confidence of the header, the lines and the taxes — only the
classification and the extra fields keep one — so step 2 has no score to decide which fields to
re-check, and nothing that it could read after the invoice exists.

## What Changes

- The normalized OCR result of the provider-neutral port carries a sibling `confidence` object on the
  header, on every line and on every tax entry, with one key per value field of that entity and a value
  that is a number from 0 to 1, or `null` when the OCR gave none. The confidence type is derived from
  the entity's keys, so a value field added without its confidence does not compile.
- The Azure adapter copies each field's confidence exactly as the SDK returns it (no rounding, no
  default); a field the OCR did not read, or whose value the adapter does not take from the OCR, gets
  `null`.
- The extraction mapper stores the per-field confidence in `purchase-invoice-header.extractedData`,
  next to each value, in Aurora field names: `header.confidence`, `positions[i].confidence`,
  `positions[i].taxes[j].confidence` and `taxBreakdowns[i].confidence`. A value the mapper computes
  instead of copying from the OCR gets `null`. The rows written to the invoice tables do not change.
- The `extractedData` field description in the YAML and the BC `CONTEXT.md` describe the confidence
  (documentation only: no regeneration, no migration).
- No current consumer changes behavior: `classification.confidence` and `extraFields[].confidence` keep
  their convention (absent → 0), the invoice rows, `supplier-document.ocrData` and the review readers of
  `extractedData` read exactly what they read today.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `business-partner-portal-invoice-ocr`: the normalized result adds the per-field confidence of the
  header, the lines and the taxes, and the Azure adapter fills it from the SDK.
- `business-partner-portal-purchase-invoice-review`: the `extractedData` snapshot written by the
  pipeline adds the per-field confidence next to each extracted value.

## Business rules affected

- BR-BPP-PURCHASE-INVOICE-HEADER-017 — `extiende`: the snapshot keeps its shape, its writer and its
  write-once-with-the-invoice semantics; it gains a sibling `confidence` per row. The extension is
  declared as a new sibling rule below.
- BR-BPP-SUPPLIER-DOCUMENT-005 — `mantiene`: `ocrData` stays the raw, write-once provider response;
  the confidence is not added to it.
- BR-BPP-SUPPLIER-DOCUMENT-006 — `mantiene`: classification keeps using `classification.confidence`
  with its current convention; the new per-field confidence plays no part in it.
- BR-BPP-SUPPLIER-DOCUMENT-013 — `mantiene`: the extraction still writes the same header, positions,
  taxes and breakdown rows.
- BR-BPP-SUPPLIER-DOCUMENT-016 — `mantiene`: the breakdown rate deduction is unchanged; a deduced
  percentage and base have `null` confidence in the snapshot.
- BR-BPP-SUPPLIER-DOCUMENT-018 — `mantiene`: the line amount reconciliation is unchanged; a converted
  net amount has `null` confidence in the snapshot.
- BR-BPP-PURCHASE-INVOICE-HEADER-015 — `mantiene`: the `extracted` event payload keeps
  `extraFields` with their confidence as today.
- BR-BPP-PURCHASE-INVOICE-HEADER-018 — `mantiene`: the review still reads the total from `extractedData` by field name; the new key is not read.
- BR-BPP-PURCHASE-INVOICE-HEADER-020 — `mantiene`: the review still reads the breakdown rows from `extractedData` by field name; the new key is not read.

### Nuevas

- en `business-partner-portal/purchase-invoice-header` — `extractedData` guarda junto a cada valor extraído la confianza del OCR por campo (de 0 a 1), copiada tal cual, y `null` cuando el OCR no la dio, no leyó el valor o el valor lo calcula el mapeo

## Harness rules applicable

- HR-ACL-001 — COMPLY: the Azure adapter reads `confidence` from the structural Azure field type it
  already maps field by field; no `as unknown as` cast is introduced.
- HR-BARRELS-004 — COMPLY: the new confidence types live in the existing port types file and travel
  through the `shared` barrel the adapter already imports from; no new deep-path import across
  modules.
- HR-CODEGEN-001 — COMPLY: the only generated artifact touched is the YAML field description; nothing
  is regenerated, and no generated file is edited.
- HR-PERSISTENCE-001 — COMPLY: no update handler or delta computation changes; `extractedData` is
  written only on create, in the existing transaction.
- HR-FLOWS-001 — COMPLY: no protocol flow is added or restructured.
- HR-BARRELS-002 — COMPLY: no `@bridges` module is touched.

## Impact

- Backend, `business-partner-portal` BC only:
  - `shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts` (port types).
  - `azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.ts` and its spec.
  - `shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts`
    (`BusinessPartnerPortalPurchaseInvoiceExtractedData` and the snapshot it builds) and its spec.
  - Hand-built OCR result literals in specs that must carry the new key to compile
    (`create-from-extraction.service.spec.ts`, `deduce-breakdown-tax-rate.function.spec.ts`).
- Documentation: `blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml` (`extractedData`
  description) and `blueprint/business-partner-portal/CONTEXT.md`.
- No database migration, no GraphQL schema change (`extractedData` is a JSON scalar), no frontend
  change, no new dependency.
- Integration risk: the Anthropic adapter on the unmerged branch `task/T-271` implements the same port
  and must emit the new confidence objects when it integrates.
