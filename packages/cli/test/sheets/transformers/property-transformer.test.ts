import { expect } from 'chai';

import type { AuroraProperty } from '../../../src/sheets/domain/types.js';

import { CHECKMARK } from '../../../src/sheets/domain/types.js';
import {
  propertiesToSheetValues,
  propertyToSheetRow,
  sheetRowToProperty,
  sheetValuesToProperties,
} from '../../../src/sheets/transformers/property-transformer.js';

describe('property-transformer', () => {
  describe('propertyToSheetRow', () => {
    it('converts a simple id property', () => {
      const prop: AuroraProperty = {
        name: 'id',
        primaryKey: true,
        type: 'id',
      };
      const row = propertyToSheetRow(prop);
      expect(row.name).to.equal('id');
      expect(row.type).to.equal('id');
      expect(row.primaryKey).to.equal(CHECKMARK);
      expect(row.nullable).to.equal('');
    });

    it('converts a varchar property', () => {
      const prop: AuroraProperty = {
        maxLength: 255,
        name: 'email',
        nullable: true,
        type: 'varchar',
      };
      const row = propertyToSheetRow(prop);
      expect(row.name).to.equal('email');
      expect(row.type).to.equal('varchar');
      expect(row['maxLength/length']).to.equal('255');
      expect(row.nullable).to.equal(CHECKMARK);
    });

    it('converts an enum property', () => {
      const prop: AuroraProperty = {
        enumOptions: ['ACTIVE', 'INACTIVE', 'PENDING'],
        name: 'status',
        type: 'enum',
      };
      const row = propertyToSheetRow(prop);
      expect(row.type).to.equal('enum');
      expect(row.enumOptions).to.equal('ACTIVE,INACTIVE,PENDING');
      expect(row.values).to.equal('ACTIVE, INACTIVE, PENDING');
    });

    it('converts an array property', () => {
      const prop: AuroraProperty = {
        arrayOptions: {
          enumOptions: ['READ', 'WRITE'],
          type: 'enum',
        },
        name: 'permissions',
        type: 'array',
      };
      const row = propertyToSheetRow(prop);
      expect(row.type).to.equal('array');
      expect(row.subtype).to.equal('enum');
      expect(row['arrayOptions.type']).to.equal('enum');
      expect(row.values).to.equal('READ, WRITE');
    });

    it('converts a decimal property', () => {
      const prop: AuroraProperty = {
        decimals: [10, 2],
        name: 'price',
        type: 'decimal',
      };
      const row = propertyToSheetRow(prop);
      expect(row.type).to.equal('decimal');
      expect(row.decimals).to.equal('10,2');
      expect(row.values).to.equal('10, 2');
    });

    it('converts a relationship property', () => {
      const prop: AuroraProperty = {
        name: 'userId',
        relationship: {
          aggregateName: 'User',
          modulePath: 'iam/user',
          type: 'many-to-one',
        },
        type: 'id',
      };
      const row = propertyToSheetRow(prop);
      expect(row.relationship).to.equal('N:1');
      expect(row['rel.type']).to.equal('many-to-one');
      expect(row['rel.aggregateName']).to.equal('User');
      expect(row['rel.modulePath']).to.equal('iam/user');
      expect(row.master).to.equal('user');
    });

    it('converts boolean fields correctly', () => {
      const prop: AuroraProperty = {
        autoIncrement: true,
        isI18n: true,
        name: 'id',
        nullable: true,
        primaryKey: true,
        type: 'int',
      };
      const row = propertyToSheetRow(prop);
      expect(row.primaryKey).to.equal(CHECKMARK);
      expect(row.nullable).to.equal(CHECKMARK);
      expect(row.autoIncrement).to.equal(CHECKMARK);
      expect(row.isI18n).to.equal(CHECKMARK);
    });

    it('sets boolean fields to empty when false or undefined', () => {
      const prop: AuroraProperty = {
        name: 'name',
        type: 'varchar',
      };
      const row = propertyToSheetRow(prop);
      expect(row.primaryKey).to.equal('');
      expect(row.nullable).to.equal('');
      expect(row.autoIncrement).to.equal('');
      expect(row.isI18n).to.equal('');
    });

    it('converts char property with length', () => {
      const prop: AuroraProperty = {
        length: 2,
        name: 'countryCode',
        type: 'char',
      };
      const row = propertyToSheetRow(prop);
      expect(row['maxLength/length']).to.equal('2');
    });
  });

  describe('sheetRowToProperty', () => {
    it('converts a simple id row', () => {
      const row = propertyToSheetRow({
        name: 'id',
        primaryKey: true,
        type: 'id',
      });
      const prop = sheetRowToProperty(row);
      expect(prop.name).to.equal('id');
      expect(prop.type).to.equal('id');
      expect(prop.primaryKey).to.equal(true);
    });

    it('converts nullable field', () => {
      const row = propertyToSheetRow({
        name: 'email',
        nullable: true,
        type: 'varchar',
      });
      const prop = sheetRowToProperty(row);
      expect(prop.nullable).to.equal(true);
    });

    it('converts enum from values column', () => {
      const row = propertyToSheetRow({
        enumOptions: ['ACTIVE', 'INACTIVE'],
        name: 'status',
        type: 'enum',
      });
      const prop = sheetRowToProperty(row);
      expect(prop.type).to.equal('enum');
      expect(prop.enumOptions).to.deep.equal(['ACTIVE', 'INACTIVE']);
    });

    it('converts decimal from values column', () => {
      const row = propertyToSheetRow({
        decimals: [10, 2],
        name: 'price',
        type: 'decimal',
      });
      const prop = sheetRowToProperty(row);
      expect(prop.type).to.equal('decimal');
      expect(prop.decimals).to.deep.equal([10, 2]);
    });

    it('converts relationship from row', () => {
      const row = propertyToSheetRow({
        name: 'userId',
        relationship: {
          aggregateName: 'User',
          modulePath: 'iam/user',
          type: 'many-to-one',
        },
        type: 'id',
      });
      const prop = sheetRowToProperty(row);
      expect(prop.relationship).to.exist;
      expect(prop.relationship!.type).to.equal('many-to-one');
      expect(prop.relationship!.aggregateName).to.equal('User');
      expect(prop.relationship!.modulePath).to.equal('iam/user');
    });

    it('converts array property with subtype', () => {
      const row = propertyToSheetRow({
        arrayOptions: {
          enumOptions: ['READ', 'WRITE'],
          maxLength: 50,
          type: 'enum',
        },
        name: 'permissions',
        type: 'array',
      });
      const prop = sheetRowToProperty(row);
      expect(prop.type).to.equal('array');
      expect(prop.arrayOptions).to.exist;
      expect(prop.arrayOptions!.type).to.equal('enum');
      expect(prop.arrayOptions!.maxLength).to.equal(50);
      expect(prop.arrayOptions!.enumOptions).to.deep.equal(['READ', 'WRITE']);
    });

    it('parses defaultValue correctly', () => {
      const row = propertyToSheetRow({
        defaultValue: true,
        name: 'isActive',
        type: 'boolean',
      });
      const prop = sheetRowToProperty(row);
      expect(prop.defaultValue).to.equal(true);
    });

    it('parses description and example', () => {
      const row = propertyToSheetRow({
        description: 'User email address',
        example: 'test@example.com',
        name: 'email',
        type: 'varchar',
      });
      const prop = sheetRowToProperty(row);
      expect(prop.description).to.equal('User email address');
      expect(prop.example).to.equal('test@example.com');
    });
  });

  describe('round-trip', () => {
    it('preserves simple property through round-trip', () => {
      const original: AuroraProperty = {
        name: 'id',
        primaryKey: true,
        type: 'id',
      };
      const row = propertyToSheetRow(original);
      const result = sheetRowToProperty(row);
      expect(result.name).to.equal(original.name);
      expect(result.type).to.equal(original.type);
      expect(result.primaryKey).to.equal(original.primaryKey);
    });

    it('preserves enum property through round-trip', () => {
      const original: AuroraProperty = {
        enumOptions: ['ACTIVE', 'INACTIVE'],
        name: 'status',
        type: 'enum',
      };
      const row = propertyToSheetRow(original);
      const result = sheetRowToProperty(row);
      expect(result.enumOptions).to.deep.equal(original.enumOptions);
    });

    it('preserves relationship through round-trip', () => {
      const original: AuroraProperty = {
        name: 'countryId',
        relationship: {
          aggregateName: 'Country',
          modulePath: 'common/country',
          type: 'many-to-one',
        },
        type: 'id',
      };
      const row = propertyToSheetRow(original);
      const result = sheetRowToProperty(row);
      expect(result.relationship!.type).to.equal(original.relationship!.type);
      expect(result.relationship!.aggregateName).to.equal(
        original.relationship!.aggregateName,
      );
      expect(result.relationship!.modulePath).to.equal(
        original.relationship!.modulePath,
      );
    });
  });

  describe('propertiesToSheetValues', () => {
    it('returns 2D array with headers as first row', () => {
      const props: AuroraProperty[] = [
        { name: 'id', primaryKey: true, type: 'id' },
        { name: 'name', type: 'varchar' },
      ];
      const values = propertiesToSheetValues(props);
      expect(values).to.have.length(3);
      expect(values[0][0]).to.equal('name');
      expect(values[0][1]).to.equal('type');
    });

    it('returns only headers for empty properties', () => {
      const values = propertiesToSheetValues([]);
      expect(values).to.have.length(1);
    });
  });

  describe('sheetValuesToProperties', () => {
    it('parses 2D array back to properties', () => {
      const props: AuroraProperty[] = [
        { name: 'id', primaryKey: true, type: 'id' },
        { name: 'email', nullable: true, type: 'varchar' },
      ];
      const values = propertiesToSheetValues(props);
      const result = sheetValuesToProperties(values);
      expect(result).to.have.length(2);
      expect(result[0].name).to.equal('id');
      expect(result[1].name).to.equal('email');
    });

    it('skips empty rows', () => {
      const values = [
        ['name', 'type'],
        ['id', 'id'],
        ['', ''],
        ['email', 'varchar'],
      ];
      const result = sheetValuesToProperties(values);
      expect(result).to.have.length(2);
    });

    it('returns empty array when less than 2 rows', () => {
      expect(sheetValuesToProperties([])).to.have.length(0);
      expect(sheetValuesToProperties([['name', 'type']])).to.have.length(0);
    });
  });
});
