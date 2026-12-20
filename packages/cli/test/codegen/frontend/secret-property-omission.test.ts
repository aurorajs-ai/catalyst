/**
 * `add-secret-property-type` — design.md D3: a `secret`-typed property is
 * excluded from every generated frontend READ surface (the `<Aggregate>Fields`
 * GraphQL fragment, list columns, and detail/create form fields), whether it
 * is a direct property of the rendered aggregate OR belongs to a related
 * aggregate reached through the fragment's nested relation sub-selections
 * (many-to-many block, many-to-one/nav block). The write side (create/update
 * DTO + GraphQL input) stays byte-identical to a `varchar` field — untouched.
 *
 * Scope extension (design.md D10, approved by the user in scope review): the
 * fragment/columns omission ALSO covers `password`-typed properties — a
 * `password` value is masked to `undefined` on every read too
 * (BR-OAUTH-APPLICATION-001), so selecting it in a fragment/column is dead
 * weight and the exact cause of the manual `// SECURITY password` fragment
 * trims catalogued in the consumer. The asymmetry: FORMS keep emitting
 * `password` controls (create/edit still needs the write-side input) — only
 * `secret` is excluded from forms. The shared predicate is
 * `isMaskedReadProperty` (secret || password), applied ONLY at
 * fragment/columns; forms keep the narrower `isSecretProperty`.
 *
 * Fixture `iam/secret-widget` (own `apiSecret: secret` + `apiPassword:
 * password` scalars + many-to-one `secretTarget` + many-to-many
 * `secretTargets`) and `iam/secret-target` (related aggregate with its OWN
 * `token: secret` + `accessCode: password` scalars) exercise both the "own
 * property" and "related aggregate" omission scenarios for BOTH masked types
 * in one aggregate, mirroring the `widget-with-i18n-relations` fixture
 * pattern.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema, Property } from '../../../src/generator/domain/model.ts';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.ts';
import {
  getFormDetailFieldsProperties,
  getFormGroupFieldsProperties,
  hasI18nProperties,
} from '../../../src/generator/domain/property-filters.ts';
import { isAllowProperty } from '../../../src/generator/domain/property-mappers.ts';
import { loadSchema } from '../../../src/generator/domain/schema-loader.ts';
import { WidgetType } from '../../../src/generator/domain/widget-type.ts';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.ts';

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

/**
 * Byte-identical write-side check helper: a `secret` field appears in the
 * create GraphQL input exactly as a `varchar` field would (same SDL shape),
 * proven via the DOMAIN property-filters used to build create-input
 * properties — `isAllowProperty` never special-cases `type: 'secret'` (D3's
 * whole point: the omission is a DEDICATED predicate applied only at the 3
 * read surfaces, never baked into `isAllowProperty`, which also gates write
 * inputs).
 */
function makeSecretProperty(overrides: Partial<Property> = {}): Property {
  return { maxLength: 255, name: 'apiSecret', nullable: true, type: 'secret', ...overrides };
}

