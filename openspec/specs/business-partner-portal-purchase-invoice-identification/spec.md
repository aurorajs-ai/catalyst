# business-partner-portal-purchase-invoice-identification Specification

## Purpose

Identifies the supplier and the receiving legal entity of a purchase invoice by the tax ids (CIF) it
carries, copies their fiscal data from the masters onto the invoice, and decides whether the invoice
can go on or must be blocked or reviewed (PRD IAG7 F7).

## Requirements

### Requirement: Tax ids are compared through two normalized keys

The system SHALL normalize a tax id (CIF) by converting it to uppercase and removing every character
that is not an ASCII letter (`A`–`Z`) or digit (`0`–`9`), because the source of a tax id (the OCR, SAP
or any other ERP) cannot guarantee its format. Every normalized tax id SHALL yield two keys: the full
value, and the value without its first two characters when both are letters (a country prefix). Two
tax ids SHALL match when they share at least one key. A missing tax id, or one that normalizes to an
empty value, SHALL match nothing. Printed labels such as `NIF:` or `RNC` are NOT removed: a tax id
read with its label does not match the bare one (known limit, see design).

#### Scenario: Case, hyphens, spaces and dots do not prevent a match

- **WHEN** `B-83910570` is compared with `b83910570`, with `B 83910570` and with `B.83910570`
- **THEN** every pair matches

#### Scenario: Any separator is removed

- **WHEN** `B/83910570`, `B_83910570` and `(B)83910570` are compared with `B83910570`
- **THEN** every pair matches

#### Scenario: A printed label is not removed

- **WHEN** `RNC 101500156` is compared with `101500156`
- **THEN** they do not match, because the label letters stay in the normalized value and `RN` plus
  `C101500156` is not the bare number (documented limit)

#### Scenario: A Spanish VAT prefix matches the bare CIF

- **WHEN** `ESB83910570` is compared with `B83910570`
- **THEN** they match through the key without the first two letters

#### Scenario: A French VAT number matches with and without its prefix

- **WHEN** `FR 12 345678901` is compared with `12345678901`
- **THEN** they match

#### Scenario: A CIF starting with one letter and a digit keeps a single key

- **WHEN** `B83910570` is normalized
- **THEN** it yields only the key `B83910570`, because its first two characters are not both letters

#### Scenario: Different tax ids and missing ones do not match

- **WHEN** `B83910570` is compared with `B83910571`, or a null tax id is compared with any value
- **THEN** they do not match

### Requirement: Identification runs as a resolve step followed by a verdict step

Identification SHALL run as two ordered steps in `PROCESSING`, and only the resolve step (with the
supplier-identification table) in `RECEIVED`. The resolve step SHALL assign `businessPartnerId` and
`legalEntityId` and copy master data onto the invoice, and SHALL NOT change the invoice state, set an
issue nor send any notice. The verdict step SHALL set the identification issues and write the review
trace lines from the outcome reported by the resolve step, not by re-reading the copied fields, and
SHALL NOT move the invoice. The outcome SHALL travel in memory from resolve to verdict within the same
run; no step SHALL read it back from the trace. Every write of the resolve step (header fields and its
trace lines) SHALL commit or roll back together.

#### Scenario: Resolve never blocks nor notifies

- **WHEN** resolve finds no supplier for the invoice CIF
- **THEN** it leaves the state and the issues unchanged and sends no notice
- **AND** in `PROCESSING` the verdict sets `WITHOUT_SUPPLIER`

#### Scenario: A failing resolve write leaves nothing behind

- **WHEN** writing a trace line of the resolve step fails
- **THEN** neither the assigned ids nor the copied fields are persisted

### Requirement: Assigning a supplier or a legal entity copies the master's fiscal data

Whenever the resolve step or a user assigns a supplier or a legal entity, the system SHALL copy from
the current master record:

- supplier: `supplierLegalName` = the name of the business partner's tenant, `supplierTin` = the
  business partner's `tin` when it has one (a NULL master tin leaves the invoice CIF as it is); the `supplierAddress*`, `supplierCity`, `supplierPostalCode`,
  `supplierProvince` and `supplierCountryCode` fields SHALL NOT be touched; `fiscalPositionId` SHALL
  take the business partner's `purchasesFiscalPositionId` only when the invoice has no fiscal position,
  and SHALL stay editable afterwards;
- legal entity: `legalEntityLegalName` = `legalName` when it has one, otherwise `name`;
  `legalEntityTin` = `tin` (with the same rule: a NULL master tin never overwrites it).

Assigning again SHALL repeat the copy with the master values current at that moment. A change made to
a master record after the copy SHALL NOT modify any invoice.

#### Scenario: The supplier copy writes name and tin and leaves the address

- **WHEN** supplier S, whose tenant is named "Acme Supplies SL" and whose tin is `B83910570`, is
  assigned to an invoice that carries an OCR-read address
- **THEN** `supplierLegalName` is "Acme Supplies SL", `supplierTin` is `B83910570`, and the address
  fields keep the values read

#### Scenario: The fiscal position is preselected only when empty

- **WHEN** a supplier with `purchasesFiscalPositionId` P is assigned to an invoice with no fiscal
  position, and another invoice that already has fiscal position Q
- **THEN** the first invoice gets P and the second keeps Q

#### Scenario: The legal entity copy prefers the legal name

- **WHEN** legal entity A with `name` "IAG7 Norte" and `legalName` "IAG7 Norte SA" is assigned, and
  legal entity B with `name` "IAG7 Sur" and no `legalName` is assigned to another invoice
- **THEN** the first invoice shows "IAG7 Norte SA" and the second "IAG7 Sur"

#### Scenario: Reassigning copies the current master values

- **WHEN** supplier S's tin is corrected in the master and S is assigned again to an invoice
- **THEN** the invoice receives the corrected tin

#### Scenario: A later master change does not modify an assigned invoice

- **WHEN** supplier S is assigned to an invoice and S's tin and tenant name are then changed in the
  master
