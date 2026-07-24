/**
 * Regression: the top-level property loop in `__module_name__.graphql.ts.eta`
 * renames an `isI18n: true` field to its derived map key (`labelI18n`) via
 * `it.i18nEmbedded.isEmbeddedI18n(property.isI18n, it.i18nStrategy)` — but the
 * NESTED relation sub-selection block (many-to-one/one-to-one navigation AND
 * many-to-many) builds its field list from
 * `it.mappers.getPropertiesFromPropertyRelationship(modulePath)` and emitted
 * `toCamelCase(relProp.name)` verbatim, with NO i18n awareness at all.
 *
 * Concretely: a module with a many-to-one relation to an aggregate that has
 * an `isI18n: true` field under the (default) `embedded` strategy emits the
 * bare logical scalar (`label`) inside the nested `section { ... }` block —
 * a field the GraphQL SDL read type never exposes (only `labelI18n` is on the
 * wire, see the SDL `.graphql.eta` template). Every list/detail query
 * selecting that relation fails GraphQL validation at runtime.
 *
 * Real-world instance that surfaced this (aurora-catalyst, 2026-07):
 * `tools/custom-field-definition` → many-to-one `group` →
 * `tools/custom-field-group` (embedded i18n `label`). Regenerating the
 * consumer module was a byte-for-byte no-op because the CLI template itself
 * — even after the `add-i18n-embedded-codegen` fix to the TOP-level loop —
 * never got the equivalent fix for the NESTED relation loop.
 *
 * Fixtures (`iam/section*`, `iam/widget-with-i18n-relations`) mirror that
 * shape generically: `iam/section` (embedded i18n `label`), `iam/section-table`
 * (table-strategy i18n `label` — the scalar IS the wire contract, must NOT be
 * renamed), and a host with a many-to-one to each PLUS a many-to-many to the
 * embedded target (same defect, same fix, shared code path — lines ~13-16 of
 * the template).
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

/**
 * `static-graphql-documents`: `export const fields = \`...\`` was replaced by a
 * real GraphQL fragment — `export const <camelAggregate>Fields:
 * TypedDocumentNode<<Aggregate>FieldsFragment, unknown> = gql\`fragment
 * <Aggregate>Fields on <Aggregate> { ... }\`;`. The captured body still
 * includes the `fragment ... on ... {` header and closing `}` (unlike the old
 * bare string), but every assertion below matches on substrings/lines that
 * are unaffected by that wrapper.
 */
function captureFieldsBlock(rendered: string): string {
  const match = rendered.match(
    /export const \w+Fields: TypedDocumentNode<\w+, unknown> = gql`([\s\S]*?)`;/,
  );
  expect(match, 'fragment constant must be present').to.not.equal(null);
  return match![1];
}

/** Extract the body of a nested `<alias> { ... }` sub-selection block. */
function captureSubSelection(fieldsBlock: string, alias: string): string {
  const match = fieldsBlock.match(new RegExp(`${alias}\\s*\\{([\\s\\S]*?)\\}`));
  expect(match, `${alias} sub-selection must be present`).to.not.equal(null);
  return match![1];
}

