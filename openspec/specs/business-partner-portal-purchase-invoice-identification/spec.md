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

Identification SHALL run as two ordered steps over an invoice in `EXTRACTED`. The resolve step SHALL
assign `businessPartnerId` and `legalEntityId` and copy master data onto the invoice, and SHALL NOT
change the invoice state nor send any notice. The verdict step SHALL decide the state move, send the
notices and write the review trace lines from the outcome reported by the resolve step, not by
re-reading the copied fields. The outcome passed from resolve to verdict SHALL be the only input the
verdict needs, so that an intermediate step (T-135 CIF-equivalence rules, PRD F8) can be inserted
between them without changing either step. Every write of the resolve step (header fields and its
trace lines) SHALL commit or roll back together.

#### Scenario: Resolve never blocks nor notifies

- **WHEN** resolve finds no supplier for the invoice CIF
- **THEN** it leaves the invoice in `EXTRACTED` and sends no notice
- **AND** the verdict step moves the invoice and sends the notice

#### Scenario: A failing resolve write leaves nothing behind

- **WHEN** writing a trace line of the resolve step fails
- **THEN** neither the assigned ids nor the copied fields are persisted

### Requirement: The supplier is resolved from the channel or the invoice CIF

On each evaluation the resolve step SHALL determine the supplier from the current data only, with no
evaluation counter or marker:

1. When the invoice has no `businessPartnerId` and its source document carries a `businessPartnerId`
   (PORTAL channel), that supplier SHALL be assigned and copied, even if the CIF read on the invoice
   does not match the supplier's CIF.
2. Otherwise, when the invoice `supplierTin` matches the tin of the assigned supplier, or the assigned
   supplier has no tin in the master (nothing contradicts it), the supplier SHALL be kept with no copy.
3. Otherwise the supplier SHALL be searched by the invoice `supplierTin` among the business partners
   whose `type` contains `SUPPLIER` (no other partner type is a candidate, and the counts below count
   only those), through an indexed lookup of the partners whose stored tax-id keys share a key with
   the invoice CIF, never by loading every supplier: exactly one match → assigned and copied; several matches → `businessPartnerId` set to NULL and the
   outcome reports several suppliers; no match or no CIF → `businessPartnerId` set to NULL and the
   outcome reports no supplier.

A supplier whose CIF does not match the invoice CIF SHALL never stay assigned through case 3.

#### Scenario: The PORTAL supplier wins on the first identification

- **WHEN** an invoice with no supplier comes from a document uploaded through the portal by supplier
  S, and the CIF read on the invoice belongs to another supplier
- **THEN** the invoice is assigned to S and S's data is copied onto it

#### Scenario: A matching supplier is kept without a new copy

- **WHEN** an invoice assigned to supplier S, whose `supplierTin` matches S's tin, is evaluated again
- **THEN** S stays assigned and no copy trace line is written

#### Scenario: A supplier without tin in the master is kept and keeps the invoice CIF

- **WHEN** a PORTAL invoice with read CIF `B83910570` is assigned to channel supplier S, whose master
  tin is NULL, and the invoice is evaluated again
- **THEN** the copy leaves `supplierTin` as `B83910570`, S stays assigned on the re-evaluation, and the
  outcome never reports no supplier

#### Scenario: A unique CIF match assigns the supplier

- **WHEN** an invoice with no channel supplier carries a CIF that matches exactly one business partner
- **THEN** that business partner is assigned and copied

#### Scenario: A partner that is not a supplier is not a candidate

- **WHEN** the invoice CIF matches one business partner of type `SUPPLIER` and one of type `CUSTOMER`
  only, both with the same tin
- **THEN** the `SUPPLIER` partner is assigned and the outcome does not report several suppliers
- **AND** when only the `CUSTOMER` partner carries that CIF, the outcome reports no supplier

The PORTAL channel supplier (case 1) and a manual assignment are not filtered by `type`.

#### Scenario: Several suppliers with the same CIF assign none

- **WHEN** the invoice CIF matches two business partners
- **THEN** `businessPartnerId` is NULL and the outcome reports several suppliers

#### Scenario: A supplier whose CIF no longer matches is removed

- **WHEN** an invoice assigned to supplier S is evaluated again after a user changed `supplierTin` to a
  CIF that matches no business partner
