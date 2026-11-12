## Why

Azure Document Intelligence reads the IAG7 supplier invoices badly: on a 26-invoice reference it got
141/234 fields right, detected 0/5 agency commissions, reads only 2 pages on its free tier, and its
per-field confidence does not separate good reads from bad ones. Claude Haiku 5.5 got 222/234 fields
and 5/5 commissions at about 0.002 $ per invoice, and Claude Sonnet 5.5, run only on the invoices a
code check marks as doubtful, reconciled their figures from 51/63 to 60/63 (doc-15, Backlog task
T-392). This change replaces step 1 with Haiku and extends step 2 so Sonnet reconciles doubtful
invoices, always under human review.

## What Changes

- **BREAKING** Step 1 of the extraction reads the document with a Claude model (key-value
  `businessPartnerPortal.documentExtraction.model`, seeded `claude-haiku-5-5`) through the existing
  OCR port. The result has no per-field confidence and no tables; it carries a model classification
  `{ isInvoice, needsReview, reviewReason }`, the extra fields as `{ name, value }` and the reader
  `{ model, promptVersion }`. `supplier-document.ocrData` stores `{ reader, reading }`.
- **BREAKING** Azure is removed: the `azure` submodule, its SDK isolation spec, the
  `@azure-rest/ai-document-intelligence` dependency, the `AZURE_DOCUMENT_INTELLIGENCE_*` variables of
  the package manifest, the 20-extra-field limit and the fallback that took the supplier CIF from the
  document text.
- **BREAKING** Per-field confidence is removed: `supplier_document.ocr_confidence_score`, the
  confidences of the `extractedData` snapshot and of the step 2 trace, and the three threshold
  key-values (`documentExtraction.discardThreshold`, `documentExtraction.doubtThreshold`,
  `extractionStepTwo.confidenceThreshold`) from the seed and from existing databases.
- A pure doubt check classifies the document: not an invoice → `NOT_INVOICE`; the model asked for
  review, a missing number, date or total, or |subtotal + tax − total| > 0.01 → `DOUBTFUL` with its
  reasons stored in `extractedData.doubtReasons`; otherwise `INVOICE`.
- Step 2 keeps its port, adapter, worker and batch mode, and adds a reconciliation in the same Sonnet
  call (`claude-sonnet-5-5`) for a doubtful invoice: actions with literal evidence fragments and a
  declared operation, which code checks arithmetically before applying. It runs once per invoice;
  reprocess calls the model only for a profile field never read for that invoice.
- A doubtful invoice always goes to step 2, with or without a concluded supplier, and then always to
  `IN_REVIEW` with `DOUBTFUL_DOCUMENT`, with the reconciled values already written.
- New column `purchase_invoice_header.doubt_accepted_at`, stamped by **Accept review**; afterwards no
  return to the flow asks for a reconciliation nor sends the invoice back to review for doubt.
- **BREAKING** `purchase_invoice_header.discount_amount` is dropped: a global discount or commission
  is a negative line with its own tax. Line `discountPercent` / `discountAmount` stay at 0.
- A new trace `EXTRACTION_STEP_TWO_RECONCILED` records the actions with their outcome, the model and
  the prompt version.
- The review screen shows the doubt reasons and the step 2 actions, with the actions whose arithmetic
  failed marked; it loses the confidence score and the header discount.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `business-partner-portal-invoice-ocr`: step 1 reads with Claude; the result loses confidence,
  tables and the provider response, gains the model classification and the reader; extra fields lose
  the paid-feature and limit rules; the prompt rules (negative commission line, tax summary) become
  requirements.
- `business-partner-portal-ocr-provider-selection`: the composition point wires the Anthropic step 1
  adapter; the Azure credential requirement is replaced by the shared Anthropic key.
- `business-partner-portal-purchase-invoice-extraction-step-two`: the decision drops low confidence
  and adds the once-per-invoice reconciliation; the reconciliation answer, its arithmetic check, its
  application and its trace; the end state of a doubtful invoice; no confidence in trace or snapshot.
