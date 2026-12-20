/**
 * TDD tests for the `dateTime` property type introduction and the
 * `timestamp` re-model (numeric epoch).
 *
 * Task 8.1 — covers:
 *  - GRAPHQL_TYPES mapping for dateTime / timestamp
 *  - SEQUELIZE_TYPES mapping for dateTime / timestamp
 *  - JAVASCRIPT_TYPES / JAVASCRIPT_MODEL_TYPES for dateTime / timestamp
 *  - SWAGGER_TYPES for dateTime / timestamp
 *  - DTO_TYPES for dateTime / timestamp
 *  - QUOTATION_TYPES for dateTime / timestamp
 *  - UNACCENT_MAP for dateTime
 *  - DASHBOARD_COLUMN_TYPES for dateTime
 *  - PROPERTY_TYPE enum for DATE_TIME
 *  - isTimezone predicate for dateTime / timestamp
 *  - getControlValueType for timestamp / dateTime
 *  - getPickModelDefault for dateTime
 *  - mocker mockRandom/mockFixed for dateTime / timestamp
 *  - column-width grouping for dateTime / timestamp (dateTime later split
 *    into its own 165 group when DateCell began appending HH:mm)
 *  - property-width span for dateTime / timestamp
 */

import { expect } from 'chai';

import type { Property, PropertyType } from '../../../src/generator/domain/model.ts';

import { getColumnSizingForProperty } from '../../../src/generator/domain/column-width.ts';
import {
  DASHBOARD_COLUMN_TYPES,
  DTO_TYPES,
  GRAPHQL_TYPES,
  JAVASCRIPT_MODEL_TYPES,
  JAVASCRIPT_TYPES,
  PROPERTY_TYPE,
  QUOTATION_TYPES,
  SWAGGER_TYPES,
  UNACCENT_MAP,
} from '../../../src/generator/domain/config.ts';
import { getDrizzleColumn } from '../../../src/generator/domain/property-mappers.ts';
import { getControlValueType, getPickModelDefault } from '../../../src/generator/domain/property-pick-model.ts';
import { isTimezone } from '../../../src/generator/domain/property-predicates.ts';
import { getDefaultSpan } from '../../../src/generator/domain/property-width.ts';
import { mocker } from '../../../src/generator/utils/mocker.ts';

function makeProperty(type: PropertyType, overrides: Partial<Property> = {}): Property {
  return { name: 'test', type, ...overrides };
}