- **THEN** `businessPartnerId` becomes NULL and the outcome reports no supplier

### Requirement: The legal entity is resolved from the customer CIF, with the assigned one as fallback

On each evaluation the resolve step SHALL determine the legal entity from the current data only:

1. When the invoice `legalEntityTin` matches the tin of the assigned legal entity, it SHALL be kept
   with no copy.
2. Otherwise the legal entity SHALL be searched by `legalEntityTin`: exactly one match → assigned and
   copied, even if the receiving channel set another one.
3. When the search finds several or none, or the invoice carries no customer CIF, the currently
   assigned legal entity (at creation, the receiving channel's) SHALL be kept and its data copied,
   which overwrites the read customer CIF; the outcome reports the customer CIF without legal entity
   together with the CIF that was read. When no legal entity is assigned, nothing is copied.

#### Scenario: A customer CIF match overrides the channel legal entity

- **WHEN** a document received in the mailbox of legal entity A produces an invoice whose customer CIF
  matches legal entity B
- **THEN** the invoice is assigned to B and B's data is copied

#### Scenario: A customer CIF without legal entity keeps the channel's and reports it

- **WHEN** the customer CIF of an invoice received through legal entity A matches no legal entity
- **THEN** the invoice keeps A, A's data is copied onto it, and the outcome reports the CIF that was
  read

#### Scenario: The next evaluation after the fallback passes

- **WHEN** that invoice is evaluated again without edits
- **THEN** its `legalEntityTin` matches A's tin, A is kept and the outcome reports no problem

#### Scenario: A missing customer CIF behaves like a CIF without legal entity

- **WHEN** the OCR read no customer CIF and the channel assigned legal entity A
- **THEN** A is kept and copied and the outcome reports the customer CIF without legal entity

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

### Requirement: The verdict blocks, reviews or lets the invoice through

The verdict step SHALL act on the resolve outcome in this priority:

1. No supplier → the invoice SHALL move to `BLOCKED_WITHOUT_SUPPLIER` and the
   `BLOCKED_WITHOUT_SUPPLIER` notice SHALL be sent to the contacts of the invoice's legal entity. This
   case wins over every other outcome, including a customer CIF without legal entity.
2. Several suppliers, or a customer CIF without legal entity → the invoice SHALL move to `IN_REVIEW`
   (whose `INVOICE_IN_REVIEW` notice follows the existing state-entry behavior).
3. Otherwise the invoice SHALL stay in `EXTRACTED`.

A customer CIF without legal entity SHALL write a `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY` trace line
carrying the CIF that was read, whatever the final state. No notice SHALL be sent when the invoice has
no legal entity. State moves SHALL use automatic transitions, and notices SHALL be sent only after the
state change has committed.

#### Scenario: A CIF without supplier blocks the invoice and notifies its legal entity

- **WHEN** the resolve outcome reports no supplier for an invoice of legal entity A
- **THEN** the invoice moves to `BLOCKED_WITHOUT_SUPPLIER`
- **AND** the subscribed active contacts of A receive the `BLOCKED_WITHOUT_SUPPLIER` notice

#### Scenario: Several suppliers send the invoice to review

- **WHEN** the resolve outcome reports several suppliers
- **THEN** the invoice moves to `IN_REVIEW`

#### Scenario: A customer CIF without legal entity sends the invoice to review

- **WHEN** the supplier is resolved and the outcome reports a customer CIF without legal entity
- **THEN** the invoice moves to `IN_REVIEW` and a `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY` trace line keeps
  the CIF that was read

#### Scenario: A missing supplier wins over a wrong legal entity

- **WHEN** the outcome reports no supplier and a customer CIF without legal entity
- **THEN** the invoice moves to `BLOCKED_WITHOUT_SUPPLIER`, the notice goes to the channel legal
  entity, and the `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY` trace line is still written

#### Scenario: A fully identified invoice stays in EXTRACTED

- **WHEN** both supplier and legal entity are resolved with no problem
- **THEN** the invoice stays in `EXTRACTED` and no notice is sent

#### Scenario: No legal entity means no notice

- **WHEN** an invoice without legal entity is blocked for lack of supplier
- **THEN** it moves to `BLOCKED_WITHOUT_SUPPLIER` and no notice is sent

### Requirement: A CIF that diverges from the PORTAL supplier raises a notice

When the PORTAL channel supplier was assigned under case 1 of the supplier requirement and the CIF read
on the invoice is present and does not match that supplier's tin (a supplier without tin in the master raises no divergence), the verdict step SHALL send the
`SUPPLIER_TIN_MISMATCH` notice to the contacts of the invoice's legal entity and write a
`SUPPLIER_TIN_MISMATCH` trace line with the CIF read and the supplier's tin. The divergence SHALL NOT
change the invoice state by itself. `SUPPLIER_TIN_MISMATCH` SHALL be a member of the closed
notice-type catalog of legal-entity contacts, accepted on create and update of a contact, with
subject and body translations in English and Spanish.

#### Scenario: A PORTAL invoice with another CIF notifies the divergence

- **WHEN** supplier S uploads an invoice through the portal whose read CIF matches no key of S's tin
- **THEN** S is assigned, the `SUPPLIER_TIN_MISMATCH` notice is sent to the legal entity's subscribed
  contacts, and a `SUPPLIER_TIN_MISMATCH` trace line records both CIFs

#### Scenario: A PORTAL invoice whose CIF matches raises nothing

- **WHEN** the read CIF matches S's tin through either key
- **THEN** no `SUPPLIER_TIN_MISMATCH` notice or trace line is produced

#### Scenario: A PORTAL supplier without tin in the master raises nothing

- **WHEN** supplier S, whose master tin is NULL, uploads an invoice through the portal with read CIF
  `B83910570`
- **THEN** S is assigned and no `SUPPLIER_TIN_MISMATCH` notice or trace line is produced, because
  nothing in the master contradicts the CIF read

#### Scenario: A contact can subscribe to the new notice type

- **WHEN** a legal-entity contact is created with `notificationTypes` containing `SUPPLIER_TIN_MISMATCH`
- **THEN** the contact is accepted

### Requirement: Every copy from the master leaves a trace line

Each copy SHALL write one trace line on the invoice, `SUPPLIER_DATA_COPIED` or
`LEGAL_ENTITY_DATA_COPIED`, in the same transaction as the copy, whose detail carries the origin
(`IDENTIFICATION` when extraction completes, `MANUAL_ASSIGNMENT` when a user assigns, `RE_IDENTIFICATION`
on every later run of the steps), the assigned id, and the previous and new value of every field it
wrote. The account SHALL be the user's for a manual assignment and NULL when the system acted.

#### Scenario: The identification copy traces old and new values

- **WHEN** identification copies supplier S onto an invoice whose read `supplierTin` was `ESB83910570`
- **THEN** a `SUPPLIER_DATA_COPIED` line with origin `IDENTIFICATION` records `supplierTin` from
  `ESB83910570` to `B83910570` and `supplierLegalName` from its read value to the tenant name

#### Scenario: A manual assignment traces the user

- **WHEN** a user assigns legal entity B to an invoice
- **THEN** a `LEGAL_ENTITY_DATA_COPIED` line with origin `MANUAL_ASSIGNMENT` carries that user's account

### Requirement: Identification runs at four explicit entry points and never repeats the extraction

Identification SHALL run, as an explicit call:

- when extraction completes and the invoice reaches `EXTRACTED`, except when the document was
  `DOUBTFUL` or a listener of the extracted event failed (BR-BPP-PURCHASE-INVOICE-HEADER-015, those
  invoices go to `IN_REVIEW` with no identification);
- after every manual transition into `EXTRACTED` has committed, including the return from
  `EXTENSION_FAILED`;
- after a manual supplier assignment releases a `BLOCKED_WITHOUT_SUPPLIER` invoice;
- after a business-partner master release (see the master requirement).

Only the first entry point (origin `IDENTIFICATION`) MAY pause for the second extraction step. It
then resumes from its recorded outcome once that step succeeds, which is not a new entry point and
repeats neither resolve nor the identification rules. Running identification again from any other
entry point SHALL NOT call the OCR provider nor any AI, and SHALL NOT recreate the invoice.

#### Scenario: Extraction completion identifies the invoice

- **WHEN** an `INVOICE` document completes extraction with no failing listener
- **THEN** the invoice reaches `EXTRACTED` and identification runs with origin `IDENTIFICATION`

#### Scenario: A doubtful invoice skips identification

- **WHEN** a `DOUBTFUL` document completes extraction
- **THEN** the invoice ends in `IN_REVIEW` and no identification step runs

#### Scenario: A manual transition to EXTRACTED re-runs the programmatic steps only

- **WHEN** a reviewer moves an `IN_REVIEW` invoice to `EXTRACTED` with the transition operation
- **THEN** identification runs with origin `RE_IDENTIFICATION`, neither the OCR nor the step 2 model is
  called, and the operation returns the invoice in the state the pipeline left it

#### Scenario: An automatic transition into EXTRACTED does not trigger a second run

- **WHEN** the system moves an invoice into `EXTRACTED` with an automatic transition, including the
  return from `EXTENSION_IN_PROGRESS` after step 2
- **THEN** the transition itself does not run identification; only the caller's explicit call (or the
  step 2 resume) continues the pipeline