- `business-partner-portal-purchase-invoice-lifecycle`: `DOUBTFUL_DOCUMENT` is set by step 2; accept
  review stamps `doubtAcceptedAt`.
- `business-partner-portal-purchase-invoice-review`: the snapshot drops confidence and gains the doubt
  reasons and the step 2 record; the preview lists the doubt reasons; the screen shows the doubt
  panel.
- `business-partner-portal-extraction-field-dictionary`: the list of computed header values no longer
  names the removed header `discountAmount`.

## Processes affected

- `business-partner-portal.review-supplier-invoice` — changes: same steps; its `rules` list replaces
  the derogated BR-BPP-PURCHASE-INVOICE-HEADER-067 with the new accept-review rule (done by
  `/business-rules:promote`, then `pnpm processes:validate`).

## Business rules affected

Every derogation is settled by a decision of doc-15 (PRD agreed with the owner on 2026-11-11/12).

- BR-BPP-SUPPLIER-DOCUMENT-014 — deroga (doc-15 decision 2: no thresholds to read; the missing or
  invalid configuration is now the step 1 model key).
- BR-BPP-SUPPLIER-DOCUMENT-025 — deroga (doc-15 decisions 1 and 2: no CIF-from-text fallback, and
  classification by the doubt check instead of thresholds).
- BR-BPP-PURCHASE-INVOICE-HEADER-023 — deroga (doc-15 decision 2: no per-field confidence in
  `extractedData`).
- BR-BPP-PURCHASE-INVOICE-HEADER-030 — deroga (doc-15 decision 2: extra fields without confidence).
- BR-BPP-PURCHASE-INVOICE-HEADER-061 — deroga (doc-15 decisions 2, 5, 6 and 7: no low-confidence
  trigger, reconciliation once per invoice, code-checked arithmetic, a doubtful invoice always ends in
  review).
- BR-BPP-PURCHASE-INVOICE-HEADER-062 — deroga (doc-15 decision 7 and Flow 3–4: a doubtful invoice
  goes to step 2 whether or not its supplier is concluded).
- BR-BPP-PURCHASE-INVOICE-HEADER-064 — deroga (doc-15 decision 2: no `DOUBTFUL_FIELD` by threshold).
- BR-BPP-PURCHASE-INVOICE-HEADER-067 — deroga (doc-15 decision 8: accept review also records that a
  person resolved the doubt).
- BR-BPP-PURCHASE-INVOICE-HEADER-018 — extiende (the preview adds the doubt-reason warning).
- BR-BPP-PURCHASE-INVOICE-HEADER-052 — extiende (through the new accept-review rule).
- BR-BPP-SUPPLIER-DOCUMENT-005, -007, -016 — mantiene.
- BR-BPP-PURCHASE-INVOICE-HEADER-017, -020, -040, -048, -050, -051, -056 — mantiene.
- BR-BPP-EXTRACTION-FIELD-001 — mantiene.

### Nuevas

- en `business-partner-portal/supplier-document` — Sustituye a -025: la extracción lee el documento
  con el modelo de key-value, guarda en `ocrData` la lectura con el modelo y la versión del prompt,
  concilia los importes de línea con los totales leídos, deja el documento con factura en `LINKED`
  y no toma el CIF del texto del documento.
- en `business-partner-portal/supplier-document` — Sustituye a -014: el modelo del paso 1 ausente o
  inválido, una negativa o una respuesta cortada hacen fallar el job sin reintentos; los campos
  adicionales salen de las definiciones activas de campos personalizados.
- en `business-partner-portal/supplier-document` — El documento se clasifica con la comprobación por
  código: `NOT_INVOICE` si el modelo dice que no es factura; `DOUBTFUL` si pide revisión, falta
  número, fecha o total, o |base + cuota − total| > 0,01; y si no, `INVOICE`.
- en `business-partner-portal/purchase-invoice-header` — Sustituye a -023 y -030: `extractedData`
  guarda los valores extraídos sin confianza, los campos extra como `{ name, value }`, los motivos de
  la duda y el registro del paso 2.
