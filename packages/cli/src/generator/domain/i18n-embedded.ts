/**
 * Naming/column helper for the i18n `embedded` strategy (design.md D2,
 * add-i18n-embedded-codegen change, group 2).
 *
 * For an `isI18n: true` property, the `embedded` strategy stores TWO derived
 * physical columns on the aggregate's own table — the translated-value map
 * (`jsonb`) and its precomputed search text (`text`) — plus a single
 * row-level `translated_locales` column shared by every i18n field on the
 * aggregate (design.md D3).
 *
 * REGLA CLAVE (design.md D2, db-naming-convention delta): the physical names
 * are derived by running the canonical `toSnakeCase()` helper on the field's
 * BASE name (the field name with any trailing `I18n` suffix stripped), and
 * only THEN appending the literal `_i18n` / `_i18n_search_text` suffix. The
 * full field name (e.g. `labelI18n`) must NEVER be passed to `toSnakeCase()`
 * directly — `lodash.snakeCase('labelI18n')` produces `label_i_18_n`, because
 * lodash treats the digit/letter boundary inside `I18n` as a word break. This
 * is a composition over the canonical helper, not a parallel naming rule —
 * see `openspec/changes/add-i18n-embedded-codegen/specs/db-naming-convention/spec.md`.
 */

import { toCamelCase, toSnakeCase } from '../utils/string-utils.ts';

/** Case-insensitive match of a trailing `I18n` suffix (e.g. `labelI18n`, `labeli18n`). */
const I18N_SUFFIX = /i18n$/i;

/** Reserved row-level physical column name carrying the union of translated locales (design.md D3). */
export const TRANSLATED_LOCALES_COLUMN = 'translated_locales';

/**
 * Strips a trailing `I18n` suffix from `fieldName` (case-insensitive) to
 * recover the field's base name. A field with no such suffix (e.g. `label`)
 * is returned unchanged — both `label` and `labelI18n` resolve to the same
 * base, per design.md's "detección del nombre base" rule.
 */
export function getI18nEmbeddedBaseName(fieldName: string): string {
  return fieldName.replace(I18N_SUFFIX, '');
}

/** Physical column names derived for an i18n embedded field. */
export interface I18nEmbeddedColumnNames {
  /** `<toSnakeCase(base)>_i18n` — the jsonb translated-value map column. */
  i18nColumn: string;
  /** `<toSnakeCase(base)>_i18n_search_text` — the precomputed search text column. */
  searchTextColumn: string;
}

/**
 * Derives the two physical column names for an `isI18n: true` field under
 * the `embedded` strategy. `fieldName` may be given with (`labelI18n`) or
 * without (`label`) the `I18n` suffix — both produce identical output.
 */
export function getI18nEmbeddedColumnNames(fieldName: string): I18nEmbeddedColumnNames {
  const base = toSnakeCase(getI18nEmbeddedBaseName(fieldName));

  return {
    i18nColumn: `${base}_i18n`,
    searchTextColumn: `${base}_i18n_search_text`,
  };
}

/** Ready-to-emit Drizzle column-builder expressions for an i18n embedded field. */
export interface I18nEmbeddedColumns {
  /** Full Drizzle column-builder expression, e.g. `jsonb('label_i18n')`. */
  i18nExpression: string;
  /** camelCase Drizzle object-literal key for the jsonb column, e.g. `labelI18n`. */
  i18nName: string;
  /** Full Drizzle column-builder expression, e.g. `text('label_i18n_search_text')`. */
  searchTextExpression: string;
  /** camelCase Drizzle object-literal key for the search-text column, e.g. `labelI18nSearchText`. */
  searchTextName: string;
}

/**
 * Builds the Drizzle column-builder expressions (`jsonb('...')` / `text('...')`)
 * for an `isI18n: true` field under the `embedded` strategy, matching the
 * literal format `DRIZZLE_COLUMNS.jsonb`/`.text` already emit for regular
 * columns (`config.ts`) — this helper is a deliberate, separate composition
 * for i18n columns, NOT a change to that generic builder (design.md D2).
 */
export function buildI18nEmbeddedColumns(fieldName: string): I18nEmbeddedColumns {
  const { i18nColumn, searchTextColumn } = getI18nEmbeddedColumnNames(fieldName);
  const base = getI18nEmbeddedBaseName(fieldName);

  return {
    i18nExpression: `jsonb('${i18nColumn}')`,
    i18nName: `${base}I18n`,
    searchTextExpression: `text('${searchTextColumn}')`,
    searchTextName: `${base}I18nSearchText`,
  };
}

/**
 * Ready-to-emit Drizzle expression for the aggregate-level `translated_locales`
 * column (design.md D3) — an array of the short locale codes (e.g. `es`,
 * `en-US`) present across every i18n field of the row. Modeled as a
 * `varchar(...).array()`, matching the same pattern `DRIZZLE_COLUMNS.array`
 * already uses for other array columns (config.ts). Length 10 comfortably
 * covers BCP-47 tags (`en-US`, `pt-BR`, `zh-Hans`) with headroom; there is no
 * existing locale-length convention elsewhere in the generator to defer to.
 */
export function buildTranslatedLocalesColumn(): string {
  return `varchar('${TRANSLATED_LOCALES_COLUMN}', { length: 10 }).array()`;
}

/**
 * True when a module's `isI18n` fields route through the derived per-locale
 * jsonb map on the aggregate's OWN row — i.e. `i18nStrategy` is anything but
 * `'table'` (defaults to `'embedded'` everywhere else in the generator, see
 * `handler-utils.ts::buildOptions`). `false` for `table` strategy (companion
 * row, Content-Language-resolved server-side) and for modules with no
 * `isI18n` fields at all.
 *
 * Single source of truth for a predicate that was previously spelled 3
 * different ways across the frontend form/detail/view-frame templates
 * (`it.i18nStrategy !== 'table'`, `!isI18nTable`, `!ccIsI18nTable`) — reachable
 * from every template as `it.i18nEmbedded.isEmbeddedI18n(...)`, mirroring how
 * `buildI18nEmbeddedColumns` is already exposed.
 */
export function isEmbeddedI18n(
  hasI18n: boolean,
  i18nStrategy?: 'embedded' | 'table',
): boolean {
  return hasI18n && i18nStrategy !== 'table';
}

/**
 * Single source of truth for "what name does a GraphQL selection use for
 * THIS field" — the same decision the frontend `.graphql.ts` `fields`
 * template makes 3 times over (the top-level property loop, the
 * many-to-one/one-to-one nested navigation block, and the many-to-many
 * nested block). Extracted so all three sites can never drift from each
 * other again (the many-to-one/many-to-many blocks previously had NO i18n
 * awareness at all — see the `tools/custom-field-definition` → `group`
 * regression, 2026-07).
 *
 * `isI18n`/`i18nStrategy` MUST both describe the SAME aggregate that
 * declares `name` — for a nested relation block that means the RELATED
 * aggregate's own `isI18n`/`i18nStrategy`, never the host module's (a
 * relation can cross i18n strategies).
 */
export function getI18nSelectionName(
  name: string,
  isI18n: boolean,
  i18nStrategy?: 'embedded' | 'table',
): string {
  return isEmbeddedI18n(isI18n, i18nStrategy)
    ? buildI18nEmbeddedColumns(name).i18nName
    : toCamelCase(name);
}