- **THEN** the invoice keeps the name and tin copied at assignment time

### Requirement: Every copy from the master leaves a trace line

Each copy SHALL write one trace line on the invoice, `SUPPLIER_DATA_COPIED` or
`LEGAL_ENTITY_DATA_COPIED`, in the same transaction as the copy, whose detail carries the origin
(`IDENTIFICATION` for the run in `RECEIVED`, `MANUAL_ASSIGNMENT` when a user assigns,
`RE_IDENTIFICATION` for every run in `PROCESSING`), the assigned id, and the previous and new value of
every field it wrote. The account SHALL be the user's for a manual assignment and NULL when the system
acted.

#### Scenario: The identification copy traces old and new values

- **WHEN** identification in `RECEIVED` copies supplier S onto an invoice whose read `supplierTin` was
  `ESB83910570` and S's tin is `B83910570`
- **THEN** a `SUPPLIER_DATA_COPIED` line with origin `IDENTIFICATION` records `supplierTin` from
  `ESB83910570` to `B83910570` and `supplierLegalName` from its read value to the tenant name

#### Scenario: A manual assignment traces the user

- **WHEN** a user assigns legal entity B to an invoice
- **THEN** a `LEGAL_ENTITY_DATA_COPIED` line with origin `MANUAL_ASSIGNMENT` carries that user's account

### Requirement: The invoice keeps the supplier address read by the OCR

When extraction creates an invoice, it SHALL write the supplier address read by the OCR into
`supplierAddressLine1`, `supplierAddressLine2`, `supplierCity`, `supplierPostalCode`,
`supplierProvince` and `supplierCountryCode`, each NULL when the OCR did not read it, cut to its
column length. `supplierCountryCode` SHALL be written only when the value read is exactly two letters,
uppercased; any other value SHALL leave it NULL, so no country code is ever invented. The supplier
copy from the master does not touch these fields.

#### Scenario: A read address lands in the supplier address fields

- **WHEN** the OCR reads the supplier address street "Calle Mayor 1", unit "2º B", postal code
  "28013", city "Madrid", region "Madrid" and country "ES"
- **THEN** the invoice is created with those values in the supplier address fields and
  `supplierCountryCode` "ES"

#### Scenario: A country that is not a two-letter code is not stored

- **WHEN** the OCR reads the supplier country as "ESP" or "Spain"
- **THEN** `supplierCountryCode` is NULL and the other address fields are still stored

### Requirement: Business partners store the keys of their tax id

Every business partner SHALL store `tinKeys`, the keys of its `tin` computed with the normalization of
the tax-id requirement, NULL when `tin` is NULL or normalizes to an empty value. The system SHALL
compute `tinKeys` on every create and every update of a business partner, whatever the caller (admin
screen, ERP synchronization, any future import), since those operations are the only write path of
the master. `tinKeys` SHALL NOT be writable by any client: create and update inputs do not accept it.
`tin` SHALL be stored as received, for display. `tinKeys` SHALL be indexed for array-overlap lookups,
and every business partner existing before this change SHALL get its `tinKeys` computed by a
migration.

#### Scenario: Creating a partner computes its keys

- **WHEN** a business partner is created with tin `ES-B83910570`
- **THEN** it stores `tin` `ES-B83910570` and `tinKeys` `[ESB83910570, B83910570]`

#### Scenario: Changing the tin recomputes the keys

- **WHEN** that partner's tin is updated to `A11111111`
- **THEN** its `tinKeys` become `[A11111111]`

#### Scenario: A partner without tin has no keys

- **WHEN** a business partner is created or updated with tin NULL
- **THEN** its `tinKeys` is NULL and no invoice CIF finds it

#### Scenario: A client cannot write the keys

- **WHEN** a create or update request carries `tinKeys`
- **THEN** the request is rejected or the value is ignored, and the stored keys are the computed ones

#### Scenario: Existing partners are backfilled

- **WHEN** the migration runs on a database with partners created before this change
- **THEN** every partner with a tin gets the same `tinKeys` the create operation would compute

### Requirement: Both rules tables compare the same invoice and supplier-master fields

Both rules-engine entities SHALL offer the same comparable fields over the invoice's own columns, the
columns of the assigned supplier in the master and `SUPPLIER_EXISTS` (`true` with a supplier, null
without one), with the same codes, labels and value types, each read from the PERSISTED invoice
through the evaluation's options, so a later evaluation (the business table after the
identification table) sees what the earlier one wrote; within one evaluation every rule sees the
invoice as it was when that evaluation started. Those fields
SHALL be declared once and shared by both entities. The business entity SHALL additionally keep the
condition "the supplier belongs to the legal entity of the invoice", one field per active
custom-field definition of the header, one line field per active custom-field definition of the line,
and one discrepancy field per field of the extraction field dictionary; it SHALL NOT offer `STATE`,
because the business table runs only in `PROCESSING`. The identification entity SHALL NOT offer the
business-only fields. A custom-field definition of type `BOOLEAN` and every discrepancy field SHALL be
offered as a `BOOLEAN` field with no options.

#### Scenario: Same vocabulary in both tables

- **WHEN** both entities are registered at boot
- **THEN** every invoice field, every supplier-master field and `SUPPLIER_EXISTS` appears in both with the same code and value type

#### Scenario: A later identification rule sees an earlier association

- **WHEN** an identification rule associates a supplier and a later identification rule of the same
  evaluation reads `SUPPLIER_EXISTS` or a supplier-master field
- **THEN** the later rule sees the invoice as it was before the association, and the association is
  applied after every identification rule was evaluated

#### Scenario: The business table sees the association of the identification table

- **WHEN** the identification table associates a supplier and the business table is evaluated next
  in `PROCESSING`
- **THEN** the business rules see the supplier the association stored

#### Scenario: Business-only fields stay in the business table

- **WHEN** the client opens the supplier-identification entity
- **THEN** the supplier/legal-entity condition, the custom-field fields, the line custom-field fields
  and the discrepancy fields are not offered

