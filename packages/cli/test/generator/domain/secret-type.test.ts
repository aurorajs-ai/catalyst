/**
 * TDD tests for the `secret` property type (add-secret-property-type).
 *
 * `secret` is a masked-on-read string: stored, validated, written, and
 * mapped EXACTLY like `varchar` in every type-keyed table (design.md D2) —
 * the ONLY behavioral difference lives in core-back's `SecretTypeHandler`
 * (`format()` returns `undefined`, out of scope for this repo) and in the
 * CLI's frontend read-surface omission (covered separately in
 * `test/codegen/frontend/secret-property-omission.test.ts`).
 *
 * Mirrors the precedent test shape of `datetime-type.test.ts`.
 */

import { expect } from 'chai';

import type { Property, PropertyType } from '../../../src/generator/domain/model.js';

import { getColumnSizingForProperty } from '../../../src/generator/domain/column-width.js';
import {
  DASHBOARD_COLUMN_TYPES,
  DEFAULT_TYPE_LENGTH,
  DTO_TYPES,
  GRAPHQL_TYPES,
  JAVASCRIPT_MODEL_TYPES,
  JAVASCRIPT_TYPES,
  PROPERTY_TYPE,
  QUOTATION_TYPES,
  SWAGGER_TYPES,
  UNACCENT_MAP,
} from '../../../src/generator/domain/config.js';
import { buildFieldSchemaEntries, getDrizzleColumn } from '../../../src/generator/domain/property-mappers.js';
import { getControlValueType, getPickModelDefault } from '../../../src/generator/domain/property-pick-model.js';
import { isSecretProperty } from '../../../src/generator/domain/property-predicates.js';
import { getSignalFormValidators } from '../../../src/generator/domain/property-validators.js';
import { getDefaultSpan } from '../../../src/generator/domain/property-width.js';
import { mocker } from '../../../src/generator/utils/mocker.js';

function makeProperty(type: PropertyType, overrides: Partial<Property> = {}): Property {
  return { name: 'test', type, ...overrides };
}

