/**
 * harden-generator-emission-contract (section 7, Defect C): the `getRaw`
 * handler template emitted NO decorator at all, unlike its sibling `get`
 * handler (`…-get-__module_names__.handler.ts.eta:41`), which has always
 * carried `@Format(<Aggregate>FieldSchema)`. The decorator is consistency,
 * not the guarantee (see `validateMaskedPropertyGetRawExclusion` in
 * `back.handler.ts` for the actual guarantee — the refusal) — it just removes
 * an unexplained asymmetry between the two read handlers.
 *
 * Fixture: `iam/tag` (non-masked, pre-existing fixture) — a masked aggregate
 * never reaches this template in practice (the refusal in section 7 aborts
 * generation first), so the render-level assertion is made against a
 * non-masked schema, exactly as the spec's third scenario requires.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.ts';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.ts';
import { loadSchema } from '../../../src/generator/domain/schema-loader.ts';
import { WidgetType } from '../../../src/generator/domain/widget-type.ts';
import { render } from '../../../src/generator/engine/template-engine.ts';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');

const TEMPLATE_GET_RAW_HANDLER =
  'backend/@app/__module_name__/application/get/__bounded_context_name__-get-raw-__module_names__.handler.ts.eta';

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: schema.front?.gender === GENDER.FEMININE ? 'F' : 'M',
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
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

describe('backend codegen — getRaw handler @Format decorator (Defect C)', () => {
  it('a non-masked aggregate emits @Format(<Aggregate>FieldSchema) on the getRaw handler', () => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'tag');
      const out = render(TEMPLATE_GET_RAW_HANDLER, buildTemplateData(schema));

      expect(out).to.include('@Format(IamTagFieldSchema)');
      expect(out).to.include("import { Format,");
    });
  });

  it('imports the FieldSchema from the module domain barrel, mirroring the get handler', () => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'tag');
      const out = render(TEMPLATE_GET_RAW_HANDLER, buildTemplateData(schema));

      expect(out).to.include("import { IamTagFieldSchema } from '@app/iam/tag/domain/index.js';");
    });
  });
});
