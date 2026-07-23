/**
 * Naming/column helper for i18n `embedded` strategy fields (design.md D2,
 * add-i18n-embedded-codegen change, group 2).
 *
 * Guards the exact bug documented in design.md: `lodash.snakeCase('labelI18n')`
 * produces `label_i_18_n` (it treats the digit/letter boundary in `I18n` as a
 * word break). The helper MUST strip the `I18n` suffix from the field name
 * FIRST, then run `toSnakeCase` on the remaining base, and only then append
 * the literal `_i18n` / `_i18n_search_text` suffix.
 */

import { expect } from 'chai';

import {
  buildI18nEmbeddedColumns,
  getI18nEmbeddedColumnNames,
  getI18nSelectionName,
  isEmbeddedI18n,
  TRANSLATED_LOCALES_COLUMN,
} from '../../../src/generator/domain/i18n-embedded.js';

describe('i18n-embedded naming/column helper', () => {
  describe('getI18nEmbeddedColumnNames', () => {
    it('strips the I18n suffix from labelI18n and derives label_i18n / label_i18n_search_text', () => {
      const { i18nColumn, searchTextColumn } = getI18nEmbeddedColumnNames('labelI18n');

      expect(i18nColumn).to.equal('label_i18n');
      expect(searchTextColumn).to.equal('label_i18n_search_text');
    });

    it('treats a bare base name (label, no I18n suffix) the same as labelI18n', () => {
      const { i18nColumn, searchTextColumn } = getI18nEmbeddedColumnNames('label');

      expect(i18nColumn).to.equal('label_i18n');
      expect(searchTextColumn).to.equal('label_i18n_search_text');
    });

    it('preserves multi-word snake_case for shortDescriptionI18n', () => {
      const { i18nColumn, searchTextColumn } = getI18nEmbeddedColumnNames('shortDescriptionI18n');

      expect(i18nColumn).to.equal('short_description_i18n');
      expect(searchTextColumn).to.equal('short_description_i18n_search_text');
    });

    it('NEVER produces label_i_18_n (the lodash snakeCase digit/letter-boundary bug)', () => {
      const { i18nColumn, searchTextColumn } = getI18nEmbeddedColumnNames('labelI18n');

      expect(i18nColumn).to.not.equal('label_i_18_n');
      expect(searchTextColumn).to.not.equal('label_i_18_n_search_text');
    });

    it('strips the I18n suffix case-insensitively', () => {
      const { i18nColumn } = getI18nEmbeddedColumnNames('labeli18n');

      expect(i18nColumn).to.equal('label_i18n');
    });
  });

  describe('buildI18nEmbeddedColumns', () => {
    it('builds the jsonb + text Drizzle column-builder expressions for a field', () => {
      const { i18nExpression, searchTextExpression } = buildI18nEmbeddedColumns('labelI18n');

      expect(i18nExpression).to.equal("jsonb('label_i18n')");
      expect(searchTextExpression).to.equal("text('label_i18n_search_text')");
    });
  });

  describe('TRANSLATED_LOCALES_COLUMN', () => {
    it('is the reserved translated_locales physical column name', () => {
      expect(TRANSLATED_LOCALES_COLUMN).to.equal('translated_locales');
    });
  });

  describe('isEmbeddedI18n (fix/i18n-embedded-form — centralized predicate)', () => {
    it('is true for a module with isI18n fields and no explicit strategy (embedded default)', () => {
      expect(isEmbeddedI18n(true)).to.be.true;
    });

    it('is true for a module with isI18n fields and strategy explicitly embedded', () => {
      expect(isEmbeddedI18n(true, 'embedded')).to.be.true;
    });

    it('is false for a module with isI18n fields under table strategy', () => {
      expect(isEmbeddedI18n(true, 'table')).to.be.false;
    });

    it('is false for a module with no isI18n fields at all, regardless of strategy', () => {
      expect(isEmbeddedI18n(false)).to.be.false;
      expect(isEmbeddedI18n(false, 'embedded')).to.be.false;
      expect(isEmbeddedI18n(false, 'table')).to.be.false;
    });
  });

  describe('getI18nSelectionName (single source of truth for the 3 __module_name__.graphql.ts.eta call sites)', () => {
    it('renames an isI18n field to its map key under embedded strategy (default, no explicit strategy)', () => {
      expect(getI18nSelectionName('label', true)).to.equal('labelI18n');
    });

    it('renames an isI18n field to its map key under explicit embedded strategy', () => {
      expect(getI18nSelectionName('label', true, 'embedded')).to.equal('labelI18n');
    });

    it('keeps the bare scalar for an isI18n field under table strategy', () => {
      expect(getI18nSelectionName('name', true, 'table')).to.equal('name');
    });

    it('keeps the bare scalar (camelCased) for a non-isI18n field, regardless of strategy', () => {
      expect(getI18nSelectionName('id', false)).to.equal('id');
      expect(getI18nSelectionName('id', false, 'table')).to.equal('id');
    });

    it('camelCases a non-isI18n field name that is not already camelCase', () => {
      expect(getI18nSelectionName('permission_id', false)).to.equal('permissionId');
    });
  });
});
