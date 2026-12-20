/**
 * The header translation key of a relation column is built from the FIELD
 * (the property name), exactly as the i18n seeding in `code-writer.ts` names
 * the key for that property (`toPascalCase(property.name)`). Building it from
 * the TARGET module name gave every FK to the same target one shared header.
 *
 * Fixture: `iam/relation-header-keys` — two many-to-one FKs and one has-one
 * relation, all pointing at `iam/tag`.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import { PROPERTY_TYPE } from '../../../src/generator/domain/config.ts';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.ts';
import { loadSchema } from '../../../src/generator/domain/schema-loader.ts';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.ts';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');
const TEMPLATE_COLUMNS = `${getTemplatesDir()}/frontend/module/__module_name__/__module_name__.columns.ts.eta`;

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    schema,
  };
}

/** Brace-depth capture of the top-level column object holding `id: '<id>'`. */
function captureColumn(rendered: string, id: string): string {
  const idIndex = rendered.indexOf(`id: '${id}',`);
  expect(idIndex, `column with id '${id}' must be present`).to.be.greaterThan(-1);
  const start = rendered.lastIndexOf('{', idIndex);
  let depth = 0;
  let end = start;
  for (let i = start; i < rendered.length; i++) {
    if (rendered[i] === '{') depth++;
    if (rendered[i] === '}') {
      depth--;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }

  return rendered.slice(start, end);
}

describe('frontend codegen — relation column header key comes from the field', () => {
  const schema = withFixturesCwd(() => loadSchema('iam', 'relation-header-keys'));
  const out = withFixturesCwd(() => render(TEMPLATE_COLUMNS, buildTemplateData(schema)));

  it('many-to-one: two FKs to the same target get two distinct header keys', () => {
    const primary = captureColumn(out, 'primaryTag.name');
    const secondary = captureColumn(out, 'secondaryTag.name');

    expect(primary).to.include(
      "label: () => translator?.translate('iam.relation-header-keys.PrimaryTagId') ?? 'PrimaryTagId'",
    );
    expect(secondary).to.include(
      "label: () => translator?.translate('iam.relation-header-keys.SecondaryTagId') ?? 'SecondaryTagId'",
    );
    expect(primary).to.not.include('.Tag');
  });

  it('has-one: the header key comes from the property, not from the target module', () => {
    const column = captureColumn(out, 'tagDetail.name');

    expect(column).to.include(
      "label: () => translator?.translate('iam.relation-header-keys.TagDetail') ?? 'TagDetail'",
    );
  });
});
