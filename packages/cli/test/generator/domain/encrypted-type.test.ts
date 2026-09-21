/**
 * TDD tests for the `encrypted` property type (add-encrypted-property-type).
 *
 * `encrypted` maps to string shapes exactly like `secret` in every type-keyed
 * table EXCEPT its Drizzle column, which is `text` regardless of `maxLength`
 * (design.md D4) — the ciphertext grows well beyond the plaintext. The
 * behavioral difference (encrypt on write, mask on read) lives in
 * core-back's `EncryptedTypeHandler`, out of scope for this repo.
 *
 * Mirrors the precedent test shape of `secret-type.test.ts`.
 */

import { expect } from 'chai';

import type { Property, PropertyType } from '../../../src/generator/domain/model.js';

import { getColumnSizingForProperty } from '../../../src/generator/domain/column-width.js';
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
  VALID_PROPERTY_TYPES,
} from '../../../src/generator/domain/config.js';
import { buildFieldSchemaEntries, getDrizzleColumn } from '../../../src/generator/domain/property-mappers.js';
import { getControlValueType, getPickModelDefault } from '../../../src/generator/domain/property-pick-model.js';
import { getSignalFormValidators } from '../../../src/generator/domain/property-validators.js';
import { getDefaultSpan } from '../../../src/generator/domain/property-width.js';
import { isTextShapedPropertyType } from '../../../src/generator/domain/relation-search-eligibility.js';
import { mocker } from '../../../src/generator/utils/mocker.js';

function makeProperty(type: PropertyType, overrides: Partial<Property> = {}): Property {
  return { name: 'test', type, ...overrides };
}