#### Scenario: The business table has no state field

- **WHEN** the client opens the business entity
- **THEN** no `STATE` field is offered

#### Scenario: Business-only yes/no fields are BOOLEAN

- **WHEN** the client opens the business entity
- **THEN** its `BOOLEAN` custom fields and its discrepancy fields are `BOOLEAN` fields, with no options

### Requirement: The business catalog no longer holds the association action

A database migration SHALL delete, from the catalog of the purchase-invoice business entity, the
`ASSOCIATE_TO_SUPPLIER` action type and every row that references it (the cells of decision-table
columns of that action type, those columns, and the generated rule actions). The registrar never
deletes catalog rows (BR-AUTOMATION-RULES-ENGINE-006, -011); without the migration the action type
would stay selectable and a stored rule using it would fail every evaluation with
`ACTION_TYPE_NOT_REGISTERED` (BR-AUTOMATION-RULES-ENGINE-005). The migration SHALL be a no-op on a
database that has no such rows and SHALL NOT touch any other entity.

#### Scenario: Stored business rule with the association

- **WHEN** the migration runs on a database where a business definition has an `ASSOCIATE_TO_SUPPLIER` column with filled cells
- **THEN** the cells, the column, the generated rule actions and the business action type are deleted, and the rest of the definition, its rows and their rules remain

#### Scenario: Nothing to clean

- **WHEN** the migration runs on a database without that action type
- **THEN** it deletes nothing and succeeds

#### Scenario: The identification entity is untouched

- **WHEN** the migration runs after the identification entity was registered
- **THEN** the identification entity's own `ASSOCIATE_TO_SUPPLIER` action type and its rules remain

### Requirement: The business table publishes the header and line custom fields by their key

At boot, the business entity SHALL declare one field per active custom-field definition of the
purchase invoice header, with code `CF_<key>`, and one line field per active custom-field definition
of the purchase invoice line, with code `LINE_CF_<key>`. The key SHALL be used exactly as the
definition stores it, with no case change or other normalisation, so two keys that differ only in
case are two fields. Both SHALL map the definition type the same way: `TEXT` and `DATE` as `TEXT`,
`BOOLEAN` as `BOOLEAN` with no options (the stored boolean is compared by its text form, `true` or
`false`), `NUMBER` as `NUMBER` (the stored value as a number), `SELECT` as `OPTIONS` over the
definition's active options, compared by option code; `MULTISELECT` and `ENCRYPTED` SHALL register no
value field. The label SHALL be the English text of the definition label, else the first available,
else the key. A header field SHALL resolve the persisted value of the invoice, null without one. A line
field SHALL resolve, through the evaluation's options, a list with one value per stored position of
the invoice in ascending position number, null for a position without value; a condition on it holds
when some position holds (BR-AUTOMATION-RULES-ENGINE-018). A definition created or associated after
boot SHALL appear only after a restart, because the registration runs once per process. A rule saved while a `BOOLEAN`
definition was offered as `TEXT` (`CF_<key> EQUALS true` or `EQUALS false`) SHALL give the same result once the field
is `BOOLEAN`, with no change to the stored rule.

#### Scenario: Header custom field code is the key

- **WHEN** the application boots with an active header definition of key `agencyCode` and type `TEXT`
- **THEN** the business entity has a `TEXT` field `CF_agencyCode`, and no field named after the definition id

#### Scenario: Line custom field holds one value per position

- **WHEN** an invoice has three positions whose line custom field `locator` holds `A1`, nothing and `B2`
- **THEN** the fact of `LINE_CF_locator` is `["A1", null, "B2"]` in position-number order, and a rule
  `LINE_CF_locator EQUALS B2` holds

#### Scenario: Keys that differ only in case stay apart

- **WHEN** two active line definitions have keys `Locator` and `locator`
- **THEN** the business entity declares both `LINE_CF_Locator` and `LINE_CF_locator`

#### Scenario: Line SELECT compares by option code

- **WHEN** a line `SELECT` definition stores option ids per position
- **THEN** the fact of its `LINE_CF_<key>` field is the list of the active option codes, null for a
  position without value or with an inactive option

#### Scenario: Unsupported types register no value field

- **WHEN** an active line or header definition is `MULTISELECT` or `ENCRYPTED`
- **THEN** no `CF_<key>` or `LINE_CF_<key>` field is declared for it

#### Scenario: A BOOLEAN custom field is a BOOLEAN field

- **WHEN** the application boots with an active header definition `flag` and an active line definition
  `flag`, both of type `BOOLEAN`
- **THEN** the business entity declares `CF_flag` and `LINE_CF_flag` as `BOOLEAN` fields without options
- **AND** an active definition of type `DATE` is still declared as a `TEXT` field

#### Scenario: A rule stored on the former TEXT field keeps its result

- **WHEN** a rule `CF_flag EQUALS true` was saved while the field was `TEXT`, the application reboots
  with the field as `BOOLEAN`, and an invoice stores the value `true`
- **THEN** the condition holds, as it did before
- **AND** for an invoice without a value (null) neither `EQUALS true` nor `EQUALS false` holds, as before

### Requirement: The FORWARD_PDF body keeps its line breaks

The `FORWARD_PDF` action of the purchase invoice business rules table SHALL declare its optional
`body` parameter as `MULTILINE_TEXT` and its optional `subject` parameter as `TEXT`. When a rule
carries a body, the forwarded mail SHALL send it as plain text with the line breaks of the rule
unchanged; only the leading and trailing blank space SHALL be removed. A blank body SHALL keep the
default text.

#### Scenario: A multi-line body reaches the mail with its line breaks

- **WHEN** a `FORWARD_PDF` rule with the body `Hello,\n\nThe invoice is attached.\n\nRegards` runs on
  a purchase invoice
- **THEN** the forwarded mail's plain-text body is `Hello,\n\nThe invoice is attached.\n\nRegards`

#### Scenario: A blank body keeps the default text

- **WHEN** a `FORWARD_PDF` rule carries a body made only of spaces and line breaks
- **THEN** the forwarded mail carries the default body text

