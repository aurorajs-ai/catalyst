## ADDED Requirements

### Requirement: Coordinates are stored with 7 decimals, within the decimal contract

The `latitude` and `longitude` properties of `common/country`, `common/administrative-area-level-1`,
`common/administrative-area-level-2` and `common/administrative-area-level-3` SHALL be declared
`decimals: [9, 7]` and `decimals: [10, 7]` respectively: 7 decimals (about 1.1 cm, what OpenStreetMap
stores), 2 integer digits for a latitude in [-90, 90] and 3 for a longitude in [-180, 180]. Both fit
the 15-significant-digit bound of the `decimal` contract. Each property's description SHALL state
the 7-decimal precision it actually has.

The generated artifacts of the 4 modules SHALL carry that precision: the Drizzle column
(`numeric(9,7)` / `numeric(10,7)`) and the field-schema `decimals` entry. One migration SHALL narrow
the 8 live columns to those types; Postgres rounds each stored value to the new scale.

#### Scenario: The live columns carry the new precision

- **WHEN** the migration has been applied
- **THEN** the Postgres catalog reports `numeric(9,7)` for `latitude` and `numeric(10,7)` for
  `longitude` on the 4 `common` tables

#### Scenario: Seeded coordinates survive the migration unchanged

- **WHEN** the migration runs over a database seeded from `backend/src/@app/common/common.seed.ts`
  (at most 6 decimals, absolute values below 90)
- **THEN** every seeded coordinate reads back with the same value it had before the migration

#### Scenario: A coordinate is edited and saved without touching it

- **WHEN** an administrative area with a stored `latitude` is loaded in its edit form and saved
  without touching the coordinate
- **THEN** the update succeeds, and the stored `latitude` is unchanged
