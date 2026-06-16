import { expect } from 'chai';

import type { Property } from '../../../src/generator/domain/model.js';

import {
  buildFieldSchemaEntries,
  buildFieldSchemaImports,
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

    it('maps timestamp to number (re-modeled to numeric epoch)', () => {
      expect(getJavascriptType(makeProperty({ type: 'timestamp' }))).to.equal('number');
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

  describe('buildFieldSchemaEntries', () => {
    it('emits a single scalar entry for a simple property without relationship', () => {
      const properties: Property[] = [
        makeProperty({ maxLength: 128, name: 'email', nullable: true, type: 'varchar' }),
      ];
      const entries = buildFieldSchemaEntries(properties);
      expect(entries).to.deep.equal([
        { kind: 'scalar', maxLength: 128, name: 'email', nullable: true, type: 'varchar' },
      ]);
    });

    it('emits dual entries for many-to-one FK with explicit field', () => {
      const properties: Property[] = [
        makeProperty({
          name: 'clientId',
          nullable: false,
          relationship: {
            aggregateName: 'OAuthClient',
            avoidConstraint: true,
            field: 'client',
            modulePath: 'o-auth/client',
            type: 'many-to-one',
          },
          type: 'id',
        }),
      ];
      const entries = buildFieldSchemaEntries(properties);
      expect(entries).to.deep.equal([
        { kind: 'scalar', name: 'clientId', nullable: false, type: 'id' },
        {
          cardinality: 'one',
          kind: 'relation',
          name: 'client',
          targetAggregate: 'OAuthClient',
          targetModulePath: 'o-auth/client',
        },
      ]);
    });

    it('falls back to name minus Id when relationship.field is missing', () => {
      const properties: Property[] = [
        makeProperty({
          name: 'accountId',
          relationship: {
            aggregateName: 'IamAccount',
            avoidConstraint: false,
            field: '',
            modulePath: 'iam/account',
            type: 'many-to-one',
          },
          type: 'id',
        }),
      ];
      const entries = buildFieldSchemaEntries(properties);
      const relation = entries.find((e) => e.kind === 'relation');
      expect(relation).to.not.be.undefined;
      expect(relation && relation.kind === 'relation' && relation.name).to.equal('account');
    });

    it('throws when relationship is missing field and property does not end in Id', () => {
      const properties: Property[] = [
        makeProperty({
          aggregateName: 'IamUser',
          name: 'owner',
          relationship: {
            aggregateName: 'IamAccount',
            avoidConstraint: false,
            field: '',
            modulePath: 'iam/account',
            type: 'many-to-one',
          },
          type: 'id',
        }),
      ];
      expect(() => buildFieldSchemaEntries(properties)).to.throw(/owner/);
      expect(() => buildFieldSchemaEntries(properties)).to.throw(/relationship\.field/);
    });

    it('emits dual entries for one-to-one FK owning side', () => {
      const properties: Property[] = [
        makeProperty({
          name: 'accountId',
          nullable: false,
          relationship: {
            aggregateName: 'IamAccount',
            avoidConstraint: false,
            field: 'account',
            modulePath: 'iam/account',
            type: 'one-to-one',
          },
          type: 'id',
        }),
      ];
      const entries = buildFieldSchemaEntries(properties);
      expect(entries).to.deep.equal([
        { kind: 'scalar', name: 'accountId', nullable: false, type: 'id' },
        {
          cardinality: 'one',
          kind: 'relation',
          name: 'account',
          targetAggregate: 'IamAccount',
          targetModulePath: 'iam/account',
        },
      ]);
    });

    it('emits single relation entry for shape 2 one-to-one (inverse side)', () => {
      const properties: Property[] = [
        makeProperty({
          name: 'user',
          nullable: true,
          relationship: {
            aggregateName: 'IamUser',
            avoidConstraint: false,
            field: '',
            modulePath: 'iam/user',
            type: 'one-to-one',
          },
          type: 'relationship',
        }),
      ];
      const entries = buildFieldSchemaEntries(properties);
      expect(entries).to.deep.equal([
        {
          cardinality: 'one',
          kind: 'relation',
          name: 'user',
          targetAggregate: 'IamUser',
          targetModulePath: 'iam/user',
        },
      ]);
    });

    it('emits single relation entry for shape 2 one-to-many with cardinality many', () => {
      const properties: Property[] = [
        makeProperty({
          name: 'fields',
          relationship: {
            aggregateName: 'KitchenSinkField',
            avoidConstraint: false,
            field: '',
            modulePath: 'kitchen-sink/field',
            singularName: 'field',
            type: 'one-to-many',
          },
          type: 'relationship',
        }),
      ];
      const entries = buildFieldSchemaEntries(properties);
      expect(entries).to.deep.equal([
        {
          cardinality: 'many',
          kind: 'relation',
          name: 'fields',
          targetAggregate: 'KitchenSinkField',
          targetModulePath: 'kitchen-sink/field',
        },
      ]);
    });

    it('throws when shape 1 declares relationship.type: one-to-many', () => {
      const properties: Property[] = [
        makeProperty({
          aggregateName: 'Foo',
          name: 'barId',
          relationship: {
            aggregateName: 'Bar',
            avoidConstraint: false,
            field: 'bar',
            modulePath: 'foo/bar',
            type: 'one-to-many',
          },
          type: 'id',
        }),
      ];
      expect(() => buildFieldSchemaEntries(properties)).to.throw(/one-to-many/);
    });

    it('throws when shape 1 declares relationship.type: many-to-many', () => {
      const properties: Property[] = [
        makeProperty({
          aggregateName: 'Foo',
          name: 'barId',
          relationship: {
            aggregateName: 'Bar',
            avoidConstraint: false,
            field: 'bar',
            modulePath: 'foo/bar',
            type: 'many-to-many',
          },
          type: 'id',
        }),
      ];
      expect(() => buildFieldSchemaEntries(properties)).to.throw(/many-to-many/);
    });

    it('throws when shape 2 declares relationship.type: many-to-one', () => {
      const properties: Property[] = [
        makeProperty({
          aggregateName: 'Foo',
          name: 'bar',
          relationship: {
            aggregateName: 'Bar',
            avoidConstraint: false,
            field: '',
            modulePath: 'foo/bar',
            type: 'many-to-one',
          },
          type: 'relationship',
        }),
      ];
      expect(() => buildFieldSchemaEntries(properties)).to.throw(/many-to-one/);
    });

    it('throws when shape 1 alias collides with an existing shape 2 property', () => {
      const properties: Property[] = [
        makeProperty({
          aggregateName: 'Foo',
          name: 'clientId',
          relationship: {
            aggregateName: 'OAuthClient',
            avoidConstraint: false,
            field: 'client',
            modulePath: 'o-auth/client',
            type: 'many-to-one',
          },
          type: 'id',
        }),
        makeProperty({
          aggregateName: 'Foo',
          name: 'client',
          relationship: {
            aggregateName: 'OAuthClient',
            avoidConstraint: false,
            field: '',
            modulePath: 'o-auth/client',
            type: 'one-to-one',
          },
          type: 'relationship',
        }),
      ];
      expect(() => buildFieldSchemaEntries(properties)).to.throw(/client/);
    });

    it('skips autoIncrement properties (e.g. rowId)', () => {
      const properties: Property[] = [
        makeProperty({ autoIncrement: true, name: 'rowId', type: 'bigint' }),
        makeProperty({ name: 'email', type: 'varchar' }),
      ];
      const entries = buildFieldSchemaEntries(properties);
      expect(entries).to.have.lengthOf(1);
      expect(entries[0].name).to.equal('email');
    });

    it('emits enumOptions for enum scalar properties', () => {
      const properties: Property[] = [
        makeProperty({ enumOptions: ['ACTIVE', 'INACTIVE'], name: 'status', nullable: false, type: 'enum' }),
      ];
      const entries = buildFieldSchemaEntries(properties);
      expect(entries[0]).to.deep.equal({
        enumOptions: ['ACTIVE', 'INACTIVE'],
        kind: 'scalar',
        name: 'status',
        nullable: false,
        type: 'enum',
      });
    });

    it('emits decimals for decimal scalar properties', () => {
      const properties: Property[] = [
        makeProperty({ decimals: [10, 2], name: 'price', nullable: false, type: 'decimal' }),
      ];
      const entries = buildFieldSchemaEntries(properties);
      expect(entries[0]).to.deep.equal({
        decimals: [10, 2],
        kind: 'scalar',
        name: 'price',
        nullable: false,
        type: 'decimal',
      });
    });

    it('maps length to maxLength when maxLength is absent', () => {
      const properties: Property[] = [
        makeProperty({ length: 64, name: 'code', nullable: false, type: 'char' }),
      ];
      const entries = buildFieldSchemaEntries(properties);
      expect(entries[0]).to.include({ maxLength: 64 });
    });

    it('adds rules.minLength for non-nullable string types', () => {
      const properties: Property[] = [
        makeProperty({ maxLength: 64, name: 'title', nullable: false, type: 'varchar' }),
      ];
      const entries = buildFieldSchemaEntries(properties);
      expect(entries[0]).to.deep.equal({
        kind: 'scalar',
        maxLength: 64,
        name: 'title',
        nullable: false,
        rules: { minLength: 1 },
        type: 'varchar',
      });
    });

    it('emits import with closest-to-root @app/<modulePath> (no /domain suffix)', () => {
      const entries: ReturnType<typeof buildFieldSchemaEntries> = [
        {
          cardinality: 'one',
          kind: 'relation',
          name: 'account',
          targetAggregate: 'IamAccount',
          targetModulePath: 'iam/account',
        },
      ];
      const imports = buildFieldSchemaImports(entries);
      expect(imports).to.deep.equal([
        { items: ['IamAccountFieldSchema'], path: '@app/iam/account' },
      ]);
    });

    it('dedupes imports when multiple relation entries point to the same target', () => {
      const entries: ReturnType<typeof buildFieldSchemaEntries> = [
        {
          cardinality: 'one',
          kind: 'relation',
          name: 'owner',
          targetAggregate: 'IamAccount',
          targetModulePath: 'iam/account',
        },
        {
          cardinality: 'one',
          kind: 'relation',
          name: 'assignee',
          targetAggregate: 'IamAccount',
          targetModulePath: 'iam/account',
        },
      ];
      const imports = buildFieldSchemaImports(entries);
      expect(imports).to.have.lengthOf(1);
      expect(imports[0].path).to.equal('@app/iam/account');
    });

    it('emits single relation entry for shape 2 many-to-many with pivot ignored', () => {
      const properties: Property[] = [
        makeProperty({
          name: 'roles',
          relationship: {
            aggregateName: 'IamRole',
            avoidConstraint: false,
            field: '',
            modulePath: 'iam/role',
            pivot: {
              aggregateName: 'IamRoleAccount',
              aggregateProperties: [],
              boundedContextName: 'iam',
              moduleName: 'role-account',
              moduleNames: 'role-accounts',
            },
            singularName: 'role',
            type: 'many-to-many',
          },
          type: 'relationship',
        }),
      ];
      const entries = buildFieldSchemaEntries(properties);
      expect(entries).to.deep.equal([
        {
          cardinality: 'many',
          kind: 'relation',
          name: 'roles',
          targetAggregate: 'IamRole',
          targetModulePath: 'iam/role',
        },
      ]);
    });
  });
});