### Requirement: A manual assignment copies on change and releases a blocked invoice

The update-by-id operation of the invoice and the review save operation
(`businessPartnerPortalSavePurchaseInvoiceHeader`) SHALL run the supplier copy only when the payload's
`businessPartnerId` is not null and differs from the stored one (or, in the review save only, when
the payload carries `isSupplierSelected: true` with a non-null `businessPartnerId`, even unchanged), and the legal-entity copy only when
`legalEntityId` is not null and differs from the stored one (or, in the review save only, when the
payload carries `isLegalEntitySelected: true` with a non-null `legalEntityId`, even unchanged). The copied values SHALL win over any
`supplier*` or `legalEntity*` value sent in the same payload, and the copy SHALL be persisted in the
same transaction as the rest of the update with its trace line. When the stored state is
`BLOCKED_WITHOUT_SUPPLIER` and a supplier is assigned this way, the invoice SHALL move to `EXTRACTED`
through the automatic transition after the update commits and identification SHALL run. From any
other state the assignment SHALL NOT move the invoice; a reviewer uses the manual transition. Both
operations SHALL share one implementation of this behavior, so they cannot diverge.

#### Scenario: Assigning a supplier to a blocked invoice brings it back to the flow

- **WHEN** a user updates a `BLOCKED_WITHOUT_SUPPLIER` invoice with `businessPartnerId` S
- **THEN** S's data is copied, the invoice moves to `EXTRACTED`, and identification runs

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

