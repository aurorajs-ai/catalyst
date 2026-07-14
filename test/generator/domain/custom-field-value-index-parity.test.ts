/**
 * Consumer-parity guard for the custom-field-value satellite index names
 * (fix/index-naming-review-fixes, F1).
 *
 * The ONLY real consumer of `hasCustomFields: true` today is `iam/tag` in
 * aurora-catalyst, whose committed Drizzle schema declares EXACTLY these five
 * index names — all produced by `indexesManager`'s qualified DEFAULT
 * (`<tableName>_<fields>`), with NO explicit `indexName` overrides:
 *
 *   iam_tag_custom_field_value_tag_id
 *   iam_tag_custom_field_value_definition_id
 *   iam_tag_custom_field_value_value_option_id
 *   iam_tag_custom_field_value_value_option_ids
 *   iam_tag_custom_field_value_tag_id_definition_id   (unique)
 *
 * A regression here (e.g. reintroducing hardcoded `indexName` overrides in
 * `buildCustomFieldValueIndexProperties`) would RENAME the consumer's live
 * indexes on the next `catalyst generate` — the exact drift incident the
 * qualified-name fix exists to prevent.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  buildCustomFieldValueIndexProperties,
  getCustomFieldValueTableName,
} from '../../../src/generator/domain/custom-field-value.js';
import { indexesManager } from '../../../src/generator/utils/code-gen.js';

const IAM_TAG_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamTag',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasCustomFields: true,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'tag',
  moduleNames: 'tags',
};

describe('custom-field-value satellite index names — iam/tag consumer parity (drift guard)', () => {
  it('emits the five exact index names committed in the consumer, via the qualified default (no overrides)', () => {
    const indexProperties = buildCustomFieldValueIndexProperties(IAM_TAG_SCHEMA);
    const tableName = getCustomFieldValueTableName(IAM_TAG_SCHEMA);
    expect(tableName).to.equal('iam_tag_custom_field_value');

    const rendered = indexesManager({ indexProperties, isI18n: false, tableName });

    expect(rendered).to.contain("index('iam_tag_custom_field_value_tag_id').on(table.tagId)");
    expect(rendered).to.contain("index('iam_tag_custom_field_value_definition_id').on(table.definitionId)");
    expect(rendered).to.contain("index('iam_tag_custom_field_value_value_option_id').on(table.valueOptionId)");
    expect(rendered).to.contain("index('iam_tag_custom_field_value_value_option_ids').on(table.valueOptionIds)");
    expect(rendered).to.contain(
      "uniqueIndex('iam_tag_custom_field_value_tag_id_definition_id').on(table.tagId, table.definitionId)",
    );
  });

  it('declares NO explicit indexName overrides — the qualified default must be the single naming source', () => {
    const indexProperties = buildCustomFieldValueIndexProperties(IAM_TAG_SCHEMA);
    for (const prop of indexProperties) {
      expect(prop.indexName, `property '${prop.name}' must not carry an indexName override`).to.equal(undefined);
    }
  });
});
