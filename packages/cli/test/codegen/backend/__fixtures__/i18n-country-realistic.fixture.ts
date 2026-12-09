/**
 * Realistic `i18nStrategy: table` fixture mirroring the REAL `common/country`
 * module (`blueprint/common/country.module.yaml` in the consumer project), used
 * by the batch-create/where-clause/base-index judgment-day follow-up tests.
 *
 * The pre-existing minimal fixtures across the i18n-table test suites
 * (`{ id, name, slug }` only, no enum, no index) render clean by accident:
 * they have too few properties and no indexed `isI18n` field to exercise the
 * base-table index loop, and no enum field to exercise a realistic
 * `@api/graphql` DTO shape. This fixture restores the properties that
 * actually reproduce the bugs:
 *   - `iso3166Alpha2`/`iso3166Alpha3`/`customCode`: non-i18n indexed columns
 *     (base-table index loop must keep these).
 *   - `mapType`: an `enum` field (many-properties DTO shape).
 *   - `name`/`slug`: `isI18n: true` AND `index: 'index'` — the base-table
 *     index loop must SKIP these (they live only on the companion table).
 */

import type { ModuleDefinitionSchema } from '../../../../src/generator/domain/model.js';

export function buildRealisticCountrySchema(
  overrides: Partial<ModuleDefinitionSchema> = {},
): ModuleDefinitionSchema {
  return {
    aggregateName: 'CommonCountry',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      {
        index: 'index',
        maxLength: 2,
        name: 'iso3166Alpha2',
        nullable: false,
        type: 'varchar',
      },
      {
        index: 'index',
        maxLength: 3,
        name: 'iso3166Alpha3',
        nullable: false,
        type: 'varchar',
      },
      {
        index: 'index',
        maxLength: 64,
        name: 'customCode',
        nullable: true,
        type: 'varchar',
      },
      { maxLength: 5, name: 'prefix', nullable: true, type: 'varchar' },
      { name: 'sort', nullable: true, type: 'int' },
      {
        enumOptions: ['ROADMAP', 'SATELLITE', 'HYBRID', 'TERRAIN'],
        name: 'mapType',
        nullable: true,
        type: 'enum',
      },
      {
        index: 'index',
        isI18n: true,
        maxLength: 128,
        name: 'name',
        nullable: false,
        type: 'varchar',
      },
      {
        index: 'index',
        isI18n: true,
        maxLength: 160,
        name: 'slug',
        nullable: true,
        type: 'varchar',
      },
    ],
    boundedContextName: 'common',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    i18nStrategy: 'table',
    moduleName: 'country',
    moduleNames: 'countries',
    ...overrides,
  };
}