### Requirement: Identification runs in RECEIVED for the step 2 profile and in every PROCESSING

Identification (resolve, then the supplier-identification table) SHALL run at these points, as
explicit calls:

- at the end of extraction, in `RECEIVED`, with origin `IDENTIFICATION`, only so the step 2 decision
  reads the profile of the identified supplier. This run SHALL set no issue and SHALL NOT move the
  invoice on its result;
- in every return of an `IN_REVIEW` invoice to the flow that can change its supplier (the supplier
  master release and the reprocess), with origin `RE_IDENTIFICATION`, for the same reason: the step 2
  profile reads the supplier rows only when the invoice has a supplier, so the step 2 decision SHALL
  be taken again with the supplier the identification stored. The three returns (end of extraction,
  supplier release, reprocess) SHALL share one routine: identify, decide step 2, move to `EXTENDING`
  when it is needed and to `EXTRACTED` otherwise;
- in every `PROCESSING`, with origin `RE_IDENTIFICATION`, followed by the verdict, which sets the
  identification issues.

Neither run SHALL call the OCR provider nor any AI model, and neither SHALL read the invoice trace.
The previous decision of identifying once per pass is retired: the `PROCESSING` run repeats the
`RECEIVED` one on the current data and, by the resolve requirement, changes nothing when the data did
not change.

#### Scenario: The first identification only picks the profile

- **WHEN** extraction completes for an invoice whose CIF matches no supplier
- **THEN** the invoice is not moved by that result and holds no `WITHOUT_SUPPLIER` until `PROCESSING`

#### Scenario: The three returns decide step 2 after identifying

- **WHEN** the end of extraction, the supplier master release or the reprocess of an `IN_REVIEW`
  invoice returns an invoice to the flow
- **THEN** the same routine identifies it, decides step 2 on the identified supplier and moves it to
  `EXTENDING` or `EXTRACTED`

#### Scenario: The second identification writes nothing new

- **WHEN** `PROCESSING` identifies an invoice whose data did not change since `RECEIVED`
- **THEN** the same supplier and legal entity are kept and no copy trace line is written

### Requirement: The verdict sets the identification issues

The verdict SHALL run in `PROCESSING` on the resolve outcome (and on an association made by the
supplier-identification table, which counts as resolved with no CIF mismatch,
`ASSIGNED_BY_RULE`). It SHALL set, and otherwise clear, these issues: `WITHOUT_SUPPLIER` when no
supplier matches the CIF read or there is no CIF; `SEVERAL_SUPPLIERS` when several suppliers match;
`SUPPLIER_TIN_MISMATCH` when the CIF read does not match the PORTAL channel supplier and no single
supplier matches it (it comes together with `SEVERAL_SUPPLIERS` when several do, and never with
`WITHOUT_SUPPLIER`); `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY` when the customer CIF matches no legal entity or is missing. The
verdict SHALL NOT move the invoice nor send a notice itself. It SHALL keep writing the
`SUPPLIER_TIN_MISMATCH` and `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY` trace lines with the CIFs read, as a
record.

#### Scenario: No supplier

- **WHEN** the resolve outcome reports no supplier
- **THEN** the verdict sets `WITHOUT_SUPPLIER` and the invoice is not moved by the verdict

#### Scenario: A fixed supplier clears the issue

- **WHEN** an invoice holding `WITHOUT_SUPPLIER` is reprocessed after its supplier was created in the
  master
- **THEN** the verdict clears `WITHOUT_SUPPLIER`

#### Scenario: A mismatch with several suppliers sets both issues

- **WHEN** the outcome reports the PORTAL mismatch and several suppliers matching the CIF read
- **THEN** the invoice holds `SUPPLIER_TIN_MISMATCH` and `SEVERAL_SUPPLIERS`, and not
  `WITHOUT_SUPPLIER`

#### Scenario: Supplier and legal entity both wrong

- **WHEN** the outcome reports no supplier and a customer CIF without legal entity
- **THEN** the invoice holds both `WITHOUT_SUPPLIER` and `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY`

### Requirement: The duplicate check sets DUPLICATED

In `PROCESSING` the duplicate check SHALL count, in the database, the invoices received before this one
(lower `rowId`) whose `supplierTin` shares a key with this one (BR-BPP-PURCHASE-INVOICE-HEADER-003) and
whose normalized `supplierInvoiceNumber` is equal. A count above zero SHALL set `DUPLICATED`;
otherwise, or when `isDuplicateForced` is `true`, or when the CIF or the number is missing, it SHALL
clear it. The force-duplicate operation, behind its own permission, SHALL set `isDuplicateForced` and
run the manual transition `IN_REVIEW` → `EXTRACTED` with the current account in one transaction; the
screen labels it "Accept duplicate". The generic transition and the reprocess operation SHALL NOT
refuse an invoice that holds `DUPLICATED`: a person who corrected the supplier invoice number or the
supplier reprocesses, and the duplicate check runs again on the current data; if it still matches, the
invoice returns to `IN_REVIEW` with `DUPLICATED` and the `DUPLICATE_INVOICE` notice repeats. An
accepted duplicate (`isDuplicateForced`) edited later is not checked again.

#### Scenario: A second copy is flagged

- **WHEN** an invoice reaches `PROCESSING` with the CIF and supplier number of an earlier invoice
- **THEN** it holds `DUPLICATED` and moves to `IN_REVIEW`, and the earlier invoice is not affected

#### Scenario: Forcing a duplicate

- **WHEN** a user with the force-duplicate permission forces an `IN_REVIEW` invoice holding
  `DUPLICATED`
- **THEN** `isDuplicateForced` is `true`, the invoice is in `EXTRACTED`, and the next `PROCESSING`
  clears `DUPLICATED`

#### Scenario: Reprocess after correcting the number

- **WHEN** a reviewer corrects the supplier invoice number of an `IN_REVIEW` invoice holding
  `DUPLICATED`, saves and reprocesses it