// ─────────────────────────────────────────────
// 1. PROPERTY_TYPE enum
// ─────────────────────────────────────────────
describe("dateTime / timestamp type model", () => {
  describe('PROPERTY_TYPE enum', () => {
    it('has DATE_TIME entry with value "dateTime"', () => {
      expect(PROPERTY_TYPE.DATE_TIME).to.equal('dateTime');
    });
  });

  // ─────────────────────────────────────────────
  // 2. GRAPHQL_TYPES
  // ─────────────────────────────────────────────
  describe('GRAPHQL_TYPES', () => {
    it('dateTime → GraphQLISODateTime', () => {
      expect(GRAPHQL_TYPES.dateTime).to.equal('GraphQLISODateTime');
    });

    it('timestamp → GraphQLTimestamp (unchanged)', () => {
      expect(GRAPHQL_TYPES.timestamp).to.equal('GraphQLTimestamp');
    });
  });

  // ─────────────────────────────────────────────
  // 3. getDrizzleColumn (Drizzle successor of SEQUELIZE_TYPES — retarget-cli-codegen-to-drizzle §2)
  // ─────────────────────────────────────────────
  describe('getDrizzleColumn — dateTime / timestamp', () => {
    it('dateTime → timestamp column, mode: string + withTimezone', () => {
      expect(getDrizzleColumn(makeProperty('dateTime', { name: 'x' }))).to.equal(
        "timestamp('x', { mode: 'string', withTimezone: true })",
      );
    });

    it('timestamp → bigint column, mode: number (re-modeled epoch, was DataTypes.BIGINT)', () => {
      expect(getDrizzleColumn(makeProperty('timestamp', { name: 'x' }))).to.equal(
        "bigint('x', { mode: 'number' })",
      );
    });
  });

  // ─────────────────────────────────────────────
  // 4. JAVASCRIPT_TYPES / JAVASCRIPT_MODEL_TYPES
  // ─────────────────────────────────────────────
  describe('JAVASCRIPT_TYPES', () => {
    it('dateTime → string', () => {
      expect(JAVASCRIPT_TYPES.dateTime).to.equal('string');
    });

    it('timestamp → number (re-modeled from string)', () => {
      expect(JAVASCRIPT_TYPES.timestamp).to.equal('number');
    });
  });

  describe('JAVASCRIPT_MODEL_TYPES', () => {
    it('dateTime → string', () => {
      expect(JAVASCRIPT_MODEL_TYPES.dateTime).to.equal('string');
    });

    it('timestamp → number (re-modeled from string)', () => {
      expect(JAVASCRIPT_MODEL_TYPES.timestamp).to.equal('number');
    });
  });

  // ─────────────────────────────────────────────
  // 5. SWAGGER_TYPES
  // ─────────────────────────────────────────────
  describe('SWAGGER_TYPES', () => {
    it('dateTime → String', () => {
      expect(SWAGGER_TYPES.dateTime).to.equal('String');
    });

    it('timestamp → Number (re-modeled from String)', () => {
      expect(SWAGGER_TYPES.timestamp).to.equal('Number');
    });
  });

  // ─────────────────────────────────────────────
  // 6. DTO_TYPES
  // ─────────────────────────────────────────────
  describe('DTO_TYPES', () => {
    it('dateTime → string', () => {
      expect(DTO_TYPES.dateTime?.()).to.equal('string');
    });

    it('timestamp → number (re-modeled from string)', () => {
      expect(DTO_TYPES.timestamp?.()).to.equal('number');
    });
  });

  // ─────────────────────────────────────────────
  // 7. QUOTATION_TYPES
  // ─────────────────────────────────────────────
  describe('QUOTATION_TYPES', () => {
    it('dateTime → true', () => {
      expect(QUOTATION_TYPES.dateTime).to.equal(true);
    });

    it('timestamp → false (re-modeled from true)', () => {
      expect(QUOTATION_TYPES.timestamp).to.equal(false);
    });
  });

  // ─────────────────────────────────────────────
  // 8. UNACCENT_MAP
  // ─────────────────────────────────────────────
  describe('UNACCENT_MAP', () => {
    it('dateTime → false', () => {
      expect(UNACCENT_MAP.dateTime).to.equal(false);
    });
  });

  // ─────────────────────────────────────────────
  // 9. DASHBOARD_COLUMN_TYPES
  // ─────────────────────────────────────────────
  describe('DASHBOARD_COLUMN_TYPES', () => {
    it('dateTime → DATE', () => {
      expect(DASHBOARD_COLUMN_TYPES.dateTime).to.equal('DATE');
    });
  });

  // ─────────────────────────────────────────────
  // 10. isTimezone predicate
  // ─────────────────────────────────────────────
  describe('isTimezone', () => {
    it('returns true for dateTime (applyTimezone not set)', () => {
      expect(isTimezone(makeProperty('dateTime'))).to.be.true;
    });

    it('returns false for dateTime when applyTimezone === false', () => {
      expect(isTimezone(makeProperty('dateTime', { applyTimezone: false }))).to.be.false;
    });

    it('returns false for timestamp (re-modeled: no longer timezone-bearing)', () => {
      expect(isTimezone(makeProperty('timestamp'))).to.be.false;
    });

    it('returns false for date', () => {
      expect(isTimezone(makeProperty('date'))).to.be.false;
    });
  });

  // ─────────────────────────────────────────────
  // 11. getControlValueType
  // ─────────────────────────────────────────────
  describe('getControlValueType', () => {
    it('returns "string | null" for dateTime (falls through default branch)', () => {
      expect(getControlValueType(makeProperty('dateTime'))).to.equal('string | null');
    });

    it('returns "number | null" for timestamp (explicit case added)', () => {
      expect(getControlValueType(makeProperty('timestamp'))).to.equal('number | null');
    });
  });

  // ─────────────────────────────────────────────
  // 12. getPickModelDefault
  // ─────────────────────────────────────────────
  describe('getPickModelDefault', () => {
    it('returns null for dateTime', () => {
      expect(getPickModelDefault(makeProperty('dateTime'))).to.equal('null');
    });

    it('returns null for timestamp (unchanged)', () => {
      expect(getPickModelDefault(makeProperty('timestamp'))).to.equal('null');
    });
  });

  // ─────────────────────────────────────────────
  // 13. mocker — mockRandom (seed mode)
  // ─────────────────────────────────────────────
  describe('mocker seed (random) mode', () => {
    it('dateTime returns an ISO datetime string', () => {
      const result = mocker({ property: makeProperty('dateTime') });
      expect(result).to.be.a('string');
      // ISO 8601: YYYY-MM-DDTHH:mm:ss
      expect(result as string).to.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });

    it('timestamp returns a number (epoch)', () => {
      const result = mocker({ property: makeProperty('timestamp') });
      expect(result).to.be.a('number');
    });
  });

  // ─────────────────────────────────────────────
  // 14. mocker — mockFixed (fixedData mode)
  // ─────────────────────────────────────────────
  describe('mocker fixedData mode', () => {
    it('dateTime returns a deterministic ISO datetime string', () => {
      const result = mocker({
        property: makeProperty('dateTime'),
        type: 'fixedData',
      });
      expect(result).to.be.a('string');
      expect(result as string).to.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });

    it('timestamp returns a deterministic epoch number', () => {
      const result = mocker({
        property: makeProperty('timestamp'),
        type: 'fixedData',
      });
      expect(result).to.be.a('number');
    });
  });

  // ─────────────────────────────────────────────
  // 15. column-width grouping
  // ─────────────────────────────────────────────
  describe('getColumnSizingForProperty', () => {
    it('dateTime → size 165, no minSize (own group: DateCell appends HH:mm)', () => {
      expect(getColumnSizingForProperty(makeProperty('dateTime'))).to.deep.equal({ size: 165 });
    });

    it('date → size 140, no minSize (narrower: no time to fit)', () => {
      expect(getColumnSizingForProperty(makeProperty('date'))).to.deep.equal({ size: 140 });
    });

    it('timestamp → size 100, no minSize (numeric group, re-modeled from date group)', () => {
      expect(getColumnSizingForProperty(makeProperty('timestamp'))).to.deep.equal({ size: 100 });
    });
  });

  // ─────────────────────────────────────────────
  // 16. property-width span
  // ─────────────────────────────────────────────
  describe('getDefaultSpan', () => {
    it('dateTime → span 3 (date group)', () => {
      expect(getDefaultSpan(makeProperty('dateTime'))).to.equal(3);
    });

    it('timestamp → span 4 (numeric group, re-modeled)', () => {
      expect(getDefaultSpan(makeProperty('timestamp'))).to.equal(4);
    });
  });
});
