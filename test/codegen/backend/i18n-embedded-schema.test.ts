/**
 * Backend codegen — embedded i18n columns on the pgTable schema template
 * (add-i18n-embedded-codegen change, tasks.md group 3, design.md D3/D6).
 *
 * For `i18nStrategy: 'embedded'`, a property marked `isI18n: true` SHALL NOT
 * emit its scalar column; instead the schema emits two derived columns
 * (`<field>_i18n` jsonb + `<field>_i18n_search_text` text) via the
 * `i18n-embedded` helper built in slice A, plus a single aggregate-level
 * `translated_locales` column. For `i18nStrategy: 'table'` (companion table,
 * not implemented in this change) the i18n field is excluded from the main
 * table entirely, with no derived columns emitted.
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

const TEMPLATE_SCHEMA =
  'backend/@app/__module_name__/infrastructure/drizzle/__bounded_context_name__-drizzle-__module_name__.schema.ts.eta';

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

describe('backend codegen — pgTable schema template embedded i18n columns', () => {
  describe('embedded strategy — a field marked isI18n:true emits its derived columns', () => {
    let rendered: string;

    before(() => {
      const schema: ModuleDefinitionSchema = {
        aggregateName: 'IamI18nEmbeddedSample',
        aggregateProperties: [
          { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
          { isI18n: true, maxLength: 255, name: 'label', nullable: true, type: 'varchar' },
        ],
        boundedContextName: 'iam',
        hasAuditing: false,
        hasOAuth: false,
        hasTenant: false,
        i18nStrategy: 'embedded',
        moduleName: 'i18n-embedded-sample',
        moduleNames: 'i18n-embedded-samples',
      };
      rendered = render(TEMPLATE_SCHEMA, buildTemplateData(schema));
    });

    it("emits the jsonb translated-value column labelI18n: jsonb('label_i18n')", () => {
      expect(rendered).to.contain("labelI18n: jsonb('label_i18n')");
    });

    it("emits the precomputed search-text column labelI18nSearchText: text('label_i18n_search_text')", () => {
      expect(rendered).to.contain("labelI18nSearchText: text('label_i18n_search_text')");
    });

    it("emits a single aggregate-level translated_locales column", () => {
      expect(rendered).to.contain("translatedLocales: varchar('translated_locales'");
      const occurrences = rendered.match(/translatedLocales:/g) ?? [];
      expect(occurrences).to.have.lengthOf(1);
    });

    it('does NOT emit the scalar label column', () => {
      expect(rendered).to.not.match(/\blabel:\s*varchar/);
    });

    it('does NOT emit the lodash-snakeCase-mangled column name (label_i_18_n)', () => {
      expect(rendered).to.not.match(/label_i_18_n/);
    });

    it('imports jsonb, text and varchar from drizzle-orm/pg-core', () => {
      expect(rendered).to.match(/import\s*\{[^}]*\bjsonb\b[^}]*\}\s*from\s*'drizzle-orm\/pg-core'/);
      expect(rendered).to.match(/import\s*\{[^}]*\btext\b[^}]*\}\s*from\s*'drizzle-orm\/pg-core'/);
      expect(rendered).to.match(/import\s*\{[^}]*\bvarchar\b[^}]*\}\s*from\s*'drizzle-orm\/pg-core'/);
    });
  });

  describe('embedded strategy — aggregate with no i18n fields does not regress', () => {
    let rendered: string;

    before(() => {
      const schema: ModuleDefinitionSchema = {
        aggregateName: 'IamI18nEmbeddedPlainSample',
        aggregateProperties: [
          { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
          { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
        ],
        boundedContextName: 'iam',
        hasAuditing: false,
        hasOAuth: false,
        hasTenant: false,
        i18nStrategy: 'embedded',
        moduleName: 'i18n-embedded-plain-sample',
        moduleNames: 'i18n-embedded-plain-samples',
      };
      rendered = render(TEMPLATE_SCHEMA, buildTemplateData(schema));
    });

    it('emits no _i18n derived columns', () => {
      expect(rendered).to.not.match(/_i18n/);
    });

    it('emits no translated_locales column', () => {
      expect(rendered).to.not.match(/translatedLocales|translated_locales/);
    });

    it('still emits the plain scalar column normally', () => {
      expect(rendered).to.contain("name: varchar('name', { length: 255 }).notNull()");
    });
  });

  describe("table strategy — an isI18n:true field is excluded from the main table, but translated_locales stays", () => {
    let rendered: string;

    before(() => {
      const schema: ModuleDefinitionSchema = {
        aggregateName: 'IamI18nTableSample',
        aggregateProperties: [
          { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
          { isI18n: true, maxLength: 255, name: 'label', nullable: true, type: 'varchar' },
        ],
        boundedContextName: 'iam',
        hasAuditing: false,
        hasOAuth: false,
        hasTenant: false,
        i18nStrategy: 'table',
        moduleName: 'i18n-table-sample',
        moduleNames: 'i18n-table-samples',
      };
      rendered = render(TEMPLATE_SCHEMA, buildTemplateData(schema));
    });

    it('does not throw during generation', () => {
      expect(rendered).to.be.a('string');
    });

    it('does NOT emit the scalar label column on the main table', () => {
      expect(rendered).to.not.match(/\blabel:\s*varchar/);
    });

    it('does NOT emit the per-field derived _i18n columns (those live in the companion table)', () => {
      // no `<field>_i18n` jsonb nor `<field>_i18n_search_text` on the base row
      expect(rendered).to.not.match(/_i18n/);
    });

    it('DOES emit the denormalized translated_locales column on the base row (design.md D4, add-i18n-table-codegen)', () => {
      // unified with embedded: same name/semantics/value (iso6392), maintained
      // by the i18n-aware write services — see i18n-table-crud.test.ts
      expect(rendered).to.match(/translatedLocales:\s*varchar\('translated_locales'/);
    });
  });
});
