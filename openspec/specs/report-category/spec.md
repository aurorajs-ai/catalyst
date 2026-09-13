## Purpose

This capability introduces `report-category` as a first-class, admin-managed aggregate (name +
color) and replaces the report's previous free-text `category` string with a foreign key to it, so
categories can be created, renamed, and recolored without touching code. The category's color is
threaded through the catalog query response and drives each report's icon tint and catalog dot on
the frontend, replacing a hardcoded color map with domain data that reflects administrator changes
immediately. It exists as a capability separate from `report-catalog` because it owns its own
lifecycle — CRUD, seeding, and idempotent boot reconciliation of the handoff palette — independent
of how reports are browsed.

## Requirements

### Requirement: Report category aggregate with name and color

The `report-category` aggregate in the `reporting` BC SHALL be a fully managed CRUD aggregate (list + detail) storing `name` (varchar, required) and `color` (a hex color string stored as `varchar` with a `color-picker` widget, required), plus the standard `id`, `rowId`, and audit fields. The `color` MUST be persisted as a short varchar (max length 8) following the project precedent (`hub/app.aurora.yaml`), because Aurora has no dedicated `color` type; hex-format validation is a business-rule concern (BR-REPORT-CATEGORY), not a schema constraint.

#### Scenario: Category is created with a name and color

- **WHEN** an authorized account creates a report category with name "Ventas" and color "#f97316"
- **THEN** a `report-category` row is persisted with those values and appears in the category list

#### Scenario: Category name and color are both required

- **WHEN** a create request omits either `name` or `color`
- **THEN** the operation is rejected with a validation error and no row is persisted

#### Scenario: Category detail edits color via the color picker

- **WHEN** an authorized account edits a category's color in the detail form
- **THEN** the color-picker widget is used to select the new hex value and the updated color is persisted

---

### Requirement: Report references its category by foreign key

The `report` aggregate SHALL reference its category through a `categoryId` foreign key (many-to-one to `report-category`), replacing the previous free-text `category` string field, which is REMOVED. The child (`report`) declares the FK (`categoryId`, type `id`, indexed, not null) with the relationship block; the parent (`report-category`) declares the inverse `reports` one-to-many navigation only. No report SHALL carry both a `categoryId` FK and a `category` string simultaneously.

#### Scenario: Report is classified by category FK

- **WHEN** a report is created or seeded referencing an existing category
- **THEN** the report's `categoryId` points to that `report-category` row and the free-text `category` field no longer exists on the report

#### Scenario: Catalog groups reports by their category relation

- **WHEN** the catalog is queried and reports belong to different categories
- **THEN** reports are grouped by their related category (resolved via `categoryId`), not by a free-text string value

---

### Requirement: Category color drives icon tint and catalog dot from the wire

The catalog query handler SHALL eager-load the `category` relation so each report carries its category `color` in the response, and the frontend SHALL derive the report's icon tint (category color at 13% alpha) and catalog dot from that wire value rather than from a hardcoded color map. The hardcoded `CATEGORY_COLORS` map MAY remain only as a fallback for reports without a resolved category; the favorites star color (`#f5b301`) is unaffected because it is not a category.

#### Scenario: Icon tint reflects the category color from the response

- **WHEN** the catalog returns a report whose category color is "#16a34a"
- **THEN** the report's icon background is rendered as that color at 13% alpha and its catalog dot uses the same color, without reading the hardcoded map

#### Scenario: Eager-load includes the category relation

- **WHEN** the catalog query handler executes
- **THEN** it passes an explicit `include` for the `category` relation so `category.color` is present in the response (GraphQL field selection alone does not trigger the eager-load)

#### Scenario: Category color change propagates to the catalog

- **WHEN** an administrator changes a category's color and the catalog is re-queried
- **THEN** every report in that category renders with the new color, with no code change (the color is domain data, not a hardcoded constant)

---

### Requirement: Categories seeded with handoff palette including IAM

The `reporting` seed SHALL insert the report categories before the system reports, using the design-handoff palette (Ventas `#f97316`, Finanzas `#16a34a`, RRHH `#8b5cf6`, Operaciones `#3b82f6`, Marketing `#ec4899`, System/generic `#71717a`) plus a category for the real seeded cube's `IAM` classification, and it SHALL then resolve each system report's category name to its `categoryId` when seeding the report. The seed MUST remain idempotent across re-runs.

#### Scenario: Category rows exist after a fresh reseed

- **WHEN** the application boots on a clean database and the reporting seed runs
- **THEN** the palette categories and the IAM category are present as `report-category` rows

#### Scenario: Seeded report resolves its category to a FK

- **WHEN** the system report whose cube category is "IAM" is seeded
- **THEN** its `categoryId` is set to the id of the seeded IAM category, not a free-text string

#### Scenario: Reseed is idempotent

- **WHEN** the seed runs a second time on a database that already has the categories and system reports
- **THEN** no duplicate category or report rows are created and no error is thrown
