import { expect } from 'chai';

import type { Property } from '../../../src/generator/domain/model.js';

import {
  getCreateCommandProperties,
  getEnumProperties,
  getI18nProperties,
  getManyToManyRelationshipProperties,
  getValueObjectsProperties,
  getWithRelationshipManyToOneProperties,
  getWithRelationshipOneToOneWithoutFieldProperties,
  hasCompositePrimaryKeys,
  hasEnumProperties,
  hasI18nProperties,
  singleLine,
  uuid,
} from '../../../src/generator/domain/property-filters.js';

function makeProperty(overrides: Partial<Property> = {}): Property {
  return { name: 'test', type: 'varchar', ...overrides };
}

const fixtureProperties: Property[] = [
  makeProperty({ autoIncrement: true, name: 'id', primaryKey: true, type: 'id' }),
  makeProperty({ length: 255, name: 'name', type: 'varchar' }),
  makeProperty({ name: 'email', nullable: true, type: 'varchar' }),
  makeProperty({ enumOptions: ['ACTIVE', 'INACTIVE'], name: 'status', type: 'enum' }),
  makeProperty({
    name: 'categoryId',
    relationship: { aggregateName: 'Category', avoidConstraint: false, field: 'categoryId', modulePath: 'app/category', type: 'many-to-one' },
    type: 'id',
  }),
  makeProperty({
    name: 'tags',
    relationship: { aggregateName: 'Tag', avoidConstraint: false, field: '', modulePath: 'app/tag', singularName: 'tag', type: 'many-to-many' },
    type: 'relationship',
  }),
  makeProperty({
    name: 'profile',
    relationship: { aggregateName: 'Profile', avoidConstraint: false, field: '', modulePath: 'app/profile', type: 'one-to-one' },
    type: 'relationship',
  }),
  makeProperty({ isI18n: true, name: 'description', type: 'varchar' }),
];

describe('property-filters', () => {
  describe('hasEnumProperties', () => {
    it('returns true when enum property exists', () => {
      expect(hasEnumProperties(fixtureProperties)).to.be.true;
    });

    it('returns false when no enum property exists', () => {
      const props = [makeProperty({ name: 'name', type: 'varchar' })];
      expect(hasEnumProperties(props)).to.be.false;
    });
  });

  describe('getEnumProperties', () => {
    it('returns only enum properties', () => {
      const result = getEnumProperties(fixtureProperties);
      expect(result).to.have.length(1);
      expect(result[0].name).to.equal('status');
    });
  });

  describe('hasI18nProperties', () => {
    it('returns true when i18n property exists', () => {
      expect(hasI18nProperties(fixtureProperties)).to.be.true;
    });

    it('returns false when no i18n property exists', () => {
      const props = [makeProperty({ name: 'name', type: 'varchar' })];
      expect(hasI18nProperties(props)).to.be.false;
    });
  });

  describe('getI18nProperties', () => {
    it('returns only i18n properties', () => {
      const result = getI18nProperties(fixtureProperties);
      expect(result).to.have.length(1);
      expect(result[0].name).to.equal('description');
    });
  });

  describe('hasCompositePrimaryKeys', () => {
    it('returns false when only one primary key', () => {
      expect(hasCompositePrimaryKeys(fixtureProperties)).to.be.false;
    });

    it('returns true when multiple primary keys', () => {
      const props = [
        makeProperty({ name: 'id1', primaryKey: true, type: 'id' }),
        makeProperty({ name: 'id2', primaryKey: true, type: 'id' }),
      ];
      expect(hasCompositePrimaryKeys(props)).to.be.true;
    });
  });

  describe('getManyToManyRelationshipProperties', () => {
    it('returns many-to-many relationship properties', () => {
      const result = getManyToManyRelationshipProperties(fixtureProperties);
      expect(result).to.have.length(1);
      expect(result[0].name).to.equal('tags');
    });
  });

  describe('getWithRelationshipManyToOneProperties', () => {
    it('returns many-to-one relationship properties', () => {
      const result = getWithRelationshipManyToOneProperties(fixtureProperties);
      expect(result).to.have.length(1);
      expect(result[0].name).to.equal('categoryId');
    });
  });

  describe('getWithRelationshipOneToOneWithoutFieldProperties', () => {
    it('returns one-to-one without field properties', () => {
      const result = getWithRelationshipOneToOneWithoutFieldProperties(fixtureProperties);
      expect(result).to.have.length(1);
      expect(result[0].name).to.equal('profile');
    });
  });

  describe('getCreateCommandProperties', () => {
    it('excludes timestamps, one-to-many, one-to-one without field', () => {
      const props: Property[] = [
        makeProperty({ name: 'id', primaryKey: true, type: 'id' }),
        makeProperty({ name: 'name', type: 'varchar' }),
        makeProperty({ name: 'createdAt', type: 'timestamp' }),
        makeProperty({
          name: 'items',
          relationship: { aggregateName: 'Item', avoidConstraint: false, field: '', modulePath: 'app/item', type: 'one-to-many' },
          type: 'relationship',
        }),
      ];
      const result = getCreateCommandProperties(props);
      const names = result.map((p: Property) => p.name);
      expect(names).to.include('id');
      expect(names).to.include('name');
      expect(names).to.not.include('createdAt');
      expect(names).to.not.include('items');
    });
  });

  describe('getValueObjectsProperties', () => {
    it('returns all non-one-to-many and non-one-to-one-without-field columns', () => {
      const result = getValueObjectsProperties(fixtureProperties);
      // Excludes: tags (m2m stays), profile (1:1 without field excluded), items (1:m excluded)
      const names = result.map((p) => p.name);
      expect(names).to.not.include('profile');
      expect(names).to.include('id');
      expect(names).to.include('name');
      expect(names).to.include('categoryId');
    });
  });

  describe('singleLine', () => {
    it('replaces newlines and collapses whitespace', () => {
      expect(singleLine('hello\n world')).to.equal('hello world');
    });

    it('collapses multiple spaces', () => {
      expect(singleLine('hello   world')).to.equal('hello world');
    });

    it('trims leading and trailing whitespace', () => {
      expect(singleLine('  hello  ')).to.equal('hello');
    });
  });

  describe('uuid', () => {
    it('returns a valid UUID v4 string', () => {
      const result = uuid();
      expect(result).to.match(
        /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i,
      );
    });

    it('generates unique values', () => {
      const a = uuid();
      const b = uuid();
      expect(a).to.not.equal(b);
    });
  });
});
