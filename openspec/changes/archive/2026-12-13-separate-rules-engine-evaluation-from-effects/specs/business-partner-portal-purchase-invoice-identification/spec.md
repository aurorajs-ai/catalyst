# Spec Delta

## MODIFIED Requirements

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
