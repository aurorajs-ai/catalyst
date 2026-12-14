# business-partner-portal-purchase-invoice-review Specification

## Purpose

Lets a reviewer correct a badly read purchase invoice — header, lines, taxes, supplier and custom
fields — in one screen with the original document in view, with amounts derived by the backend and
saved in one transaction that re-evaluates the invoice in the rules engine.

## Requirements

### Requirement: The review screen opens read-only with the document and the tabular invoice

The route `business-partner-portal/purchase-invoice-header/edit/:id` SHALL open the review screen of
the invoice in read-only mode. The screen SHALL show, side by side, the linked supplier document and
the invoice as tables: header, lines with their taxes, tax breakdown, totals, the custom-field values
of the header and of each line, the timeline and the live warnings of the preview (the supplier and
legal-entity tax-id verdicts among them). The original trace lines (`SUPPLIER_TIN_MISMATCH`,
`CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY`) SHALL stay in the timeline as history and SHALL NOT be shown as
warnings. No control SHALL be editable in this mode.

#### Scenario: Opening an invoice

- **WHEN** a user with the `businessPartnerPortal.purchaseInvoiceHeader.get` permission opens an invoice
- **THEN** the screen shows the document next to the header, lines, taxes, breakdown, totals and custom-field values, all read-only

#### Scenario: Warnings are the live verdicts

- **WHEN** the invoice has a `SUPPLIER_TIN_MISMATCH` trace line and its supplier tax id still differs from the master one
- **THEN** the screen shows the live supplier tax-id warning with both tax ids, and the trace line stays in the timeline as history

#### Scenario: A corrected supplier shows no warning although the original trace remains in the timeline

- **WHEN** the invoice has a `SUPPLIER_TIN_MISMATCH` trace line and the reviewer has since assigned a supplier whose master tin matches the read tin
- **THEN** the screen shows no supplier tax-id warning, and the original trace line remains in the timeline

#### Scenario: Invoice without a linked document

- **WHEN** no supplier document is linked to the invoice
- **THEN** the document panel states that no document is linked and the rest of the screen works

### Requirement: The document panel shows PDF and images with a renewed signed URL

The document panel SHALL render a PDF with the shared PDF viewer and a JPG or PNG file as an image.
The file URL SHALL be obtained by reading the supplier document, which signs it per read with a
10-minute expiration (BR-BPP-SUPPLIER-DOCUMENT-004), and SHALL be renewed the same way, in BOTH
branches, whenever the panel has to load the file again after the URL may have expired or the image
fails to load. The signed URL SHALL never be persisted.

#### Scenario: PDF document

- **WHEN** the linked document is a PDF
- **THEN** it is shown in the PDF viewer with thumbnails and pagination

#### Scenario: Image document

- **WHEN** the linked document is a JPG or PNG file
- **THEN** it is shown as an image

#### Scenario: Expired URL is renewed

- **WHEN** the panel must load the file again after its signed URL expired, or the image load fails
- **THEN** the screen reads the supplier document again and loads the file with the new signed URL

### Requirement: Modificar switches the whole invoice to edit; save and cancel return to read-only

The read-only screen SHALL offer a **Modificar** button that switches header, lines, line taxes,
breakdown and custom fields to edit mode together. In edit mode the screen SHALL offer **Guardar**
and **Cancelar**. A successful save SHALL return to read-only showing the saved invoice; cancel SHALL
discard every unsaved change and return to read-only. The whole invoice SHALL be one form model,
built with Signal Forms per the project canon, so header, lines and per-line custom fields are
validated and submitted together.

#### Scenario: Entering edit mode

- **WHEN** the reviewer clicks Modificar on an editable invoice
- **THEN** header, lines, taxes, breakdown and custom fields become editable at once

#### Scenario: Cancel discards

- **WHEN** the reviewer changes a line and clicks Cancelar
- **THEN** the screen returns to read-only showing the stored values

#### Scenario: Save returns to read-only

- **WHEN** the save succeeds
- **THEN** the screen returns to read-only showing the invoice as stored, in the same state

### Requirement: The header edits legal entity, supplier, numbers, dates, payment method, fiscal position and notes

