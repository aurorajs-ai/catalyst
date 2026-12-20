import { expect } from 'chai';

import type { Property } from '../../../src/generator/domain/model.ts';

import {
  buildFieldSchemaEntries,
  buildFieldSchemaImports,
  getColumnDataType,
  getDefaultValue,
  getDrizzleColumn,
  getDtoType,
  getGraphqlType,
  getJavascriptType,
  getNumberInputStep,
  getPropertyEnumOptions,
  getPropertyName,
  getReferenceKey,
  getSwaggerType,
  isAllowProperty,
} from '../../../src/generator/domain/property-mappers.ts';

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

    it('JSON-serializes an object default (jsonb column) instead of collapsing it to [object Object]', () => {
      const prop = makeProperty({
        defaultValue: { enabled: true, retries: 3 } as never,
        type: 'jsonb',
      });
      expect(getDefaultValue(prop)).to.equal('{"enabled":true,"retries":3}');
    });

    it('JSON-serializes an array default on a json column', () => {
      const prop = makeProperty({
        defaultValue: ['a', 'b'] as never,
        type: 'json',
      });
      expect(getDefaultValue(prop)).to.equal('["a","b"]');
    });

    it('quotes a decimal default — the underlying Drizzle `numeric` column builder only accepts a string default, never a bare number', () => {
      const prop = makeProperty({ decimals: [12, 2], defaultValue: 0.02, type: 'decimal' });
      expect(getDefaultValue(prop)).to.equal("'0.02'");
    });

    it('quotes an integer-valued decimal default too — 0 renders as the string \'0\', not the bare number 0', () => {
      const prop = makeProperty({ decimals: [12, 2], defaultValue: 0, type: 'decimal' });
      expect(getDefaultValue(prop)).to.equal("'0'");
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

  describe('getDrizzleColumn (successor of getSequelizeType — tasks.md §2.1)', () => {
    it('maps id to a uuid column', () => {
      const result = getDrizzleColumn(makeProperty({ name: 'id', type: 'id' }));
      expect(result).to.equal("uuid('id')");
    });

    it('maps varchar to a varchar column with length from maxLength', () => {
      const prop = makeProperty({ maxLength: 255, name: 'name', type: 'varchar' });
      expect(getDrizzleColumn(prop)).to.equal("varchar('name', { length: 255 })");
    });

    it('maps varchar without maxLength to the DEFAULT_TYPE_LENGTH fallback (parity with Sequelize STRING() = VARCHAR(255))', () => {
      const prop = makeProperty({ name: 'name', type: 'varchar' });
      expect(getDrizzleColumn(prop)).to.equal("varchar('name', { length: 255 })");
    });

    it('maps char to a char column with length', () => {
      const prop = makeProperty({ length: 5, name: 'code', type: 'char' });
      expect(getDrizzleColumn(prop)).to.equal("char('code', { length: 5 })");
    });

    it('maps char without a length to the DEFAULT_TYPE_LENGTH fallback (bare char() is CHAR(1) — silent truncation)', () => {
      const prop = makeProperty({ name: 'code', type: 'char' });
      expect(getDrizzleColumn(prop)).to.equal("char('code', { length: 127 })");
    });

    it('maps text to a text column', () => {
      expect(getDrizzleColumn(makeProperty({ name: 'bio', type: 'text' }))).to.equal(
        "text('bio')",
      );
    });

    it('maps int to an integer column', () => {
      expect(getDrizzleColumn(makeProperty({ name: 'age', type: 'int' }))).to.equal(
        "integer('age')",
      );
    });

    it('maps bigint to a bigint column with mode: number', () => {
      expect(getDrizzleColumn(makeProperty({ name: 'rowId', type: 'bigint' }))).to.equal(
        "bigint('row_id', { mode: 'number' })",
      );
    });

    it('maps smallint to a smallint column', () => {
      expect(getDrizzleColumn(makeProperty({ name: 'priority', type: 'smallint' }))).to.equal(
        "smallint('priority')",
      );
    });

    it('maps decimal to a numeric column with precision/scale', () => {
      const prop = makeProperty({ decimals: [10, 2], name: 'amount', type: 'decimal' });
      expect(getDrizzleColumn(prop)).to.equal(
        "numeric('amount', { precision: 10, scale: 2 })",
      );
    });

    it('maps decimal with a malformed single-element decimals array to a bare numeric column (never emits scale: undefined)', () => {
      const prop = makeProperty({ decimals: [10] as unknown as [number, number], name: 'amount', type: 'decimal' });
      expect(getDrizzleColumn(prop)).to.equal("numeric('amount')");
    });

    it('maps float to a real column', () => {
      expect(getDrizzleColumn(makeProperty({ name: 'ratio', type: 'float' }))).to.equal(
        "real('ratio')",
      );
    });

    it('maps boolean to a boolean column', () => {
      expect(getDrizzleColumn(makeProperty({ name: 'isActive', type: 'boolean' }))).to.equal(
        "boolean('is_active')",
      );
    });

    it('maps date to a date column in string mode', () => {
      expect(getDrizzleColumn(makeProperty({ name: 'birthDate', type: 'date' }))).to.equal(
        "date('birth_date', { mode: 'string' })",
      );
    });

    it('maps dateTime to a timestamp column with mode: string + withTimezone', () => {
      expect(getDrizzleColumn(makeProperty({ name: 'startsAt', type: 'dateTime' }))).to.equal(
        "timestamp('starts_at', { mode: 'string', withTimezone: true })",
      );
    });

    it('maps dateTime with applyTimezone: false to mode: string without withTimezone', () => {
      const prop = makeProperty({ applyTimezone: false, name: 'startsAt', type: 'dateTime' });
      expect(getDrizzleColumn(prop)).to.equal("timestamp('starts_at', { mode: 'string' })");
    });

    it('maps timestamp (numeric epoch) to a bigint column with mode: number', () => {
      expect(getDrizzleColumn(makeProperty({ name: 'createdAt', type: 'timestamp' }))).to.equal(
        "bigint('created_at', { mode: 'number' })",
      );
    });

    it('maps enum to a varchar column (options enforced at the DTO/GraphQL layer)', () => {
      const prop = makeProperty({ enumOptions: ['ACTIVE', 'INACTIVE'], name: 'status', type: 'enum' });
      expect(getDrizzleColumn(prop)).to.equal("varchar('status')");
    });

    it('maps array to <inner>.array() (varchar elements inherit the 255 fallback — Sequelize ARRAY(STRING()) parity)', () => {
      const prop = makeProperty({
        arrayOptions: { type: 'varchar' },
        name: 'tags',
        type: 'array',
      });
      expect(getDrizzleColumn(prop)).to.equal("varchar('tags', { length: 255 }).array()");
    });

    it('maps array of id to uuid(...).array()', () => {
      const prop = makeProperty({
        arrayOptions: { type: 'id' },
        name: 'tagIds',
        type: 'array',
      });
      expect(getDrizzleColumn(prop)).to.equal("uuid('tag_ids').array()");
    });

    it('maps json to a json column', () => {
      expect(getDrizzleColumn(makeProperty({ name: 'meta', type: 'json' }))).to.equal(
        "json('meta')",
      );
    });

    it('maps jsonb to a jsonb column', () => {
      expect(getDrizzleColumn(makeProperty({ name: 'settings', type: 'jsonb' }))).to.equal(
        "jsonb('settings')",
      );
    });

    it('maps blob to a bytea column', () => {
      expect(getDrizzleColumn(makeProperty({ name: 'payload', type: 'blob' }))).to.equal(
        "bytea('payload')",
      );
    });

    it('maps blob.long / blob.medium / blob.tiny to a bytea column', () => {
      expect(getDrizzleColumn(makeProperty({ name: 'x', type: 'blob.long' }))).to.equal(
        "bytea('x')",
      );
      expect(getDrizzleColumn(makeProperty({ name: 'x', type: 'blob.medium' }))).to.equal(
        "bytea('x')",
      );
      expect(getDrizzleColumn(makeProperty({ name: 'x', type: 'blob.tiny' }))).to.equal(
        "bytea('x')",
      );
    });

    it('maps password to a varchar column (bcrypt hashing stays in the Aurora type)', () => {
      const prop = makeProperty({ length: 255, name: 'password', type: 'password' });
      expect(getDrizzleColumn(prop)).to.equal("varchar('password', { length: 255 })");
    });

    it('maps password without a length to the DEFAULT_TYPE_LENGTH fallback (consistency with varchar/char)', () => {
      const prop = makeProperty({ name: 'password', type: 'password' });
      expect(getDrizzleColumn(prop)).to.equal("varchar('password', { length: 255 })");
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
      const prop = makeProperty({ name: 'code', readOnly: true });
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

    it('emits readOnly: true on the scalar entry of a property declaring the flag (non-editable-field-codegen, canonical spelling since add-create-only-property-semantics)', () => {
      const properties: Property[] = [
        makeProperty({
          enumOptions: ['PENDING', 'DONE'],
          name: 'status',
          nullable: false,
          readOnly: true,
          type: 'enum',
        }),
      ];
      const entries = buildFieldSchemaEntries(properties);
      expect(entries).to.deep.equal([
        {
          enumOptions: ['PENDING', 'DONE'],
          kind: 'scalar',
          name: 'status',
          nullable: false,
          readOnly: true,
          type: 'enum',
        },
      ]);
    });

    it('does NOT emit a readOnly key for a property without the flag — entry stays byte-identical to today', () => {
      const properties: Property[] = [
        makeProperty({ maxLength: 128, name: 'email', nullable: true, type: 'varchar' }),
      ];
      const entries = buildFieldSchemaEntries(properties);
      expect(entries[0]).to.not.have.property('readOnly');
    });

    it('does NOT emit a readOnly key when the property explicitly declares readOnly: false', () => {
      const properties: Property[] = [
        makeProperty({ maxLength: 128, name: 'email', nullable: true, readOnly: false, type: 'varchar' }),
      ];
      const entries = buildFieldSchemaEntries(properties);
      expect(entries[0]).to.not.have.property('readOnly');
    });

    it('emits readOnly: true on the scalar FK entry (shape 1) but NEVER on its sibling relation entry', () => {
      const properties: Property[] = [
        makeProperty({
          name: 'clientId',
          nullable: false,
          readOnly: true,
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
        { kind: 'scalar', name: 'clientId', nullable: false, readOnly: true, type: 'id' },
        {
          cardinality: 'one',
          kind: 'relation',
          name: 'client',
          targetAggregate: 'OAuthClient',
          targetModulePath: 'o-auth/client',
        },
      ]);
    });

    it('emits createOnly: true on the scalar entry of a property declaring the flag (add-create-only-property-semantics)', () => {
      const properties: Property[] = [
        makeProperty({ createOnly: true, length: 36, name: 'code', nullable: false, type: 'varchar' }),
      ];
      const entries = buildFieldSchemaEntries(properties);
      expect(entries).to.deep.equal([
        {
          createOnly: true,
          kind: 'scalar',
          maxLength: 36,
          name: 'code',
          nullable: false,
          rules: { minLength: 1 },
          type: 'varchar',
        },
      ]);
    });

    it('does NOT emit a createOnly key for a property without the flag', () => {
      const properties: Property[] = [
        makeProperty({ maxLength: 128, name: 'email', nullable: true, type: 'varchar' }),
      ];
      const entries = buildFieldSchemaEntries(properties);
      expect(entries[0]).to.not.have.property('createOnly');
    });

    it('emits createOnly: true on the scalar FK entry (shape 1) but NEVER on its sibling relation entry', () => {
      const properties: Property[] = [
        makeProperty({
          createOnly: true,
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
        { createOnly: true, kind: 'scalar', name: 'clientId', nullable: false, type: 'id' },
        {
          cardinality: 'one',
          kind: 'relation',
          name: 'client',
          targetAggregate: 'OAuthClient',
          targetModulePath: 'o-auth/client',
        },
      ]);
    });

    it('normalizes an acronym-shaped YAML property name (labelI18n) to the SAME casing every other codegen path produces (labelI18N) — regression for the field-schema drift bug', () => {
      const properties: Property[] = [
        makeProperty({ name: 'labelI18n', nullable: true, type: 'jsonb' }),
      ];
      const entries = buildFieldSchemaEntries(properties);
      expect(entries).to.deep.equal([
        { kind: 'scalar', name: 'labelI18N', nullable: true, type: 'jsonb' },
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

    it('emits autoIncrement properties (e.g. rowId) as readOnly scalar entries', () => {
      const properties: Property[] = [
        makeProperty({ autoIncrement: true, name: 'rowId', type: 'bigint' }),
        makeProperty({ name: 'email', type: 'varchar' }),
      ];
      const entries = buildFieldSchemaEntries(properties);
      expect(entries).to.have.lengthOf(2);
      expect(entries[0]).to.deep.equal({ kind: 'scalar', name: 'rowId', readOnly: true, type: 'bigint' });
      expect(entries[1].name).to.equal('email');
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

    it('emits import from the target module public domain sub-barrel (/domain suffix)', () => {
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
        { items: ['IamAccountFieldSchema'], path: '@app/iam/account/domain/index.js' },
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
      expect(imports[0].path).to.equal('@app/iam/account/domain/index.js');
    });

    it('every emitted import path ends in /domain, never the bare module path', () => {
      const entries: ReturnType<typeof buildFieldSchemaEntries> = [
        {
          cardinality: 'one',
          kind: 'relation',
          name: 'tenant',
          targetAggregate: 'IamTenant',
          targetModulePath: 'iam/tenant',
        },
        {
          cardinality: 'one',
          kind: 'relation',
          name: 'client',
          targetAggregate: 'OAuthClient',
          targetModulePath: 'o-auth/client',
        },
        {
          cardinality: 'one',
          kind: 'relation',
          name: 'device',
          targetAggregate: 'BillerDevice',
          targetModulePath: 'biller/device',
        },
      ];
      const imports = buildFieldSchemaImports(entries);
      expect(imports).to.have.lengthOf(3);
      const targetModulePaths = entries
        .filter((entry): entry is Extract<(typeof entries)[number], { kind: 'relation' }> => entry.kind === 'relation')
        .map((entry) => entry.targetModulePath);
      const importPaths = imports.map((importEntry) => importEntry.path);
      for (const importPath of importPaths) {
        expect(importPath.endsWith('/domain/index.js'), `expected ${importPath} to end in /domain/index.js`).to.be.true;
      }

      for (const targetModulePath of targetModulePaths) {
        expect(importPaths).to.not.include(`@app/${targetModulePath}`);
      }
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

  describe('getNumberInputStep', () => {
    it('returns 10^-scale as a plain decimal string for decimal with decimals [9, 7]', () => {
      const prop = makeProperty({ decimals: [9, 7], type: 'decimal' });
      expect(getNumberInputStep(prop)).to.equal('0.0000001');
    });

    it('returns 10^-scale as a plain decimal string for decimal with decimals [10, 4]', () => {
      const prop = makeProperty({ decimals: [10, 4], type: 'decimal' });
      expect(getNumberInputStep(prop)).to.equal('0.0001');
    });

    it('returns 0.01 for decimal with decimals [5, 2]', () => {
      const prop = makeProperty({ decimals: [5, 2], type: 'decimal' });
      expect(getNumberInputStep(prop)).to.equal('0.01');
    });

    it('returns 1 for decimal with scale 0', () => {
      const prop = makeProperty({ decimals: [5, 0], type: 'decimal' });
      expect(getNumberInputStep(prop)).to.equal('1');
    });

    it('never emits exponent notation for a large scale', () => {
      const prop = makeProperty({ decimals: [15, 12], type: 'decimal' });
      expect(getNumberInputStep(prop)).to.equal('0.000000000001');
      expect(getNumberInputStep(prop)).to.not.include('e');
    });

    it('returns 0.01 for decimal with no decimals', () => {
      const prop = makeProperty({ type: 'decimal' });
      expect(getNumberInputStep(prop)).to.equal('0.01');
    });

    it('returns 0.01 for float, regardless of decimals', () => {
      const prop = makeProperty({ decimals: [10, 4], type: 'float' });
      expect(getNumberInputStep(prop)).to.equal('0.01');
    });

    it('returns 1 for int', () => {
      const prop = makeProperty({ type: 'int' });
      expect(getNumberInputStep(prop)).to.equal('1');
    });
  });
});
