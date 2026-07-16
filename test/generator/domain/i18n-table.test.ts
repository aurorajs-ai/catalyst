/**
 * Companion-table helper for the i18n `table` strategy (design.md D1,
 * add-i18n-table-codegen change, group 1).
 *
 * Clones the structure of `custom-field-value.ts` (fixed columns + unique
 * composite index, computed from `ModuleDefinitionSchema` rather than
 * YAML-declared `aggregateProperties`), with ONE deliberate divergence
 * (design.md D1): the FK columns (`<module>Id` and `langId`) are emitted
 * WITHOUT `.references()` — soft-delete means a DB-level
 * `ON DELETE CASCADE` would never fire on a logical delete, so the cascade
 * is handled by the handler (application-level), not by a DB constraint.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema, Property } from '../../../src/generator/domain/model.js';

import {
  buildI18nTableColumns,
  buildI18nTableIndexProperties,
  getI18nTableForeignKeyName,
  getI18nTableTableName,
  getI18nTableTableSymbol,
} from '../../../src/generator/domain/i18n-table.js';

interface I18nFieldFixture {
  name: string;
  nullable?: boolean;
}

function buildTableSchema(i18nFields: I18nFieldFixture[]): ModuleDefinitionSchema {
  const i18nProperties: Property[] = i18nFields.map((field) => ({
    isI18n: true,
    maxLength: 128,
    name: field.name,
    nullable: field.nullable ?? true,
    type: 'varchar',
  }));

  return {
    aggregateName: 'CommonCountry',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      ...i18nProperties,
    ],
    boundedContextName: 'common',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    i18nStrategy: 'table',
    moduleName: 'country',
    moduleNames: 'countries',
  };
}

describe('i18n-table companion helper (i18nStrategy: table)', () => {
  describe('naming', () => {
    it('derives the companion table name <bc>_<module>_i18n', () => {
      const schema = buildTableSchema([{ name: 'name' }]);
      expect(getI18nTableTableName(schema)).to.equal('common_country_i18n');
    });

    it('derives a Drizzle pgTable symbol analog to custom-field-value', () => {
      const schema = buildTableSchema([{ name: 'name' }]);
      expect(getI18nTableTableSymbol(schema)).to.equal('commonCountryI18nTable');
    });

    it('derives the FK column name from the module name', () => {
      const schema = buildTableSchema([{ name: 'name' }]);
      expect(getI18nTableForeignKeyName(schema)).to.equal('countryId');
    });
  });

  describe('buildI18nTableColumns — 1 i18n field (name)', () => {
    const schema = buildTableSchema([{ name: 'name', nullable: false }]);
    const columns = buildI18nTableColumns(schema);

    it('emits the fixed columns plus one column for the declared i18n field', () => {
      const names = columns.map((c) => c.name);
      expect(names).to.deep.equal([
        'id',
        'rowId',
        'countryId',
        'langId',
        'name',
        'createdAt',
        'updatedAt',
        'deletedAt',
      ]);
    });

    it('emits countryId/langId WITHOUT a .references() constraint (design.md D1, soft-delete)', () => {
      const countryId = columns.find((c) => c.name === 'countryId')!;
      const langId = columns.find((c) => c.name === 'langId')!;

      expect(countryId.expression).to.not.contain('.references(');
      expect(langId.expression).to.not.contain('.references(');
    });

    it('still marks countryId/langId NOT NULL despite the missing constraint', () => {
      const countryId = columns.find((c) => c.name === 'countryId')!;
      const langId = columns.find((c) => c.name === 'langId')!;

      expect(countryId.expression).to.contain('.notNull()');
      expect(langId.expression).to.contain('.notNull()');
    });

    it('keeps id/rowId structural decorations analogous to custom-field-value', () => {
      const id = columns.find((c) => c.name === 'id')!;
      const rowId = columns.find((c) => c.name === 'rowId')!;

      expect(id.expression).to.contain('.primaryKey()');
      expect(rowId.expression).to.contain('.generatedByDefaultAsIdentity()');
    });

    it('marks the translatable column NOT NULL when the source property is not nullable', () => {
      const name = columns.find((c) => c.name === 'name')!;
      expect(name.expression).to.contain('.notNull()');
    });
  });

  describe('buildI18nTableColumns — 2 i18n fields (name, slug)', () => {
    const schema = buildTableSchema([
      { name: 'name', nullable: false },
      { name: 'slug', nullable: true },
    ]);
    const columns = buildI18nTableColumns(schema);

    it('emits one column per declared i18n field, in declaration order', () => {
      const names = columns.map((c) => c.name);
      expect(names).to.deep.equal([
        'id',
        'rowId',
        'countryId',
        'langId',
        'name',
        'slug',
        'createdAt',
        'updatedAt',
        'deletedAt',
      ]);
    });

    it('leaves an optional translatable column (slug) without .notNull()', () => {
      const slug = columns.find((c) => c.name === 'slug')!;
      expect(slug.expression).to.not.contain('.notNull()');
    });
  });

  describe('buildI18nTableIndexProperties', () => {
    it('declares a UNIQUE composite index over (<module>Id, langId)', () => {
      const schema = buildTableSchema([{ name: 'name' }]);
      const indexProperties = buildI18nTableIndexProperties(schema);

      expect(indexProperties).to.have.lengthOf(1);
      expect(indexProperties[0]).to.deep.include({
        index: 'unique',
        indexFields: ['countryId', 'langId'],
      });
    });
  });
});
