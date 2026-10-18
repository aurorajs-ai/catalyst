## ADDED Requirements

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
`STATE`, the condition "the supplier belongs to the legal entity of the invoice" and one field per
active custom-field definition of the header; the identification entity SHALL NOT offer them.

#### Scenario: Same vocabulary in both tables

- **WHEN** both entities are registered at boot
- **THEN** every invoice field, every supplier-master field and `SUPPLIER_EXISTS` appears in both with the same code and value type

#### Scenario: A later identification rule sees an earlier association

- **WHEN** an identification rule associates a supplier and a later identification rule reads `SUPPLIER_EXISTS` or a supplier-master field
- **THEN** the later rule sees the supplier the association stored

#### Scenario: Business-only fields stay in the business table

- **WHEN** the client opens the supplier-identification entity
- **THEN** `STATE`, the supplier/legal-entity condition and the custom-field fields are not offered

### Requirement: Identification evaluates the identification rules and then the business rules between resolve and verdict

The identification pipeline SHALL run, in this fixed order: resolve, the evaluation of the
supplier-identification rules, the evaluation of the business rules, verdict, duplicate check and tax
validation. The order between the two tables SHALL be fixed by the portal, not by rule priority
(priorities are per entity, BR-AUTOMATION-RULES-ENGINE-014). Each evaluation and its trace (one
`RULE_ACTION` row per executed action, with the account of a user-triggered run) SHALL commit in one
transaction of its own; the identification evaluation SHALL commit before the business evaluation
starts, so the business rules read the supplier an association stored. When an identification rule
associated a supplier, the verdict SHALL receive the supplier as `ASSIGNED_BY_RULE` with no CIF
mismatch (BR-BPP-PURCHASE-INVOICE-HEADER-014). When a business `DELETE` succeeded, the pipeline SHALL
end with no verdict, duplicate check or tax validation. Every entry point of the identification
(BR-BPP-PURCHASE-INVOICE-HEADER-007) SHALL run this same order, and each table SHALL be evaluated once
per run. No AI model is called by either evaluation.

#### Scenario: Fixed order

- **WHEN** the identification runs on an invoice in `EXTRACTED`
- **THEN** the identification rules are evaluated after resolve, the business rules after the identification rules, and the verdict after both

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

- **WHEN** the identification runs from any of its entry points, including the release of a blocked invoice by a manual save
- **THEN** each table is evaluated exactly once, so a `FORWARD_PDF` business rule sends its mail once

#### Scenario: The identification trace is recorded like the business one

- **WHEN** an identification rule runs `ASSOCIATE_TO_SUPPLIER`
- **THEN** the invoice trace gets a `RULE_ACTION` row for it, with the account of a user-triggered run, committed with the association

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
