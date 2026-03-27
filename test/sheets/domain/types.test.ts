import { expect } from 'chai';

import {
  getSchemaPath,
  HEADER_TO_SCHEMA_MAP,
  parseBooleanValue,
} from '../../../src/sheets/domain/types.js';

describe('types', () => {
  describe('getSchemaPath', () => {
    it('returns mapped value for known headers', () => {
      expect(getSchemaPath('hasAuth')).to.equal('hasOAuth');
    });

    it('returns all mapped values correctly', () => {
      for (const [header, schemaPath] of Object.entries(HEADER_TO_SCHEMA_MAP)) {
        expect(getSchemaPath(header)).to.equal(schemaPath);
      }
    });

    it('returns identity for unknown headers', () => {
      expect(getSchemaPath('moduleName')).to.equal('moduleName');
      expect(getSchemaPath('description')).to.equal('description');
      expect(getSchemaPath('unknownField')).to.equal('unknownField');
    });
  });

  describe('parseBooleanValue', () => {
    it('returns true for "TRUE"', () => {
      expect(parseBooleanValue('TRUE')).to.equal(true);
    });

    it('returns true for "true" (case insensitive)', () => {
      expect(parseBooleanValue('true')).to.equal(true);
    });

    it('returns true for checkmark character', () => {
      expect(parseBooleanValue('\u2713')).to.equal(true);
    });

    it('returns false for empty string', () => {
      expect(parseBooleanValue('')).to.equal(false);
    });

    it('returns false for undefined', () => {
      // eslint-disable-next-line unicorn/no-useless-undefined
      expect(parseBooleanValue(undefined)).to.equal(false);
    });

    it('returns false for "FALSE"', () => {
      expect(parseBooleanValue('FALSE')).to.equal(false);
    });

    it('returns false for arbitrary string', () => {
      expect(parseBooleanValue('yes')).to.equal(false);
      expect(parseBooleanValue('no')).to.equal(false);
    });

    it('handles whitespace around value', () => {
      expect(parseBooleanValue('  TRUE  ')).to.equal(true);
      expect(parseBooleanValue('  \u2713  ')).to.equal(true);
    });
  });
});
