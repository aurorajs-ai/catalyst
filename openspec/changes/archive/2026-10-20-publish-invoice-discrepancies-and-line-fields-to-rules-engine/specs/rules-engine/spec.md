## ADDED Requirements

### Requirement: A field code holds up to 128 characters

The catalog SHALL store a field code of up to 128 characters, unique within its entity and compared
exactly (case-sensitive), so a consumer can build codes from a prefix plus an identifier of up to 64
characters, such as `DISCREPANCY_LINE_CF_<key>`. The limit SHALL be the column length declared in the
field's schema and applied to existing databases by a migration, which keeps every stored code and
its rules.

#### Scenario: A long field code registers

- **WHEN** a consumer registers a field whose code has 84 characters
- **THEN** the boot succeeds and the catalog exposes the field with its full code

#### Scenario: Existing codes survive the migration

- **WHEN** the migration widens the column on a database with registered fields and stored rules
- **THEN** every field keeps its code and every rule condition still refers to its field

#### Scenario: Codes that differ only in case are two fields

- **WHEN** a consumer registers `LINE_CF_Locator` and `LINE_CF_locator` on the same entity
- **THEN** the catalog holds two fields
