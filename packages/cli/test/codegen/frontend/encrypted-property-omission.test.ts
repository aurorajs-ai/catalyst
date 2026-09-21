/**
 * `add-encrypted-property-type` — design.md D3: `encrypted` joins the
 * existing masked-read set (`isMaskedReadProperty`: `secret`, `password` or
 * `encrypted`), so it is excluded from the SAME two frontend read surfaces
 * `secret`/`password` already are — the `<Aggregate>Fields` GraphQL fragment
 * (own property AND a related aggregate reached through a nested relation
 * sub-selection) and the list columns. Mirrors
 * `secret-property-omission.test.ts`'s fragment/columns coverage.
 *
 * Unlike `secret`, `encrypted` is NOT excluded from the form (D6, covered
 * separately in `test/codegen/frontend/encrypted-field-form.test.ts`) — the
 * form control test therefore lives there, not here.
 *
 * Fixture `iam/encrypted-widget` (own `apiToken: encrypted` scalar + a
 * many-to-one `encryptedTarget` nav) and `iam/encrypted-target` (related
 * aggregate with its OWN `apiToken: encrypted` scalar) exercise both the
 * "own property" and "related aggregate" omission scenarios.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');
const TEMPLATES_DIR = getTemplatesDir();

const TEMPLATE_GRAPHQL = `${TEMPLATES_DIR}/frontend/module/__module_name__/data-access/__module_name__.graphql.ts.eta`;
const TEMPLATE_COLUMNS = `${TEMPLATES_DIR}/frontend/module/__module_name__/__module_name__.columns.ts.eta`;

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

describe('encrypted property — frontend read-surface omission (design.md D3)', () => {
  const schema = withFixturesCwd(() => loadSchema('iam', 'encrypted-widget'));

  describe('GraphQL fragment (frontend-graphql-documents spec)', () => {
    const out = withFixturesCwd(() => render(TEMPLATE_GRAPHQL, buildTemplateData(schema)));

    it("does NOT select the aggregate's own encrypted scalar in the fragment", () => {
      const fragmentMatch = out.match(/fragment IamEncryptedWidgetFields on IamEncryptedWidget \{([\s\S]*?)\n {2}\}/);
      expect(fragmentMatch, 'fragment body must be present').to.not.equal(null);
      expect(fragmentMatch![1]).to.not.include('apiToken');
    });

    it('still selects the aggregate\'s non-encrypted scalar (name) — non-regression', () => {
      const fragmentMatch = out.match(/fragment IamEncryptedWidgetFields on IamEncryptedWidget \{([\s\S]*?)\n {2}\}/);
      const lines = fragmentMatch![1].split('\n').map((l) => l.trim()).filter(Boolean);
      expect(lines).to.include('name');
    });

    it("does NOT select the related aggregate's encrypted scalar in the many-to-one nav sub-selection", () => {
      const navBlockMatch = out.match(/encryptedTarget \{([\s\S]*?)\n {2}\}/);
      expect(navBlockMatch, 'encryptedTarget nav block must be present').to.not.equal(null);
      expect(navBlockMatch![1]).to.not.include('apiToken');
    });

    it('no read document (getQuery/findByIdQuery/findQuery) requests the encrypted field anywhere in the render', () => {
      expect(out).to.not.match(/\n\s+apiToken\b/);
    });
  });

  describe('list columns (frontend-module-generator spec)', () => {
    const out = withFixturesCwd(() => render(TEMPLATE_COLUMNS, buildTemplateData(schema)));

    it('emits no column for the encrypted property', () => {
      expect(out).to.not.include('apiToken');
    });
  });
});