In edit mode the header SHALL allow editing the legal entity (`legalEntityId`, through a legal-entity
selector, so an invoice that reached review without one can be assigned), the supplier (`businessPartnerId`), the supplier invoice
number, the invoice date, the registration date, the due date, the payment method, the fiscal
position (`fiscalPositionId`, the PRD's operation type) and the notes. The supplier selector SHALL
offer only the business partners assigned to the invoice's legal entity and SHALL still display the
current supplier when it is not among them. The payment method selector SHALL offer only OUTGOING
methods, and the save SHALL reject any other with HTTP 400. Once the invoice has a legal entity,
the supplier filter, the purchase tax catalog and the tolerances come from it, and the preview takes
the legal entity of the payload; the `WITHOUT_LEGAL_ENTITY` verdict disappears once one is selected.
The total (derived) and the currency SHALL NOT be editable on this screen.

#### Scenario: Supplier options are filtered by the legal entity

- **WHEN** the reviewer opens the supplier selector of an invoice of legal entity L
- **THEN** only the business partners assigned to L are offered

#### Scenario: Current supplier outside the filter is displayed

- **WHEN** the stored supplier is not assigned to the invoice's legal entity
- **THEN** the selector still shows it as the current value

#### Scenario: Assigning a legal entity to an invoice without one

- **WHEN** the reviewer selects legal entity L on an `IN_REVIEW` invoice without a legal entity and saves
- **THEN** the supplier options, the tax catalog and the tolerances come from L, the save stores `legalEntityId` L with its copied `legalEntityLegalName` and `legalEntityTin`, and the `WITHOUT_LEGAL_ENTITY` verdict is gone

#### Scenario: Incoming payment method is rejected

- **WHEN** a client saves with a payment method whose direction is INCOMING
- **THEN** the save answers 400 and writes nothing

### Requirement: Supplier fiscal data come from the invoice copy and are never edited directly

The screen SHALL show the supplier and legal-entity fiscal data from the copy stored on the invoice
(`supplierLegalName`, `supplierTin`, `legalEntityLegalName`, `legalEntityTin`), never from a live
read of the master, and SHALL offer no control to edit them. The save input SHALL NOT carry them.
The save SHALL repeat the copy from the master, with a `SUPPLIER_DATA_COPIED` trace line of origin
`MANUAL_ASSIGNMENT` and the user's account (BR-BPP-PURCHASE-INVOICE-HEADER-006), when the supplier id
changes OR when the reviewer selected a supplier in the selector during this edit, even the same
one, which the screen signals with `isSupplierSelected: true` in the save input. When the reviewer
does not touch the selector, no copy SHALL run. The legal entity follows the same rule: the save SHALL
repeat the legal-entity copy (`legalEntityLegalName`, `legalEntityTin`), with a `LEGAL_ENTITY_DATA_COPIED` trace line of
origin `MANUAL_ASSIGNMENT`, when `legalEntityId` changes OR when the reviewer selected a legal entity
in the selector during this edit, even the same one (`isLegalEntitySelected: true` in the save
input); an untouched legal-entity selector copies nothing. A later change of a master SHALL never
reach the invoice on its own.

#### Scenario: Fiscal data are the stored copy

- **WHEN** the master tin of the supplier changed after the invoice copied it
- **THEN** the screen shows the tin stored on the invoice

#### Scenario: Reassigning repeats the copy

- **WHEN** the reviewer saves the invoice with a different supplier S
- **THEN** the invoice stores S's current master data and a `SUPPLIER_DATA_COPIED` trace line with the reviewer's account

#### Scenario: Re-selecting the same supplier repeats the copy

- **WHEN** an invoice is assigned to IONOS with a wrong tin, the reviewer fixes the IONOS master, re-selects IONOS in the selector and saves
- **THEN** the save sends `isSupplierSelected: true`, the invoice stores the corrected IONOS tin and a `SUPPLIER_DATA_COPIED` trace line of origin `MANUAL_ASSIGNMENT`

#### Scenario: Untouched selector does not copy

- **WHEN** the reviewer edits only a line and saves
- **THEN** no supplier copy and no legal-entity copy run and no copy trace line is written

#### Scenario: Re-selecting the same legal entity repeats the copy

- **WHEN** the reviewer re-selects the already assigned legal entity in its selector and saves
- **THEN** the save sends `isLegalEntitySelected: true`, the invoice stores the current master `legalEntityLegalName` and `legalEntityTin` and a `LEGAL_ENTITY_DATA_COPIED` trace line of origin `MANUAL_ASSIGNMENT`

### Requirement: The lines grid adds, edits, deletes and reorders lines

In edit mode the lines grid SHALL allow adding a line, deleting a line, reordering lines, and editing
the description, the amount (`positionTotal`, net, as printed) and the taxes of each line. Quantity,
unit price and product code SHALL be shown read-only. The order of the grid SHALL be stored as the
lines' `positionNumber` (1, 2, 3…). A line added on this screen SHALL be stored with the defaults of
its read-only fields.

#### Scenario: Add a line

- **WHEN** the reviewer adds a line with description "Transporte" and amount 50 and saves
- **THEN** the invoice has a new line with that description and amount, quantity 1 and unit price 0

#### Scenario: Delete a line

- **WHEN** the reviewer deletes a line and saves
- **THEN** the line, its taxes and its custom-field values no longer exist

#### Scenario: Reorder lines

- **WHEN** the reviewer moves the third line to the first place and saves
- **THEN** the lines are stored with `positionNumber` following the new order

### Requirement: Line taxes are chosen from the purchase tax catalog and their amounts are derived

Each line SHALL carry its taxes through a multiple selector fed by the active purchase-side taxes of
the country of the invoice's legal entity. The selector SHALL group its options by the fiscal tax
group of each catalog tax, with the group name as read from the catalog as the section header; the
frontend SHALL NOT map tax categories or codes to groups on its own. The groups SHALL be ordered by
the creation order of the tax group in the catalog, and the options inside a group by percentage
ascending, then by name. Each option SHALL show the catalog tax name only, without appending its
percentage. A tax read by the extraction that matches no catalog entry SHALL be shown as unmatched
and SHALL be removable. The amount of every line tax SHALL be derived as the line amount × the tax
percentage, rounded to cents, and stored; it SHALL never be editable. The client SHALL send only
which taxes a line carries, never their percentage or amount.

#### Scenario: Selecting a tax derives its amount

- **WHEN** the reviewer adds VAT 21 % to a line of amount 100
- **THEN** the line tax shows and stores an amount of 21.00

#### Scenario: Unmatched read tax

- **WHEN** a line carries a tax read by the extraction with no catalog entry
- **THEN** it is shown as unmatched and the reviewer can remove it or keep it

#### Scenario: Options are grouped by fiscal tax group

- **WHEN** the purchase catalog of the legal entity's country has VAT, IGIC, withholding and other taxes, and the reviewer opens the tax selector of a line
- **THEN** the options appear under one header per tax group, each header showing the group name stored in the catalog, and every withholding appears under the withholding group header

#### Scenario: Group and option order

- **WHEN** the catalog has the groups VAT and Withholdings, created in that order, and the withholding group holds IRPF 15 %, IRPF 1 % and IRPF 7 %
- **THEN** the VAT group comes before the Withholdings group, and inside it the options read IRPF 1 %, IRPF 7 %, IRPF 15 %

#### Scenario: A renamed group shows its new name

- **WHEN** the client renames the tax group "Withholdings" to "Retenciones" in the fiscal catalog
- **THEN** the selector header reads "Retenciones" with no frontend change

#### Scenario: The option label is the catalog name only

- **WHEN** the catalog tax is named "ES — IRPF 15% (purchases)" with percentage 15
- **THEN** its option reads "ES — IRPF 15% (purchases)", not "ES — IRPF 15% (purchases) (15%)"

### Requirement: The tax breakdown is derived per tax with an automatic or manual amount switch

The breakdown SHALL have one row per distinct tax carried by the lines, with its base derived as the
sum of the amounts of the lines carrying it. A header flag `hasManualTaxAmounts` SHALL select the
mode and SHALL be stored by the save: in automatic mode each row amount SHALL be its base × percentage
rounded to cents; in manual mode each row amount SHALL be editable and SHALL start from the stored
amount of the same tax. In manual mode, an amount whose difference with base × percentage exceeds the
legal entity's `rowAmountTolerance` SHALL show a live warning (BR-BPP-PURCHASE-INVOICE-HEADER-011)
that does not block the save. The extraction SHALL store `hasManualTaxAmounts = true`, so a freshly
extracted invoice opens with the amounts read by the OCR.

A breakdown row read from the document that no derived row explains SHALL be returned by the
preview apart from the derived breakdown (`unassignedReadTaxBreakdowns`: label, percentage, base and
amount as read) and SHALL be shown in edit mode, under the breakdown table, as «Cuota leída sin
asignar», read-only, with a non-blocking warning (`UNASSIGNED_READ_TAX_BREAKDOWN`), and SHALL NOT
count in the subtotal, the tax amount or the total. A read row is explained when a derived row has
the same catalog tax, else the same percentage (rounded as the derivation rounds), else, for a read
row without percentage, an amount equal to the read one within `rowAmountTolerance`; each derived row
explains at most one read row. The read rows are the extraction snapshot's breakdown rows, or the
stored rows when the invoice has no snapshot. The save SHALL NOT store them: the stored breakdown is
the derived one and the snapshot keeps the read figure. Read-only mode SHALL show nothing new.

#### Scenario: Automatic amounts

- **WHEN** the switch is automatic and two lines of 100 and 50 carry VAT 21 %
- **THEN** the breakdown has one VAT 21 % row with base 150.00 and amount 31.50

#### Scenario: Manual amount within tolerance

- **WHEN** the switch is manual, base is 150.00 at 21 % and the reviewer types 31.51 with tolerance 0.02
- **THEN** no warning is shown and 31.51 is stored

#### Scenario: Manual amount beyond tolerance

- **WHEN** the reviewer types 33.00 for that row
- **THEN** a `TAX_AMOUNT_MISMATCH` warning is shown and the save is still allowed

#### Scenario: Pass-through line adds to the total outside the base

- **WHEN** a line of 100 carries VAT 21 % and a line of 20 carries a `PASS_THROUGH` tax
- **THEN** the subtotal is 100.00, the VAT row is base 100.00 amount 21.00, the pass-through row is base 20.00 amount 20.00, and the total is 141.00

#### Scenario: Freshly extracted invoice

- **WHEN** an invoice is created by the extraction
- **THEN** its `hasManualTaxAmounts` is true and the breakdown opens with the amounts read

#### Scenario: Read row without tax is listed as unassigned

- **WHEN** the OCR read the lines without taxes and one breakdown row with only the amount 23.73
- **THEN** in edit mode the screen shows «Cuota leída sin asignar» 23.73 with a warning, no breakdown row, and subtotal, tax amount and total unchanged

#### Scenario: A derived row of the same percentage explains the read row

- **WHEN** the reviewer assigns to the lines a tax whose percentage is the one of the read row
- **THEN** the unassigned row and its warning disappear

#### Scenario: A read row without percentage is explained by an equal amount

- **WHEN** the read row has no percentage and a derived row has an amount equal to it within `rowAmountTolerance`
- **THEN** the read row is not listed

#### Scenario: Invoice without snapshot uses the stored rows

- **WHEN** the invoice has no `extractedData` and its stored breakdown rows include one no derived row explains
- **THEN** that stored row is listed as unassigned

### Requirement: The total is derived and stored, and a mismatch with the read total only warns

The header subtotal (taxable base) SHALL be derived as the sum of the line amounts, excluding the
lines that carry a tax of category `PASS_THROUGH` (a pass-through expense); the breakdown row of a
`PASS_THROUGH` tax SHALL have amount = its base and SHALL add to the total (base + VAT − withholdings
+ pass-through = total, PRD F6). The total SHALL be derived as the subtotal plus the signed breakdown
rows, each row signed by its base as the total check of the tax validation signs it (the rule that
replaces BR-BPP-PURCHASE-INVOICE-HEADER-012): a tax contributes `sign(base) × |amount|` and a
withholding `−sign(base) × |amount|`, so a withholding subtracts on an invoice and adds on a credit
note. The total SHALL be shown live as one figure, never editable, and stored by the save in
`totalAmount` like the subtotal and the tax amount. The total read by the extraction SHALL stay only
in `extractedData.header.totalAmount`. When the derived total differs from that read total beyond
the legal entity's `totalAmountTolerance`, the screen SHALL show a non-blocking
`TOTAL_AMOUNT_MISMATCH` warning naming both figures, and the save SHALL be allowed. An invoice
without snapshot has no read total and raises no total warning; the comparison SHALL NEVER use the
stored `totalAmount`, which a save overwrites.

#### Scenario: Totals add up

- **WHEN** lines sum 100, VAT 21 % amounts 21 and the read total is 121
- **THEN** the total is 121.00 and no total warning is shown

#### Scenario: Totals do not add up

- **WHEN** the read total is 130 for the same invoice
- **THEN** the total shows 121.00 (one figure), a warning names expected 121.00 and read 130.00, the save is allowed and stores 121 as the total

#### Scenario: A manual amount changes the total

- **WHEN** the switch is manual and the reviewer types 25.00 instead of 21.00 for the VAT row
- **THEN** the tax amount is 25.00 and the total is 125.00 live, and the save stores both

#### Scenario: Switching manual off recomputes amounts and total

- **WHEN** the reviewer switches the amounts back to automatic after typing a manual one
- **THEN** every breakdown amount returns to base × percentage and the total follows

#### Scenario: Invoice without snapshot

- **WHEN** the invoice has no `extractedData`
- **THEN** the total is derived and no `TOTAL_AMOUNT_MISMATCH` warning is raised

#### Scenario: A credit line with VAT and a withholding

- **WHEN** a line of amount −100 carries VAT 21 % and IRPF 15 %, the switch is automatic and the read total is −106
- **THEN** the tax amount is −6.00, the total is −106.00 and no total warning is shown

#### Scenario: A credit line inside an invoice

- **WHEN** an invoice has a line of 100 and a credit line of −13.18, both carrying the same VAT 10 %, in automatic mode
- **THEN** the VAT breakdown row has base 86.82 and amount 8.68, and the total is 95.50

### Requirement: A preview operation derives amounts and warnings without writing

The backend SHALL expose a query `businessPartnerPortalPreviewPurchaseInvoiceHeader` (and its REST
twin) behind `businessPartnerPortal.purchaseInvoiceHeader.get` that receives the edited invoice (id,
legal entity, supplier, fiscal position, manual-amount flag, lines with their amounts and taxes, and the manual
breakdown amounts) and returns the derived line-tax amounts, breakdown rows, subtotal, tax amount,
the derived total, the warnings and the TIN verdict. It SHALL use the same derivation as
the save and the existing tax rules of BR-BPP-PURCHASE-INVOICE-HEADER-011 and -012, SHALL write
nothing, and the screen SHALL call it while editing with a debounce of about 300 ms. The frontend
SHALL compute no amount.

#### Scenario: Preview while editing

- **WHEN** the reviewer changes a line amount and stops typing for 300 ms
- **THEN** the screen shows the amounts and warnings returned by the preview

#### Scenario: Preview writes nothing

- **WHEN** a client calls the preview
- **THEN** no invoice, line, tax, breakdown, trace or custom-field row changes

#### Scenario: Preview and save agree

- **WHEN** the reviewer saves the invoice they previewed
- **THEN** the stored line-tax amounts, breakdown rows and subtotal equal the ones the preview returned

### Requirement: The preview gives a live verdict on the supplier and legal-entity tax ids

The preview SHALL compare the supplier tax id read on the document with the master tax id of the
selected supplier, and the customer tax id read with the master tax id of the invoice's legal
entity, with the two-key comparison of BR-BPP-PURCHASE-INVOICE-HEADER-003. A mismatch SHALL be a
warning; a match SHALL raise none. The read tax ids SHALL come from `extractedData`; for an invoice
without it, the supplier tax id SHALL come from its `SUPPLIER_TIN_MISMATCH` trace line or, while no
supplier is assigned, from the invoice's `supplierTin`, and the customer tax id SHALL come from the
`readTin` of its `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY` trace line (read from `extractedData.header.legalEntityTin`
when the snapshot exists); otherwise there SHALL be no verdict. The legal-entity verdict SHALL be
`WITHOUT_LEGAL_ENTITY` while neither the invoice nor the edit has a legal entity, else `MATCH`,
`MISMATCH` (with a `LEGAL_ENTITY_TIN_MISMATCH` warning) or `NO_VERDICT` (no read tax id or no master
one). The screen SHALL show both tax ids of each comparison.

#### Scenario: Wrong supplier

- **WHEN** the reviewer selects a supplier whose master tin does not match the tin read on the document
- **THEN** the preview returns a supplier tax-id warning and the screen shows both tax ids

#### Scenario: Right supplier

- **WHEN** the reviewer selects a supplier whose master tin matches the read tin
- **THEN** no supplier tax-id warning is returned

#### Scenario: Wrong legal entity

- **WHEN** the invoice has a legal entity whose master tin does not match the customer tin read on the document
- **THEN** the preview returns a `LEGAL_ENTITY_TIN_MISMATCH` warning, the legal-entity verdict `MISMATCH` and the master tin, and the screen shows both tax ids

#### Scenario: Right legal entity

- **WHEN** the legal entity of the invoice (or the one selected in the edit) has a master tin that matches the customer tin read
- **THEN** the legal-entity verdict is `MATCH` and no legal-entity tax-id warning is returned

#### Scenario: Invoice extracted before the snapshot existed

- **WHEN** the invoice has no `extractedData`, has a supplier and no `SUPPLIER_TIN_MISMATCH` trace
- **THEN** the preview returns no supplier verdict

### Requirement: The save persists the whole invoice in one transaction

The backend SHALL expose a mutation `businessPartnerPortalSavePurchaseInvoiceHeader` (and its REST
twin) behind `businessPartnerPortal.purchaseInvoiceHeader.update`. It SHALL receive the whole edited
invoice — header fields, manual-amount flag, header custom-field values, and the full list of lines
(client-generated ids) with their description, amount, taxes and custom-field values, plus the
manual breakdown amounts — and SHALL replace the stored lines, line taxes and breakdown with it:
lines and taxes absent from the payload are deleted, present ones updated, new ones created. Header,
lines, line taxes, breakdown, custom-field values and copy trace lines SHALL commit or roll back
together. Every field SHALL be validated before the first write; an invalid payload SHALL be
rejected with HTTP 400 and write nothing. The edit lock, the OUTGOING payment-method check and the
master-data copy SHALL behave exactly as in the update-by-id operation.

#### Scenario: Atomic save

- **WHEN** writing a line tax fails during the save
- **THEN** no header, line, tax, breakdown or custom-field change is kept

#### Scenario: Invalid line

- **WHEN** a line description exceeds 510 characters
- **THEN** the save answers 400 and nothing is written

### Requirement: Custom fields of the header and of each line are shown and edited with the shared component

The screen SHALL show and edit the custom-field values of the header and of each line with the
shared custom-field capture component, the line ones in an expandable panel under the line's row
inside the same form; read-only mode SHALL show the values in the same panel. The save SHALL store
them in its transaction, so the rules evaluation sees them. Editing `meta` keys is out of scope: it
applies only if the T-166 fallback plan is activated.

#### Scenario: Line custom field

- **WHEN** the reviewer expands a line, fills its custom field "Centro de coste" and saves
- **THEN** the value is stored for that line in the save's transaction

#### Scenario: Required header custom field

- **WHEN** a required header custom field is empty
- **THEN** the form shows the error and the save is not sent

### Requirement: The pipeline stores a structured snapshot of what it extracted

The header SHALL have an `extractedData` jsonb column holding `{ header, positions[], taxBreakdowns[] }`
in Aurora field names, as produced by the extraction mapping. The extraction SHALL write it with the
invoice; a later pipeline step that corrects an extracted field SHALL update it together with that
field. No generic create or update input and no review input SHALL carry it, so human review never
writes it. It SHALL NOT duplicate the raw `supplier-document.ocrData` (BR-BPP-SUPPLIER-DOCUMENT-040).

#### Scenario: Extraction writes the snapshot

- **WHEN** the extraction creates an invoice
- **THEN** its `extractedData` holds the mapped header, positions with their taxes, and tax breakdown

#### Scenario: Review does not change the snapshot

- **WHEN** a reviewer saves a corrected supplier tin and lines
- **THEN** `extractedData` is unchanged

### Requirement: The generic write endpoints of the invoice child modules are removed

The `create`, `updateById` and `deleteById` GraphQL mutations and REST endpoints of
`purchase-invoice-position`, `purchase-invoice-position-tax` and `purchase-invoice-tax-breakdown` SHALL
NOT exist; their read operations SHALL remain. The save SHALL be the only API write path for lines,
line taxes and breakdown, so the edit lock applies to every write.

#### Scenario: Removed mutation

- **WHEN** a client calls `businessPartnerPortalCreatePurchaseInvoicePosition`
- **THEN** GraphQL answers that the field does not exist on `Mutation`

#### Scenario: Removed REST endpoint

- **WHEN** a client calls the REST update-by-id endpoint of `purchase-invoice-tax-breakdown`
- **THEN** the API answers 404

### Requirement: Invoices are not created from the back office screen

The `purchase-invoice-header/new` route and the list's "New" button SHALL NOT exist. Creating an
invoice without a document is a future need and is out of scope.

#### Scenario: New route retired

- **WHEN** a user opens the invoice list
- **THEN** there is no "New" button and `purchase-invoice-header/new` resolves to no screen

### Requirement: The snapshot carries the read confidence of each extracted field

The `extractedData` snapshot written by the extraction SHALL carry, beside the values of its header,
of every position, of every tax of a position and of every tax breakdown row, a `confidence` object
with one key per value field of that row, in Aurora field names (extends BR-BPP-PURCHASE-INVOICE-HEADER-017).
A value copied from an OCR field SHALL carry that field's confidence unchanged; a value the extraction
computes or deduces instead of copying from the OCR, and a value the OCR did not read, SHALL carry
`null`. Every supplier address column that holds a value SHALL carry the single confidence of the read
supplier address; a supplier address column left `null` SHALL carry `null`.
The rows written to the invoice tables SHALL NOT change, and every existing reader of `extractedData`
SHALL keep reading the same values.

#### Scenario: Extraction stores the confidence with the snapshot

- **WHEN** the extraction creates an invoice from an OCR result whose header, lines and taxes carry
  confidences
- **THEN** `extractedData.header.confidence`, each `extractedData.positions[i].confidence`, each tax
  confidence of a position and each `extractedData.taxBreakdowns[i].confidence` hold, under the Aurora
  field name, the confidence of the OCR field the value was copied from

#### Scenario: A computed value has a null confidence

- **WHEN** a line has quantity and unit price, so the position subtotal is quantity × unit price
- **THEN** the position's confidence for the subtotal is `null`
- **AND** when a line lacks quantity or unit price and the printed amount stands in, the confidence for
  the subtotal is the confidence of the printed amount

#### Scenario: A converted or deduced value has a null confidence

- **WHEN** the line amounts are tax-inclusive and converted to net, or the breakdown percentage and
  base are deduced (BR-BPP-SUPPLIER-DOCUMENT-018, BR-BPP-SUPPLIER-DOCUMENT-016)
- **THEN** the confidence of each converted position total, and of the deduced breakdown percentage and
  base, is `null`
- **AND** the breakdown amount keeps the confidence of the read tax amount

#### Scenario: Fields the extraction does not read have a null confidence

- **WHEN** the extraction creates an invoice
- **THEN** the confidence of the header fields the extraction sets without reading them (such as the
  discount and paid amounts and the legal entity id) is `null`

#### Scenario: The invoice rows and the review readings are unchanged

- **WHEN** the extraction creates an invoice from an OCR result with confidences
- **THEN** the header, position, position tax and breakdown rows written hold the same values as
  before and no confidence
- **AND** the review reads the same read total, read tax ids and read breakdown rows from
  `extractedData` as before

### Requirement: The snapshot carries the OCR extra fields with their confidence

The `extractedData` snapshot written by the extraction SHALL carry `extraFields`. It is the list of the
extra fields the OCR returned, each with `name` (the custom field key), `value` as read and
`confidence` as given by the provider (extends BR-BPP-PURCHASE-INVOICE-HEADER-023). It SHALL be written
in the same transaction that creates the invoice, and human review SHALL never write it. When step 2
replaces a header custom field value, the matching entry SHALL hold the new value with a null
confidence, and an entry SHALL be added when step 1 had none. An invoice whose snapshot has no
`extraFields` SHALL be read as having no step 1 value for any custom field. Every existing reader of
`extractedData` SHALL keep reading the same values.

#### Scenario: Extraction stores the extra fields

- **WHEN** the OCR returns the extra field `agencyCode` with value `MAD01` and confidence 0.42
- **THEN** `extractedData.extraFields` holds `{ name: 'agencyCode', value: 'MAD01', confidence: 0.42 }`

#### Scenario: No extra fields

- **WHEN** the OCR returns no extra field
- **THEN** `extractedData.extraFields` is an empty list

#### Scenario: Older snapshot

- **WHEN** step 2 reads an invoice whose snapshot predates `extraFields`
- **THEN** every custom field counts as having no step 1 value

#### Scenario: Review does not change the extra fields

- **WHEN** a reviewer saves the invoice with a corrected custom field
- **THEN** `extractedData.extraFields` is unchanged

### Requirement: Only an invoice in review or in error can be modified

An invoice SHALL be editable only while its current state belongs to the `REVIEW` or the `ERROR`
category (`IN_REVIEW`, `ERROR`). In every other state (`RECEIVED`, `EXTENDING`, `EXTRACTED`,
`PROCESSING`, `BLOCKED`, `APPROVED`, `SENT`, `ARCHIVED`) the screen SHALL show the fields read-only and
SHALL NOT offer Modificar, and the save and update-by-id operations SHALL reject the request with HTTP
409 and the translation `business-partner-portal.error.purchaseInvoiceNotEditable` before writing
anything. The lock SHALL depend only on the state, never on the issues.

#### Scenario: Locked invoice in the screen

- **WHEN** the invoice is in `BLOCKED`, `APPROVED` or `PROCESSING`
- **THEN** the Modificar button is not available and every field is read-only

#### Scenario: Locked invoice in the backend

- **WHEN** a client calls the save operation for an invoice in `EXTRACTED`, `BLOCKED` or `SENT`
- **THEN** the operation answers 409 `purchaseInvoiceNotEditable` and no row changes

#### Scenario: An invoice in error can be corrected

- **WHEN** a reviewer saves an invoice in `ERROR` holding `TIMEOUT`
- **THEN** the save succeeds and the invoice stays in `ERROR`

### Requirement: The save only saves

The save operation and the update-by-id operation SHALL only persist the invoice data (header,
lines, taxes, breakdown, custom-field values and the manual-assignment copy with its trace lines).
They SHALL NOT change the state nor the issues, SHALL NOT evaluate any rules table, and SHALL NOT run
any check nor reprocess the invoice. Reprocessing is the manual transition to `EXTRACTED`.

#### Scenario: Save of an invoice in review

- **WHEN** the reviewer saves an `IN_REVIEW` invoice whose totals now add up
- **THEN** the data are stored, the invoice stays in `IN_REVIEW` with the same issues, and no engine
  decision is recorded for it

#### Scenario: A deleting rule does not run on save

- **WHEN** a business rule `DELETE` would match the saved invoice
- **THEN** the save stores the invoice and nothing deletes it

### Requirement: The detail shows the issues of the invoice

The review screen SHALL show, in read-only and edit mode, the issues the invoice holds, each with its
translated label in English and Spanish, next to its state. An invoice without issues SHALL show none.

#### Scenario: Issues visible

- **WHEN** the reviewer opens an `IN_REVIEW` invoice holding `WITHOUT_SUPPLIER` and `TAX_ERROR`
- **THEN** both issues are shown with their labels

### Requirement: The detail offers the flow actions by state and issue

Besides **Guardar** (Save), the review screen SHALL offer these buttons in read-only mode, each visible
only in the listed case, decided by a pure function of the invoice (state code, issues, supplier) that
returns every flow action with the named conditions it is missing:

| Button (es / en) | Visible when | Runs |
| --- | --- | --- |
| **Reprocesar** / **Reprocess** | `IN_REVIEW` or `ERROR` | the reprocess operation, which picks `EXTENDING` or `EXTRACTED` from the issues and the step 2 decision |
| **Aceptar duplicada** / **Accept duplicate** | `IN_REVIEW` holding `DUPLICATED` | the existing force-duplicate operation |
| **Aceptar revisión** / **Accept review** | `IN_REVIEW` holding `DOUBTFUL_DOCUMENT`, not holding `EXTRACTION_FAILED`, with a supplier assigned (BR-BPP-PURCHASE-INVOICE-HEADER-075) | the accept-review operation, after the reviewer confirms each key field |
| **Liberar retención** / **Release hold** | `BLOCKED` | the existing release-hold operation |

A button SHALL be visible exactly when its action has no missing condition; the screen context and the
list's reprocess control SHALL read the same result as the buttons.
The screen SHALL show one Reprocess button and SHALL NOT decide the target state: the backend does.
The screen SHALL NOT check roles nor permissions: each operation is protected by the backend, and a
refusal SHALL be shown as the translated backend error by the global GraphQL error handler, keeping the
invoice as it was. While an action runs, every action button SHALL be disabled. On success the screen
SHALL read the invoice again and show it as stored (state and issues included), with a success
message.

#### Scenario: Buttons in review

- **WHEN** the screen shows an `IN_REVIEW` invoice holding `EXTENDING_FAILED`
- **THEN** only Reprocess is offered, and clicking it moves the invoice to `EXTENDING`

#### Scenario: A duplicate offers both choices

- **WHEN** the screen shows an `IN_REVIEW` invoice holding `DUPLICATED`
- **THEN** Reprocess and Accept duplicate are offered; for an `IN_REVIEW` invoice without `DUPLICATED`
  Accept duplicate is not

#### Scenario: A doubtful document without a supplier

- **WHEN** the screen shows an `IN_REVIEW` invoice holding `DOUBTFUL_DOCUMENT` with no supplier assigned
- **THEN** Accept review is not offered, and its decision names the missing supplier as its only missing
  condition

#### Scenario: Buttons in error

- **WHEN** the screen shows an `ERROR` invoice holding `TIMEOUT`
- **THEN** only Reprocess is offered

#### Scenario: Buttons in blocked

- **WHEN** the screen shows a `BLOCKED` invoice
- **THEN** only Release hold is offered

#### Scenario: No action in other states

- **WHEN** the screen shows an invoice in `EXTRACTED`, `PROCESSING`, `APPROVED` or `SENT`
- **THEN** no flow action is offered

#### Scenario: A refused action

- **WHEN** the reviewer's account holds no role of the manual edge `IN_REVIEW` → `EXTRACTED` and clicks
  Reprocess
- **THEN** the translated backend error is shown and the screen keeps the invoice in `IN_REVIEW`

### Requirement: The review screen publishes its context to the assistant

The invoice review screen SHALL publish its screen context under `business-partner-portal.purchase-invoice-header`:
its state as `status`, its issues as `issues`, every toolbar action with its missing conditions as
`actions`, the header values, totals and invoice-level warnings it shows as `facts`, and its lines and
tax breakdown tables as `rows`. Each datum SHALL come from the source the screen renders it from.

#### Scenario: The state and issues the reviewer sees

- **GIVEN** an `IN_REVIEW` invoice holding `DOUBTFUL_DOCUMENT` and `DUPLICATED`
- **WHEN** the context is read in Spanish
- **THEN** `status` carries the state name shown in the badge
- **AND** `issues` carries «Documento dudoso» and the label of `DUPLICATED`, as the badges show them

#### Scenario: Every action with its missing conditions

- **GIVEN** an `IN_REVIEW` invoice in read-only mode holding `DOUBTFUL_DOCUMENT` and no supplier
- **WHEN** the context is read
- **THEN** `actions` lists Modify, Reprocess, Accept duplicate, Accept review, Release hold, Save and
  Cancel, each marked available exactly when its button is visible
- **AND** Accept review is not available and names the missing supplier

#### Scenario: Edit mode hides the flow actions

- **GIVEN** the reviewer pressed Modify
- **WHEN** the context is read
- **THEN** Save and Cancel are available and every flow action and Modify name the edit mode as missing

#### Scenario: Only the warned rows, with the table counts

- **GIVEN** an invoice with 8 lines, line 3 carrying an unmatched tax warning, and 2 breakdown rows of
  which one carries an amount mismatch
- **WHEN** the context is read
- **THEN** the lines table carries count 8 and only line 3 with the warning text the grid shows, prefixed with the badge text of its tax
- **AND** the breakdown table carries count 2 and only the mismatching row with the warning text the
  breakdown shows

#### Scenario: Totals as the screen shows them

- **GIVEN** the reviewer is editing and the last preview derived a new total
- **WHEN** the context is read
- **THEN** the total fact carries the previewed total formatted as the breakdown shows it

#### Scenario: Leaving the screen withdraws its context

- **WHEN** the reviewer leaves the review screen
- **THEN** the next question to the assistant carries no screen context of that invoice

### Requirement: The timeline shows each engine decision with its actions

The invoice timeline SHALL show one entry per engine decision of the invoice, merged in time order
with the state moves and the trace events. Its title SHALL tell the supplier-identification table
from the business table. Its first level, always visible, SHALL list the actions of the matched
rules, each with its rule, action type, status (succeeded, failed or excluded), parameters and error.

#### Scenario: A decision with actions

- **WHEN** a business evaluation matched a rule that ran `HOLD` and excluded an `APPROVE`
- **THEN** the timeline shows one business-table entry listing the `HOLD` with its rule, status and
  parameters, and the `APPROVE` as excluded with its error

#### Scenario: A decision where no rule matched

- **WHEN** an identification evaluation matched no rule
- **THEN** the timeline shows one identification-table entry that states no rule matched

#### Scenario: The two tables are told apart

- **WHEN** an invoice has a decision of each table
- **THEN** each entry's title names its own table

#### Scenario: Other trace events stay

- **WHEN** the invoice also has trace events such as `SUPPLIER_DATA_COPIED`
- **THEN** they keep their own timeline entries next to the decisions

### Requirement: The timeline explains why each rule held or not

Each decision entry SHALL offer a collapsible "why" section, closed by default, listing every
evaluated rule of that decision, matched or not, and for each condition its field, operator, operand
(value or values), the fact the decision recorded for that field, and its outcome (held, not held or
error with its message).

#### Scenario: Why a rule did not hold

- **WHEN** the reviewer opens the "why" section of a decision whose rule required supplier tax id
  `B11111111` and recorded the fact `B22222222`
- **THEN** the section shows that rule as not matched, its condition with operand `B11111111`, fact
  `B22222222` and outcome not held

#### Scenario: Closed by default

- **WHEN** the review screen opens
- **THEN** every "why" section of the timeline is closed and only the actions are visible
