## Context

See proposal.md (Why) for motivation and specs/ for the behavior contract.

Current state that shapes the approach:

- No OCR client exists in `backend/src` or `packages/`. `openai` is declared in `backend/package.json`
  but unused (it belongs to T-167, not here).
- The repo already has one intra-BC hand-wired provider: `storage-account` (`@app/storage-account/azure/`,
  `@config/storage-account/`, `storage-account-azure-sdk-isolation.spec.ts`). It is the reference
  implementation for `catalyst-provider-composition`. One difference matters: there Azure is the
  UNWIRED provider (Local is wired), here Azure is the WIRED and only provider.
- `business-partner-portal` already has a hand-written `shared/` barrel
  (`BusinessPartnerPortalIamProvisioningService`) registered in the `#region customizations` of the
  generated `@api/business-partner-portal/business-partner-portal.module.ts`.
- Decimal amounts in this BC are `decimal` columns (e.g. `[12, 2]` for invoice totals, `[10, 4]` for
  line quantity) exposed as `number` (`GraphQLFloat`) in TypeScript. The FieldSchema `decimal` handler
  validates the digit count WITHOUT rounding, so a writer rounds to the column scale before persisting.
- The deploy workflow (`.github/workflows/deploy-unified.yml`, lines ~108-119) decrypts the
  per-environment SOPS `.env` (`BACK_DOT_ENV_ENC`) and then runs `test` and `test:e2e`.

### Spike evidence (API 2024-11-30, `prebuilt-invoice`, 6 invoices + 2 non-invoices)

| Measurement | Result |
| --- | --- |
| `documents[0].docType` / `documents[0].confidence` | `'invoice'` / `1` for ALL 8 documents, both non-invoices included → document confidence cannot classify |
| `InvoiceId`, `InvoiceTotal`, `InvoiceDate` | present in 6/6 invoices, absent in 2/2 non-invoices |
| Other header fields | `VendorTaxId` missing in 1 invoice; `CustomerTaxId` missing in 1 invoice; `VendorName` present in 1 non-invoice (0.58) → none of them can classify |
| Min of the three confidences | invoices: 0.93, 0.94, 0.70, 0.81, 0.35, 0.95; non-invoices: 0 |
| `queryFields` on a field that does not exist | fabricates values at confidence 0.31–0.70; a genuine empty is confidence 0 and no content |
| `queryFields` field naming | `ReservationNumber` returned the real header booking number at 0.96–0.97 and empty where absent; Spanish `Localizador` returned wrong values |
| `queryFields` per-line values | impossible: always one string per document; list-style names return empty or junk |
| Real vs fabricated confidence | overlap (0.682 real per-line first value vs 0.678 fabricated) → no product threshold can be fixed |
| Per-line `LOCALIZADOR` column | present in `analyzeResult.tables` (24 rows in one table for a 29-item invoice; the rest on page 2); NOT in prebuilt `Items` |
| Free F0 tier | throttles (HTTP 429) and processes only the first 2 pages; production needs a paid tier; polling handles 429 |

## Goals / Non-Goals

**Goals:**

- A port that T-146/T-147/T-167 can inject today and that survives a provider swap unchanged.
- Keep the Azure SDK physically confined to one submodule plus the composition point.
- Keep the provider-specific rules (classification, extra-field limit) in the adapter, one place each.

**Non-Goals:**

- Retry/backoff policy beyond the SDK poller (the queue job in T-146 owns retries).
- Any decision derived from confidences (thresholds, review routing) — consumers own it.
- Header-field confidences in the normalized result: no consumer needs them today (T-146 thresholds
  use the classification confidence; the raw response keeps every per-field confidence for traceability).

## Decisions

### D1 — Location: port in the BC core, Azure adapter as a provider submodule (owner decision)

```
backend/src/@app/business-partner-portal/
  shared/invoice-ocr/                                   ← port (BC core)
    business-partner-portal-invoice-ocr.service.ts        abstract class = DI token
    business-partner-portal-invoice-ocr.types.ts          neutral input/result interfaces
    index.ts                                              re-exported by shared/index.ts
  azure/                                                ← provider submodule, own barrel
    index.ts                                              NEVER re-exported by the core barrels
    infrastructure/
      business-partner-portal-azure-invoice-ocr.service.ts (+ .spec.ts)
      index.ts
    shared/functions/
      business-partner-portal-resolve-azure-document-intelligence-credentials.function.ts (+ .spec.ts)
      business-partner-portal-azure-classify-invoice.function.ts (+ .spec.ts)
      business-partner-portal-azure-map-invoice-result.function.ts (+ .spec.ts)
      index.ts
    shared/index.ts
  business-partner-portal-azure-sdk-isolation.spec.ts
backend/src/@config/business-partner-portal/
  business-partner-portal.providers.ts (+ .spec.ts)
  index.ts                                              re-exported by @config/index.ts
```

