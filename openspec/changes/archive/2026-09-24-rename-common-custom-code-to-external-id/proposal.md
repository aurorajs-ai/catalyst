## Why

`externalId` is the standard name for an identifier that comes from a system outside Aurora: eight
YAML files already declare it (`business-partner-portal/*`, `support/issue`, `support/comment`,
`tools/webhook`). The five `common` modules still call the same concept `customCode`, and the
developer asked for the rename during the T-190 polish session when the `CustomCode` column showed
up in the lang list.

## What Changes

- **BREAKING** — `customCode` becomes `externalId` in the five `common` aggregates: `lang`,
  `country`, `administrative-area-level-1`, `administrative-area-level-2`,
  `administrative-area-level-3`. The GraphQL and REST field names change with it; no alias keeps
  the old name.
- The column `custom_code` is RENAMED to `external_id` in the five tables, keeping every stored
  value (Drizzle migration generated with `--hints`, rename, never create).
- The rename starts in `blueprint/common/*.aurora.yaml` and reaches the generated code through
  `catalyst generate`; the declaration keeps its shape (`varchar(64)`, nullable, same index kind).
- Hand-written consumers follow: the `CoreLang` GraphQL type (`core.graphql`), `coreLangs`,
  `CommonLangSeeder`, the lang row mapper, the frontend lang query and the
  `business-partner-portal` legal-entity query.
- i18n keys `CustomCode` → `ExternalId` in `frontend/public/i18n/common/{es,en}.json`.
- Documentation that names the field is updated to the new name: `blueprint/common/CONTEXT.md`,
  `.claude/skills/catalyst-langs/SKILL.md`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None — no requirement in `openspec/specs/` names the field, so the change declares
`skip_specs: true`.

## Business rules affected

- `BR-COMMON-LANG-001` — mantiene. The rule requires the seed to keep the `id` and metadata of
  `coreLangs`; it names no individual field, so the rename leaves its statement and its cases
  intact. No `/business-rules:promote` run follows the archive.

## Harness rules applicable

- `HR-CODEGEN-001` COMPLY — the rename goes through the YAML and `catalyst generate`; any `.origin`
  left by the regen is reconciled, and generated files that need a manual touch are edited in place.
- `HR-ACL-001` COMPLY — hand-written consumers keep importing `CoreLang` from `@api/graphql` with no
  double cast; only the field name changes.
- `HR-PORTS-001` COMPLY — the `CoreGetLangsService` port and its two adapters keep their shape.
- `HR-PERSISTENCE-001` COMPLY — no persistence-delta code is touched.
- `HR-FLOWS-001` COMPLY — no hand-written flow is added or reshaped.
- `HR-BARRELS-002` COMPLY, `HR-BARRELS-004` COMPLY — no import path changes.

## Impact

- **Database**: five columns and five index names in the shared database (`common_lang`,
  `common_country`, `common_administrative_area_level_1/2/3`).
- **API**: GraphQL types, inputs and REST DTOs of the five modules; `CoreLang.externalId` in
  `core.graphql` and `@api/graphql.ts`.
- **Frontend**: the five `common` admin modules, `aurora.types.ts`, `@aurora/modules/lang`, the
  legal-entity query of `business-partner-portal`.
- **Packager mirror**: `packages/cli/src/templates/**` copies the touched files and is regenerated
  with `node scripts/packager/publish.mjs` before the push.
- **Out of scope**: the `customCode` sample in
  `packages/core-back/src/infrastructure/i18n/core-add-i18n-constraint.service.spec.ts` (an
  untyped object the framework does not tie to `CoreLang`) and the CLI fixture
  `i18n-country-realistic.fixture.ts` (a generic sample column for the codegen test).
