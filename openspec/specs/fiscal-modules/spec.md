# fiscal-modules Specification

## Purpose

The `fiscal` bounded context holds the fiscal catalog — tax groups, SAP-mapped taxes and fiscal
positions — that invoices reference to translate the taxes they carry into SAP tax codes. It owns the
catalog only; invoices and their tax lines stay in the BCs that reference it.

## Requirements

### Requirement: Tax group master
The system SHALL provide a `fiscal/tax-group` catalog whose records carry a required unique `code`
(up to 32 characters), a required `name` (up to 128 characters) and an `isActive` flag defaulting to
true, plus the standard audit timestamps. The group is the only place a group's display name lives.

#### Scenario: Duplicate tax group code is rejected
- **WHEN** an authorized user creates a tax group with a `code` that another tax group already uses
- **THEN** the creation fails and no second group with that code exists

#### Scenario: New tax group is active by default
- **WHEN** a tax group is created without an explicit `isActive` (a REST call that omits the field, or
  a direct insert)
- **THEN** the column default applies and the stored group has `isActive = true`. The GraphQL create
  input declares `isActive` as required (`GraphQLBoolean!`, generator behaviour for every module), and
  the admin form sends `true` by default; neither path relies on the column default in practice, but
  the column still defaults to true for any other write path.

### Requirement: Tax catalog mapped to SAP
The system SHALL provide a `fiscal/tax` catalog whose records carry: an optional `externalId` (up to
64 characters, the SAP tax code), a required unique `code` (up to 64 characters), a required `name`,
a required `percentage` with two decimals (5,2), entered as a positive value by convention — the sign
of the tax on the invoice total comes from the category, not from this field; the system does not
reject a negative value (no guard, by decision: a negative rate is visible at a glance in the list) —
a required tax group, a
required `category`, a required `scope`, a required country, an optional level-1 administrative area
(region) of that country, and an `isActive` flag defaulting to true. The tax SHALL NOT carry any
deductibility field.

A tax MAY reference a level-1 administrative area of its own country, for taxes that apply only in
part of a country and share their country's code with the mainland (IGIC in Canarias, IPSI in Ceuta
and Melilla, regional VAT in Madeira and Azores). An empty region means the tax applies to the whole
country. The matching rule that uses the region (region of the receiving legal entity first, country
otherwise) belongs to a future change (T-148); this catalog only stores the relation.

`category` SHALL accept exactly: STANDARD_VAT, EXEMPT_VAT, INTRA_COMMUNITY, REVERSE_CHARGE,
EQUIVALENCE_SURCHARGE, WITHHOLDING, RENTAL_WITHHOLDING, PASS_THROUGH, EXPORT, EU_CONSUMER_VAT,
IMPORT_CUSTOMS, IMPORT_SERVICES, IMPORT_PENDING_CUSTOMS, AGRICULTURE. `scope` SHALL accept exactly one
of PURCHASES or SALES per tax.

#### Scenario: Same rate on both sides is two taxes
- **WHEN** an authorized user creates a 21% tax with `scope = PURCHASES` and code `ES_VAT_21_P`, and
  another 21% tax with `scope = SALES` and code `ES_VAT_21_S`
- **THEN** both taxes exist, each with its own `externalId`

#### Scenario: Unknown category or scope is rejected
- **WHEN** an authorized user creates a tax whose `category` or `scope` is not one of the declared
  values
- **THEN** the creation fails with a validation error

#### Scenario: Tax without group or country is rejected
- **WHEN** an authorized user creates a tax without `taxGroupId` or without `countryId`
- **THEN** the creation fails with a validation error

#### Scenario: The tax exposes no deductibility
- **WHEN** a client introspects the GraphQL type of the fiscal tax
- **THEN** it has no field whose name contains `deductible`

#### Scenario: A tax without region applies to the whole country
- **WHEN** an authorized user creates a tax with a `countryId` and no `administrativeAreaLevel1Id`
- **THEN** the tax is created and its region reads as empty

#### Scenario: A tax for a specific territory
- **WHEN** an authorized user creates a tax with `countryId` set to Spain and `administrativeAreaLevel1Id`
  set to the Canary Islands (ES-CN), code `ES_IGIC_7_P`
