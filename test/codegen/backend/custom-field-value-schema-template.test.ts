/**
 * Backend codegen — custom-field-value satellite Drizzle schema template
 * (add-custom-fields change, group 1, tasks 1.1/1.2/1.7).
 *
 * `hasCustomFields: true` on a module's `.aurora.yaml` emits a dedicated
 * value table sibling to the parent module's own Drizzle schema:
 * `<bc>-drizzle-<module>-custom-field-value.schema.ts`. Renders that
 * template against the `iam/custom-fields-sample` fixture and asserts the
 * pgTable shape (design.md D2, point 1): id, rowId, hard FK to the parent,
 * soft ref definitionId, typed value columns, timestamps, UNIQUE(<module>Id,
 * definitionId), and indexes on the FK/definitionId/option columns.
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

const TEMPLATE_CUSTOM_FIELD_VALUE_SCHEMA =
  'backend/@app/__module_name__/infrastructure/drizzle/__bounded_context_name__-drizzle-__module_name__-custom-field-value.schema.ts.eta';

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

describe('backend codegen — custom-field-value satellite Drizzle schema template', () => {
  describe('hasCustomFields: true (iam/custom-fields-sample fixture)', () => {
    let rendered: string;

    before(() => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'custom-fields-sample');
        rendered = render(TEMPLATE_CUSTOM_FIELD_VALUE_SCHEMA, buildTemplateData(schema));
      });
    });

    it('imports pgTable + the column builders it uses from drizzle-orm/pg-core', () => {
      expect(rendered).to.match(/from 'drizzle-orm\/pg-core'/);
      expect(rendered).to.match(/\bpgTable\b/);
    });

    it('imports the parent table symbol from the sibling schema file (same directory, relative import)', () => {
      expect(rendered).to.match(
        /import\s*\{[^}]*\biamCustomFieldsSampleTable\b[^}]*\}\s*from\s*'\.\/iam-drizzle-custom-fields-sample\.schema'/,
      );
    });

    it('declares the table with the snake_case <bc>_<module>_custom_field_value name', () => {
      expect(rendered).to.match(
        /export const iamCustomFieldsSampleCustomFieldValueTable = pgTable\(\s*'iam_custom_fields_sample_custom_field_value'/,
      );
    });

    it('emits the id column as the single primary key', () => {
      expect(rendered).to.contain("id: uuid('id').primaryKey()");
    });

    it('emits rowId as a not-null auto-increment identity bigint', () => {
      expect(rendered).to.contain(
        "rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity()",
      );
    });

    it('emits the hard FK to the parent module (<module>Id) with .notNull().references()', () => {
      expect(rendered).to.contain(
        "customFieldsSampleId: uuid('custom_fields_sample_id').notNull().references(() => iamCustomFieldsSampleTable.id)",
      );
    });

    it('emits definitionId as a not-null UUID with NO .references() (soft ref to a dynamic definition row)', () => {
      expect(rendered).to.contain("definitionId: uuid('definition_id').notNull()");
      expect(rendered).to.not.match(/definitionId:[^,]*\.references\(/);
    });

    it('emits the typed value columns', () => {
      expect(rendered).to.contain("valueText: text('value_text')");
      expect(rendered).to.contain("valueNumber: numeric('value_number')");
      expect(rendered).to.contain(
        "valueDate: timestamp('value_date', { mode: 'string', withTimezone: true })",
      );
      expect(rendered).to.contain("valueBoolean: boolean('value_boolean')");
      expect(rendered).to.contain("valueOptionId: uuid('value_option_id')");
      expect(rendered).to.contain("valueOptionIds: uuid('value_option_ids').array()");
    });

    it('emits timestamp columns as bigint with mode: number (matches the drizzle-showcase convention)', () => {
      expect(rendered).to.contain("createdAt: bigint('created_at', { mode: 'number' })");
      expect(rendered).to.contain("updatedAt: bigint('updated_at', { mode: 'number' })");
    });

    // Index names are explicit, table-qualified overrides (fix/qualified-index-names) —
    // see buildCustomFieldValueIndexProperties for why these are NOT left to
    // indexesManager's auto-qualified default (it would repeat the module name
    // twice and overflow Postgres' 63-char identifier limit for this fixture).
    it('emits a UNIQUE composite index on (<module>Id, definitionId) — one value row per (parent, definition)', () => {
      expect(rendered).to.match(
        /uniqueIndex\('iam_custom_fields_sample_custom_field_value_unique'\)\.on\(table\.customFieldsSampleId, table\.definitionId\)/,
      );
    });

    it('emits plain indexes on the FK, definitionId, and the option columns used by search', () => {
      expect(rendered).to.match(
        /index\('iam_custom_fields_sample_custom_field_value_parent_idx'\)\.on\(table\.customFieldsSampleId\)/,
      );
      expect(rendered).to.match(
        /index\('iam_custom_fields_sample_custom_field_value_definition_idx'\)\.on\(table\.definitionId\)/,
      );
      expect(rendered).to.match(
        /index\('iam_custom_fields_sample_custom_field_value_option_idx'\)\.on\(table\.valueOptionId\)/,
      );
      expect(rendered).to.match(
        /index\('iam_custom_fields_sample_custom_field_value_options_idx'\)\.on\(table\.valueOptionIds\)/,
      );
    });

    it('emits the table-level index callback (table) => [ ... ]', () => {
      expect(rendered).to.match(/\},\s*\(table\)\s*=>\s*\[/);
    });
  });

  describe('hasCustomFields absent or false — renders to an empty/no-op body (non-breaking, no leaked table)', () => {
    it('renders no pgTable export when hasCustomFields is absent', () => {
      withFixturesCwd(() => {
        const showcase = loadSchema('iam', 'drizzle-showcase');
        const rendered = render(TEMPLATE_CUSTOM_FIELD_VALUE_SCHEMA, buildTemplateData(showcase));
        expect(rendered).to.not.contain('CustomFieldValueTable');
        expect(rendered).to.not.match(/pgTable\(/);
      });
    });

    it('renders no pgTable export when hasCustomFields is explicitly false', () => {
      withFixturesCwd(() => {
        const showcase = loadSchema('iam', 'drizzle-showcase');
        const rendered = render(TEMPLATE_CUSTOM_FIELD_VALUE_SCHEMA, buildTemplateData({
          ...showcase,
          hasCustomFields: false,
        }));
        expect(rendered).to.not.contain('CustomFieldValueTable');
        expect(rendered).to.not.match(/pgTable\(/);
      });
    });
  });
});
