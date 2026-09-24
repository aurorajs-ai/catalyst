/**
 * Backend codegen — custom-field-value satellite Drizzle schema template
 * (add-custom-fields change, group 1, tasks 1.1/1.2/1.7).
 *
 * `hasCustomFields: true` on a module's `.aurora.yaml` emits a dedicated
 * value table sibling to the parent module's own Drizzle schema:
 * `<bc>-drizzle-<module>-custom-field-value.schema.ts`. Renders that
 * template against the `iam/tag` fixture — which mirrors the only real
 * hasCustomFields consumer (iam/tag in aurora-catalyst) — and asserts the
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
  // The fixture mirrors the ONLY real hasCustomFields consumer (iam/tag in
  // aurora-catalyst) so every assertion below — table name, symbols, and
  // especially the five index names — is a live consumer-parity guard.
  describe('hasCustomFields: true (iam/tag fixture — mirrors the real consumer)', () => {
    let rendered: string;

    before(() => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'tag');
        rendered = render(TEMPLATE_CUSTOM_FIELD_VALUE_SCHEMA, buildTemplateData(schema));
      });
    });

    it('imports pgTable + the column builders it uses from drizzle-orm/pg-core', () => {
      expect(rendered).to.match(/from 'drizzle-orm\/pg-core'/);
      expect(rendered).to.match(/\bpgTable\b/);
    });

    it('imports the parent table symbol from the sibling schema file (same directory, relative import)', () => {
      expect(rendered).to.match(
        /import\s*\{[^}]*\biamTagTable\b[^}]*\}\s*from\s*'\.\/iam-drizzle-tag\.schema\.js'/,
      );
    });

    it('declares the table with the snake_case <bc>_<module>_custom_field_value name', () => {
      expect(rendered).to.match(
        /export const iamTagCustomFieldValueTable = pgTable\(\s*'iam_tag_custom_field_value'/,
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

    it('emits the hard FK to the parent module (<module>Id) with .notNull().references() and ON DELETE CASCADE (a parent row with values must stay deletable)', () => {
      expect(rendered).to.contain(
        "tagId: uuid('tag_id').notNull().references(() => iamTagTable.id, { onDelete: 'cascade' })",
      );
    });

    it('emits definitionId as a not-null UUID with NO .references() (soft ref to a dynamic definition row)', () => {
      expect(rendered).to.contain("definitionId: uuid('definition_id').notNull()");
      expect(rendered).to.not.match(/definitionId:[^,]*\.references\(/);
    });

    it('emits the typed value columns', () => {
      expect(rendered).to.contain("valueText: text('value_text')");
      expect(rendered).to.contain("valueNumber: numeric('value_number')");
      expect(rendered).to.contain("valueDate: date('value_date', { mode: 'string' })");
      expect(rendered).to.contain("valueBoolean: boolean('value_boolean')");
      expect(rendered).to.contain("valueOptionId: uuid('value_option_id')");
      expect(rendered).to.contain("valueOptionIds: uuid('value_option_ids').array()");
      // add-encrypted-custom-field-type, design.md D1: a dedicated text column, unbounded
      // (ciphertext runs well past any declared plaintext length).
      expect(rendered).to.contain("valueEncrypted: text('value_encrypted')");
    });

    it('emits no index on valueEncrypted (design.md D1: not indexed, like valueText)', () => {
      expect(rendered).to.not.match(/index\([^)]*\)\.on\(table\.valueEncrypted\)/);
    });

    it("imports the date builder from drizzle-orm/pg-core and does not import timestamp", () => {
      const importMatch = rendered.match(/import\s*\{([^}]*)\}\s*from\s*'drizzle-orm\/pg-core'/);
      expect(importMatch, 'expected a drizzle-orm/pg-core import').to.not.equal(null);
      const importedNames = importMatch![1];
      expect(importedNames).to.match(/\bdate\b/);
      expect(importedNames).to.not.match(/\btimestamp\b/);
    });

    it('emits timestamp columns as bigint with mode: number (matches the drizzle-showcase convention)', () => {
      expect(rendered).to.contain("createdAt: bigint('created_at', { mode: 'number' })");
      expect(rendered).to.contain("updatedAt: bigint('updated_at', { mode: 'number' })");
    });

    // Index names come from indexesManager's qualified DEFAULT (no indexName
    // overrides in buildCustomFieldValueIndexProperties) and must match the
    // names COMMITTED in the iam/tag consumer schema, character by character.
    it('emits a UNIQUE composite index on (<module>Id, definitionId) — one value row per (parent, definition)', () => {
      expect(rendered).to.match(
        /uniqueIndex\('iam_tag_custom_field_value_tag_id_definition_id'\)\.on\(table\.tagId, table\.definitionId\)/,
      );
    });

    it('emits plain indexes on the FK, definitionId, and the option columns used by search', () => {
      expect(rendered).to.match(/index\('iam_tag_custom_field_value_tag_id'\)\.on\(table\.tagId\)/);
      expect(rendered).to.match(/index\('iam_tag_custom_field_value_definition_id'\)\.on\(table\.definitionId\)/);
      expect(rendered).to.match(/index\('iam_tag_custom_field_value_value_option_id'\)\.on\(table\.valueOptionId\)/);
      expect(rendered).to.match(
        /index\('iam_tag_custom_field_value_value_option_ids'\)\.on\(table\.valueOptionIds\)/,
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
