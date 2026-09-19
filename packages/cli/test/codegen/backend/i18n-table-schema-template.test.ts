/**
 * Backend codegen — i18n `table`-strategy companion Drizzle schema template
 * (add-i18n-table-codegen change, group 2, tasks 2.1/2.2; design.md D2).
 *
 * `i18nStrategy: 'table'` on a module with at least one `isI18n: true` field
 * emits a companion satellite table sibling to the parent module's own
 * Drizzle schema: `<bc>-drizzle-<module>-i18n.schema.ts`. Renders that
 * template against an inline `common/country` fixture (bc `common`, module
 * `country`, i18n fields `name`/`slug` — the spec.md scenario fixture) and
 * asserts the pgTable shape (design.md D1/spec.md "Emisión de la tabla
 * companion i18n"): id, rowId, soft FK to the parent (NO `.references()`),
 * soft FK to CommonLang (NO `.references()`), the translatable columns,
 * timestamps (including deletedAt), and a UNIQUE composite index on
 * (<module>Id, langId).
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATE_I18N_TABLE_SCHEMA =
  'backend/@app/__module_name__/infrastructure/drizzle/__bounded_context_name__-drizzle-__module_name__-i18n.schema.ts.eta';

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

function buildCountrySchema(overrides: Partial<ModuleDefinitionSchema> = {}): ModuleDefinitionSchema {
  return {
    aggregateName: 'CommonCountry',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { isI18n: true, maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
      { isI18n: true, maxLength: 160, name: 'slug', nullable: true, type: 'varchar' },
    ],
    boundedContextName: 'common',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    i18nStrategy: 'table',
    moduleName: 'country',
    moduleNames: 'countries',
    ...overrides,
  };
}

describe('backend codegen — i18n table-strategy companion Drizzle schema template', () => {
  describe("i18nStrategy: 'table' with isI18n fields (common/country — spec.md scenario fixture)", () => {
    let rendered: string;

    before(() => {
      rendered = render(TEMPLATE_I18N_TABLE_SCHEMA, buildTemplateData(buildCountrySchema()));
    });

    it('imports pgTable + the column builders it uses from drizzle-orm/pg-core', () => {
      expect(rendered).to.match(/from 'drizzle-orm\/pg-core'/);
      expect(rendered).to.match(/\bpgTable\b/);
    });

    it('imports the parent table symbol from the sibling schema file (same directory, relative import)', () => {
      expect(rendered).to.match(
        /import\s*\{[^}]*\bcommonCountryTable\b[^}]*\}\s*from\s*'\.\/common-drizzle-country\.schema\.js'/,
      );
    });

    it('declares the table with the snake_case <bc>_<module>_i18n name', () => {
      expect(rendered).to.match(
        /export const commonCountryI18nTable = pgTable\(\s*'common_country_i18n'/,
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

    it('emits countryId as a not-null UUID with NO .references() (soft ref — application-level cascade)', () => {
      expect(rendered).to.contain("countryId: uuid('country_id').notNull()");
      expect(rendered).to.not.match(/countryId:[^,]*\.references\(/);
    });

    it('emits langId as a not-null UUID with NO .references() (soft ref to CommonLang)', () => {
      expect(rendered).to.contain("langId: uuid('lang_id').notNull()");
      expect(rendered).to.not.match(/langId:[^,]*\.references\(/);
    });

    it('emits the translatable columns with their declared scalar type', () => {
      expect(rendered).to.contain("name: varchar('name', { length: 128 }).notNull()");
      expect(rendered).to.contain("slug: varchar('slug', { length: 160 })");
      expect(rendered).to.not.match(/slug:[^,]*\.notNull\(\)/);
    });

    it('emits createdAt/updatedAt/deletedAt as timestamptz columns (mode: string, withTimezone), byte-identical to the BASE table', () => {
      // The auditing runner writes ISO date strings ('2026-07-17T…Z') — a bigint
      // companion column rejects them ("invalid input syntax for type bigint")
      // at insert time. These MUST mirror the base table's dateTime emission
      // (`timestamp(..., { mode: 'string', withTimezone: true })`), not bigint.
      expect(rendered).to.contain(
        "createdAt: timestamp('created_at', { mode: 'string', withTimezone: true })",
      );
      expect(rendered).to.contain(
        "updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true })",
      );
      expect(rendered).to.contain(
        "deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true })",
      );
      // and NEVER the previous bigint emission for these columns
      expect(rendered).to.not.match(/created_at', \{ mode: 'number' \}/);
      expect(rendered).to.not.match(/updated_at', \{ mode: 'number' \}/);
      expect(rendered).to.not.match(/deleted_at', \{ mode: 'number' \}/);
    });

    it('imports the timestamp column builder from drizzle-orm/pg-core (needed by the auditing columns)', () => {
      expect(rendered).to.match(
        /import\s*\{[^}]*\btimestamp\b[^}]*\}\s*from\s*'drizzle-orm\/pg-core'/,
      );
    });

    it('emits a UNIQUE composite index on (countryId, langId) — one companion row per (parent, language)', () => {
      expect(rendered).to.match(
        /uniqueIndex\('common_country_i18n_country_id_lang_id'\)\.on\(table\.countryId,\s*table\.langId\)/,
      );
    });

    it('emits the table-level index callback (table) => [ ... ]', () => {
      expect(rendered).to.match(/\},\s*\(table\)\s*=>\s*\[/);
    });
  });

  describe('i18nStrategy !== table or no isI18n fields — renders to an empty/no-op body (non-breaking, no leaked table)', () => {
    it('renders no pgTable export when i18nStrategy is embedded', () => {
      const schema = buildCountrySchema({ i18nStrategy: 'embedded' });
      const rendered = render(TEMPLATE_I18N_TABLE_SCHEMA, buildTemplateData(schema));
      expect(rendered).to.not.contain('I18nTable');
      expect(rendered).to.not.match(/pgTable\(/);
    });

    it('renders no pgTable export when i18nStrategy is absent', () => {
      const schema = buildCountrySchema({ i18nStrategy: undefined });
      const rendered = render(TEMPLATE_I18N_TABLE_SCHEMA, buildTemplateData(schema));
      expect(rendered).to.not.contain('I18nTable');
      expect(rendered).to.not.match(/pgTable\(/);
    });

    it('renders no pgTable export when table strategy is declared but there are no isI18n fields', () => {
      const schema = buildCountrySchema();
      const plainProperties = schema.aggregateProperties.map((prop) => ({ ...prop, isI18n: false }));
      const rendered = render(
        TEMPLATE_I18N_TABLE_SCHEMA,
        buildTemplateData({ ...schema, aggregateProperties: plainProperties }),
      );
      expect(rendered).to.not.contain('I18nTable');
      expect(rendered).to.not.match(/pgTable\(/);
    });
  });
});
