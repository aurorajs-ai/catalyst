# IAG7

## Purpose

Client-specific extensions of the supplier portal (`business-partner-portal`) for IAG7: the BTP
sender and the SFTP archiver of purchase invoices, and the custom fields agency code and locator.
The code lives in `backend/src/@app/iag7/` and `backend/src/@bridges/iag7/`; an installation spreads
its `Provider[]` bindings, and the product never imports them.

## Generic rules

The team leaves four decision tables configured in a new installation (PRD section 1.2). They are
data of the `automation` rules engine, configured from the panel (Automatización > Motor de reglas > Reglas),
with no code. Each table is one definition; each row is one rule. The columns below are the generic
part; the rows are IAG7 data, except the single row of the supplier-legal entity table.

The panel shows the definitions of one entity at a time: pick the entity first.

### Entity `BusinessPartnerPortalPurchaseInvoiceSupplierIdentification`

Evaluated in `PROCESSING` before the invoice entity, so the invoice rules already see the associated supplier.

**CIF equivalences.** An invoice whose supplier bills with a CIF other than its SAP one (for
example, a foreign subsidiary) is associated with its SAP supplier instead of being blocked without
supplier.

| Column | Kind | Field / action | Operator | Cell |
| --- | --- | --- | --- | --- |
| 1 | condition | `SUPPLIER_TIN` (CIF read on the invoice) | `EQUALS` | the CIF |
| 2 | action | `ASSOCIATE_TO_SUPPLIER` | | `supplierExternalId`: the SAP code of the supplier |

- One row per equivalence, filled by IAG7. "Stops evaluation" off.
- The target supplier must exist: suppliers arrive with the SAP synchronization, so a row can be
  saved only after it.
- Example row: `XX00000000` → `1012227`.

### Entity `BusinessPartnerPortalPurchaseInvoiceHeader`

This table (the business table) is evaluated last, in `PROCESSING`, and only for an invoice that holds
no issue: an invoice that is a duplicate, has a tax error, lacks a required field or has no supplier goes
to review before any rule runs, so no rule here can approve or hold it. The table offers the actions
`REVIEW`, `HOLD`, `APPROVE`, `DELETE` and `FORWARD_PDF`; it has no `MOVE_TO_STATE` action and no `STATE`
field. `APPROVE` moves the invoice only from `PROCESSING`: after a `REVIEW` or a `HOLD` of the same
evaluation it fails and the trace records it as failed.

The order of the definitions matters: supplier-legal entity first, then the discrepancy rules, then the
agency-code routing, then the hold, and the final approval last.

**1. Supplier-legal entity.** An invoice of a known supplier addressed to a legal entity the supplier
is not assigned to in SAP goes to review: either the invoice reached the wrong legal entity or the
assignment is missing in SAP.

| Column | Kind | Field / action | Operator | Cell |
| --- | --- | --- | --- | --- |
| 1 | condition | `SUPPLIER_EXISTS` | `EQUALS` | `true` |
| 2 | condition | `SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY` | `EQUALS` | `false` |
| 3 | action | `REVIEW` | | |

- One row, configured by the team. "Stops evaluation" on.
- `SUPPLIER_EXISTS` keeps the second condition honest: `SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY` is also
  `false` when the invoice has no supplier. An invoice with no supplier holds `WITHOUT_SUPPLIER` and never
  reaches this table.
- `REVIEW` sets the issue `RULE_REVIEW` and moves the invoice to `IN_REVIEW`. The next `PROCESSING`
  clears `RULE_REVIEW` before it evaluates the table again, so a reprocessed invoice that still matches
  goes back to review.
- "Stops evaluation" keeps the next rows from acting on an invoice already in review: a `HOLD` would
  fail (it moves only from `PROCESSING`) and the PDF would be forwarded before the correction.

**2. Step 2 discrepancies.** Step 2 reads again the fields of the extraction profile and the fields whose
OCR confidence is low, and stores on the invoice the ones whose read differs from the OCR
(`stepTwoDiscrepancies`). Each `DISCREPANCY_*` field of this table reads that list and is `true` when its
field is in it; a discrepancy that no rule uses is ignored, because step 2 already wrote the model value.
IAG7 configures one row per critical field, the ones whose differing read a person must check. The
codes follow the field: `DISCREPANCY_SUPPLIER_INVOICE_NUMBER` for a fixed header field,
`DISCREPANCY_LINE_QUANTITY` for a fixed line field, `DISCREPANCY_CF_agencyCode` for a header custom
field and `DISCREPANCY_LINE_CF_locator` for a line custom field. A line field is `true` when some
position is discrepant.

| Column | Kind | Field / action | Operator | Cell |
| --- | --- | --- | --- | --- |
| 1 | condition | `DISCREPANCY_*` of the critical field | `EQUALS` | `true` |
| 2 | action | `REVIEW` | | |

- One row per critical field, filled by IAG7. "Stops evaluation" on.
- Reviewing the invoice and reprocessing it empties the list, so the same discrepancy does not send the
  invoice back to review.
- Example row: `DISCREPANCY_SUPPLIER_INVOICE_NUMBER` → `REVIEW`.

**3. Agency-code routing.** The PDF of an invoice carrying an agency code is forwarded to the
mailboxes of that agency. One rule per code, with no code table.

| Column | Kind | Field / action | Operator | Cell |
| --- | --- | --- | --- | --- |
| 1 | condition | `CF_agencyCode` | `EQUALS` | the agency code |
| 2 | action | `FORWARD_PDF` | | `recipients` (required), `subject` and `body` (optional) |

- One row per code, filled by IAG7. "Stops evaluation" off: the engine is cumulative.
- The forward runs on every `PROCESSING` that reaches the table, so it repeats each time a corrected
  invoice is reprocessed (PRD section 1.2).
- Example row: `DUMMY01` → `agencia-dummy01@example.com`.

**4. Hold per supplier.** The invoices of a supplier wait a number of days before they go on to SAP.
They are released automatically when the days end, or by hand with the Release hold button
(`BLOCKED` → `APPROVED`).

| Column | Kind | Field / action | Operator | Cell |
| --- | --- | --- | --- | --- |
| 1 | condition | `SUPPLIER_MASTER_EXTERNAL_ID` (SAP code of the identified supplier) | `EQUALS` | the SAP code |
| 2 | action | `HOLD` | | `days` |

- One row per supplier, filled by IAG7. "Stops evaluation" on: the final approval must not run after a
  hold.
- `HOLD` sets the issue `HELD` and moves the invoice to `BLOCKED`.
- The SAP code matches a supplier associated through a CIF equivalence too, and never matches an
  invoice with no supplier.
- Placed after the forward, a held invoice has already forwarded its PDF to its agency.
- Example row: `1012228` → 7 days.

**5. Final approval.** The rule that sends to SAP every invoice nothing above has stopped.

| Column | Kind | Field / action | Operator | Cell |
| --- | --- | --- | --- | --- |
| 1 | action | `APPROVE` | | |

- One row with no conditions, configured by the team, last in the order. "Stops evaluation" off.
- It is configuration, not code: without it an invoice that reaches the table with no issue and no rule
  moving it stays in `PROCESSING`, and the hourly sweep moves it to `ERROR` with the issue `TIMEOUT`
  (key `businessPartnerPortal.processing.timeoutMinutes`, 60 minutes by default).
