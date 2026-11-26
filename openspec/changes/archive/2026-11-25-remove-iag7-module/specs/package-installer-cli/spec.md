# Spec Delta

## MODIFIED Requirements

### Requirement: The business-partner-portal package SHALL ship its invoice-number SQL and tell the operator to run it

The `business-partner-portal` backend package SHALL carry
`src/database/migrations/0005_create_purchase_invoice_header_invoice_number_sequence.sql` and the
procedure directories `src/database/procedures/business_partner_portal_set_purchase_invoice_header_invoice_number`
and `src/database/procedures/business_partner_portal_trg_set_purchase_invoice_header_invoice_number`,
inside its manifest copy paths. The CLI SHALL NOT run or activate them. The post-merge banner SHALL name
them through the generic scripts line computed from the copy paths of the installed manifests (the
`bc-package-installation` banner requirement): the three SQL objects, the step to activate each record,
and `POST /tools/migration/run-scripts` and `POST /tools/procedure/run-scripts`. The package SHALL have no
banner text of its own.

The package SHALL ship `@config/business-partner-portal/business-partner-portal.providers.ts` as the
reference holds it: the archiver and sender ports bound to their empty implementations.

#### Scenario: The SQL travels with the package

- **WHEN** the packages are published
- **THEN** the `business-partner-portal` backend tree carries the migration file and both procedure directories
- **AND** no other package tree carries them

#### Scenario: The banner names the three SQL objects

- **WHEN** `catalyst add business-partner-portal` merges without conflict
- **THEN** the banner names `0005_create_purchase_invoice_header_invoice_number_sequence`, `business_partner_portal_set_purchase_invoice_header_invoice_number` and `business_partner_portal_trg_set_purchase_invoice_header_invoice_number`, together with `/tools/migration/run-scripts` and `/tools/procedure/run-scripts`
- **AND** the text comes from the generic scripts line, not from a package-specific message
