import { expect } from 'chai';

import type { Property } from '../../../src/generator/domain/model.js';

import { mocker } from '../../../src/generator/utils/mocker.js';

function makeProperty(overrides: Partial<Property> = {}): Property {
  return { name: 'test', type: 'varchar', ...overrides };
}

describe('mocker', () => {
  describe('fixedUuid', () => {
    it('returns deterministic UUID for same seed', () => {
      const a = mocker({ type: 'fixedUuid', uuidSeed: 'test' });
      const b = mocker({ type: 'fixedUuid', uuidSeed: 'test' });
      expect(a).to.equal(b);
      expect(a).to.match(/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/);
    });

    it('returns different UUID for different seed', () => {
      const a = mocker({ type: 'fixedUuid', uuidSeed: 'alpha' });
      const b = mocker({ type: 'fixedUuid', uuidSeed: 'beta' });
      expect(a).to.not.equal(b);
    });

    it('uses default seed "aurora"', () => {
      const result = mocker({ type: 'fixedUuid' });
      expect(result).to.be.a('string');
      expect(result).to.match(/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/);
    });
  });

  describe('fixedData', () => {
    it('returns deterministic string for varchar', () => {
      const result = mocker({
        property: makeProperty({ maxLength: 10, type: 'varchar' }),
        type: 'fixedData',
      });
      expect(result).to.be.a('string');
      expect(result).to.equal('*'.repeat(9));
    });

    it('returns deterministic number for int', () => {
      // mocker subtracts 1 from maxLength (>1), so maxLength:6 → effective 5 → 11111
      const result = mocker({
        property: makeProperty({ maxLength: 6, type: 'int' }),
        type: 'fixedData',
      });
      expect(result).to.be.a('number');
      expect(result).to.equal(11_111);
    });

    it('returns boolean for boolean type', () => {
      const result = mocker({
        property: makeProperty({ type: 'boolean' }),
        type: 'fixedData',
      });
      expect(result).to.be.a('boolean');
    });

    it('returns fixed date string for date type', () => {
      const result = mocker({
        property: makeProperty({ type: 'date' }),
        type: 'fixedData',
      });
      expect(result).to.equal('2022-01-01');
    });

    it('returns fixed epoch number for timestamp type (re-modeled to numeric)', () => {
      const result = mocker({
        property: makeProperty({ type: 'timestamp' }),
        type: 'fixedData',
      });
      expect(result).to.be.a('number');
      expect(result).to.equal(1_640_995_200_000);
    });

    it('returns JSON string for json type', () => {
      const result = mocker({
        property: makeProperty({ type: 'json' }),
        scapeQuotes: false,
        type: 'fixedData',
      });
      expect(result).to.equal('{ "foo" : "bar" }');
    });

    // mockFixed is missing the mirror of mockRandom's `float` and `blob*`
    // cases (code-review finding). A legal PropertyType must never fall
    // through to mockFixed's throwing `default` branch.
    it('returns a number for float type (mirrors mockRandom, does not throw)', () => {
      const result = mocker({
        property: makeProperty({ maxLength: 6, type: 'float' }),
        type: 'fixedData',
      });
      expect(result).to.be.a('number');
    });

    it('returns base64 for blob type (mirrors mockRandom, does not throw)', () => {
      const result = mocker({
        property: makeProperty({ type: 'blob' }),
        type: 'fixedData',
      });
      expect(result).to.equal('data:image/png;base64,iVBORw0KGgo=');
    });

    it('returns base64 for blob.long / blob.medium / blob.tiny (does not throw)', () => {
      for (const type of ['blob.long', 'blob.medium', 'blob.tiny'] as const) {
        const result = mocker({
          property: makeProperty({ type }),
          type: 'fixedData',
        });
        expect(result).to.equal('data:image/png;base64,iVBORw0KGgo=');
      }
    });
  });

  describe('seed (default type)', () => {
    it('returns enum type reference for enum property', () => {
      const result = mocker({
        property: makeProperty({ enumOptions: ['ACTIVE', 'INACTIVE'], name: 'status', type: 'enum' }),
        schema: {
          aggregateName: 'User',
          aggregateProperties: [],
          boundedContextName: 'iam',
          hasAuditing: false,
          hasOAuth: false,
          hasTenant: false,
          moduleName: 'user',
          moduleNames: 'users',
        },
      });
      // Seed enum returns PascalCase concatenation
      expect(result).to.be.a('string');
      expect(result as string).to.contain('IamUserStatus');
    });

    it('returns UUID format for id property', () => {
      const result = mocker({
        property: makeProperty({ length: 36, name: 'id', type: 'id' }),
      });
      expect(result).to.match(/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/);
    });

    it('returns [] for relationship type', () => {
      const result = mocker({
        property: makeProperty({
          relationship: { aggregateName: 'Tag', avoidConstraint: false, field: '', modulePath: 'app/tag', type: 'many-to-many' },
          type: 'relationship',
        }),
      });
      expect(result).to.equal('[]');
    });

    it('returns string for varchar property', () => {
      const result = mocker({
        property: makeProperty({ maxLength: 20, type: 'varchar' }),
      });
      expect(result).to.be.a('string');
    });

    it('returns number for int property', () => {
      const result = mocker({
        property: makeProperty({ maxLength: 6, type: 'int' }),
      });
      expect(result).to.be.a('number');
    });

    it('returns epoch number for timestamp property (re-modeled to numeric)', () => {
      const result = mocker({
        property: makeProperty({ type: 'timestamp' }),
      });
      expect(result).to.be.a('number');
    });
  });

  describe('special cases', () => {
    it('returns Spanish langId for i18n langId property', () => {
      const result = mocker({
        property: makeProperty({ isI18n: true, length: 36, name: 'langId', type: 'id' }),
      });
      expect(result).to.equal('4470b5ab-9d57-4c9d-a68f-5bf8e32f543a');
    });

    it('returns null for enum with no options', () => {
      const result = mocker({
        property: makeProperty({ enumOptions: [], name: 'status', type: 'enum' }),
        schema: {
          aggregateName: 'User',
          aggregateProperties: [],
          boundedContextName: 'iam',
          hasAuditing: false,
          hasOAuth: false,
          hasTenant: false,
          moduleName: 'user',
          moduleNames: 'users',
        },
      });
      expect(result).to.be.null;
    });

    it('returns base64 for blob type in seed mode', () => {
      const result = mocker({
        property: makeProperty({ type: 'blob' }),
      });
      expect(result).to.be.a('string');
      expect(result as string).to.contain('data:image/png;base64');
    });
  });
});
