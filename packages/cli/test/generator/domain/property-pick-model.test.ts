import { expect } from 'chai';

import type {
  Property,
  PropertyType,
} from '../../../src/generator/domain/model.js';

import { getPickModelDefault } from '../../../src/generator/domain/property-pick-model.js';

function makeProperty(
  type: PropertyType,
  overrides: Partial<Property> = {},
): Property {
  return { name: 'test', type, ...overrides };
}

describe('property-pick-model', () => {
  describe('getPickModelDefault', () => {
    const stringLiteralTypes: PropertyType[] = [
      'char',
      'password',
      'text',
      'varchar',
    ];
    for (const type of stringLiteralTypes) {
      it(`returns empty string literal for ${type}`, () => {
        expect(getPickModelDefault(makeProperty(type))).to.equal("''");
      });
    }

    it('returns null for id (unset id = null, server assigns PK on create)', () => {
      expect(getPickModelDefault(makeProperty('id'))).to.equal('null');
    });

    it('returns null for FK id with a relational widget', () => {
      const fkWithWidget = makeProperty('id', {
        relationship: {
          aggregateName: 'IamClient',
          avoidConstraint: false,
          field: 'clientId',
          modulePath: 'iam/client',
          type: 'many-to-one',
        },
        widget: {
          property: {} as Property,
          type: 'select',
        },
      });
      expect(getPickModelDefault(fkWithWidget)).to.equal('null');
    });

    it('returns false for boolean with no defaultValue', () => {
      expect(getPickModelDefault(makeProperty('boolean'))).to.equal('false');
    });

    it('returns true for boolean with defaultValue true', () => {
      expect(
        getPickModelDefault(makeProperty('boolean', { defaultValue: true })),
      ).to.equal('true');
    });

    it('returns false for boolean with defaultValue false', () => {
      expect(
        getPickModelDefault(makeProperty('boolean', { defaultValue: false })),
      ).to.equal('false');
    });

    it('returns empty array literal for array', () => {
      expect(getPickModelDefault(makeProperty('array'))).to.equal('[]');
    });

    const nullTypes: PropertyType[] = [
      'bigint',
      'date',
      'decimal',
      'enum',
      'float',
      'int',
      'smallint',
      'timestamp',
    ];
    for (const type of nullTypes) {
      it(`returns null for ${type}`, () => {
        expect(getPickModelDefault(makeProperty(type))).to.equal('null');
      });
    }

    const fallbackTypes: PropertyType[] = [
      'blob',
      'blob.long',
      'blob.medium',
      'blob.tiny',
      'json',
      'jsonb',
      'relationship',
    ];
    for (const type of fallbackTypes) {
      it(`falls back to null for unhandled type ${type}`, () => {
        expect(getPickModelDefault(makeProperty(type))).to.equal('null');
      });
    }

    describe('many-to-many relationship', () => {
      it('returns empty array literal for m2m FormControl initial value', () => {
        const m2m = makeProperty('relationship', {
          name: 'applications',
          relationship: {
            aggregateName: 'OAuthApplication',
            avoidConstraint: true,
            field: '',
            modulePath: 'o-auth/application',
            singularName: 'application',
            type: 'many-to-many',
          },
        });
        expect(getPickModelDefault(m2m)).to.equal('[]');
      });

      it('m2m default does not depend on nullable flag', () => {
        const nonNullable = makeProperty('relationship', {
          nullable: false,
          relationship: {
            aggregateName: 'OAuthApplication',
            avoidConstraint: true,
            field: '',
            modulePath: 'o-auth/application',
            singularName: 'application',
            type: 'many-to-many',
          },
        });
        expect(getPickModelDefault(nonNullable)).to.equal('[]');
      });
    });
  });
});
