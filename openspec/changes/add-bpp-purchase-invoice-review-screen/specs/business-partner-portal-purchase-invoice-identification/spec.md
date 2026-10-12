## MODIFIED Requirements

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