- **THEN** the tax is created and reading it back returns that region

### Requirement: Tax reads its group, country and region through relations
A tax SHALL reference its group, its country and its region by identifier only; their names SHALL be
read through the relations, never copied into the tax. The relations to `common/country` and
`common/administrative-area-level-1` are declarative cross-BC persistence relations (per
HR-BRIDGES-002, exceptions E1/E2), not a behavioral dependency.

#### Scenario: Eager-loading a tax returns group, country and region
- **WHEN** an authorized user reads a tax requesting its `taxGroup`, `country` and
  `administrativeAreaLevel1`
- **THEN** the response carries the group's `name`, the country's data and, when set, the region's
  data without error

#### Scenario: The tax list shows the country and the region
- **WHEN** an authorized user opens the tax list in the admin panel
- **THEN** each row shows the tax's country and, when set, its region

### Requirement: Fiscal position master
The system SHALL provide a `fiscal/position` catalog whose records carry a required unique `code`, a
required `name`, an optional free-text `description` and an `isActive` flag defaulting to true. It
models the fiscal relation between the company and the other party of an invoice.

#### Scenario: Duplicate fiscal position code is rejected
- **WHEN** an authorized user creates a fiscal position with a `code` already in use
- **THEN** the creation fails and no second position with that code exists

### Requirement: Tax eligibility per fiscal position
The system SHALL let a tax declare the fiscal positions it is eligible for as a many-to-many
relation, persisted in the pivot `fiscal_tax_position` keyed by the pair (tax, position). A tax with
no positions is valid.

#### Scenario: Assigning positions to a tax
- **WHEN** an authorized user saves a tax with two fiscal positions selected
- **THEN** reading the tax back returns exactly those two positions

#### Scenario: A pair is stored once
- **WHEN** the same position is assigned to the same tax twice
- **THEN** the pivot holds a single row for that pair

### Requirement: Fiscal bounded context wiring and access
The `fiscal` bounded context SHALL be registered in the backend application, its seed SHALL create
the bounded context `fiscal`, the permission `fiscal.access` and the CRUD permissions of each module
under `fiscal.<module>.*` — one block per module INCLUDING THE PIVOT: `fiscal.taxGroup.*`,
`fiscal.tax.*`, `fiscal.position.*` and `fiscal.taxPosition.*` (25 permissions in total: `fiscal.access`
plus 4 modules × 6 CRUD permissions each) — and every fiscal query and mutation SHALL be guarded by
those permissions. The admin panel SHALL offer the three catalogs under a `fiscal` section (the pivot
has no navigation entry of its own), each entry gated by its permission, with every visible label
translated in English and Spanish.

#### Scenario: Seed creates the fiscal permissions once
- **WHEN** the backend boots and runs the seed twice
- **THEN** the `fiscal` bounded context and its 25 permissions exist (one `fiscal.access` plus one
  6-permission block per module — tax group, tax, position and the tax-position pivot), and no
  permission name appears twice

#### Scenario: Unauthorized access is refused
- **WHEN** an authenticated user without the `fiscal.tax.get` permission lists taxes
- **THEN** the request is refused

#### Scenario: Navigation and labels resolve
- **WHEN** a user with the fiscal permissions opens the admin panel in English and in Spanish
- **THEN** the `fiscal` section shows the tax group, tax and fiscal position entries, and no raw
  `fiscal.*` translation key is visible

### Requirement: Operation type retired from business-partner-portal
The `business-partner-portal` bounded context SHALL NOT expose an operation-type catalog: its API,
permissions seed, admin navigation, translations and table are removed, superseded by
`fiscal/position`.

#### Scenario: No operation-type surface remains
- **WHEN** the backend and frontend are built after the change
- **THEN** no GraphQL operation, route, navigation entry or seeded permission named after
  operation type exists in `business-partner-portal`

#### Scenario: The table is dropped
- **WHEN** the change's migration is applied to a database that had
  `business_partner_portal_operation_type`
- **THEN** that table no longer exists and the four `fiscal_*` tables do