- en `business-partner-portal/purchase-invoice-header` — Sustituye a -061: el paso 2 lee solo los
  campos del perfil que nunca leyó para la factura y concilia una sola vez una factura dudosa con la
  duda abierta; esa factura termina siempre en `IN_REVIEW` con `DOUBTFUL_DOCUMENT`.
- en `business-partner-portal/purchase-invoice-header` — Una acción de la conciliación solo se aplica
  si su operación cuadra (tolerancia 0,01) y el valor guardado sigue siendo el del paso 1; la
  conciliación queda en la traza con el modelo y la versión del prompt.
- en `business-partner-portal/purchase-invoice-header` — Sustituye a -062: el final de la extracción
  pasa a `IN_REVIEW` con `EXTRACTION_FAILED`; si no, enruta: una factura dudosa con la duda abierta
  va a `EXTENDING` tenga o no proveedor concluido, y el resto a `EXTENDING` o `EXTRACTED`.
- en `business-partner-portal/purchase-invoice-header` — Sustituye a -064 (extiende -018): la
  previsualización de una factura con la duda abierta avisa de cada motivo de la duda
  (`DOUBT_REASON`).
- en `business-partner-portal/purchase-invoice-header` — Sustituye a -067: aceptar la revisión de una
  factura dudosa, además de moverla a `EXTRACTED`, guarda `doubtAcceptedAt`, y desde entonces ninguna
  vuelta al flujo pide la conciliación ni la devuelve a revisión por duda.

## Harness rules applicable

- HR-BARRELS-002 — COMPLY: the step 1 adapter lives in the `anthropic` sub-barrel beside step 2; the
  module barrel exposes only the port.
- HR-BARRELS-005 — COMPLY: new code imports through the module or sub-barrels.
- HR-CODEGEN-001 — COMPLY: column changes go through the YAML, `catalyst generate --force` and
  hunk-by-hunk `.origin` reconciliation; generated files are edited where needed.
- HR-FLOWS-001 — COMPLY: accept review keeps its single composite handler; no new flow is added.
- HR-PERSISTENCE-001 — COMPLY: step 2 writes go through the existing state mover and invoice update,
  which compute the delta with `Obj.diffAtomic`.
- HR-ACL-001 — COMPLY: the model answer is narrowed by a validated mapper with a local assertion; no
  `as unknown as` cast.
- HR-BRIDGES-004 — COMPLY: no cross-BC port or adapter is added or changed.

## Impact

- Backend `business-partner-portal`: `shared/invoice-ocr` (port types), `anthropic/` (new step 1
  adapter and request/answer functions, extended step 2 request and mapper), `azure/` (deleted),
  `supplier-document` extraction worker, `shared/purchase-invoice-extraction` (mapper, routing,
  completion), `shared/extraction-step-two` (decision, worker, reconciliation), accept-review and
  preview handlers, seed, key enum, `@config/business-partner-portal` composition point, i18n.
- Schema: drop `supplier_document.ocr_confidence_score` and `purchase_invoice_header.discount_amount`,
  add `purchase_invoice_header.doubt_accepted_at`, add trace event `EXTRACTION_STEP_TWO_RECONCILED`;
  one Drizzle migration and one tools migration that deletes the three threshold rows.
- GraphQL/REST: `ocrConfidenceScore` and header `discountAmount` leave the types and inputs;
  `doubtAcceptedAt` is added; the preview emits `DOUBT_REASON` instead of `DOUBTFUL_FIELD`.
- Frontend: supplier-document list and form, purchase-invoice review form, new doubt panel, GraphQL
  documents, i18n.
- Dependencies: `@azure-rest/ai-document-intelligence` removed from `backend/package.json` and the
  lockfile; `@anthropic-ai/sdk` already present. `ANTHROPIC_API_KEY` becomes required for step 1 too.
- Package manifest `cliter/packages/business-partner-portal.yaml`, the load-test stand-in, CONTEXT.md,
  business rules, process catalog, and the packager mirror.
- Every document now goes to the Anthropic API instead of Azure (same data-processing concern, new
  processor); the security review covers it.