#### Scenario: An assignment in review does not move the invoice

- **WHEN** a user assigns a supplier to an `IN_REVIEW` invoice
- **THEN** the data is copied and the invoice stays in `IN_REVIEW`

#### Scenario: The review save assigns like the update-by-id

- **WHEN** a reviewer saves the invoice through the review save with a different supplier S
- **THEN** S's data is copied with a `MANUAL_ASSIGNMENT` trace line in the save's transaction, exactly as the update-by-id does

### Requirement: A supplier added or changed in the master releases its blocked invoices

When a business partner whose `type` contains `SUPPLIER` is created or updated, the system SHALL find the `BLOCKED_WITHOUT_SUPPLIER`
invoices whose `supplierTin` matches the business partner's tin, move each one to `EXTRACTED` through
the automatic transition and run identification on it with origin `RE_IDENTIFICATION`. The release
SHALL be traced by the copy line of that run plus the state-machine history. A failure on one invoice
SHALL NOT stop the others nor fail the master operation. A business partner without tin, or
whose `type` does not contain `SUPPLIER`, releases nothing.

#### Scenario: A new supplier releases the invoices waiting for it

- **WHEN** a business partner with tin `B83910570` is created while two invoices with supplier CIF
  `ES-B83910570` are `BLOCKED_WITHOUT_SUPPLIER`
- **THEN** both move to `EXTRACTED`, get the new supplier assigned and copied, and each has a
  `SUPPLIER_DATA_COPIED` line with origin `RE_IDENTIFICATION`

#### Scenario: Unrelated blocked invoices stay blocked

- **WHEN** a business partner with tin `B83910570` is updated
- **THEN** a blocked invoice with CIF `A11111111` is not moved

#### Scenario: A partner that is not a supplier releases nothing

- **WHEN** a business partner of type `CUSTOMER` with tin `B83910570` is created while an invoice with
  supplier CIF `B83910570` is `BLOCKED_WITHOUT_SUPPLIER`
- **THEN** the invoice stays blocked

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