describe('frontend codegen — relation target embedded-i18n field rename', () => {
  describe('field renaming across i18n strategies', () => {
    const schema = withFixturesCwd(() => loadSchema('iam', 'widget-with-i18n-relations'));

    it('many-to-one relation to an EMBEDDED i18n target: nested block selects labelI18n, NOT label', () => {
      const out = withFixturesCwd(() => render(TEMPLATE_GRAPHQL, buildTemplateData(schema)));
      const fields = captureFieldsBlock(out);
      const section = captureSubSelection(fields, 'section').split('\n').map((l) => l.trim());

      expect(section).to.include('labelI18n');
      expect(section).to.not.include('label');
    });

    it('many-to-one relation to a TABLE-strategy i18n target: nested block keeps the bare scalar (label)', () => {
      const out = withFixturesCwd(() => render(TEMPLATE_GRAPHQL, buildTemplateData(schema)));
      const fields = captureFieldsBlock(out);
      const sectionTable = captureSubSelection(fields, 'sectionTable').split('\n').map((l) => l.trim());

      expect(sectionTable).to.include('label');
      expect(sectionTable).to.not.include('labelI18n');
    });

    it('many-to-many relation to an EMBEDDED i18n target: nested block selects labelI18n, NOT label', () => {
      const out = withFixturesCwd(() => render(TEMPLATE_GRAPHQL, buildTemplateData(schema)));
      const fields = captureFieldsBlock(out);
      const sections = captureSubSelection(fields, 'sections').split('\n').map((l) => l.trim());

      expect(sections).to.include('labelI18n');
      expect(sections).to.not.include('label');
      // Guard against an inverted/dropped isI18n check: the non-i18n sibling
      // field (`id`, no `isI18n` flag) must stay BARE, never renamed/dropped.
      // A bug that renames (or excludes) every relProp regardless of its own
      // `isI18n` flag would still pass the two assertions above.
      expect(sections).to.include('id');
    });

    it('many-to-one relation to an EMBEDDED i18n target: nested block also exposes translatedLocales (fallback chain third link)', () => {
      const out = withFixturesCwd(() => render(TEMPLATE_GRAPHQL, buildTemplateData(schema)));
      const fields = captureFieldsBlock(out);
      const section = captureSubSelection(fields, 'section').split('\n').map((l) => l.trim());

      expect(section).to.include('translatedLocales');
    });

    it('many-to-one relation to a TABLE-strategy i18n target: nested block does NOT expose translatedLocales (byte-identical)', () => {
      const out = withFixturesCwd(() => render(TEMPLATE_GRAPHQL, buildTemplateData(schema)));
      const fields = captureFieldsBlock(out);
      const sectionTable = captureSubSelection(fields, 'sectionTable').split('\n').map((l) => l.trim());

      expect(sectionTable).to.not.include('translatedLocales');
    });

    it('many-to-many relation to an EMBEDDED i18n target: nested block also exposes translatedLocales', () => {
      const out = withFixturesCwd(() => render(TEMPLATE_GRAPHQL, buildTemplateData(schema)));
      const fields = captureFieldsBlock(out);
      const sections = captureSubSelection(fields, 'sections').split('\n').map((l) => l.trim());

      expect(sections).to.include('translatedLocales');
    });

    it('byte-exact: the embedded m2o nested block is properly newlined and indented (no <% vs <%_ trim regression)', () => {
      // Regression pin for the whitespace bug found mid-TDD: a `<%_ ... _%>`
      // (both-sides slurp) placed directly after an OUTPUT line (`section {`)
      // eats that line's terminating newline, gluing `{` to the first field
      // (`section {    id`). The other tests in this file `.split('\n').map(trim)`
      // before asserting, which would pass on that exact broken output too —
      // this assertion intentionally does NOT trim or use `\s*`.
      const out = withFixturesCwd(() => render(TEMPLATE_GRAPHQL, buildTemplateData(schema)));
      const fields = captureFieldsBlock(out);

      // resolve-i18n-relation-display-columns: the target has embedded-i18n
      // fields, so `translatedLocales` is now ALSO emitted inside the block —
      // the third link of the relation column's fallback chain.
      expect(fields).to.include('  section {\n    id\n    labelI18n\n    translatedLocales\n  }\n');
    });
  });

  describe('missing related schema fails loudly (no masked TypeError)', () => {
    it('many-to-one relation to an unresolvable modulePath: render throws naming the modulePath', () => {
      const schema = withFixturesCwd(() => loadSchema('iam', 'broken-many-to-one'));

      expect(() => withFixturesCwd(() => render(TEMPLATE_GRAPHQL, buildTemplateData(schema)))).to.throw(
        /iam\/does-not-exist/,
      );
    });

    it('many-to-many relation to an unresolvable modulePath: render throws naming the modulePath', () => {
      const schema = withFixturesCwd(() => loadSchema('iam', 'broken-many-to-many'));

      expect(() => withFixturesCwd(() => render(TEMPLATE_GRAPHQL, buildTemplateData(schema)))).to.throw(
        /iam\/does-not-exist/,
      );
    });
  });
});
