/**
 * Defect F (harden-generator-emission-contract, design.md D12): a relation
 * column's search/filter UI builds `iLike`, which Postgres rejects against a
 * non-text column (`42883`, measured on `refreshToken.id`, a `uuid` column).
 */

import { expect } from 'chai';

import {
  isTextShapedPropertyType,
  toNonTextSqlTypeNoun,
} from '../../../src/generator/domain/relation-search-eligibility.js';

describe('relation-search-eligibility', () => {
  describe('isTextShapedPropertyType', () => {
    it('is true for varchar, text, char, and the masked-on-read text clones', () => {
      expect(isTextShapedPropertyType('varchar')).to.equal(true);
      expect(isTextShapedPropertyType('text')).to.equal(true);
      expect(isTextShapedPropertyType('char')).to.equal(true);
      expect(isTextShapedPropertyType('secret')).to.equal(true);
      expect(isTextShapedPropertyType('password')).to.equal(true);
    });

    // Judgment Day round 1 (confirmed warning): `enum` is emitted as a
    // Postgres `varchar` column (`DRIZZLE_COLUMNS.enum`, config.ts) — `iLike`
    // works against it. Excluding it removed WORKING search/filter and made
    // the "NOT searchable/filterable" comment lie about why.
    it('is true for enum (emitted as a Postgres varchar column)', () => {
      expect(isTextShapedPropertyType('enum')).to.equal(true);
    });

    it('is false for id (uuid) and the numeric/date/boolean family', () => {
      expect(isTextShapedPropertyType('id')).to.equal(false);
      expect(isTextShapedPropertyType('int')).to.equal(false);
      expect(isTextShapedPropertyType('bigint')).to.equal(false);
      expect(isTextShapedPropertyType('decimal')).to.equal(false);
      expect(isTextShapedPropertyType('boolean')).to.equal(false);
      expect(isTextShapedPropertyType('date')).to.equal(false);
      expect(isTextShapedPropertyType('dateTime')).to.equal(false);
    });

    it('is false for an undefined type', () => {
      expect(isTextShapedPropertyType()).to.equal(false);
    });
  });

  describe('toNonTextSqlTypeNoun', () => {
    it('maps id to uuid — the measured incident', () => {
      expect(toNonTextSqlTypeNoun('id')).to.equal('uuid');
    });

    it('falls back to the raw Aurora type name when unmapped', () => {
      expect(toNonTextSqlTypeNoun('relationship')).to.equal('relationship');
    });
  });
});
