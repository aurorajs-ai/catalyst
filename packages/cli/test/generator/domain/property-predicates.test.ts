import { expect } from 'chai';

import type { Property } from '../../../src/generator/domain/model.js';

import {
  getAssistedFieldKind,
  isAutoIncrement,
  isBinary,
  isCreateOnly,
  isDrizzleColumn,
  isDrizzleManyRelation,
  isDrizzleManyToManyRelation,
  isDrizzleOneRelationInverse,
  isDrizzleOneRelationOwner,
  isI18n,
  isManyToMany,
  isManyToOne,
  isMaskedReadProperty,
  isNullable,
  isOneToMany,
  isOneToOne,
  isPivot,
  isPrimaryKey,
  isReadOnly,
  isRelationship,
  isSecretProperty,
  isTimezone,
  isUnaccentProperty,
} from '../../../src/generator/domain/property-predicates.js';

function makeProperty(overrides: Partial<Property> = {}): Property {
  return { name: 'test', type: 'varchar', ...overrides };
}

describe('property-predicates', () => {
  describe('isRelationship', () => {
    it('returns true for relationship type', () => {
      expect(isRelationship(makeProperty({ type: 'relationship' }))).to.be.true;
    });

    it('returns false for non-relationship type', () => {
      expect(isRelationship(makeProperty({ type: 'varchar' }))).to.be.false;
    });
  });

  describe('isOneToMany', () => {
    it('returns true for one-to-many relationship', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Item', avoidConstraint: false, field: '', modulePath: 'app/item', type: 'one-to-many' },
        type: 'relationship',
      });
      expect(isOneToMany(prop)).to.be.true;
    });

    it('returns false without relationship', () => {
      expect(isOneToMany(makeProperty())).to.be.false;
    });
  });

  describe('isManyToOne', () => {
    it('returns true for many-to-one relationship', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Category', avoidConstraint: false, field: 'categoryId', modulePath: 'app/category', type: 'many-to-one' },
        type: 'id',
      });
      expect(isManyToOne(prop)).to.be.true;
    });

    it('returns false for other relationship types', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Item', avoidConstraint: false, field: '', modulePath: 'app/item', type: 'one-to-many' },
        type: 'relationship',
      });
      expect(isManyToOne(prop)).to.be.false;
    });
  });

  describe('isManyToMany', () => {
    it('returns true for many-to-many relationship', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Tag', avoidConstraint: false, field: '', modulePath: 'app/tag', singularName: 'tag', type: 'many-to-many' },
        type: 'relationship',
      });
      expect(isManyToMany(prop)).to.be.true;
    });

    it('returns false for non-many-to-many', () => {
      expect(isManyToMany(makeProperty())).to.be.false;
    });
  });

  describe('isOneToOne', () => {
    it('returns true for one-to-one relationship', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Profile', avoidConstraint: false, field: '', modulePath: 'app/profile', type: 'one-to-one' },
        type: 'relationship',
      });
      expect(isOneToOne(prop)).to.be.true;
    });

    it('returns false without relationship', () => {
      expect(isOneToOne(makeProperty())).to.be.false;
    });
  });

  describe('isPrimaryKey', () => {
    it('returns true when primaryKey is true', () => {
      expect(isPrimaryKey(makeProperty({ primaryKey: true }))).to.be.true;
    });

    it('returns false when primaryKey is undefined', () => {
      expect(isPrimaryKey(makeProperty())).to.be.false;
    });
  });

  describe('isNullable', () => {
    it('returns true when nullable is true', () => {
      expect(isNullable(makeProperty({ nullable: true }))).to.be.true;
    });

    it('returns false when nullable is undefined', () => {
      expect(isNullable(makeProperty())).to.be.false;
    });
  });

  describe('isAutoIncrement', () => {
    it('returns true when autoIncrement is true', () => {
      expect(isAutoIncrement(makeProperty({ autoIncrement: true }))).to.be.true;
    });

    it('returns false when autoIncrement is undefined', () => {
      expect(isAutoIncrement(makeProperty())).to.be.false;
    });
  });

  describe('isReadOnly', () => {
    it('returns true when readOnly is true', () => {
      expect(isReadOnly(makeProperty({ readOnly: true }))).to.be.true;
    });

    it('returns false when readOnly is undefined', () => {
      expect(isReadOnly(makeProperty())).to.be.false;
    });
  });

  describe('isCreateOnly (add-create-only-property-semantics)', () => {
    it('returns true when createOnly is true', () => {
      expect(isCreateOnly(makeProperty({ createOnly: true }))).to.be.true;
    });

    it('returns false when createOnly is undefined', () => {
      expect(isCreateOnly(makeProperty())).to.be.false;
    });
  });

  describe('isI18n', () => {
    it('returns true when isI18n is true', () => {
      expect(isI18n(makeProperty({ isI18n: true }))).to.be.true;
    });

    it('returns false when isI18n is undefined', () => {
      expect(isI18n(makeProperty())).to.be.false;
    });
  });

  describe('isPivot', () => {
    it('returns true when both aggregateName and modulePath are present', () => {
      expect(isPivot(makeProperty({ aggregateName: 'Pivot', modulePath: 'app/pivot' }))).to.be.true;
    });

    it('returns false when aggregateName is missing', () => {
      expect(isPivot(makeProperty({ modulePath: 'app/pivot' }))).to.be.false;
    });

    it('returns false when modulePath is missing', () => {
      expect(isPivot(makeProperty({ aggregateName: 'Pivot' }))).to.be.false;
    });

    it('returns false when both are missing', () => {
      expect(isPivot(makeProperty())).to.be.false;
    });
  });

  describe('isBinary', () => {
    it('returns true for blob', () => {
      expect(isBinary(makeProperty({ type: 'blob' }))).to.be.true;
    });

    it('returns true for blob.medium', () => {
      expect(isBinary(makeProperty({ type: 'blob.medium' }))).to.be.true;
    });

    it('returns true for blob.long', () => {
      expect(isBinary(makeProperty({ type: 'blob.long' }))).to.be.true;
    });

    it('returns false for varchar', () => {
      expect(isBinary(makeProperty({ type: 'varchar' }))).to.be.false;
    });
  });

  describe('isMaskedReadProperty', () => {
    /**
     * Scope-extension (add-secret-property-type, design.md D10): `secret` AND
     * `password` are both masked-on-read (core-back's `format()` returns
     * `undefined` for both — password since BR-OAUTH-APPLICATION-001,
     * secret since D1). This predicate is the FRAGMENT/COLUMNS guard — it
     * covers both types. Forms keep using the narrower `isSecretProperty`
     * (password stays editable in forms; only secret is excluded there).
     */
    it('returns true for a secret-typed property', () => {
      expect(isMaskedReadProperty(makeProperty({ type: 'secret' }))).to.be.true;
    });

    it('returns true for a password-typed property', () => {
      expect(isMaskedReadProperty(makeProperty({ type: 'password' }))).to.be.true;
    });

    /**
     * `encrypted` joins the masked-read set. Ciphertext is recoverable only
     * server-side, so it gets the same fragment/columns/SDL/getRaw/i18n
     * treatment as `secret`/`password`.
     */
    it('returns true for an encrypted-typed property', () => {
      expect(isMaskedReadProperty(makeProperty({ type: 'encrypted' }))).to.be.true;
    });

    it('returns false for a varchar-typed property', () => {
      expect(isMaskedReadProperty(makeProperty({ type: 'varchar' }))).to.be.false;
    });
  });

  describe('isSecretProperty — encrypted is NOT secret (only isMaskedReadProperty grows, forms keep isSecretProperty narrow)', () => {
    it('returns false for an encrypted-typed property', () => {
      expect(isSecretProperty(makeProperty({ type: 'encrypted' }))).to.be.false;
    });
  });

  describe('isTimezone', () => {
    it('returns true for dateTime type', () => {
      expect(isTimezone(makeProperty({ type: 'dateTime' }))).to.be.true;
    });

    it('returns false for timestamp type (re-modeled: numeric epoch, no timezone)', () => {
      expect(isTimezone(makeProperty({ type: 'timestamp' }))).to.be.false;
    });

    it('returns false when applyTimezone is false', () => {
      expect(isTimezone(makeProperty({ applyTimezone: false, type: 'dateTime' }))).to.be.false;
    });

    it('returns false for non-dateTime type', () => {
      expect(isTimezone(makeProperty({ type: 'varchar' }))).to.be.false;
    });
  });

  describe('isDrizzleColumn', () => {
    it('returns true for regular column', () => {
      expect(isDrizzleColumn(makeProperty())).to.be.true;
    });

    it('returns false for one-to-many relationship', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Item', avoidConstraint: false, field: '', modulePath: 'app/item', type: 'one-to-many' },
        type: 'relationship',
      });
      expect(isDrizzleColumn(prop)).to.be.false;
    });

    it('returns false for many-to-many relationship', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Tag', avoidConstraint: false, field: '', modulePath: 'app/tag', type: 'many-to-many' },
        type: 'relationship',
      });
      expect(isDrizzleColumn(prop)).to.be.false;
    });

    it('returns false for one-to-one without field', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Profile', avoidConstraint: false, field: '', modulePath: 'app/profile', type: 'one-to-one' },
        type: 'relationship',
      });
      expect(isDrizzleColumn(prop)).to.be.false;
    });

    it('returns true for one-to-one with field', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Profile', avoidConstraint: false, field: 'profileId', modulePath: 'app/profile', type: 'one-to-one' },
        type: 'id',
      });
      expect(isDrizzleColumn(prop)).to.be.true;
    });

    it('returns true for many-to-one with field', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Category', avoidConstraint: false, field: 'categoryId', modulePath: 'app/category', type: 'many-to-one' },
        type: 'id',
      });
      expect(isDrizzleColumn(prop)).to.be.true;
    });
  });

  describe('isDrizzleOneRelationOwner', () => {
    it('returns true for many-to-one with field', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Category', avoidConstraint: false, field: 'categoryId', modulePath: 'app/category', type: 'many-to-one' },
        type: 'id',
      });
      expect(isDrizzleOneRelationOwner(prop)).to.be.true;
    });

    it('returns true for one-to-one with field', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Profile', avoidConstraint: false, field: 'profileId', modulePath: 'app/profile', type: 'one-to-one' },
        type: 'id',
      });
      expect(isDrizzleOneRelationOwner(prop)).to.be.true;
    });

    it('returns false for many-to-one without field', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Category', avoidConstraint: false, field: '', modulePath: 'app/category', type: 'many-to-one' },
        type: 'id',
      });
      expect(isDrizzleOneRelationOwner(prop)).to.be.false;
    });
  });

  describe('isDrizzleOneRelationInverse', () => {
    it('returns true for one-to-one without field', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Profile', avoidConstraint: false, field: '', modulePath: 'app/profile', type: 'one-to-one' },
        type: 'relationship',
      });
      expect(isDrizzleOneRelationInverse(prop)).to.be.true;
    });

    it('returns false for one-to-one with field', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Profile', avoidConstraint: false, field: 'profileId', modulePath: 'app/profile', type: 'one-to-one' },
        type: 'id',
      });
      expect(isDrizzleOneRelationInverse(prop)).to.be.false;
    });
  });

  describe('isDrizzleManyRelation', () => {
    it('returns true for one-to-many', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Item', avoidConstraint: false, field: '', modulePath: 'app/item', type: 'one-to-many' },
        type: 'relationship',
      });
      expect(isDrizzleManyRelation(prop)).to.be.true;
    });

    it('returns false for many-to-one', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Category', avoidConstraint: false, field: 'categoryId', modulePath: 'app/category', type: 'many-to-one' },
        type: 'id',
      });
      expect(isDrizzleManyRelation(prop)).to.be.false;
    });
  });

  describe('isUnaccentProperty (a type: json scalar column has no Postgres iLike operator, T-183)', () => {
    it('returns false for a json-typed property', () => {
      expect(isUnaccentProperty(makeProperty({ type: 'json' }))).to.be.false;
    });

    it('returns true for a varchar-typed property', () => {
      expect(isUnaccentProperty(makeProperty({ type: 'varchar' }))).to.be.true;
    });
  });

  describe('isDrizzleManyToManyRelation', () => {
    it('returns true for many-to-many', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Tag', avoidConstraint: false, field: '', modulePath: 'app/tag', singularName: 'tag', type: 'many-to-many' },
        type: 'relationship',
      });
      expect(isDrizzleManyToManyRelation(prop)).to.be.true;
    });

    it('returns false for one-to-many', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Item', avoidConstraint: false, field: '', modulePath: 'app/item', type: 'one-to-many' },
        type: 'relationship',
      });
      expect(isDrizzleManyToManyRelation(prop)).to.be.false;
    });
  });

  describe('getAssistedFieldKind', () => {
    const MANY_TO_ONE = {
      aggregateName: 'Owner',
      avoidConstraint: false,
      field: 'owner',
      modulePath: 'app/owner',
      type: 'many-to-one',
    } as const;

    it('classifies a single-value enum as enum', () => {
      expect(getAssistedFieldKind(makeProperty({ enumOptions: ['A'], type: 'enum' }))).to.equal('enum');
    });

    it('classifies a boolean as boolean', () => {
      expect(getAssistedFieldKind(makeProperty({ type: 'boolean' }))).to.equal('boolean');
    });

    it('classifies any property that carries a relationship as relation, even when its column is an id', () => {
      expect(getAssistedFieldKind(makeProperty({ relationship: MANY_TO_ONE, type: 'id' }))).to.equal('relation');
      expect(getAssistedFieldKind(makeProperty({ relationship: MANY_TO_ONE, type: 'relationship' }))).to.equal('relation');
    });

    it('classifies varchar, char and text as text', () => {
      for (const type of ['varchar', 'char', 'text'] as const) {
        expect(getAssistedFieldKind(makeProperty({ type })), type).to.equal('text');
      }
    });

    it('classifies everything else as other, including an array of enum values', () => {
      expect(getAssistedFieldKind(makeProperty({ type: 'int' }))).to.equal('other');
      expect(getAssistedFieldKind(makeProperty({ type: 'date' }))).to.equal('other');
      expect(
        getAssistedFieldKind(makeProperty({ arrayOptions: { enumOptions: ['A'], type: 'enum' }, type: 'array' })),
      ).to.equal('other');
    });
  });
});
