import { expect } from 'chai';

import type { Property } from '../../../src/generator/domain/model.js';

import {
  getColumnDataType,
  getDefaultValue,
  getDtoType,
  getGraphqlType,
  getJavascriptType,
  getPropertyEnumOptions,
  getPropertyName,
  getReferenceKey,
  getSequelizeType,
  getSwaggerType,
  isAllowProperty,
} from '../../../src/generator/domain/property-mappers.js';

function makeProperty(overrides: Partial<Property> = {}): Property {
  return { name: 'test', type: 'varchar', ...overrides };
}

describe('property-mappers', () => {
  describe('getPropertyName', () => {
    it('returns property name for regular property', () => {
      expect(getPropertyName(makeProperty({ name: 'email' }))).to.equal('email');
    });

    it('returns singularNameIds for many-to-many', () => {
      const prop = makeProperty({
        name: 'tags',
        relationship: { aggregateName: 'Tag', avoidConstraint: false, field: '', modulePath: 'app/tag', singularName: 'tag', type: 'many-to-many' },
        type: 'relationship',
      });
      expect(getPropertyName(prop)).to.equal('tagIds');
    });
  });

  describe('getPropertyEnumOptions', () => {
    it('returns uppercased enum options', () => {
      const prop = makeProperty({ enumOptions: ['active', 'inactive'], type: 'enum' });
      expect(getPropertyEnumOptions(prop)).to.deep.equal(['ACTIVE', 'INACTIVE']);
    });

    it('returns undefined for non-enum property', () => {
      expect(getPropertyEnumOptions(makeProperty())).to.be.undefined;
    });

    it('handles array type with enum arrayOptions', () => {
      const prop = makeProperty({
        arrayOptions: { enumOptions: ['read', 'write'], type: 'enum' },
        type: 'array',
      });
      expect(getPropertyEnumOptions(prop)).to.deep.equal(['READ', 'WRITE']);
    });
  });

  describe('getReferenceKey', () => {
    it('returns relationship key when specified', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'User', avoidConstraint: false, field: 'userId', key: 'uuid', modulePath: 'iam/user', type: 'many-to-one' },
        type: 'id',
      });
      expect(getReferenceKey(prop)).to.equal('uuid');
    });

    it('defaults to id when no key specified', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'User', avoidConstraint: false, field: 'userId', modulePath: 'iam/user', type: 'many-to-one' },
        type: 'id',
      });
      expect(getReferenceKey(prop)).to.equal('id');
    });

    it('defaults to id when no relationship', () => {
      expect(getReferenceKey(makeProperty())).to.equal('id');
    });
  });

  describe('getDefaultValue', () => {
    it('returns undefined when no defaultValue', () => {
      expect(getDefaultValue(makeProperty())).to.be.undefined;
    });

    it('returns number value directly', () => {
      expect(getDefaultValue(makeProperty({ defaultValue: 42 }))).to.equal(42);
    });

    it('wraps string value in quotes', () => {
      expect(getDefaultValue(makeProperty({ defaultValue: 'hello' }))).to.equal("'hello'");
    });
  });

  describe('getJavascriptType', () => {
    it('maps varchar to string', () => {
      expect(getJavascriptType(makeProperty({ type: 'varchar' }))).to.equal('string');
    });

    it('maps int to number', () => {
      expect(getJavascriptType(makeProperty({ type: 'int' }))).to.equal('number');
    });

    it('maps boolean to boolean', () => {
      expect(getJavascriptType(makeProperty({ type: 'boolean' }))).to.equal('boolean');
    });

    it('maps id to string', () => {
      expect(getJavascriptType(makeProperty({ type: 'id' }))).to.equal('string');
    });

    it('maps timestamp to string', () => {
      expect(getJavascriptType(makeProperty({ type: 'timestamp' }))).to.equal('string');
    });

    it('maps enum to string', () => {
      expect(getJavascriptType(makeProperty({ type: 'enum' }))).to.equal('string');
    });

    it('maps relationship to aggregateName[]', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Item', avoidConstraint: false, field: '', modulePath: 'app/item', type: 'one-to-many' },
        type: 'relationship',
      });
      expect(getJavascriptType(prop)).to.equal('Item[]');
    });
  });

  describe('getSequelizeType', () => {
    it('maps varchar to DataTypes.STRING', () => {
      const result = getSequelizeType(makeProperty({ type: 'varchar' }));
      expect(result).to.contain('DataTypes.STRING');
    });

    it('maps int to DataTypes.INTEGER', () => {
      expect(getSequelizeType(makeProperty({ type: 'int' }))).to.equal('DataTypes.INTEGER');
    });

    it('maps boolean to DataTypes.BOOLEAN', () => {
      expect(getSequelizeType(makeProperty({ type: 'boolean' }))).to.equal('DataTypes.BOOLEAN');
    });

    it('maps enum to DataTypes.ENUM', () => {
      const prop = makeProperty({ enumOptions: ['ACTIVE', 'INACTIVE'], type: 'enum' });
      const result = getSequelizeType(prop);
      expect(result).to.contain('DataTypes.ENUM');
      expect(result).to.contain('ACTIVE');
    });

    it('maps blob to DataTypes.BLOB', () => {
      expect(getSequelizeType(makeProperty({ type: 'blob' }))).to.equal('DataTypes.BLOB');
    });

    it('maps id to DataTypes.UUID', () => {
      expect(getSequelizeType(makeProperty({ type: 'id' }))).to.equal('DataTypes.UUID');
    });

    it('maps decimal with precision', () => {
      const prop = makeProperty({ decimals: [10, 2], type: 'decimal' });
      expect(getSequelizeType(prop)).to.equal('DataTypes.DECIMAL(10,2)');
    });

    it('maps char with length', () => {
      const prop = makeProperty({ length: 5, type: 'char' });
      expect(getSequelizeType(prop)).to.equal('DataTypes.CHAR(5)');
    });
  });

  describe('getGraphqlType', () => {
    it('maps varchar to GraphQLString', () => {
      expect(getGraphqlType(makeProperty({ type: 'varchar' }))).to.equal('GraphQLString');
    });

    it('maps int to GraphQLInt', () => {
      expect(getGraphqlType(makeProperty({ type: 'int' }))).to.equal('GraphQLInt');
    });

    it('maps boolean to GraphQLBoolean', () => {
      expect(getGraphqlType(makeProperty({ type: 'boolean' }))).to.equal('GraphQLBoolean');
    });

    it('maps id to ID', () => {
      expect(getGraphqlType(makeProperty({ type: 'id' }))).to.equal('ID');
    });

    it('maps one-to-many to [AggregateName]', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Item', avoidConstraint: false, field: '', modulePath: 'app/item', type: 'one-to-many' },
        type: 'relationship',
      });
      expect(getGraphqlType(prop)).to.equal('[Item]');
    });

    it('maps many-to-one to aggregateName', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Category', avoidConstraint: false, field: 'categoryId', modulePath: 'app/category', type: 'many-to-one' },
        type: 'id',
      });
      expect(getGraphqlType(prop)).to.equal('Category');
    });
  });

  describe('getSwaggerType', () => {
    it('maps varchar to String', () => {
      expect(getSwaggerType(makeProperty({ type: 'varchar' }))).to.equal('String');
    });

    it('maps int to Number', () => {
      expect(getSwaggerType(makeProperty({ type: 'int' }))).to.equal('Number');
    });

    it('maps boolean to Boolean', () => {
      expect(getSwaggerType(makeProperty({ type: 'boolean' }))).to.equal('Boolean');
    });
  });

  describe('getDtoType', () => {
    it('maps varchar to string', () => {
      expect(getDtoType(makeProperty({ type: 'varchar' }))).to.equal('string');
    });

    it('maps int to number', () => {
      expect(getDtoType(makeProperty({ type: 'int' }))).to.equal('number');
    });

    it('maps boolean to boolean', () => {
      expect(getDtoType(makeProperty({ type: 'boolean' }))).to.equal('boolean');
    });
  });

  describe('getColumnDataType', () => {
    it('maps varchar to STRING', () => {
      expect(getColumnDataType(makeProperty({ type: 'varchar' }))).to.equal('STRING');
    });

    it('maps int to NUMBER', () => {
      expect(getColumnDataType(makeProperty({ type: 'int' }))).to.equal('NUMBER');
    });

    it('maps boolean to BOOLEAN', () => {
      expect(getColumnDataType(makeProperty({ type: 'boolean' }))).to.equal('BOOLEAN');
    });

    it('maps enum to ENUM', () => {
      expect(getColumnDataType(makeProperty({ type: 'enum' }))).to.equal('ENUM');
    });

    it('maps timestamp to TIMESTAMP', () => {
      expect(getColumnDataType(makeProperty({ type: 'timestamp' }))).to.equal('TIMESTAMP');
    });
  });

  describe('isAllowProperty', () => {
    it('allows regular property', () => {
      expect(isAllowProperty('user', makeProperty({ name: 'email' }))).to.be.true;
    });

    it('filters i18n internal id field', () => {
      const prop = makeProperty({ isI18n: true, name: 'id' });
      expect(isAllowProperty('user', prop)).to.be.false;
    });

    it('filters i18n rowId field', () => {
      const prop = makeProperty({ isI18n: true, name: 'rowId' });
      expect(isAllowProperty('user', prop)).to.be.false;
    });

    it('filters i18n moduleNameId field', () => {
      const prop = makeProperty({ isI18n: true, name: 'userId' });
      expect(isAllowProperty('user', prop)).to.be.false;
    });

    it('allows i18n non-internal field', () => {
      const prop = makeProperty({ isI18n: true, name: 'description' });
      expect(isAllowProperty('user', prop)).to.be.true;
    });

    it('filters autoIncrement when not allowed', () => {
      const prop = makeProperty({ autoIncrement: true, name: 'id', type: 'int' });
      expect(isAllowProperty('user', prop, { allowAutoIncrement: false })).to.be.false;
    });

    it('allows autoIncrement by default', () => {
      const prop = makeProperty({ autoIncrement: true, name: 'id', type: 'int' });
      expect(isAllowProperty('user', prop)).to.be.true;
    });

    it('filters readonly when not allowed', () => {
      const prop = makeProperty({ name: 'code', readonly: true });
      expect(isAllowProperty('user', prop, { allowReadonly: false })).to.be.false;
    });

    it('filters one-to-many by default', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Item', avoidConstraint: false, field: '', modulePath: 'app/item', type: 'one-to-many' },
        type: 'relationship',
      });
      expect(isAllowProperty('user', prop)).to.be.false;
    });

    it('allows one-to-many when explicitly allowed', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Item', avoidConstraint: false, field: '', modulePath: 'app/item', type: 'one-to-many' },
        type: 'relationship',
      });
      expect(isAllowProperty('user', prop, { allowOneToManyRelationShip: true })).to.be.true;
    });

    it('allows many-to-many by default', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Tag', avoidConstraint: false, field: '', modulePath: 'app/tag', singularName: 'tag', type: 'many-to-many' },
        type: 'relationship',
      });
      expect(isAllowProperty('user', prop)).to.be.true;
    });

    it('filters many-to-many when not allowed', () => {
      const prop = makeProperty({
        relationship: { aggregateName: 'Tag', avoidConstraint: false, field: '', modulePath: 'app/tag', singularName: 'tag', type: 'many-to-many' },
        type: 'relationship',
      });
      expect(isAllowProperty('user', prop, { allowManyToManyRelationShip: false })).to.be.false;
    });
  });
});
