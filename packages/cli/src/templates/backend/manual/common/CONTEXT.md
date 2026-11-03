# Common

## Purpose

Shared infrastructure domain providing reusable entities for geographic data, internationalization, and file management. Contains foundational data structures used across all other bounded contexts including countries, languages, administrative areas, and attachment handling.

## Modules

| Module | Responsibility |
|--------|----------------|
| country | Geographic country data with ISO 3166 codes (alpha-2, alpha-3, numeric). Supports i18n with translations, map coordinates, and administrative area labels per locale. |
| lang | Language definitions with ISO 639 codes. Controls text direction (LTR/RTL), activation status, and serves as the reference for all i18n translations. |
| administrative-area-level-1 | First-level administrative divisions (states, provinces, regions). Linked to countries with geographic coordinates and map settings. |
| administrative-area-level-2 | Second-level administrative divisions (counties, districts). Hierarchically linked to level-1 areas. |
| administrative-area-level-3 | Third-level administrative divisions (municipalities, cities). Hierarchically linked to level-2 areas. |
| attachment | File attachments linked to any entity via attachableId (polymorphic). Stores file metadata, dimensions, URLs, and supports language-specific attachments. |
| attachment-family | Image processing configurations per resource. Defines dimensions, fit types (crop, width, height), quality, and output formats for automatic image resizing. |
| attachment-library | Centralized media library for reusable files. Stores original files that can be referenced by multiple attachments. |
| resource | Entity types that support attachments. Registry of resources with attachment capabilities for the attachment-family system. |

## Main Flows

1. **Country Lookup** (API, no screen path): query by ISO code -> return the country with its i18n translations for the requested language.
2. **Geographic Hierarchy**: the user path across screens (country, then level-1, level-2, level-3 areas) is declared in `processes.yaml` (`complete-country-geography`); the parent requirements of each level are checked by the forms, not by a rule yet.
3. **File Upload** and **Image Resize** (declared intent, not implemented in this bounded context): the YAML models upload -> match to attachment-family by resource -> apply transformations -> store variants from `family.sizes`. No code in `common` or in the application runs those steps; `packages/core-back/src/domain/shared/image-manager.ts` offers crop helpers that nothing in `backend/` calls.

## Dependencies

- **Uses**: nothing outside the framework (foundational domain).
- **Used by**: other bounded contexts reference its aggregates (language, country, administrative areas, attachments) by id, mostly without a physical foreign key (see `BR-COMMON-LANG-001`).

## Geography seed

`CommonGeographySeeder` (`backend/src/@app/common/shared/services/common-geography.seeder.ts`)
seeds `country` (every language row) and `administrative-area-level-1` from the literal data in
`common.seed.ts` — two independent empty-table gates, each its own transaction: a table already
holding data is left untouched even while the other seeds. No dependency on `CommonLangSeeder`:
country i18n's `langId` carries no FK, and the write language comes from the JSON-adapter
`common/langs` cache. `administrative-area-level-2` stays inside a block comment in
`common.seed.ts`, out of scope.

## Technical Notes

- **Map Integration**: Countries and administrative areas store lat/lng/zoom/mapType for Google Maps integration.
- **External IDs**: Parallel to ISO codes, `externalId` fields allow identifiers from systems outside Aurora.
- **Fit Types**: FIT_CROP (exact dimensions), FIT_WIDTH (scale to width), FIT_HEIGHT (scale to height), *_FREE_CROP variants allow user-defined crop areas.
- **Standards**: countries use ISO 3166 (alpha-2, alpha-3, numeric), languages ISO 639-2/3 and IETF tags.
- **i18n**: countries translate `name`, `slug` and the three administrative-area labels per language (`table` strategy, companion table `common_country_i18n`); administrative-area labels are localized.
- **Polymorphic attachments**: `attachment` links to any entity through `attachableId`, with no foreign key.
- **Image processing (declared intent)**: `attachment-family` declares resize, crop and format conversion per resource; nothing in `common` applies it yet (see Main Flows).
- **Deletion is physical**: the `deletedAt` columns exist in the schemas but `executeDelete` emits a real `DELETE` (`packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.ts:729-737`); deleting the base-language country row removes every translation, deleting another language removes only that translation (`backend/src/@app/common/country/application/delete/common-delete-country-by-id.service.ts`).
- **Language catalog vs panel**: `environment.lang` decides which languages the panel serves and `isActive` only gates data locales on the server (`BR-COMMON-LANG-002`); the lang YAML excludes `update`/`delete`, yet the generated backend and screen offer both.