describe('secret property — frontend read-surface omission (design.md D3)', () => {
  const schema = withFixturesCwd(() => loadSchema('iam', 'secret-widget'));

  describe('GraphQL fragment (frontend-graphql-documents spec)', () => {
    const out = withFixturesCwd(() => render(TEMPLATE_GRAPHQL, buildTemplateData(schema)));

    it('does NOT select the aggregate\'s own secret scalar in the fragment', () => {
      const fragmentMatch = out.match(/fragment IamSecretWidgetFields on IamSecretWidget \{([\s\S]*?)\n {2}\}/);
      expect(fragmentMatch, 'fragment body must be present').to.not.equal(null);
      expect(fragmentMatch![1]).to.not.include('apiSecret');
    });

    it('still selects the aggregate\'s non-secret scalar (name) — non-regression', () => {
      const fragmentMatch = out.match(/fragment IamSecretWidgetFields on IamSecretWidget \{([\s\S]*?)\n {2}\}/);
      const lines = fragmentMatch![1].split('\n').map((l) => l.trim()).filter(Boolean);
      expect(lines).to.include('name');
    });

    it('does NOT select the related aggregate\'s secret scalar in the many-to-one nav sub-selection', () => {
      const navBlockMatch = out.match(/secretTarget \{([\s\S]*?)\n {2}\}/);
      expect(navBlockMatch, 'secretTarget nav block must be present').to.not.equal(null);
      expect(navBlockMatch![1]).to.not.include('token');
    });

    it('does NOT select the related aggregate\'s secret scalar in the many-to-many sub-selection', () => {
      const m2mBlockMatch = out.match(/secretTargets \{([\s\S]*?)\n {2}\}/);
      expect(m2mBlockMatch, 'secretTargets m2m block must be present').to.not.equal(null);
      expect(m2mBlockMatch![1]).to.not.include('token');
    });

    it('no read document (getQuery/findByIdQuery/findQuery) requests the secret field anywhere in the render', () => {
      expect(out).to.not.include('apiSecret');
      // 'token' also never appears bare in the render — only inside the nav/m2m
      // blocks asserted above (which we already proved omit it).
      expect(out).to.not.match(/\n\s+token\b/);
    });

    it('(scope extension D10) does NOT select the aggregate\'s own password scalar in the fragment', () => {
      const fragmentMatch = out.match(/fragment IamSecretWidgetFields on IamSecretWidget \{([\s\S]*?)\n {2}\}/);
      expect(fragmentMatch![1]).to.not.include('apiPassword');
    });

    it('(scope extension D10) does NOT select the related aggregate\'s password scalar in the many-to-one nav sub-selection', () => {
      const navBlockMatch = out.match(/secretTarget \{([\s\S]*?)\n {2}\}/);
      expect(navBlockMatch![1]).to.not.include('accessCode');
    });

    it('(scope extension D10) does NOT select the related aggregate\'s password scalar in the many-to-many sub-selection', () => {
      const m2mBlockMatch = out.match(/secretTargets \{([\s\S]*?)\n {2}\}/);
      expect(m2mBlockMatch![1]).to.not.include('accessCode');
    });

    it('(scope extension D10) no read document requests the password field anywhere in the render', () => {
      expect(out).to.not.include('apiPassword');
      expect(out).to.not.match(/\n\s+accessCode\b/);
    });
  });

  describe('list columns (frontend-module-generator spec)', () => {
    const out = withFixturesCwd(() => render(TEMPLATE_COLUMNS, buildTemplateData(schema)));

    it('emits no column for the secret property', () => {
      expect(out).to.not.include('apiSecret');
    });

    it('(scope extension D10) emits no column for the password property', () => {
      expect(out).to.not.include('apiPassword');
    });
  });

  describe('form fields (frontend-module-generator spec)', () => {
    it('getFormDetailFieldsProperties excludes the secret property', () => {
      const visible = getFormDetailFieldsProperties(schema.aggregateProperties);
      expect(visible.some((p) => p.name === 'apiSecret')).to.be.false;
    });

    it('getFormDetailFieldsProperties keeps non-secret properties (non-regression)', () => {
      const visible = getFormDetailFieldsProperties(schema.aggregateProperties);
      expect(visible.some((p) => p.name === 'name')).to.be.true;
    });

    it('getFormGroupFieldsProperties excludes the secret property', () => {
      const visible = getFormGroupFieldsProperties(schema.aggregateProperties);
      expect(visible.some((p) => p.name === 'apiSecret')).to.be.false;
    });

    it('getFormGroupFieldsProperties keeps non-secret properties (non-regression)', () => {
      const visible = getFormGroupFieldsProperties(schema.aggregateProperties);
      expect(visible.some((p) => p.name === 'name')).to.be.true;
    });

    it('(scope extension D10 — the asymmetry) getFormDetailFieldsProperties KEEPS the password property', () => {
      const visible = getFormDetailFieldsProperties(schema.aggregateProperties);
      expect(visible.some((p) => p.name === 'apiPassword')).to.be.true;
    });

    it('(scope extension D10 — the asymmetry) getFormGroupFieldsProperties KEEPS the password property', () => {
      const visible = getFormGroupFieldsProperties(schema.aggregateProperties);
      expect(visible.some((p) => p.name === 'apiPassword')).to.be.true;
    });
  });

  describe('mixed aggregate — non-secret properties unaffected (scenario: aggregate mixes secret and non-secret)', () => {
    it('columns render still includes the many-to-one relation column for a non-secret target display field', () => {
      const out = withFixturesCwd(() => render(TEMPLATE_COLUMNS, buildTemplateData(schema)));
      expect(out).to.include("relation: { association: 'secretTarget' }");
    });
  });

  describe('write side stays unchanged (design.md D5)', () => {
    it('isAllowProperty (write-gate) returns true for a secret property, same as varchar — write side is NOT excluded', () => {
      expect(isAllowProperty('secretWidget', makeSecretProperty())).to.be.true;
      expect(isAllowProperty('secretWidget', { ...makeSecretProperty(), type: 'varchar' })).to.be.true;
    });
  });
});
