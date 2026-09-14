import { expect } from 'chai';

import type {
  AuroraProperty,
  AuroraSchema,
  ModuleSheetData,
  SheetPropertyRow,
} from '../../../src/sheets/domain/types.js';

import { VALID_PROPERTY_TYPES } from '../../../src/generator/domain/config.js';
import { CHECKMARK } from '../../../src/sheets/domain/types.js';
import {
  formatValidationResult,
  validateCreateOnlyRowCombination,
  validateProperty,
  validatePropertyRow,
  validateSchema,
  validateSheetData,
} from '../../../src/sheets/validators/schema-validator.js';

// Hard-coded on purpose: this list IS the contract (the `type` enum of
// aurora-2.0.json minus `manyToMany`). Deriving it from the validator's own
// source would make the test pass whatever the validator accepts.
const CANONICAL_TYPES = [
  'array', 'bigint', 'blob', 'blob.long', 'blob.medium', 'blob.tiny',
  'boolean', 'char', 'date', 'dateTime', 'decimal', 'enum', 'float', 'id',
  'int', 'json', 'jsonb', 'password', 'relationship', 'secret', 'smallint',
  'text', 'timestamp', 'varchar',
];

function makeSchema(overrides?: Partial<AuroraSchema>): AuroraSchema {
  return {
    aggregateName: 'User',
    aggregateProperties: [
      { name: 'id', primaryKey: true, type: 'id' },
      { name: 'name', type: 'varchar' },
    ],
    boundedContextName: 'iam',
    moduleName: 'user',
    moduleNames: 'users',
    version: '0.0.1',
    ...overrides,
  };
}

function makeEmptySheetRow(overrides?: Partial<SheetPropertyRow>): SheetPropertyRow {
  return {
    'arrayOptions.enumOptions': '',
    'arrayOptions.maxLength': '',
    'arrayOptions.type': '',
    autoIncrement: '',
    createOnly: '',
    decimals: '',
    defaultValue: '',
    description: '',
    enumOptions: '',
    example: '',
    index: '',
    indexFields: '',
    indexName: '',
    indexUsing: '',
    isI18n: '',
    length: '',
    'maxLength/length': '',
    name: '',
    nullable: '',
    primaryKey: '',
    readonly: '',
    'rel.aggregateName': '',
    'rel.avoidConstraint': '',
    'rel.field': '',
    'rel.key': '',
    'rel.modulePath': '',
    'rel.singularName': '',
    'rel.type': '',
    relationship: '',
    subtype: '',
    type: '',
    unsigned: '',
    values: '',
    'widget.type': '',
    ...overrides,
  };
}

