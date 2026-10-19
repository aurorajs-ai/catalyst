## MODIFIED Requirements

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

## ADDED Requirements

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