### Requirement: Purchase invoices have a supplier-identification rules table apart from the business rules table

The portal SHALL register two rules-engine entities for purchase invoices. The supplier-identification
entity SHALL have its own entity type, different from the entity type of the invoice state machine,
SHALL NOT bind the state machine (so it offers no `MOVE_TO_STATE`), and SHALL declare exactly one
action, `ASSOCIATE_TO_SUPPLIER`, whose parameter, effect, copy of the supplier's fiscal data (origin
`RULES_ENGINE`, BR-BPP-PURCHASE-INVOICE-HEADER-006) and failures stay as they are today. The business
entity SHALL keep the invoice entity type and its state-machine binding and SHALL declare `DELETE`,
`APPROVE`, `HOLD` and `FORWARD_PDF` (plus the engine's `MOVE_TO_STATE`), and SHALL NOT declare
`ASSOCIATE_TO_SUPPLIER`. A rule only uses action types of its own entity
(BR-AUTOMATION-RULES-ENGINE-017), so the association is authorable only in the identification table.
Neither entity requires a change in the `automation` engine or in the rules administration screens.

#### Scenario: The identification table offers only the association

- **WHEN** the client opens the supplier-identification entity in the rules administration
- **THEN** the only action type offered is `ASSOCIATE_TO_SUPPLIER` and no state move is offered

#### Scenario: The business table no longer offers the association

- **WHEN** the client opens the purchase-invoice business entity in the rules administration
- **THEN** the action types offered are `DELETE`, `APPROVE`, `HOLD`, `FORWARD_PDF` and `MOVE_TO_STATE`, and `ASSOCIATE_TO_SUPPLIER` is not among them

#### Scenario: The identification entity never shares the state machine's entity type

- **WHEN** the application boots
- **THEN** the supplier-identification entity is registered under an entity type that is neither the business entity's nor the invoice state machine's

### Requirement: Both rules tables compare the same invoice and supplier-master fields

Both rules-engine entities SHALL offer the same comparable fields over the invoice's own columns, the
columns of the assigned supplier in the master and `SUPPLIER_EXISTS` (`true` with a supplier, null
without one), with the same codes, labels and value types, each read from the PERSISTED invoice
through the evaluation's options, so a later rule sees what an earlier action wrote. Those fields
SHALL be declared once and shared by both entities. The business entity SHALL additionally keep
`STATE`, the condition "the supplier belongs to the legal entity of the invoice", one field per
active custom-field definition of the header, one line field per active custom-field definition of
the line, and one discrepancy field per field of the extraction field dictionary; the identification
entity SHALL NOT offer them, because it is evaluated before step 2. A custom-field definition of type
`BOOLEAN` and every discrepancy field SHALL be offered as a `BOOLEAN` field with no options.

#### Scenario: Same vocabulary in both tables

- **WHEN** both entities are registered at boot
- **THEN** every invoice field, every supplier-master field and `SUPPLIER_EXISTS` appears in both with the same code and value type

#### Scenario: A later identification rule sees an earlier association

- **WHEN** an identification rule associates a supplier and a later identification rule reads `SUPPLIER_EXISTS` or a supplier-master field
- **THEN** the later rule sees the supplier the association stored

#### Scenario: Business-only fields stay in the business table

- **WHEN** the client opens the supplier-identification entity
- **THEN** `STATE`, the supplier/legal-entity condition, the custom-field fields, the line custom-field
  fields and the discrepancy fields are not offered

#### Scenario: Business-only yes/no fields are BOOLEAN

- **WHEN** the client opens the business entity
- **THEN** its `BOOLEAN` custom fields and its discrepancy fields are `BOOLEAN` fields, with no options

### Requirement: Identification evaluates the identification rules and then the business rules between resolve and verdict

The identification pipeline SHALL run in this fixed order:

1. resolve;
2. the evaluation of the supplier-identification rules;
3. on the first pass only, the step 2 decision, which may pause the pipeline in
   `EXTENSION_IN_PROGRESS` until step 2 succeeds;
4. the required-fields check;
5. the evaluation of the business rules;
6. verdict, duplicate check and tax validation.

The order between the two tables SHALL be fixed by the portal, not by rule priority (priorities are
per entity, BR-AUTOMATION-RULES-ENGINE-014). Each evaluation and its trace (one `RULE_ACTION` row per
executed action, with the account of a user-triggered run) SHALL commit in one transaction of its own.
The identification evaluation SHALL commit before the business evaluation starts, so the business rules
read the supplier an association stored, and they also read the values step 2 wrote. When an
identification rule associated a supplier, the verdict SHALL receive the supplier as `ASSIGNED_BY_RULE`
with no CIF mismatch (BR-BPP-PURCHASE-INVOICE-HEADER-014). A resumed pipeline SHALL take that fact and
the resolve outcome from its `EXTRACTION_STEP_TWO_REQUESTED` trace. When the required-fields check
moved the invoice to `IN_REVIEW`, the pipeline SHALL end with no business rules, verdict, duplicate
check or tax validation. When a business `DELETE` succeeded, it SHALL end with no verdict, duplicate
check or tax validation. Every entry point of the identification (BR-BPP-PURCHASE-INVOICE-HEADER-007) SHALL
run this same order, and each table SHALL be evaluated once per run, a paused and resumed first pass
included. Neither evaluation calls an AI model.

#### Scenario: Fixed order

- **WHEN** the identification runs on an invoice in `EXTRACTED`
- **THEN** the identification rules are evaluated after resolve, the required-fields check after them
  (and after step 2 when it ran), the business rules after the check, and the verdict after all of them

#### Scenario: Association by an identification rule

- **WHEN** an identification rule with `ASSOCIATE_TO_SUPPLIER` matches an invoice whose resolve found no supplier
- **THEN** the invoice gets the supplier and its fiscal data copied, the business rules see it, and the verdict treats it as `ASSIGNED_BY_RULE`: no block and no CIF-mismatch notice

#### Scenario: No association

- **WHEN** no identification rule associates a supplier
- **THEN** the verdict receives the resolve outcome unchanged

#### Scenario: A business DELETE ends the pipeline

- **WHEN** a business rule with `DELETE` matches
- **THEN** the invoice is deleted and neither the verdict, the duplicate check nor the tax validation runs

#### Scenario: Each table once per run

- **WHEN** the identification runs from any of its entry points, including the release of a blocked
  invoice by a manual save and a first pass paused for step 2
- **THEN** each table is evaluated exactly once, so a `FORWARD_PDF` business rule sends its mail once

#### Scenario: The identification trace is recorded like the business one

- **WHEN** an identification rule runs `ASSOCIATE_TO_SUPPLIER`
- **THEN** the invoice trace gets a `RULE_ACTION` row for it, with the account of a user-triggered run, committed with the association

#### Scenario: Business rules see the step 2 values

- **WHEN** step 2 wrote the agency code custom field and a business rule compares that field
- **THEN** the rule sees the value step 2 wrote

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

### Requirement: Every identification pass checks the required profile fields before the business rules

On every pass, after the identification rules (and after step 2 when it ran) and before the business
rules, the pipeline SHALL read the `isRequired` fields of the invoice's effective extraction profile
and compare them with the invoice's CURRENT values. This covers the first pass with or without step 2,
re-identification after a manual transition into `EXTRACTED`, a release by the master and a release by
a save. Header fixed fields are read from the header columns. Custom fields are read through the
custom-field value store. A LINE field is missing when any stored position lacks it. A value is
missing when it is null, a blank text or an empty list. When at least one is missing, the invoice
SHALL move to `IN_REVIEW` with one `REQUIRED_EXTRACTION_FIELDS_MISSING` trace listing the missing
fields (scope, origin, code and, for a line field, the positions without it), and the pipeline SHALL
stop there: no business rules, verdict, duplicate check or tax validation. A plain manual save, which
only re-evaluates the two rules tables, SHALL NOT run the check: saving never moves the invoice, and
leaving review through the transition to `EXTRACTED` checks again.

#### Scenario: Required field missing after step 2

- **WHEN** the supplier profile requires the agency code and step 2 did not find it
- **THEN** the invoice moves to `IN_REVIEW` with a `REQUIRED_EXTRACTION_FIELDS_MISSING` trace naming it,
  and no business rule runs

#### Scenario: Required line field missing on one position

- **WHEN** the line locator is required and position 3 of 4 has none
- **THEN** the invoice moves to `IN_REVIEW` and the trace names the locator with position 3

#### Scenario: Re-identification checks again

- **WHEN** a reviewer returns the invoice to `EXTRACTED` without filling the required field
- **THEN** the check sends it back to `IN_REVIEW` before the business rules

#### Scenario: Everything present

- **WHEN** every required field has a value
- **THEN** the pipeline goes on to the business rules with no trace from the check

#### Scenario: A manual save does not check

- **WHEN** a reviewer saves an invoice in `IN_REVIEW` without filling the required field
- **THEN** the save re-evaluates the two rules tables and the invoice stays where it is, with no
  `REQUIRED_EXTRACTION_FIELDS_MISSING` trace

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

### Requirement: The business table publishes one discrepancy field per dictionary field

At boot, the business entity SHALL declare one discrepancy field, of type `BOOLEAN`, for each field of
the extraction field dictionary (BR-BPP-EXTRACTION-FIELD-001): the seeded FIXED fields and every active
custom-field definition of the header and of the line, whatever its type. The codes SHALL be:

| Dictionary field | Discrepancy code | Field kind |
| ---------------- | ---------------- | ---------- |
| FIXED, HEADER, `supplierInvoiceNumber` | `DISCREPANCY_SUPPLIER_INVOICE_NUMBER` (the code in upper snake case) | scalar |
| FIXED, LINE, `quantity` | `DISCREPANCY_LINE_QUANTITY` | line field |
| CUSTOM, HEADER, key `agencyCode` | `DISCREPANCY_CF_agencyCode` (key verbatim) | scalar |
| CUSTOM, LINE, key `locator` | `DISCREPANCY_LINE_CF_locator` (key verbatim) | line field |

Every discrepancy field SHALL take no options, because a `BOOLEAN` field has none; a rule reads
`DISCREPANCY_<field> EQUALS true`, and a rule saved while the field was `OPTIONS` Yes/No SHALL give the
same result with no change to the stored rule. A HEADER discrepancy SHALL resolve
`true` when the step 2 read of that field (same scope, origin and code) is marked discrepant
(BR-BPP-PURCHASE-INVOICE-HEADER-027) and `false` otherwise, also when the item carries no reads. A
LINE discrepancy SHALL be a line field that resolves one boolean per position of the invoice, in
ascending position number: `true` for a position whose step 2 read of that field (matched by position)
is marked discrepant, `false` otherwise. The positions SHALL be read from the invoice, as for
`LINE_CF_<key>`, so the list has one entry per line even without reads, and an invoice without
positions resolves an empty list. A discrepancy fact SHALL never be null. Because a line condition
holds when some position holds (BR-AUTOMATION-RULES-ENGINE-018), `EQUALS true` on a line discrepancy
means "some line is discrepant" and `EQUALS false` means "some line is not discrepant". The list of
dictionary fields SHALL come from the same sources the dictionary is built
from, so a field added to the dictionary reaches the engine at the next boot with no code change. A
dictionary field without a rule on its discrepancy SHALL change nothing: the discrepancy only stays
in the trace.

#### Scenario: Every dictionary field has its discrepancy

- **WHEN** the application boots with the 21 seeded FIXED fields, one active header definition
  `agencyCode` and one active line definition `locator`
- **THEN** the business entity declares 23 discrepancy fields, among them
  `DISCREPANCY_SUPPLIER_INVOICE_NUMBER`, `DISCREPANCY_LINE_QUANTITY`, `DISCREPANCY_CF_agencyCode` and
  `DISCREPANCY_LINE_CF_locator`, all of them `BOOLEAN` fields without options, the line ones (`DISCREPANCY_LINE_QUANTITY`, `DISCREPANCY_LINE_CF_locator`) declared as line fields

#### Scenario: A new custom field appears without a code change

- **WHEN** an operator creates an active line definition `flightNumber` and the application restarts
- **THEN** the business entity declares `LINE_CF_flightNumber` and `DISCREPANCY_LINE_CF_flightNumber`

#### Scenario: A discrepant line position makes the line condition hold

- **WHEN** the first business evaluation after step 2 sees the line field `locator` read on positions 1
  and 2, discrepant only on position 2
- **THEN** the fact of `DISCREPANCY_LINE_CF_locator` is `[false, true]` and
  `DISCREPANCY_LINE_CF_locator EQUALS true` holds

#### Scenario: No discrepant line

- **WHEN** the first business evaluation after step 2 sees the line field `locator` read on positions 1
  and 2, discrepant on none
- **THEN** the fact of `DISCREPANCY_LINE_CF_locator` is `[false, false]` and `EQUALS true` does not hold

#### Scenario: EQUALS false holds per line

- **WHEN** the invoice has three positions and step 2 marked only position 2 discrepant for `locator`
- **THEN** `DISCREPANCY_LINE_CF_locator EQUALS false` holds, because positions 1 and 3 are not discrepant

#### Scenario: No rule, no effect

- **WHEN** step 2 marks the field `locator` discrepant and no business rule uses `DISCREPANCY_LINE_CF_locator`
- **THEN** the invoice state is decided as without the discrepancy, and the discrepancy stays in the
  `EXTRACTION_STEP_TWO_FIELDS_READ` trace

#### Scenario: A rule sends the discrepant invoice to review

- **WHEN** a business rule `DISCREPANCY_SUPPLIER_INVOICE_NUMBER EQUALS true` → `MOVE_TO_STATE IN_REVIEW`
  exists and step 2 marked `supplierInvoiceNumber` discrepant
- **THEN** the resumed pipeline moves the invoice to `IN_REVIEW`

#### Scenario: A rule stored on the former OPTIONS field keeps its result

- **WHEN** a rule `DISCREPANCY_SUPPLIER_INVOICE_NUMBER EQUALS true` was saved while the field was
  `OPTIONS` Yes/No, the application reboots with the field as `BOOLEAN`, and step 2 marks
  `supplierInvoiceNumber` discrepant
- **THEN** the condition holds, as it did before
- **AND** for an invoice whose field is not discrepant `EQUALS true` does not hold and `EQUALS false` holds

### Requirement: A discrepancy counts only in the first business evaluation after step 2

A discrepancy field SHALL see the step 2 reads only in the business evaluation the pipeline runs when
it resumes after that step 2 run (BR-BPP-PURCHASE-INVOICE-HEADER-031). The resume SHALL hand the reads
of that run to the business evaluation explicitly; no other evaluation receives them. In every other
business evaluation (a manual save, the manual transition `IN_REVIEW` → `EXTRACTED` and every other
`RE_IDENTIFICATION` entry, or a first pass that needed no step 2) every header discrepancy SHALL be
`false` and every line discrepancy SHALL be a list of `false`, one per position: `EQUALS true` on it
never holds, meaning "no pending discrepancy". The manual transition
`IN_REVIEW` → `EXTRACTED` therefore counts as the review of every discrepancy, even when the reviewer
changed no field. A new step 2 run (a reprocess from `EXTENSION_FAILED`) SHALL raise the discrepancies
of its own reads in the evaluation of its resume. When the required-fields check sends the resumed
invoice to `IN_REVIEW` (BR-BPP-PURCHASE-INVOICE-HEADER-029), no business evaluation runs and the
discrepancies of that run are not evaluated.

#### Scenario: The resume evaluation sees the discrepancy

- **WHEN** the step 2 job writes its reads with `supplierInvoiceNumber` discrepant and resumes the pipeline
- **THEN** the business evaluation of that resume resolves `DISCREPANCY_SUPPLIER_INVOICE_NUMBER` to `true`

#### Scenario: A manual save no longer sees it

- **WHEN** a reviewer saves the invoice after that resume
- **THEN** the business evaluation of the save resolves `DISCREPANCY_SUPPLIER_INVOICE_NUMBER` to `false`

#### Scenario: Approving the review leaves the review state

- **WHEN** an invoice sent to `IN_REVIEW` by a discrepancy rule is moved manually to `EXTRACTED`
- **THEN** the identification runs again with origin `RE_IDENTIFICATION`, every discrepancy is `false`,
  and the discrepancy rule does not send the invoice back to `IN_REVIEW`

#### Scenario: A reprocess raises it again

- **WHEN** a failed step 2 is reprocessed and its new run marks the field discrepant again
- **THEN** the business evaluation of that run's resume resolves the discrepancy to `true`

#### Scenario: A line discrepancy outside the first evaluation

- **WHEN** a business evaluation that is not the resume after step 2 resolves `DISCREPANCY_LINE_CF_locator`
- **THEN** the fact is a list of `false`, one per position, and `EQUALS true` does not hold on it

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
