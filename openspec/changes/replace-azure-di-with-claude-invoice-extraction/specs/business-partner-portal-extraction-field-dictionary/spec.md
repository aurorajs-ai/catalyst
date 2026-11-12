## MODIFIED Requirements

### Requirement: The fixed fields are seeded with an empty context

The system SHALL seed the fixed fields the extraction reads from the document, each with `origin` `FIXED` and an empty context, using the Aurora (persisted) field name as `code`.

The `HEADER` fixed fields SHALL be exactly: `supplierLegalName`, `supplierTin`, `supplierAddressLine1`, `supplierAddressLine2`, `supplierCity`, `supplierPostalCode`, `supplierProvince`, `supplierCountryCode`, `legalEntityTin`, `supplierInvoiceNumber`, `originalSupplierInvoiceNumber`, `invoiceDate`, `dueDate`, `currencyCode`, `subtotal`, `taxAmount`, `totalAmount`.

The `LINE` fixed fields SHALL be exactly: `description`, `quantity`, `unitPrice`, `positionTotal`.

Values that the pipeline computes, resolves or sets as constants (`paidAmount`, `legalEntityId` in the header; `positionNumber`, `discountPercent`, `discountAmount`, `subtotal` in the line) SHALL NOT be seeded. The header has no discount field: a global discount or commission is a negative line (doc-15 decision 3).

#### Scenario: First boot with an empty dictionary

- **WHEN** the application boots and the dictionary has no row
- **THEN** it holds 17 `HEADER` and 4 `LINE` rows with `origin` `FIXED`, the codes listed above and an empty context
- **AND** the rows are written atomically: either all of them or none

#### Scenario: Computed values are not seeded

- **WHEN** the fixed fields have been seeded
- **THEN** no row has `code` `discountAmount`, `paidAmount`, `legalEntityId`, `positionNumber` or `discountPercent`
- **AND** no `LINE` row has `code` `subtotal`