- **THEN** the transition runs, and the next `PROCESSING` clears `DUPLICATED`

#### Scenario: Reprocess without correcting

- **WHEN** a reviewer reprocesses an `IN_REVIEW` invoice holding `DUPLICATED` without changes
- **THEN** the transition runs, the next `PROCESSING` sets `DUPLICATED` again, the invoice returns to
  `IN_REVIEW` and `DUPLICATE_INVOICE` is sent again

### Requirement: The business catalog no longer holds the state move nor the state field

A database migration SHALL delete, from the catalog of the purchase-invoice business entity, the
`MOVE_TO_STATE` action type and the `STATE` field, and every row that references them: the cells of
the decision-table columns of either, those columns, the generated rule actions and the generated
rule conditions. The registrar never deletes catalog rows (BR-AUTOMATION-RULES-ENGINE-006, -011), so
without the migration both would stay selectable and fail every evaluation
(BR-AUTOMATION-RULES-ENGINE-005). The migration SHALL follow the precedent
`20261018171544_remove-associate-to-supplier-from-invoice-business-rules`, SHALL be a no-op on a
database without those rows, and SHALL NOT touch any other entity.

#### Scenario: Stored rules with the state move and the state field

- **WHEN** the migration runs on a database where a business definition has a `MOVE_TO_STATE` column
  and a `STATE` condition column
- **THEN** both columns, their cells, the generated actions and conditions, the action type and the
  field are deleted, and the rest of the definition and its rows remain

#### Scenario: Nothing to clean

- **WHEN** the migration runs on a database without those rows
- **THEN** it deletes nothing and succeeds

### Requirement: The supplier is resolved from the channel or the invoice CIF without overwriting a mismatching CIF

On each evaluation the resolve step SHALL determine the supplier from the current data only, with no
evaluation counter or marker:

1. When the invoice has no `businessPartnerId` and its source document carries a `businessPartnerId`
   (PORTAL channel): when the CIF read is present, the supplier has a tin in the master, and they do
   not match, the channel supplier SHALL NOT be assigned and its tin SHALL NOT be copied; the CIF
   read SHALL be searched among the suppliers exactly as in case 3 (same indexed lookup, same
   candidates), on every run and also the first one: exactly one match → that supplier is assigned and
   copied (its tin matches the CIF read, so the copy overwrites nothing that disagrees); no match →
   nothing is assigned or copied and the outcome reports the mismatch with both CIFs; several matches →
   nothing is assigned or copied and the outcome reports the mismatch and the several suppliers.
   Otherwise the channel supplier SHALL be assigned and copied.
2. Otherwise, when the invoice `supplierTin` matches the tin of the assigned supplier, or the assigned
   supplier has no tin in the master (nothing contradicts it), the supplier SHALL be kept with no copy.
3. Otherwise the supplier SHALL be searched by the invoice `supplierTin` among the business partners
   whose `type` contains `SUPPLIER` (no other partner type is a candidate, and the counts below count
   only those), through an indexed lookup of the partners whose stored tax-id keys share a key with
   the invoice CIF, never by loading every supplier: exactly one match → assigned and copied; several
   matches → `businessPartnerId` set to NULL and the outcome reports several suppliers; no match or no
   CIF → `businessPartnerId` set to NULL and the outcome reports no supplier.

A supplier whose CIF does not match the invoice CIF SHALL never stay assigned through case 3, and a
read supplier CIF that differs from the master SHALL never be overwritten by resolve. Run twice on
the same data, resolve SHALL give the same outcome and write nothing the second time
(BR-BPP-PURCHASE-INVOICE-HEADER-004 is replaced).

#### Scenario: A PORTAL invoice with another CIF and no supplier for it keeps the mismatch

- **WHEN** an invoice with no supplier comes from a document uploaded through the portal by supplier
  S, the CIF read on the invoice does not match S's tin, and no supplier matches the CIF read
- **THEN** `businessPartnerId` stays NULL, `supplierTin` keeps the CIF read, and the outcome reports
  the mismatch

#### Scenario: A PORTAL invoice whose CIF belongs to one other supplier is assigned to it

- **WHEN** the same invoice carries a CIF read that matches the tin of exactly one other supplier T
- **THEN** T is assigned instead of S, T's master data is copied with a trace line, and no mismatch is
  reported

#### Scenario: A PORTAL invoice whose CIF matches several suppliers keeps the mismatch

- **WHEN** the same invoice carries a CIF read that matches the tin of two suppliers
- **THEN** none is assigned, nothing is copied, and the outcome reports the mismatch and the several
  suppliers

#### Scenario: The mismatch is stable

- **WHEN** that invoice is identified again without edits
- **THEN** the outcome reports the same mismatch and nothing is written

#### Scenario: The PORTAL supplier with a matching CIF is assigned

- **WHEN** supplier S uploads an invoice whose read CIF matches S's tin through either key
- **THEN** S is assigned and its data copied

#### Scenario: A PORTAL supplier without tin in the master is assigned

- **WHEN** a PORTAL invoice with read CIF `B83910570` comes from supplier S, whose master tin is NULL
- **THEN** S is assigned, `supplierTin` stays `B83910570`, and no mismatch is reported

#### Scenario: A matching supplier is kept without a new copy

- **WHEN** an invoice assigned to supplier S, whose `supplierTin` matches S's tin, is evaluated again
- **THEN** S stays assigned and no copy trace line is written

#### Scenario: A unique CIF match assigns the supplier

- **WHEN** an invoice with no channel supplier carries a CIF that matches exactly one business partner
- **THEN** that business partner is assigned and copied

#### Scenario: A partner that is not a supplier is not a candidate

- **WHEN** the invoice CIF matches one business partner of type `SUPPLIER` and one of type `CUSTOMER`
  only, both with the same tin
- **THEN** the `SUPPLIER` partner is assigned and the outcome does not report several suppliers
- **AND** when only the `CUSTOMER` partner carries that CIF, the outcome reports no supplier

