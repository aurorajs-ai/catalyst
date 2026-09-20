/**
 * Shared fixture for the embedded-i18n write-handler test suites
 * (`i18n-recompute-handlers.test.ts`, `i18n-embedded-locale-validation.test.ts`)
 * — extracted per fresh-context review finding #9: both files independently
 * hand-rolled an identical two-i18n-field (`label`/`description`) schema plus
 * its `table`-strategy and no-i18n variants, differing only in cosmetic
 * `aggregateName`/`moduleName` strings that no assertion in either suite
 * actually depends on. Single source of truth here — same convention as
 * `i18n-country-realistic.fixture.ts` (`build<Name>Schema(overrides?)`).
 */

import type { ModuleDefinitionSchema } from '../../../../src/generator/domain/model.js';

import { hasI18nProperties } from '../../../../src/generator/domain/property-filters.js';

/** Two i18n fields (label, description) — embedded strategy. */
export function buildEmbeddedTwoFieldSchema(
  overrides: Partial<ModuleDefinitionSchema> = {},
): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamI18nEmbeddedTwoFieldSample',
    aggregateProperties: [
      { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { isI18n: true, maxLength: 255, name: 'label', nullable: true, type: 'varchar' },
      { isI18n: true, name: 'description', nullable: true, type: 'text' },
    ],
    boundedContextName: 'iam',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    i18nStrategy: 'embedded',
    moduleName: 'i18n-embedded-two-field-sample',
    moduleNames: 'i18n-embedded-two-field-samples',
    ...overrides,
  };
}

/** ONE i18n field only — the `translatedLocales` union has nothing to union, matching the
 * real `tools/custom-field-*` aggregates (a single `labelI18n` field). */
export function buildEmbeddedOneFieldSchema(
  overrides: Partial<ModuleDefinitionSchema> = {},
): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamI18nEmbeddedOneFieldSample',
    aggregateProperties: [
      { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { isI18n: true, maxLength: 255, name: 'label', nullable: true, type: 'varchar' },
    ],
    boundedContextName: 'iam',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    i18nStrategy: 'embedded',
    moduleName: 'i18n-embedded-one-field-sample',
    moduleNames: 'i18n-embedded-one-field-samples',
    ...overrides,
  };
}

/** Same two fields, but `table` strategy — embedded recompute/validation must NOT be emitted. */
export function buildTableTwoFieldSchema(
  overrides: Partial<ModuleDefinitionSchema> = {},
): ModuleDefinitionSchema {
  return buildEmbeddedTwoFieldSchema({ i18nStrategy: 'table', ...overrides });
}

/** No i18n fields at all — non-regression baseline. */
export function buildPlainTwoFieldSchema(
  overrides: Partial<ModuleDefinitionSchema> = {},
): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamI18nEmbeddedPlainSample',
    aggregateProperties: [
      { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'iam',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    i18nStrategy: 'embedded',
    moduleName: 'i18n-embedded-plain-sample',
    moduleNames: 'i18n-embedded-plain-samples',
    ...overrides,
  };
}

/** Template-data envelope both suites render every handler with. */
export function buildI18nHandlerTemplateData(
  schema: ModuleDefinitionSchema,
): Record<string, unknown> {
  return {
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    schema,
  };
}