describe('secret property type', () => {
  describe('PROPERTY_TYPE enum', () => {
    it('has SECRET entry with value "secret"', () => {
      expect(PROPERTY_TYPE.SECRET).to.equal('secret');
    });
  });

  describe('isSecretProperty predicate', () => {
    it('returns true for a secret-typed property', () => {
      expect(isSecretProperty(makeProperty('secret'))).to.be.true;
    });

    it('returns false for a varchar-typed property', () => {
      expect(isSecretProperty(makeProperty('varchar'))).to.be.false;
    });

    it('returns false for a password-typed property (secret is NOT password)', () => {
      expect(isSecretProperty(makeProperty('password'))).to.be.false;
    });
  });

  describe('type mappings mirror varchar exactly (design.md D2 — "secret maps like varchar, never like password")', () => {
    it('JAVASCRIPT_TYPES.secret === JAVASCRIPT_TYPES.varchar ("string")', () => {
      expect(JAVASCRIPT_TYPES.secret).to.equal('string');
      expect(JAVASCRIPT_TYPES.secret).to.equal(JAVASCRIPT_TYPES.varchar);
    });

    it('JAVASCRIPT_MODEL_TYPES.secret === JAVASCRIPT_MODEL_TYPES.varchar ("string")', () => {
      expect(JAVASCRIPT_MODEL_TYPES.secret).to.equal('string');
      expect(JAVASCRIPT_MODEL_TYPES.secret).to.equal(JAVASCRIPT_MODEL_TYPES.varchar);
    });

    it('SWAGGER_TYPES.secret === SWAGGER_TYPES.varchar ("String")', () => {
      expect(SWAGGER_TYPES.secret).to.equal('String');
      expect(SWAGGER_TYPES.secret).to.equal(SWAGGER_TYPES.varchar);
    });

    it('GRAPHQL_TYPES.secret === GRAPHQL_TYPES.varchar ("GraphQLString")', () => {
      expect(GRAPHQL_TYPES.secret).to.equal('GraphQLString');
      expect(GRAPHQL_TYPES.secret).to.equal(GRAPHQL_TYPES.varchar);
    });

    it('DASHBOARD_COLUMN_TYPES.secret === DASHBOARD_COLUMN_TYPES.varchar ("STRING")', () => {
      expect(DASHBOARD_COLUMN_TYPES.secret).to.equal('STRING');
      expect(DASHBOARD_COLUMN_TYPES.secret).to.equal(DASHBOARD_COLUMN_TYPES.varchar);
    });

    it('QUOTATION_TYPES.secret === QUOTATION_TYPES.varchar (true)', () => {
      expect(QUOTATION_TYPES.secret).to.equal(true);
      expect(QUOTATION_TYPES.secret).to.equal(QUOTATION_TYPES.varchar);
    });

    it('UNACCENT_MAP.secret === false (NOT varchar\'s true — secret is omitted from the read/search surface entirely)', () => {
      expect(UNACCENT_MAP.secret).to.equal(false);
    });

    it('DTO_TYPES.secret() === DTO_TYPES.varchar() ("string")', () => {
      expect(DTO_TYPES.secret?.()).to.equal('string');
      expect(DTO_TYPES.secret?.()).to.equal(DTO_TYPES.varchar?.());
    });

    it('DEFAULT_TYPE_LENGTH.secret === DEFAULT_TYPE_LENGTH.varchar (255)', () => {
      expect(DEFAULT_TYPE_LENGTH.secret).to.equal(255);
      expect(DEFAULT_TYPE_LENGTH.secret).to.equal(DEFAULT_TYPE_LENGTH.varchar);
    });
  });

  describe('getDrizzleColumn — secret reuses the varchar column builder', () => {
    it('secret without maxLength falls back to DEFAULT_TYPE_LENGTH.varchar (255)', () => {
      expect(getDrizzleColumn(makeProperty('secret', { name: 'apiSecret' }))).to.equal(
        "varchar('api_secret', { length: 255 })",
      );
    });

    it('secret with an explicit maxLength honors it, exactly like varchar', () => {
      const secretCol = getDrizzleColumn(makeProperty('secret', { maxLength: 64, name: 'token' }));
      const varcharCol = getDrizzleColumn(makeProperty('varchar', { maxLength: 64, name: 'token' }));
      expect(secretCol).to.equal("varchar('token', { length: 64 })");
      expect(secretCol).to.equal(varcharCol);
    });
  });

  describe('getControlValueType / getPickModelDefault — secret joins the char/text/varchar string group', () => {
    it('getControlValueType(secret) === "string"', () => {
      expect(getControlValueType(makeProperty('secret'))).to.equal('string');
    });

    it('getPickModelDefault(secret) === "\'\'"', () => {
      expect(getPickModelDefault(makeProperty('secret'))).to.equal("''");
    });
  });

  describe('mocker — secret behaves like varchar (alphanumeric string, length-bound)', () => {
    it('mockRandom (seed mode): secret returns an alphanumeric string', () => {
      const result = mocker({ property: makeProperty('secret', { maxLength: 32, name: 'apiSecret' }) });
      expect(result).to.be.a('string');
    });

    it('mockFixed (fixedData mode): secret returns a deterministic fixed string', () => {
      const result = mocker({
        property: makeProperty('secret', { maxLength: 10, name: 'apiSecret' }),
        type: 'fixedData',
      });
      expect(result).to.be.a('string');
      expect(result).to.equal('*'.repeat(9));
    });
  });

  describe('getColumnSizingForProperty — secret joins the char/varchar sizing group (NOT password\'s fixed sizing)', () => {
    it('short secret (maxLength <= 100) → VARCHAR_SHORT sizing', () => {
      expect(getColumnSizingForProperty(makeProperty('secret', { maxLength: 50 }))).to.deep.equal({
        minSize: 120,
        size: 200,
      });
    });

    it('long secret (maxLength > 100) → VARCHAR_LONG sizing, same as an equally-long varchar', () => {
      const secretSizing = getColumnSizingForProperty(makeProperty('secret', { maxLength: 255 }));
      const varcharSizing = getColumnSizingForProperty(makeProperty('varchar', { maxLength: 255 }));
      expect(secretSizing).to.deep.equal({ minSize: 160, size: 300 });
      expect(secretSizing).to.deep.equal(varcharSizing);
    });
  });

  describe('getDefaultSpan — secret joins the char/varchar span group (dynamic, NOT password\'s fixed span)', () => {
    it('secret with no maxLength → span 12, same as varchar', () => {
      expect(getDefaultSpan(makeProperty('secret'))).to.equal(12);
    });

    it('secret with maxLength 20 → span 4, same as an equally-short varchar', () => {
      const secretSpan = getDefaultSpan(makeProperty('secret', { maxLength: 20 }));
      const varcharSpan = getDefaultSpan(makeProperty('varchar', { maxLength: 20 }));
      expect(secretSpan).to.equal(4);
      expect(secretSpan).to.equal(varcharSpan);
    });
  });

  describe('getSignalFormValidators — secret is length-bearing (maxLength/minLength emitted)', () => {
    it('emits maxLength(path, n) for a secret with maxLength', () => {
      const validators = getSignalFormValidators(makeProperty('secret', { maxLength: 64, nullable: true }));
      expect(validators).to.include('maxLength(path, 64)');
    });

    it('emits required(path) when non-nullable, same as varchar', () => {
      const validators = getSignalFormValidators(makeProperty('secret', { nullable: false }));
      expect(validators).to.include('required(path)');
    });
  });

  describe('buildFieldSchemaEntries — field-schema emits type "secret" verbatim (design.md D4)', () => {
    it('a scalar secret property produces a FieldSchema entry with type "secret" (not re-typed, not dropped)', () => {
      const entries = buildFieldSchemaEntries([
        { maxLength: 255, name: 'apiSecret', nullable: true, type: 'secret' },
      ]);

      expect(entries).to.have.lengthOf(1);
      expect(entries[0]).to.deep.include({ kind: 'scalar', maxLength: 255, name: 'apiSecret', nullable: true, type: 'secret' });
    });

    it('a non-nullable secret gets rules.minLength: 1, exactly like a non-nullable varchar', () => {
      const [secretEntry] = buildFieldSchemaEntries([
        { name: 'apiSecret', nullable: false, type: 'secret' },
      ]);
      const [varcharEntry] = buildFieldSchemaEntries([
        { name: 'name', nullable: false, type: 'varchar' },
      ]);

      expect(secretEntry).to.have.nested.property('rules.minLength', 1);
      expect(varcharEntry).to.have.nested.property('rules.minLength', 1);
    });
  });
});