describe('encrypted property type', () => {
  describe('PROPERTY_TYPE enum', () => {
    it('has ENCRYPTED entry with value "encrypted"', () => {
      expect(PROPERTY_TYPE.ENCRYPTED).to.equal('encrypted');
    });
  });

  describe('VALID_PROPERTY_TYPES', () => {
    it('contains "encrypted"', () => {
      expect(VALID_PROPERTY_TYPES.has('encrypted')).to.be.true;
    });
  });

  describe('type mappings mirror secret (design.md D4 — string shapes)', () => {
    it('JAVASCRIPT_TYPES.encrypted === "string"', () => {
      expect(JAVASCRIPT_TYPES.encrypted).to.equal('string');
    });

    it('JAVASCRIPT_MODEL_TYPES.encrypted === "string"', () => {
      expect(JAVASCRIPT_MODEL_TYPES.encrypted).to.equal('string');
    });

    it('SWAGGER_TYPES.encrypted === "String"', () => {
      expect(SWAGGER_TYPES.encrypted).to.equal('String');
    });

    it('GRAPHQL_TYPES.encrypted === "GraphQLString"', () => {
      expect(GRAPHQL_TYPES.encrypted).to.equal('GraphQLString');
    });

    it('DASHBOARD_COLUMN_TYPES.encrypted === "STRING"', () => {
      expect(DASHBOARD_COLUMN_TYPES.encrypted).to.equal('STRING');
    });

    it('QUOTATION_TYPES.encrypted === true', () => {
      expect(QUOTATION_TYPES.encrypted).to.equal(true);
    });

    it('UNACCENT_MAP.encrypted === false', () => {
      expect(UNACCENT_MAP.encrypted).to.equal(false);
    });

    it('DTO_TYPES.encrypted() === "string"', () => {
      expect(DTO_TYPES.encrypted?.()).to.equal('string');
    });
  });

  describe('getDrizzleColumn — encrypted is ALWAYS a text column, never varchar (design.md D4)', () => {
    it('encrypted without maxLength emits a bare text column', () => {
      expect(getDrizzleColumn(makeProperty('encrypted', { name: 'apiToken' }))).to.equal(
        "text('api_token')",
      );
    });

    it('encrypted WITH maxLength: 200 still emits a text column, not a bounded varchar', () => {
      const col = getDrizzleColumn(makeProperty('encrypted', { maxLength: 200, name: 'apiToken' }));
      expect(col).to.equal("text('api_token')");
      expect(col).to.not.include('varchar');
    });
  });

  describe('getControlValueType / getPickModelDefault — encrypted joins the secret string group', () => {
    it('getControlValueType(encrypted) === "string"', () => {
      expect(getControlValueType(makeProperty('encrypted'))).to.equal('string');
    });

    it('getPickModelDefault(encrypted) === "\'\'"', () => {
      expect(getPickModelDefault(makeProperty('encrypted'))).to.equal("''");
    });
  });

  describe('mocker — encrypted behaves like secret (alphanumeric string, length-bound)', () => {
    it('mockRandom (seed mode): encrypted returns an alphanumeric string', () => {
      const result = mocker({ property: makeProperty('encrypted', { maxLength: 32, name: 'apiToken' }) });
      expect(result).to.be.a('string');
    });

    it('mockFixed (fixedData mode): encrypted returns a deterministic fixed string, same as secret', () => {
      const encryptedResult = mocker({
        property: makeProperty('encrypted', { maxLength: 10, name: 'apiToken' }),
        type: 'fixedData',
      });
      const secretResult = mocker({
        property: makeProperty('secret', { maxLength: 10, name: 'apiToken' }),
        type: 'fixedData',
      });
      expect(encryptedResult).to.equal(secretResult);
    });
  });

  describe('getColumnSizingForProperty — encrypted joins the secret sizing group', () => {
    it('short encrypted (maxLength <= 100) → same sizing as an equally-short secret', () => {
      const encryptedSizing = getColumnSizingForProperty(makeProperty('encrypted', { maxLength: 50 }));
      const secretSizing = getColumnSizingForProperty(makeProperty('secret', { maxLength: 50 }));
      expect(encryptedSizing).to.deep.equal(secretSizing);
    });

    it('long encrypted (maxLength > 100) → same sizing as an equally-long secret', () => {
      const encryptedSizing = getColumnSizingForProperty(makeProperty('encrypted', { maxLength: 255 }));
      const secretSizing = getColumnSizingForProperty(makeProperty('secret', { maxLength: 255 }));
      expect(encryptedSizing).to.deep.equal(secretSizing);
    });
  });

  describe('getDefaultSpan — encrypted joins the secret span group (dynamic, maxLength-based)', () => {
    it('encrypted with no maxLength → same span as secret with no maxLength', () => {
      expect(getDefaultSpan(makeProperty('encrypted'))).to.equal(getDefaultSpan(makeProperty('secret')));
    });

    it('encrypted with maxLength 20 → same span as an equally-short secret', () => {
      const encryptedSpan = getDefaultSpan(makeProperty('encrypted', { maxLength: 20 }));
      const secretSpan = getDefaultSpan(makeProperty('secret', { maxLength: 20 }));
      expect(encryptedSpan).to.equal(secretSpan);
    });
  });

  describe('getSignalFormValidators — encrypted is length-bearing (maxLength/minLength emitted, LENGTH_BEARING_TYPES)', () => {
    it('emits maxLength(path, n) for an encrypted with maxLength', () => {
      const validators = getSignalFormValidators(makeProperty('encrypted', { maxLength: 64, nullable: true }));
      expect(validators).to.include('maxLength(path, 64)');
    });

    // design.md D6: unlike secret, a non-nullable encrypted emits a
    // CONDITIONAL required — empty is valid in edit mode ("keep the stored
    // value"). Covered in full in encrypted-field-form.test.ts; this pins
    // the divergence from secret's bare `required(path)` at the unit level.
    it('emits a conditional required (create-mode-only) when non-nullable, NOT the bare required(path) secret would emit', () => {
      const validators = getSignalFormValidators(makeProperty('encrypted', { nullable: false }));
      expect(validators).to.include(
        "required(path, { when: () => (this.transportMode() ?? this.mode()) !== 'edit' })",
      );
      expect(validators).to.not.include('required(path)');
    });
  });

  describe('isTextShapedPropertyType — encrypted is NOT text-shaped (ciphertext search has no meaning)', () => {
    it('isTextShapedPropertyType("encrypted") === false', () => {
      expect(isTextShapedPropertyType('encrypted')).to.be.false;
    });
  });

  describe('buildFieldSchemaEntries — field-schema emits type "encrypted" verbatim (design.md D5, STRING_TYPES_REQUIRING_MIN_LENGTH)', () => {
    it('a scalar encrypted property produces a FieldSchema entry with type "encrypted", nullable and maxLength matching the YAML', () => {
      const entries = buildFieldSchemaEntries([
        { maxLength: 200, name: 'apiToken', nullable: true, type: 'encrypted' },
      ]);

      expect(entries).to.have.lengthOf(1);
      expect(entries[0]).to.deep.include({ kind: 'scalar', maxLength: 200, name: 'apiToken', nullable: true, type: 'encrypted' });
    });

    it('a non-nullable encrypted gets rules.minLength: 1, exactly like a non-nullable secret', () => {
      const [encryptedEntry] = buildFieldSchemaEntries([
        { name: 'apiToken', nullable: false, type: 'encrypted' },
      ]);
      const [secretEntry] = buildFieldSchemaEntries([
        { name: 'apiSecret', nullable: false, type: 'secret' },
      ]);

      expect(encryptedEntry).to.have.nested.property('rules.minLength', 1);
      expect(secretEntry).to.have.nested.property('rules.minLength', 1);
    });
  });
});