describe('schema-validator', () => {
  describe('validateSchema', () => {
    it('passes for valid schema', () => {
      const result = validateSchema(makeSchema());
      expect(result.isValid).to.equal(true);
      expect(result.errors).to.have.length(0);
    });

    it('fails when moduleName is missing', () => {
      const result = validateSchema(makeSchema({ moduleName: '' }));
      expect(result.isValid).to.equal(false);
      expect(result.errors.some((e) => e.field === 'moduleName')).to.equal(true);
    });

    it('fails when aggregateName is missing', () => {
      const result = validateSchema(makeSchema({ aggregateName: '' }));
      expect(result.isValid).to.equal(false);
      expect(result.errors.some((e) => e.field === 'aggregateName')).to.equal(true);
    });

    it('fails when boundedContextName is missing', () => {
      const result = validateSchema(makeSchema({ boundedContextName: '' }));
      expect(result.isValid).to.equal(false);
      expect(result.errors.some((e) => e.field === 'boundedContextName')).to.equal(true);
    });

    it('fails when properties are empty', () => {
      const result = validateSchema(makeSchema({ aggregateProperties: [] }));
      expect(result.isValid).to.equal(false);
      expect(result.errors.some((e) => e.message.includes('At least one property'))).to.equal(true);
    });

    it('fails when no primary key exists', () => {
      const result = validateSchema(
        makeSchema({
          aggregateProperties: [{ name: 'name', type: 'varchar' }],
        }),
      );
      expect(result.isValid).to.equal(false);
      expect(result.errors.some((e) => e.message.includes('primary key'))).to.equal(true);
    });

    it('warns for non-camelCase module name', () => {
      const result = validateSchema(makeSchema({ moduleName: 'UserModule' }));
      expect(result.warnings.some((w) => w.message.includes('camelCase'))).to.equal(true);
    });
  });

  describe('validateProperty', () => {
    it('returns no errors for valid property', () => {
      const errors = validateProperty({ name: 'email', type: 'varchar' });
      const onlyErrors = errors.filter((e) => e.severity === 'error');
      expect(onlyErrors).to.have.length(0);
    });

    it('errors when name is missing', () => {
      const errors = validateProperty({ name: '', type: 'varchar' });
      expect(errors.some((e) => e.message.includes('name is required'))).to.equal(true);
    });

    it('errors when type is missing', () => {
      const errors = validateProperty({ name: 'email', type: '' });
      expect(errors.some((e) => e.message.includes('type is required'))).to.equal(true);
    });

    it('errors for invalid type', () => {
      const errors = validateProperty({ name: 'field', type: 'notAType' });
      expect(errors.some((e) => e.message.includes('Invalid type'))).to.equal(true);
    });

    for (const type of CANONICAL_TYPES) {
      it(`accepts type "${type}"`, () => {
        const errors = validateProperty({ name: 'field', type });
        expect(errors.some((e) => e.message.includes('Invalid type'))).to.equal(false);
      });
    }

    // `manyToMany` survives in aurora-2.0.json but is NOT a Drizzle column
    // builder, so `catalyst generate` rejects it at load time. Accepting it here
    // would let a sheet author push a YAML that only breaks on the next generate.
    it('errors for manyToMany, which the generator rejects', () => {
      const errors = validateProperty({ name: 'roles', type: 'manyToMany' });
      expect(errors.some((e) => e.message.includes('Invalid type'))).to.equal(true);
    });

    // Guards the OTHER direction: a test that only checks acceptance stays green
    // if a non-PropertyType key ever lands in DRIZZLE_COLUMNS and silently
    // widens the gate. This pins the vocabulary to exactly the contract.
    it('accepts exactly the canonical vocabulary, nothing more', () => {
      expect([...VALID_PROPERTY_TYPES].sort()).to.deep.equal([...CANONICAL_TYPES].sort());
    });

    it('errors for an invalid array element type', () => {
      const errors = validateProperty({
        arrayOptions: { type: 'relatonship' },
        name: 'tags',
        type: 'array',
      });
      expect(errors.some((e) => e.message.includes('Invalid array element type'))).to.equal(true);
    });

    it('accepts a valid array element type', () => {
      const errors = validateProperty({
        arrayOptions: { type: 'dateTime' },
        name: 'milestones',
        type: 'array',
      });
      expect(errors.some((e) => e.message.includes('Invalid array element type'))).to.equal(false);
    });

    it('errors when enum has no options', () => {
      const errors = validateProperty({ name: 'status', type: 'enum' });
      expect(errors.some((e) => e.message.includes('enumOptions'))).to.equal(true);
    });

    it('errors for duplicate property name with same isI18n', () => {
      const existing = new Map<string, boolean>([['email', false]]);
      const errors = validateProperty(
        { name: 'email', type: 'varchar' },
        existing,
      );
      expect(errors.some((e) => e.message.includes('Duplicate'))).to.equal(true);
    });

    it('allows duplicate property name with different isI18n', () => {
      const existing = new Map<string, boolean>([['name', false]]);
      const errors = validateProperty(
        { isI18n: true, name: 'name', type: 'varchar' },
        existing,
      );
      expect(errors.some((e) => e.message.includes('Duplicate'))).to.equal(false);
    });

    it('warns for non-camelCase property name', () => {
      const errors = validateProperty({
        name: 'MyField',
        type: 'varchar',
      } as AuroraProperty);
      expect(errors.some((e) => e.severity === 'warning' && e.message.includes('camelCase'))).to.equal(true);
    });

    it('warns for varchar without maxLength', () => {
      const errors = validateProperty({ name: 'name', type: 'varchar' });
      expect(errors.some((e) => e.severity === 'warning' && e.message.includes('maxLength'))).to.equal(true);
    });

    it('warns for decimal without decimals', () => {
      const errors = validateProperty({ name: 'price', type: 'decimal' });
      expect(errors.some((e) => e.severity === 'warning' && e.message.includes('decimals'))).to.equal(true);
    });
  });

  describe('validateSheetData', () => {
    it('passes for valid sheet data', () => {
      const data: ModuleSheetData = {
        metadata: {
          aggregateName: 'User',
          boundedContextName: 'iam',
          description: '',
          hasAuditing: '',
          hasOAuth: '',
          hasTenant: '',
          moduleName: 'user',
          moduleNames: 'users',
          outlineIcon: '',
          solidIcon: '',
          version: '0.0.1',
        },
        pivots: [],
        properties: [makeEmptySheetRow({ name: 'id', primaryKey: CHECKMARK, type: 'id' })],
      };
      const result = validateSheetData(data);
      expect(result.isValid).to.equal(true);
    });

    it('fails when moduleName is missing', () => {
      const data: ModuleSheetData = {
        metadata: {
          aggregateName: 'User',
          boundedContextName: 'iam',
          description: '',
          hasAuditing: '',
          hasOAuth: '',
          hasTenant: '',
          moduleName: '',
          moduleNames: 'users',
          outlineIcon: '',
          solidIcon: '',
          version: '0.0.1',
        },
        pivots: [],
        properties: [makeEmptySheetRow({ name: 'id', type: 'id' })],
      };
      const result = validateSheetData(data);
      expect(result.isValid).to.equal(false);
      expect(result.errors.some((e) => e.field === 'metadata.moduleName')).to.equal(true);
    });

    it('fails when aggregateName is missing', () => {
      const data: ModuleSheetData = {
        metadata: {
          aggregateName: '',
          boundedContextName: 'iam',
          description: '',
          hasAuditing: '',
          hasOAuth: '',
          hasTenant: '',
          moduleName: 'user',
          moduleNames: 'users',
          outlineIcon: '',
          solidIcon: '',
          version: '0.0.1',
        },
        pivots: [],
        properties: [makeEmptySheetRow({ name: 'id', type: 'id' })],
      };
      const result = validateSheetData(data);
      expect(result.isValid).to.equal(false);
    });

    it('fails when properties are empty', () => {
      const data: ModuleSheetData = {
        metadata: {
          aggregateName: 'User',
          boundedContextName: 'iam',
          description: '',
          hasAuditing: '',
          hasOAuth: '',
          hasTenant: '',
          moduleName: 'user',
          moduleNames: 'users',
          outlineIcon: '',
          solidIcon: '',
          version: '0.0.1',
        },
        pivots: [],
        properties: [],
      };
      const result = validateSheetData(data);
      expect(result.isValid).to.equal(false);
    });
  });

  describe('validatePropertyRow', () => {
    it('returns no errors for valid row', () => {
      const errors = validatePropertyRow(
        makeEmptySheetRow({ name: 'id', type: 'id' }),
      );
      const onlyErrors = errors.filter((e) => e.severity === 'error');
      expect(onlyErrors).to.have.length(0);
    });

    it('errors when name is missing', () => {
      const errors = validatePropertyRow(
        makeEmptySheetRow({ type: 'varchar' }),
      );
      expect(errors.some((e) => e.message.includes('name is required'))).to.equal(true);
    });

    it('errors when type is missing', () => {
      const errors = validatePropertyRow(
        makeEmptySheetRow({ name: 'field' }),
      );
      expect(errors.some((e) => e.message.includes('Type is required'))).to.equal(true);
    });

    it('accepts every canonical type in a row', () => {
      for (const type of CANONICAL_TYPES) {
        const errors = validatePropertyRow(makeEmptySheetRow({ name: 'field', type }));
        expect(
          errors.some((e) => e.message.includes('Invalid type')),
          `row type "${type}" should be accepted`,
        ).to.equal(false);
      }
    });

    it('errors for an invalid row type', () => {
      const errors = validatePropertyRow(makeEmptySheetRow({ name: 'field', type: 'notAType' }));
      expect(errors.some((e) => e.message.includes('Invalid type'))).to.equal(true);
    });

    it('errors for an invalid array element type in a row', () => {
      const errors = validatePropertyRow(
        makeEmptySheetRow({ 'arrayOptions.type': 'notAType', name: 'tags', type: 'array' }),
      );
      expect(errors.some((e) => e.message.includes('Invalid array element type'))).to.equal(true);
    });

    it('warns for non-camelCase name', () => {
      const errors = validatePropertyRow(
        makeEmptySheetRow({ name: 'BadName', type: 'varchar' }),
      );
      expect(errors.some((e) => e.severity === 'warning' && e.message.includes('camelCase'))).to.equal(true);
    });

    it('errors for duplicate name with same isI18n', () => {
      const existing = new Map<string, boolean>([['email', false]]);
      const errors = validatePropertyRow(
        makeEmptySheetRow({ name: 'email', type: 'varchar' }),
        existing,
      );
      expect(errors.some((e) => e.message.includes('Duplicate'))).to.equal(true);
    });

    it('allows duplicate name with different isI18n', () => {
      const existing = new Map<string, boolean>([['name', false]]);
      const errors = validatePropertyRow(
        makeEmptySheetRow({ isI18n: CHECKMARK, name: 'name', type: 'varchar' }),
        existing,
      );
      expect(errors.some((e) => e.message.includes('Duplicate'))).to.equal(false);
    });
  });

  describe('formatValidationResult', () => {
    it('shows "Validation passed" when valid', () => {
      const result = formatValidationResult({
        errors: [],
        isValid: true,
        warnings: [],
      });
      expect(result).to.contain('Validation passed');
    });

    it('shows "Validation failed" when invalid', () => {
      const result = formatValidationResult({
        errors: [
          { field: 'name', message: 'Name is required', severity: 'error' },
        ],
        isValid: false,
        warnings: [],
      });
      expect(result).to.contain('Validation failed');
      expect(result).to.contain('Errors:');
      expect(result).to.contain('Name is required');
    });

    it('formats warnings correctly', () => {
      const result = formatValidationResult({
        errors: [],
        isValid: true,
        warnings: [
          { field: 'name', message: 'Should be camelCase', severity: 'warning' },
        ],
      });
      expect(result).to.contain('Warnings:');
      expect(result).to.contain('Should be camelCase');
    });

    it('formats both errors and warnings', () => {
      const result = formatValidationResult({
        errors: [
          { field: 'type', message: 'Type is required', severity: 'error' },
        ],
        isValid: false,
        warnings: [
          { field: 'name', message: 'Should be camelCase', severity: 'warning' },
        ],
      });
      expect(result).to.contain('Errors:');
      expect(result).to.contain('Warnings:');
    });
  });

  // A single sheet row can independently tick the `readonly` and `createOnly`
  // checkbox columns, or the `createOnly` box on a row that is a relationship
  // or the primary key — nothing under validators/ used to know the loader's
  // rejection rules for these, so a pull wrote a YAML that `catalyst
  // generate` would refuse forever. These mirror `schema-loader.ts`'s
  // `validateAndNormalizePropertyFlags` single-row-expressible rules.
  describe('validateCreateOnlyRowCombination', () => {
    it('errors when readOnly and createOnly are both set on the same row', () => {
      const errors = validateCreateOnlyRowCombination({
        createOnly: true,
        name: 'code',
        readOnly: true,
        type: 'varchar',
      });

      expect(errors).to.have.lengthOf(1);
      expect(errors[0].severity).to.equal('error');
      expect(errors[0].message).to.include('createOnly');
      expect(errors[0].message).to.include('readOnly');
    });

    it('errors when createOnly is set on a relationship-typed row', () => {
      const errors = validateCreateOnlyRowCombination({
        createOnly: true,
        name: 'tags',
        type: 'relationship',
      });

      expect(errors).to.have.lengthOf(1);
      expect(errors[0].message).to.include('relationship');
    });

    it('errors when createOnly is set on the primary key row', () => {
      const errors = validateCreateOnlyRowCombination({
        createOnly: true,
        name: 'id',
        primaryKey: true,
        type: 'id',
      });

      expect(errors).to.have.lengthOf(1);
      expect(errors[0].message).to.include('primary key');
    });

    it('is unaffected by createOnly alone on a plain scalar row', () => {
      const errors = validateCreateOnlyRowCombination({
        createOnly: true,
        name: 'code',
        type: 'varchar',
      });

      expect(errors).to.have.lengthOf(0);
    });

    it('is unaffected when neither readOnly nor createOnly is set', () => {
      const errors = validateCreateOnlyRowCombination({
        name: 'code',
        type: 'varchar',
      });

      expect(errors).to.have.lengthOf(0);
    });
  });
});
