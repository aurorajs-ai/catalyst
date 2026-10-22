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

Evaluated before the invoice entity, so the invoice rules already see the associated supplier.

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

The order of the three definitions matters: supplier-legal entity first, then the agency-code
routing, then the hold.

**1. Supplier-legal entity.** An invoice of a known supplier addressed to a legal entity the supplier
is not assigned to in SAP goes to review: either the invoice reached the wrong legal entity or the
assignment is missing in SAP.

| Column | Kind | Field / action | Operator | Cell |
| --- | --- | --- | --- | --- |
| 1 | condition | `SUPPLIER_EXISTS` | `EQUALS` | `true` |
| 2 | condition | `SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY` | `EQUALS` | `false` |
| 3 | action | `MOVE_TO_STATE` | | `stateCode`: `IN_REVIEW` |

- One row, configured by the team. "Stops evaluation" on.
- `SUPPLIER_EXISTS` is required: the rules run before the identification verdict, and
  `SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY` is also `false` when the invoice has no supplier. Without it,
  an invoice with no supplier would go to `IN_REVIEW` instead of `BLOCKED_WITHOUT_SUPPLIER` and its
  notice.
- "Stops evaluation" keeps the next two tables from acting on an invoice in review: `HOLD` has no
  transition out of `IN_REVIEW`, and the PDF would be forwarded again after the correction, which
  evaluates the invoice anew.

**2. Agency-code routing.** The PDF of an invoice carrying an agency code is forwarded to the
mailboxes of that agency. One rule per code, with no code table.

| Column | Kind | Field / action | Operator | Cell |
| --- | --- | --- | --- | --- |
| 1 | condition | `CF_agencyCode` | `EQUALS` | the agency code |
| 2 | action | `FORWARD_PDF` | | `recipients` (required), `subject` and `body` (optional) |

- One row per code, filled by IAG7. "Stops evaluation" off: the engine is cumulative.
- The forward runs again after every manual correction (PRD section 1.2).
- Example row: `DUMMY01` → `agencia-dummy01@example.com`.

**3. Hold per supplier.** The invoices of a supplier wait a number of days before they go on to SAP.
They are released automatically when the days end, or by hand through the manual transition
`HELD -> READY_TO_SEND`.

| Column | Kind | Field / action | Operator | Cell |
| --- | --- | --- | --- | --- |
| 1 | condition | `SUPPLIER_MASTER_EXTERNAL_ID` (SAP code of the identified supplier) | `EQUALS` | the SAP code |
| 2 | action | `HOLD` | | `days` |

- One row per supplier, filled by IAG7. "Stops evaluation" off.
- The SAP code matches a supplier associated through a CIF equivalence too, and never matches an
  invoice with no supplier.
- Being last, a held invoice has already forwarded its PDF to its agency.
- Example row: `1012228` → 7 days.
