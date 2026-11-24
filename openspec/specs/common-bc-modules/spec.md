# common-bc-modules Specification

## Purpose
TBD - created by archiving change centralize-langs. Update Purpose after archive.
## Requirements
### Requirement: BC common generado con el CLI actual

El bounded context `common` SHALL generarse con `catalyst generate` a partir de los YAMLs adaptados de `blueprint/common/` para los módulos `lang` y `administrative-area-level-1/2/3`, produciendo `@app/common/` y `@api/common/` conforme a HR-CODEGEN-001 (generados editables, `.origin` reconcilia).

#### Scenario: Módulos common operativos tras la generación

- **WHEN** el backend arranca tras generar el BC common y aplicar su migración de BD
- **THEN** el boot completa sin errores de DI y las queries GraphQL `commonPaginateLangs` y `commonGetLangs` (y equivalentes de administrative-area-level-*) responden

### Requirement: Seed de CommonLang preserva los UUIDs del catálogo JSON

El seed del BC common SHALL insertar los idiomas de `core-langs.ts` conservando EXACTAMENTE sus UUIDs y metadatos, de forma idempotente (re-ejecutar no duplica ni regenera ids). Implementa la regla nueva declarada en el proposal (UUIDs del catálogo estables: `IamUser.langId` los referencia sin FK física).

#### Scenario: UUIDs idénticos tras el seed

- **WHEN** se ejecuta el seed sobre una BD con la tabla `common_lang` vacía
- **THEN** cada fila insertada tiene el mismo `id` que su entrada homónima en `core-langs.ts`, y cualquier `IamUser.langId` preexistente sigue resolviendo a un idioma válido

#### Scenario: Seed idempotente

- **WHEN** el seed se ejecuta por segunda vez
- **THEN** la tabla contiene las mismas filas, sin duplicados ni UUIDs nuevos

### Requirement: country declarado pero gateado al codegen tabla del CLI

`blueprint/common/country.module.yaml` SHALL quedar adaptado a la convención i18n nueva (solo campos de negocio marcados, `i18nStrategy: table`) como ejemplo canónico del briefing, y su generación SHALL NOT ejecutarse hasta que `aurora-catalyst-cli` soporte el codegen de tabla companion.

#### Scenario: country adaptado sin generar

- **WHEN** este change se completa
- **THEN** `country.module.yaml` declara la estrategia tabla con la convención nueva, y no existe `@app/common/country/` generado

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
