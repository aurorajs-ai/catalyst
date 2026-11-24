Backlog task: T-267 (milestone m-18) · tier Complex · path sdd

## Why

In the purchase invoice review, a credit line (COMMISSION −13.18) carrying VAT 10 % with a read tax
amount of −1.32 ends `TAX_UNMATCHED`: the tax matching (BR-BPP-PURCHASE-INVOICE-HEADER-010) reads
any negative amount as a withholding, so VAT is never a candidate. The document sums
(BR-BPP-PURCHASE-INVOICE-HEADER-012) subtract the absolute value of a withholding, which gives the
wrong total as soon as the base is negative. Evidence: invoice 123 (Corvela, Int Agen Canarias) in
the development database.

Separately, the line tax selector shows 18 flat options sorted by name. Measured in the browser for
a Spanish purchase catalog: 5 IGIC options first, the withholdings (IRPF/RENTAL) at positions 6–11,
VAT last, with a visible window of about 7 rows, so withholdings hide behind the scroll. Each label
also repeats the percentage the catalog name already carries ("ES — IRPF 15% (purchases) (15%)").

## What Changes

- **Sign model (D1).** The base of a tax row sets the sign; the read amount gives only the
  magnitude. A tax contributes `sign(base) × |amount|`; a withholding (categories `WITHHOLDING` and
  `RENTAL_WITHHOLDING`) contributes `−sign(base) × |amount|`, whatever sign the supplier printed.
- **Matching (D2).** A row without a stored `taxId` whose read amount (rounded to cents) has the
  OPPOSITE sign of its base only considers withholdings as candidates. Same sign, zero amount, no
  amount, or no (or zero) base considers every candidate. The base of a position tax is its line's
  `positionTotal`; the base of a breakdown row is its own `base`. No text-based tie-break: the
  IGIC 7 % / IRPF 7 % tie of the Canary Islands stays `TAX_AMBIGUOUS`.
- **Sums (D3).** `businessPartnerPortalPurchaseInvoiceTaxContribution` receives the row base and
  applies D1. Its two callers — the tax validation (rule 3) and the review derivation (`taxAmount`
  and `totalAmount`) — get the fix together. Unmatched or ambiguous rows, and stored taxes absent
  from the catalog, keep adding their amount as read. Rule 2 (row amount, magnitudes) and
  `deduce-breakdown-tax-rate` are unchanged.
- **Grouped selector (D4).** The line tax selector groups its options by the catalog's fiscal tax
  group, with the group name from the catalog data as the section header. No hard-coded group
  mapping in the frontend.
- **Label (D5).** Each option shows the catalog tax name only; the frontend stops appending
  " (n%)".
- **Shared component (D6).** `au-multiple-search-select` gains OPTIONAL grouping built on the
  Spartan `HlmComboboxGroup` / `HlmComboboxLabel` already in `libs/ui/combobox`. Without groups,
  its rendering and output are identical for every existing usage. Its story documents the new
  option.

Out of scope: a text-based tie-break between taxes of the same rate, renaming the seeded tax names
(catalog data the client edits), and the empty display of an unmatched read tax in the selector
field.

## Capabilities

### New Capabilities

- `business-partner-portal-purchase-invoice-tax-validation`: the sign rules of the purchase invoice
  tax validation — which candidates a tax row considers depending on the signs of its amount and
  its base, and what each row contributes to the total check.
- `multiple-search-select`: the optional grouping of the shared `au-multiple-search-select`
  component, and the guarantee that an ungrouped usage renders and emits as before.

### Modified Capabilities

- `business-partner-portal-purchase-invoice-review`: the line tax selector groups its options by
  fiscal tax group and labels them with the catalog name only; the derived total signs every
  breakdown row by its base.

## Business rules affected

### Existentes

- deroga BR-BPP-PURCHASE-INVOICE-HEADER-010 — una cuota negativa ya no significa retención: la casación compara el signo de la cuota con el de su base, y solo el signo contrario limita los candidatos a retenciones.
- mantiene BR-BPP-PURCHASE-INVOICE-HEADER-011 — sigue comparando magnitudes; solo se actualiza su asunción a verificar sobre quién atrapa un signo equivocado (no cambia ni el enunciado ni los casos).
- deroga BR-BPP-PURCHASE-INVOICE-HEADER-012 — la aportación de una fila del desglose al total la fija el signo de su base: una retención resta |cuota| con base positiva y suma |cuota| con base negativa (abono).
- mantiene BR-BPP-PURCHASE-INVOICE-HEADER-018 — delega el signo de cada fila en BR-BPP-PURCHASE-INVOICE-HEADER-012 (caso 8) y llama a la misma función de aportación, así que hereda el nuevo modelo sin cambiar su enunciado (resolución c: sin conflicto real).

### Nuevas

- en `business-partner-portal/purchase-invoice-header` — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-010: cada impuesto leído se casa con el catálogo fiscal por porcentaje, territorio y posición fiscal; una fila cuya cuota tiene el signo contrario al de su base solo casa con retenciones; sin casar o ambiguo manda la factura a revisión.
- en `business-partner-portal/purchase-invoice-header` — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-012: la suma de las líneas debe igualar el subtotal, y el subtotal más la aportación de cada fila del desglose (impuesto signo(base) × |cuota|, retención −signo(base) × |cuota|) debe igualar el total, dentro de la tolerancia de la sociedad.

## Harness rules applicable

- HR-ACL-001 COMPLY — the changed functions keep their types from `@api/graphql.js` and the purchase-tax port DTO; no `as unknown as` in backend or frontend.
- HR-BARRELS-002 COMPLY — the purchase-tax reader stays consumed through its `@bridges` port barrel; no adapter is imported from a module barrel.
- HR-BARRELS-004 COMPLY — new imports (the grouped option type, the Spartan group and label directives) go through module barrels (`@aurora/components`, `@spartan-ng/helm/combobox`).
- HR-CODEGEN-001 COMPLY — no generated file changes shape; the tax-rules function, the review derivation, the review data-access files and the shared component are hand-written and edited in place.
- HR-PERSISTENCE-001 COMPLY — no write path changes: the derivation stays a pure function and the save keeps its `Obj.diffAtomic` header delta.
- HR-FLOWS-001 COMPLY — no transport or handler changes; preview and save keep calling the same derivation.
- HR-PORTS-001 COMPLY — `au-multiple-search-select` gains a presentational input only; no dependency from `@aurora` towards app or BC code.

## Impact

- Backend: `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts`
  (`candidatesOf`, `businessPartnerPortalPurchaseInvoiceTaxContribution`, rule 3 call) and
  `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts`
  (`taxAmount` call), with their specs. The exported contribution function changes signature (adds
  the base); both callers are in this change.
- Frontend shared component: `frontend/src/@aurora/components/multiple-search-select/` (component,
  spec, story, barrel) — additive, optional.
- Frontend review screen: `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/`
  (`readPurchaseTaxCatalog` requests the tax group relation, `taxOptionOf` and the option ordering in
  `purchase-invoice-review.derive.ts`, `taxOptions` in the form, the lines grid input type) and their
  specs.
- Catalog: `blueprint/business-partner-portal/business-rules/purchase-invoice-header.md` — derogation of
  -010 and -012 and their replacements via `/business-rules:promote` after archive; an
  assumption bullet of -011 updated in place.
- No API, schema, migration or seed change. Stored invoices are not rewritten: an invoice already
  in review keeps its trace; the new rules apply on the next identification run, preview or save.
