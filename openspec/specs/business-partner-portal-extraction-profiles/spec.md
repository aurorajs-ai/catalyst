# business-partner-portal-extraction-profiles Specification

## Purpose

Lets an administrator declare which dictionary fields the invoice extraction must look for, at three levels (global, per legal entity, per supplier), and computes for each invoice the effective profile that step 2 of the extraction consumes.

## Requirements

### Requirement: Three levels of extraction configuration are declared in the schema

The `business-partner-portal` bounded context SHALL declare, in its Aurora YAML, three kinds of extraction configuration rows:

- a global template row, with no owner;
- a legal-entity template row, owned by exactly one legal entity;
- a supplier profile row, owned by exactly one business partner.

Every row SHALL reference exactly one field of the extraction field dictionary and SHALL carry `isRequired` (yes/no), its own `context` (free text, empty allowed) and `admittedValues` (a list of strings, empty allowed). None of the three is scoped by tenant.

#### Scenario: A row of each level

- **WHEN** an administrator creates a global row, a row for legal entity `L1` and a row for supplier `S1`, each for the dictionary field (`HEADER`, `CUSTOM`, `agencyCode`), with `isRequired`, a context and the admitted values `A1` and `A2`
- **THEN** the three rows are stored with the dictionary field, `isRequired`, their own context and the admitted values `A1` and `A2`

#### Scenario: A row without the dictionary field is rejected

- **WHEN** a row of any level is created without a dictionary field
- **THEN** the request is rejected

#### Scenario: An owned row without its owner is rejected

- **WHEN** a legal-entity row is created without a legal entity, or a supplier row without a business partner
- **THEN** the request is rejected

### Requirement: Each level holds at most one row per dictionary field

The global template SHALL hold at most one row per dictionary field. A legal entity SHALL hold at most one row per dictionary field, and so SHALL a supplier. Two different owners MAY each hold a row for the same dictionary field. The dictionary field and the owner of a row SHALL NOT be modifiable after creation.

#### Scenario: Duplicate global row

- **WHEN** the global template holds a row for a dictionary field and another global row for the same field is created
- **THEN** the second row is rejected

#### Scenario: Duplicate row of the same owner

- **WHEN** supplier `S1` holds a row for a dictionary field and another row of `S1` for the same field is created
- **THEN** the second row is rejected

#### Scenario: Same field, different owners

- **WHEN** suppliers `S1` and `S2` each create a row for the same dictionary field
- **THEN** both rows are stored

#### Scenario: Identity of a row cannot change

- **WHEN** an update request carries a new dictionary field, legal entity or business partner for an existing row
- **THEN** the dictionary field and the owner of the row are unchanged

### Requirement: The effective profile of an invoice is computed at read time

The system SHALL provide a lookup that, given an invoice id, returns its effective extraction profile: one entry per dictionary field that has a row in at least one applicable level. The applicable levels SHALL be the global template, the template of the invoice's legal entity and the profile of the invoice's supplier. For each field, the most concrete row SHALL win entirely: the supplier row if there is one, otherwise the row of the invoice's legal entity, otherwise the global row. `isRequired`, the profile context and `admittedValues` of the entry SHALL all come from that single row; contexts SHALL NOT be concatenated across levels, and a winning row with an empty context or empty admitted values SHALL NOT fall back to a less concrete level.

Each entry SHALL identify its field by the dictionary scope, origin and code, and SHALL return the dictionary context and the profile context as two separate values.

When the invoice has no supplier, the supplier level SHALL be absent; when it has no legal entity, the legal-entity level SHALL be absent. A legal-entity template that does not belong to the invoice's legal entity SHALL NOT contribute. The lookup SHALL NOT write anything. An invoice id that does not exist SHALL be an error.

This replaces PRD doc-12 decision 6, which concatenated the contexts.

#### Scenario: The supplier row wins whole

- **WHEN** a field has a global row (`isRequired` false, context `G`, admitted values `X`), a row of the invoice's legal entity (`isRequired` true, context `L`) and a row of the invoice's supplier (`isRequired` false, context `S`, no admitted values)
- **THEN** the entry of that field has `isRequired` false, profile context `S` and no admitted values

#### Scenario: The legal-entity row wins over the global row

- **WHEN** a field has a global row and a row of the invoice's legal entity, and the supplier has no row for it
- **THEN** the entry takes `isRequired`, profile context and admitted values from the legal-entity row

#### Scenario: Only a global row

- **WHEN** a field has only a global row
- **THEN** the entry takes `isRequired`, profile context and admitted values from the global row

#### Scenario: An empty context does not fall back

- **WHEN** the supplier row of a field has an empty context and the global row of the same field has context `G`
- **THEN** the entry has an empty profile context

#### Scenario: Dictionary context returned separately

- **WHEN** a field whose dictionary context is `D` has a winning row with context `S`
- **THEN** the entry returns `D` as dictionary context and `S` as profile context, neither concatenated with the other

#### Scenario: Fields are merged field by field

- **WHEN** the supplier has a row for field `F1` only and the global template has rows for `F1` and `F2`
- **THEN** the effective profile has the supplier row for `F1` and the global row for `F2`

