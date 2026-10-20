## MODIFIED Requirements

### Requirement: Both rules tables compare the same invoice and supplier-master fields

Both rules-engine entities SHALL offer the same comparable fields over the invoice's own columns, the
columns of the assigned supplier in the master and `SUPPLIER_EXISTS` (`true` with a supplier, null
without one), with the same codes, labels and value types, each read from the PERSISTED invoice
through the evaluation's options, so a later rule sees what an earlier action wrote. Those fields
SHALL be declared once and shared by both entities. The business entity SHALL additionally keep
`STATE`, the condition "the supplier belongs to the legal entity of the invoice" and one field per
active custom-field definition of the header, with code `CF_<definitionId>`; the identification entity
SHALL NOT offer them. A header custom-field definition of type `BOOLEAN` SHALL be offered as a
`BOOLEAN` field, with no options, and one of type `DATE` SHALL stay a `TEXT` field. A rule saved while a
`BOOLEAN` definition was offered as `TEXT` (`CF_<definitionId> EQUALS true` or `EQUALS false`) SHALL
give the same result once the field is `BOOLEAN`, with no change to the stored rule.

#### Scenario: Same vocabulary in both tables

- **WHEN** both entities are registered at boot
- **THEN** every invoice field, every supplier-master field and `SUPPLIER_EXISTS` appears in both with the same code and value type

#### Scenario: A later identification rule sees an earlier association

- **WHEN** an identification rule associates a supplier and a later identification rule reads `SUPPLIER_EXISTS` or a supplier-master field
- **THEN** the later rule sees the supplier the association stored

#### Scenario: Business-only fields stay in the business table

- **WHEN** the client opens the supplier-identification entity
- **THEN** `STATE`, the supplier/legal-entity condition and the custom-field fields are not offered

#### Scenario: A BOOLEAN header custom field is a BOOLEAN field

- **WHEN** the application boots with an active header definition of type `BOOLEAN`
- **THEN** the business entity declares `CF_<definitionId>` as a `BOOLEAN` field without options
- **AND** an active header definition of type `DATE` is still declared as a `TEXT` field

#### Scenario: A rule stored on the former TEXT field keeps its result

- **WHEN** a rule `CF_<definitionId> EQUALS true` was saved while the field was `TEXT`, the application
  reboots with the field as `BOOLEAN`, and an invoice stores the value `true`
- **THEN** the condition holds, as it did before
- **AND** for an invoice without a value (null) neither `EQUALS true` nor `EQUALS false` holds, as before
