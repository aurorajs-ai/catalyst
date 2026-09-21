/**
 * Per-consumer index-name escape hatch for the custom-field-value satellite
 * table (T-163, group 4 — fixture bounded context).
 *
 * `buildCustomFieldValueIndexProperties`'s qualified default
 * (`<tableName>_<fields>`) embeds BOTH the bounded context name and the
 * module name twice over (once in `tableName`, once in the FK column name
 * `<module>Id`). `custom-field-value.ts`'s own JSDoc documents the resulting
 * budget as "module names up to ~11 snake_case chars" before truncation
 * collisions become possible, and names the fix as "a future per-consumer
 * escape hatch" — this test exercises that hatch: an explicit, OPT-IN
 * `customFieldValueIndexNames` map on the schema lets a long-named module
 * (`fixture/custom-field-parent`, 20 snake_case chars) stay under Postgres'
 * 63-char identifier limit without truncation or collision, while every
 * schema that does NOT declare the map keeps the untouched default (guarded
 * separately by `custom-field-value-index-parity.test.ts`'s iam/tag
 * consumer-parity check).
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { buildCustomFieldValueIndexProperties } from '../../../src/generator/domain/custom-field-value.js';
import { indexesManager } from '../../../src/generator/utils/code-gen.js';

const LONG_NAME_SCHEMA_NO_OVERRIDE: ModuleDefinitionSchema = {
  aggregateName: 'FixtureCustomFieldParent',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'fixture',
  hasAuditing: true,
  hasCustomFields: true,
  hasOAuth: true,
  hasTenant: false,
  moduleName: 'custom-field-parent',
  moduleNames: 'custom-field-parents',
};

const LONG_NAME_SCHEMA_WITH_OVERRIDE: ModuleDefinitionSchema = {
  ...LONG_NAME_SCHEMA_NO_OVERRIDE,
  customFieldValueIndexNames: {
    definitionId: 'fixture_cfp_cfv_definition_id',
    fk: 'fixture_cfp_cfv_parent_id',
    unique: 'fixture_cfp_cfv_parent_definition_uniq',
    valueOptionId: 'fixture_cfp_cfv_value_option_id',
    valueOptionIds: 'fixture_cfp_cfv_value_option_ids',
  },
};

describe('custom-field-value satellite index names — per-consumer override escape hatch', () => {
  it('a schema with NO override keeps the default-derived (possibly truncation-colliding) names untouched', () => {
    const indexProperties = buildCustomFieldValueIndexProperties(LONG_NAME_SCHEMA_NO_OVERRIDE);

    for (const prop of indexProperties) {
      expect(prop.indexName, `property '${prop.name}' must not carry an indexName override`).to.equal(undefined);
    }
  });

  it('a schema WITH customFieldValueIndexNames carries the explicit indexName on each index property', () => {
    const indexProperties = buildCustomFieldValueIndexProperties(LONG_NAME_SCHEMA_WITH_OVERRIDE);

    const byFieldSet = (fields: string[]) =>
      indexProperties.find(
        (p) => (p.indexFields ?? [p.name]).join(',') === fields.join(','),
      );

    expect(byFieldSet(['customFieldParentId'])?.indexName).to.equal('fixture_cfp_cfv_parent_id');
    expect(byFieldSet(['definitionId'])?.indexName).to.equal('fixture_cfp_cfv_definition_id');
    expect(byFieldSet(['valueOptionId'])?.indexName).to.equal('fixture_cfp_cfv_value_option_id');
    expect(byFieldSet(['valueOptionIds'])?.indexName).to.equal('fixture_cfp_cfv_value_option_ids');
    expect(byFieldSet(['customFieldParentId', 'definitionId'])?.indexName).to.equal(
      'fixture_cfp_cfv_parent_definition_uniq',
    );
  });

  it('renders all five index names under the 63-char limit with no truncation warning and no collision', () => {
    const indexProperties = buildCustomFieldValueIndexProperties(LONG_NAME_SCHEMA_WITH_OVERRIDE);
    const tableName = 'fixture_custom_field_parent_custom_field_value';

    const originalWarn = console.warn;
    const warnings: unknown[][] = [];
    console.warn = (...args: unknown[]) => warnings.push(args);
    let rendered: string;
    try {
      rendered = indexesManager({ indexProperties, isI18n: false, tableName });
    } finally {
      console.warn = originalWarn;
    }

    expect(warnings, 'indexesManager must not warn when every explicit indexName is already short').to.have.length(0);
    expect(rendered).to.contain("index('fixture_cfp_cfv_parent_id').on(table.customFieldParentId)");
    expect(rendered).to.contain("index('fixture_cfp_cfv_definition_id').on(table.definitionId)");
    expect(rendered).to.contain("index('fixture_cfp_cfv_value_option_id').on(table.valueOptionId)");
    expect(rendered).to.contain("index('fixture_cfp_cfv_value_option_ids').on(table.valueOptionIds)");
    expect(rendered).to.contain(
      "uniqueIndex('fixture_cfp_cfv_parent_definition_uniq').on(table.customFieldParentId, table.definitionId)",
    );
  });
});