Rationale: OCR is product of the supplier portal, as opposed to the client-specific extension (PRD line
29); it is tightly bound to the portal and has a single consumer BC today. Extracting it to its own BC
later is allowed when a second BC needs it. The adapter implements its OWN BC's port, so every import
stays within `@app/business-partner-portal` and HR-BRIDGES-002 is honored by construction (no cross-BC
dependency exists to route through `@bridges`). HR-PORTS-001 does not govern (no `@aurora` path); the
intra-BC shape follows `catalyst-provider-composition`. Consumers import the port through the
`shared` barrel and `@config` imports the adapter through the `azure/` barrel (HR-BARRELS-004).

Alternatives rejected by the owner: a new top-level BC for OCR (no second consumer — YAGNI); a
`@bridges` port (there is no cross-BC dependency).

### D2 — Port surface

One method:

```ts
export abstract class BusinessPartnerPortalInvoiceOcrService {
  abstract analyze(input: BusinessPartnerPortalInvoiceOcrInput): Promise<BusinessPartnerPortalInvoiceOcrResult>;
}
// input: { content: Buffer; extraFieldNames: readonly string[] }
```

The input carries only the bytes and the extra field names: the provider detects PDF/JPG/PNG from the
content, and no consumer needs anything else today. Result interfaces are flat (one level, nested
objects in their own interface): `…Result`, `…Classification`, `…Header`, `…Line`, `…Tax`,
`…ExtraField`, `…Table`, `…TableRow`. `rawResponse` is typed as an opaque JSON object
(`Record<string, unknown>`), never as an SDK type (AC#3). No `as unknown as` double cast anywhere in
the mapping (HR-ACL-001): the SDK output is read field by field.

### D3 — Classification rule: one pure function in the adapter (owner decision)

`businessPartnerPortalAzureClassifyInvoice(document)` with a constant at the top of its file:

```ts
const INVOICE_KEY_FIELDS = ['InvoiceId', 'InvoiceTotal', 'InvoiceDate'] as const;
```

`isInvoice` = all three fields present with content; `confidence` = `Math.min` of their confidences,
`0` when any is absent (or when `documents` is empty). Evidence: spike table above — the three fields
split 6/6 invoices from 2/2 non-invoices, and the document-level confidence is always 1.

Why the adapter and not the port: the field names are Azure's; another provider's adapter owns its own
rule. Why no threshold: the owner assigned discard/review thresholds to the consumer through key-value
(T-146 AC#3). Alternatives rejected by the owner: Azure custom classifier (training cost, extra model),
LLM classification (extra provider, cost, latency).

Note for T-146: the port's confidence is `0..1`, as the provider reports it;
`supplier-document.ocrConfidenceScore` is documented as `0.00..100.00`, so the consumer scales it.

### D4 — Extra fields: generic names, Azure `queryFields`, hard limit 20 (owner decision)

- Empty list → the request omits `features` entirely (`queryFields` is a paid add-on).
- Non-empty list → `features: ['queryFields']` and `queryFields: <names>` on API `2024-11-30`.
- More than 20 names → throw BEFORE any network call:
  `Azure Document Intelligence accepts at most 20 query fields per request; received <n>.`
  No silent splitting into several paid calls.
- Output: for each requested name, in request order, the field under `documents[0].fields[<name>]` is
  returned when it has non-blank content (`{ name, value: content, confidence }`); a field with no
  content (Azure reports confidence 0 and no content) is omitted.
- No threshold, no synonym grouping: the spike shows fabricated values (0.31–0.70) overlapping real
  ones (0.678 vs 0.682), so any threshold is a client decision (T-167). The port knows nothing about
  "locator" or any client field (PRD F5).

### D5 — Tables in neutral form (owner decision)

Per-line client values (e.g. a `LOCALIZADOR` column) exist only in `analyzeResult.tables`; prebuilt
`Items` does not carry them, and `queryFields` cannot return per-line values. Without tables in the
normalized result, T-167 would have to parse Azure's raw JSON and couple itself to Azure.

Mapping of each `DocumentTableOutput`: `columnCount` as is; `pageNumbers` = sorted distinct
`boundingRegions[].pageNumber` of the table (cheap, already in the response); `rows` = one entry per
`rowIndex`, `cells` = `columnCount` strings in column order, the cell `content` placed at its
`columnIndex` and `''` for positions not covered by any cell (a spanning cell's text sits at its first
index); `isHeader` = some cell in the row has `kind === 'columnHeader'`. Azure returns a table that
continues on another page as a separate table or as one table with several bounding regions; the
mapping does not merge tables — it reports what Azure returned, with its pages.

### D6 — Header, lines and taxes mapping (Azure invoice schema)

| Normalized | Azure field (`documents[0].fields`) | Value read |
| --- | --- | --- |
| `supplierTaxId` / `supplierName` | `VendorTaxId` / `VendorName` | `valueString` |
| `customerTaxId` | `CustomerTaxId` | `valueString` |
| `invoiceNumber` | `InvoiceId` | `valueString` |
| `invoiceDate` / `dueDate` | `InvoiceDate` / `DueDate` | `valueDate` (`YYYY-MM-DD`) |
| `paymentTerms` | `PaymentTerm` | `valueString` |
| `currencyCode` | `CurrencyCode`, else `InvoiceTotal.valueCurrency.currencyCode` | string |
| `subtotal` / `totalTax` / `total` | `SubTotal` / `TotalTax` / `InvoiceTotal` | `valueCurrency.amount` |
| lines | `Items.valueArray[].valueObject`: `Description`, `Quantity`, `UnitPrice`, `Amount`, `TaxRate` | string / `valueNumber` / `valueCurrency.amount` / `valueCurrency.amount` / rate |
| taxes | `TaxDetails.valueArray[].valueObject`: `Rate`, `Amount` | rate / `valueCurrency.amount` |

Measured in the spike responses (6 invoices): `TaxDetails` rows carry only `Amount` and, when present,
`Rate` — `NetAmount` never appeared, so the neutral tax entry's taxable amount is `null` with Azure.
`Amount` is `type: currency` with `valueCurrency: { amount, currencyCode, currencySymbol? }`. Rates are
ALWAYS `type: string`, with noise around the number: `"21%"`, `"21%:"`, `"0%[1]"`. `Rate` was absent in
2 of 4 `TaxDetails`, and `Items[].TaxRate` appeared in 1 of 6 invoices (`"0%[1]"`).

Rules: a missing field or value → `null` (never `0` or `''`). A rate is parsed from its LEADING number
(`"21%:"` → `21`, `"0%[1]"` → `0`, `"21,00 %"` → `21`); a rate with no leading number → `null`. The
inline fixtures in the specs reproduce these value kinds and these three measured rate strings with
fictitious surrounding data.

Money/decimal representation: `number`, consistent with the BC (`decimal` columns surfaced as
`GraphQLFloat`/`number`). Azure delivers amounts as JSON numbers, so a string or decimal-library type
would add no precision the source does not have. The port does not round: it reports what was read.
The writer (T-147) rounds to each column's scale before persisting, because the FieldSchema `decimal`
handler rejects excess digits instead of rounding.

### D7 — Credentials from SOPS env, fail-closed (owner decision)

`businessPartnerPortalResolveAzureDocumentIntelligenceCredentials(): { endpoint: string; key: string }`
in `azure/shared/functions/`, same shape as `storage-account-resolve-azure-credentials.function.ts`:
reads `AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT` and `AZURE_DOCUMENT_INTELLIGENCE_KEY`, throws naming the
missing variable when blank, never puts a value in the message. Called by the adapter constructor,
which builds the client once (`DocumentIntelligence(endpoint, { key })`).

Why not key-value: key-value is writable through the API; whoever can redirect the endpoint receives
every invoice plus the key (exfiltration). SOPS keeps both out of any runtime write path.

Consequence: the adapter is WIRED, so Nest constructs it at boot and a missing variable stops the
backend. Both variables must be in the local `backend/.env` and in every environment's encrypted
`.env` before this merges — `deploy-unified.yml` runs `test:e2e` (which boots the app) right after
decrypting it.

### D8 — SDK choice (owner decision)

`@azure-rest/ai-document-intelligence` `^1.1.0` (current `latest` on npm, verified 2026-09-29): the v4
REST client for API `2024-11-30`, the only one exposing `features`/`queryFields`
(`AnalyzeDocumentFromStream` query parameters). `@azure/ai-form-recognizer` targets older API versions
without `queryFields`. Call path: `client.path('/documentModels/{modelId}:analyze', 'prebuilt-invoice')
.post({ body: { base64Source }, queryParameters })`, `isUnexpected` → throw with the service error code
and message (never the key), `getLongRunningPoller(...).pollUntilDone()`; the SDK poller handles 429.

### D9 — Composition point and guard specs

`businessPartnerPortalProviderBindings: Provider[] = [{ provide: BusinessPartnerPortalInvoiceOcrService,
useClass: BusinessPartnerPortalAzureInvoiceOcrService }]` in
`@config/business-partner-portal/business-partner-portal.providers.ts`, re-exported from
`@config/index.ts`, imported by the module as `@config/business-partner-portal/index.js` (the bare
`@config` specifier does not resolve) and spread into `providers:` inside `#region customizations`
(HR-MODULES-001, HR-CODEGEN-001: the generated module is edited in place).

Adaptation of the skill's guard specs to "Azure is the wired provider":

- SDK-isolation spec (`business-partner-portal-azure-sdk-isolation.spec.ts`): `vi.mock` of
  `@azure-rest/ai-document-intelligence` that throws; dynamic `import()` of
  `@app/business-partner-portal/index.js` and `@app/business-partner-portal/shared/index.js` must
  resolve. `@config/business-partner-portal` is deliberately NOT in this spec: it wires Azure, so it
  must reach the SDK. Observed failing once (temporarily re-export `azure/` from `shared/index.ts`)
  before being trusted.
- Composition-point spec: the token binds by `useClass` to `BusinessPartnerPortalAzureInvoiceOcrService`;
  constructing it with both variables set to fictitious values does not throw; constructing it with
  the key removed throws naming the key. (The skill's "no other-provider env" case does not exist —
  there is no other provider.)

### D10 — Test strategy (TDD, Complex tier)

Runner: `pnpm --filter aurora-back test` (task test command). Scoped runs use `npx vitest run <path>`
from `backend/`: `pnpm --filter aurora-back test -- <path>` does NOT scope (the `--` is duplicated and
the whole suite runs — measured in T-199). Test-first for every hand-written file.

- No data files in the repo. Adapter specs define reduced response objects INLINE in the `.spec.ts`,
  with the REAL shape measured in the spike and FICTITIOUS values (no personal data: invented tax ids,
  names and amounts).
- Pure functions (classification, mapping, credentials) are tested directly. The adapter service is
  tested with the SDK module mocked at its boundary (client `path().post()`, `isUnexpected`,
  `getLongRunningPoller`), asserting what the adapter SENDS (features/queryFields present or absent,
  no call above 20) and what it RETURNS from a given response — never asserting the mock's own output.
- Cases: invoice with the three fields; non-invoice (`documents[0]` with no fields, confidence 1, docType
  `invoice`); missing `InvoiceDate` → 0; extra field with content vs empty (confidence 0) vs fabricated
  low-confidence value (returned); >20 extra fields → error and no call; exactly 20 → one call; table
  spanning pages → neutral tables; header/lines/taxes mapping, including a `null` for an absent field
  and a text rate parsed to a number.
- Each test must fail if the logic it covers breaks (e.g. replacing `Math.min` with the first
  confidence, or dropping the empty-content filter, turns a test red).

## Risks / Trade-offs

- [The wired adapter blocks boot when an environment lacks the variables] → the tasks add both
  variables to the local `.env` and to every environment's encrypted `.env` before the PR merges;
  the failure is loud and names the variable (fail-closed is the chosen behavior, not a net).
- [F0 tier reads only two pages and throttles] → production uses a paid tier (operational decision
  outside the code); the SDK poller absorbs 429 during polling.
- [Azure changes the invoice schema or field value kinds] → mapping is localized in one function with
  tests pinned to the measured shapes; the raw response is kept for reprocessing.
- [`queryFields` fabricates values] → the port reports confidences without judging them; the client
  extension decides (T-167).
- [Invoice data leaves the tenant to a third party] → covered by the client's Azure subscription
  choice; `/security-review` runs on the diff (secrets, outbound data, error messages).
- [The packager copies `src/@config/**` verbatim while excluding `src/@app/**`] → the new
  `@config/business-partner-portal/` lands in the scaffold template with unresolvable `@app` imports,
  the same pre-existing status as `@config/storage-account/`; no packager change in this change.

## Migration Plan

1. Add `AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT` / `AZURE_DOCUMENT_INTELLIGENCE_KEY` to every environment's
   SOPS `.env` (re-encrypt and update `BACK_DOT_ENV_ENC`) and to the local `backend/.env` BEFORE merge.
2. Merge; the next deploy installs the dependency and boots with the adapter wired.
3. Rollback: revert the PR (the port has no consumer until T-146 merges); the variables can stay.
