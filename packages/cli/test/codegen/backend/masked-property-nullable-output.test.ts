/**
 * harden-generator-emission-contract (section 6, Defect B): the generated SDL
 * OUTPUT field of a masked-on-read property (`secret`/`password`) must be
 * nullable regardless of the YAML `nullable`, because `@Format` masks the
 * value to `undefined` on every declared read and a non-null output field
 * would make GraphQL null the WHOLE record with a non-null violation instead
 * of returning the other fields. The template already applies exactly this
 * forced-nullable rule for a second cause — `isI18n` under the `table`
 * strategy — this extends the same precedent to the masked-on-read predicate
 * `isMaskedReadProperty` (`property-predicates.ts`), reachable from templates
 * as `it.predicates.isMaskedReadProperty` (same one the frontend fragment and
 * columns templates already gate on).
 *
 * INPUT types (`Create*Input`/`Update*Input`) are UNTOUCHED: masking is a
 * read contract, a `token` is still required on write.
 *
 * Fixture: `iam/masked-property-sample` — `token: secret, nullable: false`,
 * `name: varchar, nullable: false` (non-masked control), `excludedOperations:
 * [getRaw]` (also the fixture for section 7's Defect C tests).
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.js';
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

describe('backend codegen — masked-property SDL output nullability (Defect B)', () => {
  let rendered: string;

  before(() => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'masked-property-sample');
      rendered = render(TEMPLATE_GRAPHQL, buildTemplateData(schema));
    });
  });

  it('emits the OUTPUT type field for the secret property WITHOUT the non-null marker', () => {
    const aggregateBlock = rendered.match(/type IamMaskedPropertySample\s*\{([\s\S]*?)\n\}/);
    expect(aggregateBlock, 'aggregate type block must be present').to.not.be.null;
    expect(aggregateBlock![1]).to.include('token: GraphQLString');
    expect(aggregateBlock![1]).to.not.include('token: GraphQLString!');
  });

  it('emits a docstring on the forced-nullable field explaining why (IamUser.password precedent)', () => {
    expect(rendered).to.include(
      'Always masked to `undefined` by `@Format` on read — declared nullable here to tolerate that.',
    );
  });

  it('(complementary) Create*Input keeps the token field non-null (write contract untouched)', () => {
    const createBlock = rendered.match(
      /input IamCreateMaskedPropertySampleInput\s*\{([\s\S]*?)\}/,
    );
    expect(createBlock, 'Create input block must be present').to.not.be.null;
    expect(createBlock![1]).to.include('token: GraphQLString!');
  });

  it('(complementary) a non-masked non-nullable varchar (name) still carries the non-null marker', () => {
    const aggregateBlock = rendered.match(/type IamMaskedPropertySample\s*\{([\s\S]*?)\n\}/);
    expect(aggregateBlock, 'aggregate type block must be present').to.not.be.null;
    expect(aggregateBlock![1]).to.include('name: GraphQLString!');
  });

  // `encrypted` joins the masked-read set — same forced-nullable SDL output
  // rule as `secret`/`password` above.
  it('emits the OUTPUT type field for the encrypted property WITHOUT the non-null marker', () => {
    const aggregateBlock = rendered.match(/type IamMaskedPropertySample\s*\{([\s\S]*?)\n\}/);
    expect(aggregateBlock, 'aggregate type block must be present').to.not.be.null;
    expect(aggregateBlock![1]).to.include('apiToken: GraphQLString');
    expect(aggregateBlock![1]).to.not.include('apiToken: GraphQLString!');
  });

  it('(complementary) Create*Input keeps the apiToken field non-null (write contract untouched)', () => {
    const createBlock = rendered.match(
      /input IamCreateMaskedPropertySampleInput\s*\{([\s\S]*?)\}/,
    );
    expect(createBlock, 'Create input block must be present').to.not.be.null;
    expect(createBlock![1]).to.include('apiToken: GraphQLString!');
  });

  it('(complementary) Update*ByIdInput carries the encrypted field as a plain String', () => {
    const updateBlock = rendered.match(
      /input IamUpdateMaskedPropertySampleByIdInput\s*\{([\s\S]*?)\n\}/,
    );
    expect(updateBlock, 'Update-by-id input block must be present').to.not.be.null;
    expect(updateBlock![1]).to.include('apiToken: GraphQLString');
    expect(updateBlock![1]).to.not.include('apiToken: GraphQLString!');
  });
});