#### Scenario: Several suppliers with the same CIF assign none

- **WHEN** the invoice CIF matches two business partners
- **THEN** `businessPartnerId` is NULL and the outcome reports several suppliers

#### Scenario: A supplier whose CIF no longer matches is removed

- **WHEN** an invoice assigned to supplier S is evaluated again after a user changed `supplierTin` to a
  CIF that matches no business partner
- **THEN** `businessPartnerId` becomes NULL and the outcome reports no supplier

### Requirement: The legal entity is resolved from the customer CIF without overwriting a mismatching CIF

On each evaluation the resolve step SHALL determine the legal entity from the current data only:

1. When the invoice `legalEntityTin` matches the tin of the assigned legal entity, it SHALL be kept
   with no copy.
2. Otherwise the legal entity SHALL be searched by `legalEntityTin`: exactly one match → assigned and
   copied, even if the receiving channel set another one.
3. When the search finds several or none, or the invoice carries no customer CIF, the currently
   assigned legal entity (at creation, the receiving channel's) SHALL be kept with no copy, so the
   customer CIF read is never overwritten; the outcome reports the customer CIF without legal entity
   together with the CIF that was read.

Run twice on the same data, this resolution SHALL give the same outcome and write nothing the second
time.

#### Scenario: A customer CIF match overrides the channel legal entity

- **WHEN** a document received in the mailbox of legal entity A produces an invoice whose customer CIF
  matches legal entity B
- **THEN** the invoice is assigned to B and B's data is copied

#### Scenario: A customer CIF without legal entity keeps the channel's and the CIF read

- **WHEN** the customer CIF of an invoice received through legal entity A matches no legal entity
- **THEN** the invoice keeps A, `legalEntityTin` keeps the CIF read, and the outcome reports it

#### Scenario: The next evaluation reports the same

- **WHEN** that invoice is evaluated again without edits
- **THEN** the outcome reports the customer CIF without legal entity again and nothing is written

#### Scenario: A missing customer CIF behaves like a CIF without legal entity

- **WHEN** the OCR read no customer CIF and the channel assigned legal entity A
- **THEN** A is kept, nothing is copied and the outcome reports the customer CIF without legal entity

### Requirement: A CIF that diverges from the PORTAL supplier is the SUPPLIER_TIN_MISMATCH issue

When the PORTAL channel supplier is not assigned because the CIF read does not match its tin and no
single supplier matches the CIF read (case 1 of the supplier requirement), the verdict SHALL set
`SUPPLIER_TIN_MISMATCH` and write a
`SUPPLIER_TIN_MISMATCH` trace line with the CIF read and the supplier's tin. The
`SUPPLIER_TIN_MISMATCH` notice SHALL be sent to the contacts of the invoice's legal entity after
`PROCESSING` moves the invoice to `IN_REVIEW` with that issue. A supplier without tin in the master,
or a missing CIF read, raises no divergence. `SUPPLIER_TIN_MISMATCH` SHALL be a member of the closed
notice-type catalog of legal-entity contacts, accepted on create and update of a contact, with subject
and body translations in English and Spanish.

#### Scenario: A PORTAL invoice with another CIF goes to review

- **WHEN** supplier S uploads an invoice through the portal whose read CIF matches no key of S's tin
  and no supplier of the master
- **THEN** S is not assigned, the invoice moves to `IN_REVIEW` with `SUPPLIER_TIN_MISMATCH`, the notice
  is sent to the legal entity's subscribed contacts, and a trace line records both CIFs

#### Scenario: A PORTAL invoice whose CIF matches raises nothing

- **WHEN** the read CIF matches S's tin through either key
- **THEN** no `SUPPLIER_TIN_MISMATCH` issue, notice or trace line is produced

#### Scenario: A PORTAL supplier without tin in the master raises nothing

- **WHEN** supplier S, whose master tin is NULL, uploads an invoice through the portal with read CIF
  `B83910570`
- **THEN** S is assigned and no `SUPPLIER_TIN_MISMATCH` issue, notice or trace line is produced

#### Scenario: A contact can subscribe to the notice type

- **WHEN** a legal-entity contact is created with `notificationTypes` containing `SUPPLIER_TIN_MISMATCH`
- **THEN** the contact is accepted

### Requirement: A manual assignment copies on change and never moves the invoice

The update-by-id operation of the invoice and the review save operation
(`businessPartnerPortalSavePurchaseInvoiceHeader`) SHALL run the supplier copy only when the payload's
`businessPartnerId` is not null and differs from the stored one (or, in the review save only, when
the payload carries `isSupplierSelected: true` with a non-null `businessPartnerId`, even unchanged),
and the legal-entity copy only when `legalEntityId` is not null and differs from the stored one (or, in
the review save only, when the payload carries `isLegalEntitySelected: true` with a non-null
`legalEntityId`, even unchanged). A manual assignment is a person's decision: its copy writes the
master tin even over a different CIF read. The copied values SHALL win over any `supplier*` or
`legalEntity*` value sent in the same payload, and the copy SHALL be persisted in the same transaction
as the rest of the update with its trace line. The assignment SHALL NOT move the invoice, change its
issues, nor run any check or rules table: the reviewer reprocesses with the manual transition. Both
operations SHALL share one implementation of this behavior, so they cannot diverge.

#### Scenario: Assigning a supplier does not move the invoice

- **WHEN** a user updates an `IN_REVIEW` invoice holding `WITHOUT_SUPPLIER` with `businessPartnerId` S
- **THEN** S's data is copied, the invoice stays in `IN_REVIEW` and still holds `WITHOUT_SUPPLIER`
  until it is reprocessed

#### Scenario: The copy wins over the form fields

- **WHEN** the same update carries `businessPartnerId` S and `supplierTin` "X123"
- **THEN** the invoice ends with S's tin, not "X123"

#### Scenario: An unchanged id does not copy

- **WHEN** a user saves an invoice with the same `businessPartnerId` and a corrected `supplierLegalName`, without selecting the supplier
- **THEN** no copy runs, the corrected name is stored, and no copy trace line is written

#### Scenario: An explicitly selected supplier copies even when unchanged

- **WHEN** a reviewer re-selects the already assigned supplier and saves through the review save
- **THEN** the master data are copied again with a `MANUAL_ASSIGNMENT` trace line

#### Scenario: An explicitly selected legal entity copies even when unchanged

- **WHEN** a reviewer re-selects the already assigned legal entity and saves through the review save
- **THEN** `legalEntityLegalName` and `legalEntityTin` are copied again with a `LEGAL_ENTITY_DATA_COPIED` trace line of origin `MANUAL_ASSIGNMENT`

#### Scenario: The review save assigns like the update-by-id

- **WHEN** a reviewer saves the invoice through the review save with a different supplier S
- **THEN** S's data is copied with a `MANUAL_ASSIGNMENT` trace line in the save's transaction, exactly as the update-by-id does

### Requirement: A supplier added or changed in the master releases the invoices waiting for it

When a business partner whose `type` contains `SUPPLIER` is created or updated, the system SHALL find
the `IN_REVIEW` invoices holding `WITHOUT_SUPPLIER` or `SUPPLIER_TIN_MISMATCH` whose `supplierTin`
(the CIF read) matches the business partner's tin. Each one SHALL go through the shared routine as the
system: it is identified again (which assigns the new supplier), step 2 is decided again with the
profile of that supplier, and the invoice moves through the automatic edge to `EXTENDING` when step 2
is needed and to `EXTRACTED` otherwise, clearing `WITHOUT_SUPPLIER` and `SUPPLIER_TIN_MISMATCH` in the
transaction of the move and no other issue. The move SHALL happen only if the locked row is still in
`IN_REVIEW`. An invoice that also holds `SEVERAL_SUPPLIERS` SHALL NOT be routed, because saving one of
the matching suppliers never resolves that ambiguity. A failure on one invoice SHALL NOT stop the others nor fail the master operation. A
business partner without tin, or whose `type` does not contain `SUPPLIER`, releases nothing.

#### Scenario: A new supplier releases the invoices waiting for it

- **WHEN** a business partner with tin `B83910570` is created while two invoices with supplier CIF
  `ES-B83910570` are in `IN_REVIEW` with `WITHOUT_SUPPLIER` and the profile of the new supplier asks
  for no field
- **THEN** both are identified (the new supplier is assigned), move to `EXTRACTED` without
  `WITHOUT_SUPPLIER`, and their `PROCESSING` runs the checks

#### Scenario: The supplier profile needs step 2

- **WHEN** the same partner is created and its extraction profile has a field
- **THEN** the invoices move to `EXTENDING` instead, and step 2 reads that field

#### Scenario: A mismatching PORTAL invoice is released by the supplier its CIF belongs to

- **WHEN** a business partner with tin `B83910570` is created while an `IN_REVIEW` invoice of another
  supplier's upload holds `SUPPLIER_TIN_MISMATCH` and the CIF read `ES-B83910570`
- **THEN** the invoice is assigned to the new supplier, moves to `EXTRACTED` or `EXTENDING` without
  `SUPPLIER_TIN_MISMATCH`, and keeps its other issues

#### Scenario: An invoice with several matching suppliers is not routed

- **WHEN** a business partner with tin `B83910570` is updated while an `IN_REVIEW` invoice holds
  `SUPPLIER_TIN_MISMATCH` and `SEVERAL_SUPPLIERS` with the CIF read `ES-B83910570`
- **THEN** the invoice is not routed and keeps its state, issues and notice

#### Scenario: Unrelated invoices stay in review

- **WHEN** a business partner with tin `B83910570` is updated
- **THEN** an `IN_REVIEW` invoice with CIF `A11111111` and `WITHOUT_SUPPLIER` is not moved

#### Scenario: Invoices in review for another reason are not moved

- **WHEN** a business partner with tin `B83910570` is created while an `IN_REVIEW` invoice with that
  CIF holds only `TAX_ERROR`
- **THEN** that invoice is not moved

#### Scenario: A partner that is not a supplier releases nothing

- **WHEN** a business partner of type `CUSTOMER` with tin `B83910570` is created while an invoice with
  supplier CIF `B83910570` holds `WITHOUT_SUPPLIER`
- **THEN** the invoice stays in `IN_REVIEW`

### Requirement: Purchase invoices have a supplier-identification table and a business table without a free state move

The portal SHALL register two rules-engine entities for purchase invoices. The supplier-identification
entity SHALL have its own entity type, different from the entity type of the invoice state machine,
SHALL NOT bind the state machine, and SHALL declare exactly one action, `ASSOCIATE_TO_SUPPLIER`, whose
parameter, effect, copy of the supplier's fiscal data (origin `RULES_ENGINE`) and failures stay as
they are. The business entity SHALL keep the invoice entity type, SHALL NOT bind the state machine (so
the engine offers no `MOVE_TO_STATE` for it), and SHALL declare `DELETE`, `APPROVE`, `HOLD`, `REVIEW`
and `FORWARD_PDF`; it SHALL NOT declare `ASSOCIATE_TO_SUPPLIER`. The portal SHALL move the invoice
from its actions through the state-machine ports it already uses. Neither entity requires a change in
the `automation` engine or in the rules administration screens.

#### Scenario: The identification table offers only the association

- **WHEN** the client opens the supplier-identification entity in the rules administration
- **THEN** the only action type offered is `ASSOCIATE_TO_SUPPLIER` and no state move is offered

#### Scenario: The business table offers no free state move

- **WHEN** the client opens the purchase-invoice business entity in the rules administration
- **THEN** the action types offered are `DELETE`, `APPROVE`, `HOLD`, `REVIEW` and `FORWARD_PDF`, and
  neither `MOVE_TO_STATE` nor `ASSOCIATE_TO_SUPPLIER` is among them

#### Scenario: The identification entity never shares the state machine's entity type

- **WHEN** the application boots
- **THEN** the supplier-identification entity is registered under an entity type that is neither the business entity's nor the invoice state machine's

### Requirement: PROCESSING checks the required profile fields

In every `PROCESSING`, after identification and before the verdict, the required-fields check SHALL
read the `isRequired` fields of the invoice's effective extraction profile and compare them with the
invoice's CURRENT values. Header fixed fields are read from the header columns. Custom fields are read
through the custom-field value store. A LINE field is missing when any stored position lacks it. A
value is missing when it is null, a blank text or an empty list. When at least one is missing, the
check SHALL set `REQUIRED_FIELDS_MISSING` and write one `REQUIRED_EXTRACTION_FIELDS_MISSING` trace
listing the missing fields (scope, origin, code and, for a line field, the positions without it);
when none is missing it SHALL clear the issue. The check SHALL NOT move the invoice and SHALL NOT stop
the other checks. A save SHALL NOT run it.

#### Scenario: Required field missing after step 2

- **WHEN** the supplier profile requires the agency code and step 2 did not find it
- **THEN** `PROCESSING` sets `REQUIRED_FIELDS_MISSING` with a trace naming the field, the other checks
  still run, and the invoice moves to `IN_REVIEW` without the business rules

#### Scenario: Required line field missing on one position

- **WHEN** the line locator is required and position 3 of 4 has none
- **THEN** the invoice holds `REQUIRED_FIELDS_MISSING` and the trace names the locator with position 3

#### Scenario: Reprocess after filling the field

- **WHEN** a reviewer fills the missing field, saves, and reprocesses the invoice
- **THEN** the check clears `REQUIRED_FIELDS_MISSING`

#### Scenario: Everything present

- **WHEN** every required field has a value
- **THEN** the check sets no issue and writes no trace

### Requirement: The business table publishes one discrepancy field per dictionary field, read from the invoice

At boot, the business entity SHALL declare one discrepancy field, of type `BOOLEAN`, for each field of
the extraction field dictionary (BR-BPP-EXTRACTION-FIELD-001): the seeded FIXED fields and every active
custom-field definition of the header and of the line, whatever its type. The codes SHALL be:

| Dictionary field | Discrepancy code | Field kind |
| ---------------- | ---------------- | ---------- |
| FIXED, HEADER, `supplierInvoiceNumber` | `DISCREPANCY_SUPPLIER_INVOICE_NUMBER` (the code in upper snake case) | scalar |
| FIXED, LINE, `quantity` | `DISCREPANCY_LINE_QUANTITY` | line field |
| CUSTOM, HEADER, key `agencyCode` | `DISCREPANCY_CF_agencyCode` (key verbatim) | scalar |
| CUSTOM, LINE, key `locator` | `DISCREPANCY_LINE_CF_locator` (key verbatim) | line field |

Every discrepancy field SHALL take no options and SHALL resolve from the persisted invoice column
`stepTwoDiscrepancies`, through the evaluation's options, never from the trace nor from memory. A
HEADER discrepancy SHALL resolve `true` when the column holds an entry with the same scope, origin and
code, and `false` otherwise. A LINE discrepancy SHALL be a line field that resolves one boolean per
position of the invoice, in ascending position number: `true` for a position whose id is the
`positionId` of an entry with the same scope, origin and code, `false` otherwise; an invoice without
positions resolves an empty list. A discrepancy fact SHALL never be null. Because a line condition
holds when some position holds (BR-AUTOMATION-RULES-ENGINE-018), `EQUALS true` on a line discrepancy
means "some line is discrepant". The client decides with its rules what a discrepancy implies
(`REVIEW`, `HOLD` or nothing); a discrepancy no rule uses SHALL change nothing. The list of dictionary
fields SHALL come from the same sources the dictionary is built from, so a field added to the
dictionary reaches the engine at the next boot with no code change. A rule saved while a field was
`OPTIONS` Yes/No SHALL give the same result with no change to the stored rule.

#### Scenario: Every dictionary field has its discrepancy

- **WHEN** the application boots with the 21 seeded FIXED fields, one active header definition
  `agencyCode` and one active line definition `locator`
- **THEN** the business entity declares 23 discrepancy fields, among them
  `DISCREPANCY_SUPPLIER_INVOICE_NUMBER`, `DISCREPANCY_LINE_QUANTITY`, `DISCREPANCY_CF_agencyCode` and
  `DISCREPANCY_LINE_CF_locator`, all of them `BOOLEAN` fields without options, the line ones declared
  as line fields

#### Scenario: A new custom field appears without a code change

- **WHEN** an operator creates an active line definition `flightNumber` and the application restarts
- **THEN** the business entity declares `LINE_CF_flightNumber` and `DISCREPANCY_LINE_CF_flightNumber`

#### Scenario: A rule sends the discrepant invoice to review

- **WHEN** a business rule `DISCREPANCY_SUPPLIER_INVOICE_NUMBER EQUALS true` → `REVIEW` exists and
  `stepTwoDiscrepancies` lists `supplierInvoiceNumber`
- **THEN** `PROCESSING` moves the invoice to `IN_REVIEW` with `RULE_REVIEW`

#### Scenario: No rule, no effect

- **WHEN** `stepTwoDiscrepancies` lists `locator` and no business rule uses `DISCREPANCY_LINE_CF_locator`
- **THEN** the invoice is decided as without the discrepancy

#### Scenario: A discrepant line position makes the line condition hold

- **WHEN** an invoice has two positions and `stepTwoDiscrepancies` holds `locator` only for position 2
- **THEN** the fact of `DISCREPANCY_LINE_CF_locator` is `[false, true]` and `EQUALS true` holds

#### Scenario: A reviewed discrepancy no longer holds

- **WHEN** a reviewer reprocesses an invoice that went to `IN_REVIEW` through a discrepancy rule,
  without changing any field
- **THEN** the manual transition emptied `stepTwoDiscrepancies`, every discrepancy is `false`, and the
  rule does not send the invoice back to `IN_REVIEW`
