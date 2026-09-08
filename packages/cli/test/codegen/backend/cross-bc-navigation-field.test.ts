/**
 * Cross-BC navigation list field in the GraphQL SDL (tasks.md group 6,
 * `generate-cross-bc-drizzle-relations`) — the second of the two gaps
 * `hub.app.accounts` needs closed (proposal.md "Why"): a relation entry
 * without the corresponding SDL field is unreachable from a client, so the
 * field must be emitted for a many-to-many whose TARGET lives in another
 * bounded context, exactly as it already is for a same-BC target.
 *
 * Fixture: `probe-owner/widget` -> `probe-target/gadget`, a cross-BC
 * many-to-many mirroring `hub.app.accounts` (pivot same-BC as the owner,
 * target aggregate in a different bounded context).
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { render } from '../../../src/generator/engine/template-engine.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');

const TEMPLATE_GRAPHQL =
  'backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta';

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: schema.front?.gender === GENDER.FEMININE ? 'F' : 'M',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

describe('backend codegen — cross-BC navigation list field in the GraphQL SDL (tasks.md group 6)', () => {
  let aggregateBlock: string;

  before(() => {
    withFixturesCwd(() => {
      const schema = loadSchema('probe-owner', 'widget');
      const rendered = render(TEMPLATE_GRAPHQL, buildTemplateData(schema));
      const match = rendered.match(/type ProbeOwnerWidget\s*\{([\s\S]*?)\}/);
      expect(match, 'aggregate type block must be present').to.not.be.null;
      aggregateBlock = match![1];
    });
  });

  it('emits the cross-BC many-to-many navigation field, as a nullable list (tasks.md 6.1/6.2)', () => {
    expect(aggregateBlock).to.match(/\n {2}gadgets: \[ProbeTargetGadget\]\n/);
    expect(aggregateBlock).to.not.include('gadgets: [ProbeTargetGadget]!');
  });
});