#### Scenario: Invoice without supplier

- **WHEN** the invoice has no supplier and has a legal entity
- **THEN** the effective profile combines only the global template and the template of that legal entity

#### Scenario: Invoice without legal entity

- **WHEN** the invoice has a supplier and no legal entity
- **THEN** the effective profile combines only the global template and the profile of that supplier

#### Scenario: Another legal entity's template does not apply

- **WHEN** legal entity `L2` has a row for a field and the invoice belongs to legal entity `L1`
- **THEN** that row does not appear in the effective profile of the invoice

#### Scenario: Empty effective profile

- **WHEN** no applicable level has any row
- **THEN** the effective profile has no entry, so a consumer can tell that there is no field to look for

#### Scenario: Unknown invoice

- **WHEN** the lookup is called with an invoice id that does not exist
- **THEN** it fails with a not-found error

### Requirement: A template change reaches every supplier without copying rows

Template rows SHALL NOT be copied into legal-entity templates or supplier profiles. A change to a global or legal-entity row SHALL be visible in the next effective profile of every invoice whose more concrete levels have no row for that field, and SHALL NOT affect an invoice whose supplier or legal entity has its own row for that field.

#### Scenario: A global change reaches two suppliers

- **WHEN** suppliers `S1` and `S2` have no row for a field, an administrator changes the context of the global row of that field to `G2`, and the effective profiles of an invoice of `S1` and an invoice of `S2` are read
- **THEN** both entries have profile context `G2`

#### Scenario: A legal-entity change reaches its invoices

- **WHEN** an administrator changes `isRequired` on a row of legal entity `L1` and the supplier of an invoice of `L1` has no row for that field
- **THEN** the effective profile of that invoice returns the new `isRequired`

#### Scenario: An own row is not affected

- **WHEN** supplier `S1` has its own row for a field and the global row of that field changes
- **THEN** the effective profile of an invoice of `S1` still returns the values of the `S1` row

#### Scenario: No rows are created by reading

- **WHEN** the effective profile of an invoice is read
- **THEN** no row is created or changed at any level

### Requirement: Administrators manage the templates and the profiles from the panel

The admin panel SHALL offer the global template as its own list with create, edit and delete. The legal-entity detail SHALL show and manage the rows of that legal entity, and the business-partner detail SHALL show and manage the rows of that supplier. In every form the administrator SHALL pick the dictionary field from a list in which each field is distinguishable by its code, scope and origin, and SHALL edit `isRequired`, the context and the admitted values (adding and removing free-text values).

#### Scenario: Managing the global template

- **WHEN** an administrator opens the global template list
- **THEN** they can create, edit and delete global rows

#### Scenario: Managing a legal entity's rows

- **WHEN** an administrator opens the detail of a legal entity
- **THEN** a grid shows the rows of that legal entity and lets them add, edit and remove rows

#### Scenario: Managing a supplier's profile

- **WHEN** an administrator opens the detail of a business partner
- **THEN** a grid shows the rows of that supplier and lets them add, edit and remove rows

#### Scenario: Editing admitted values

- **WHEN** an administrator adds the values `A1` and `A2` to a row, removes `A1` and saves
- **THEN** the row stores only `A2`

#### Scenario: Same code under two scopes in the picker

- **WHEN** the dictionary holds a field with code `costCenter` under `HEADER` and another under `LINE`
- **THEN** the field picker shows two options that differ by scope

### Requirement: A new row is prefilled from the level above as a guide

When an administrator adds a row at a more concrete level and picks its dictionary field, the form SHALL be prefilled with `isRequired`, context and admitted values of the effective row of the level above: for a legal-entity row, the global row of that field; for a supplier row, the row of that field in a legal entity of the supplier, otherwise the global row. With no row above, the form SHALL keep its empty defaults. The prefill SHALL only fill the form: the administrator MAY change any value before saving, and the saved row SHALL hold no reference to the row it was prefilled from. Editing an existing row SHALL NOT prefill.

#### Scenario: Legal-entity row prefilled from the global row

- **WHEN** the global row of a field has `isRequired` true, context `G` and admitted values `A1`, and an administrator adds a row for that field in a legal entity
- **THEN** the form shows `isRequired` true, context `G` and admitted values `A1`

#### Scenario: Supplier row prefilled from its legal entity

- **WHEN** a supplier belongs to legal entity `L1`, `L1` has a row for a field with context `L`, and an administrator adds a row for that field in the supplier profile
- **THEN** the form shows context `L` and the other values of the `L1` row

#### Scenario: Supplier row prefilled from the global row

- **WHEN** no legal entity of the supplier has a row for a field and the global template has one
- **THEN** the form shows the values of the global row

#### Scenario: Nothing above

- **WHEN** no level above has a row for the picked field
- **THEN** the form keeps `isRequired` false, an empty context and no admitted values

#### Scenario: The prefill is not a link

- **WHEN** a supplier row was saved from a prefill of the global row and the global row changes afterwards
- **THEN** the supplier row keeps the values it was saved with, and it wins in the effective profile

#### Scenario: Editing does not prefill

- **WHEN** an administrator opens an existing row for editing
- **THEN** the form shows the stored values of that row
