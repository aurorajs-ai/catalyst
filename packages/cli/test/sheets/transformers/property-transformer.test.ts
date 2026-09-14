import { expect } from 'chai';

import type { AuroraProperty, SheetPropertyRow } from '../../../src/sheets/domain/types.js';

import { CHECKMARK, PROPERTY_HEADERS } from '../../../src/sheets/domain/types.js';
import {
  normalizeDeprecatedReadonlyKey,
  propertiesToSheetValues,
  propertyToSheetRow,
  sheetRowToProperty,
  sheetValuesToProperties,
} from '../../../src/sheets/transformers/property-transformer.js';


function makeRow(overrides: Partial<SheetPropertyRow>): SheetPropertyRow {
  const empty = Object.fromEntries(
    PROPERTY_HEADERS.map((header) => [header, '']),
  ) as unknown as SheetPropertyRow;
  return { ...empty, ...overrides };
}

describe('property-transformer', () => {
  // These four keys are part of the YAML property contract (aurora-2.0.json) and
  // were missing from the sheet: 14 `readonly`, 43 `unsigned`, 67 `indexName` and
  // 3 `indexFields` declarations across the repo were invisible in the spreadsheet.
  describe('columns that carry the whole property contract', () => {
    it('declares the four keys as sheet columns', () => {
      for (const header of ['readonly', 'unsigned', 'indexName', 'indexFields']) {
        expect(PROPERTY_HEADERS, `missing header "${header}"`).to.include(header);
      }
    });

    it('writes readOnly and unsigned as checkmarks', () => {
      const row = propertyToSheetRow({
        name: 'code',
        readOnly: true,
        type: 'varchar',
        unsigned: true,
      });
      expect(row.readonly).to.equal(CHECKMARK);
      expect(row.unsigned).to.equal(CHECKMARK);
    });

    it('leaves readonly and unsigned empty when absent', () => {
      const row = propertyToSheetRow({ name: 'code', type: 'varchar' });
      expect(row.readonly).to.equal('');
      expect(row.unsigned).to.equal('');
    });

    it('writes indexName and indexFields', () => {
      const row = propertyToSheetRow({
        index: 'unique',
        indexFields: ['tenantId', 'code'],
        indexName: 'production_order_code_uq',
        name: 'code',
        type: 'varchar',
      });
      expect(row.indexName).to.equal('production_order_code_uq');
      expect(row.indexFields).to.equal('tenantId,code');
    });

    it('reads the four keys back from a row', () => {
      const prop = sheetRowToProperty(
        makeRow({
          indexFields: 'tenantId,code',
          indexName: 'production_order_code_uq',
          name: 'code',
          readonly: CHECKMARK,
          type: 'varchar',
          unsigned: CHECKMARK,
        }),
      );
      expect(prop.readOnly).to.equal(true);
      expect(prop.unsigned).to.equal(true);
      expect(prop.indexName).to.equal('production_order_code_uq');
      expect(prop.indexFields).to.deep.equal(['tenantId', 'code']);
    });

    it('omits the four keys when the cells are empty', () => {
      const prop = sheetRowToProperty(makeRow({ name: 'code', type: 'varchar' }));
      expect(prop.readOnly).to.equal(undefined);
      expect(prop.unsigned).to.equal(undefined);
      expect(prop.indexName).to.equal(undefined);
      expect(prop.indexFields).to.equal(undefined);
    });

    it('writes createOnly as a checkmark', () => {
      const row = propertyToSheetRow({ createOnly: true, name: 'code', type: 'varchar' });
      expect(row.createOnly).to.equal(CHECKMARK);
    });

    it('leaves createOnly empty when absent', () => {
      const row = propertyToSheetRow({ name: 'code', type: 'varchar' });
      expect(row.createOnly).to.equal('');
    });

    it('reads createOnly back from a row', () => {
      const prop = sheetRowToProperty(
        makeRow({ createOnly: CHECKMARK, name: 'code', type: 'varchar' }),
      );
      expect(prop.createOnly).to.equal(true);
    });

    it('omits createOnly when the cell is empty', () => {
      const prop = sheetRowToProperty(makeRow({ name: 'code', type: 'varchar' }));
      expect(prop.createOnly).to.equal(undefined);
    });

    // An array of enums needs no column of its own: `type` says array, `subtype`
    // says enum, and `values` carries the options — the same column an ordinary
    // enum uses. Only 2 of the 26 arrays in the repo declare the options at all.
    it('round-trips an array of enums without an arrayOptions.enumOptions column', () => {
      const prop: AuroraProperty = {
        arrayOptions: { enumOptions: ['READ', 'WRITE'], type: 'enum' },
        name: 'permissions',
        nullable: false,
        type: 'array',
      };
      const row = propertyToSheetRow(prop);
      expect(row.subtype).to.equal('enum');
      expect(row.values).to.equal('READ, WRITE');

      // Exactly the cells a pruned sheet has: no arrayOptions.* enum column.
      const back = sheetRowToProperty(
        makeRow({
          name: 'permissions',
          subtype: 'enum',
          type: 'array',
          values: 'READ, WRITE',
        }),
      );
      expect(back.arrayOptions).to.deep.equal({
        enumOptions: ['READ', 'WRITE'],
        type: 'enum',
      });
    });

    // For an array the length column belongs to the ELEMENT: the property's own
    // `maxLength` never reaches the column anyway, because `DRIZZLE_COLUMNS.array`
    // builds the inner column with `maxLength: opts.maxLength`. No array in the
    // repo declares both, so one column carries it without ambiguity.
    it('carries the array element maxLength in the length column', () => {
      const row = propertyToSheetRow({
        arrayOptions: { maxLength: 64, type: 'varchar' },
        name: 'codes',
        type: 'array',
      });
      expect(row['maxLength/length']).to.equal('64');
    });

    it('reads the array element maxLength from the length column', () => {
      const back = sheetRowToProperty(
        makeRow({
          'maxLength/length': '64',
          name: 'codes',
          subtype: 'varchar',
          type: 'array',
        }),
      );
      expect(back.arrayOptions).to.deep.equal({ maxLength: 64, type: 'varchar' });
      expect(back.maxLength).to.equal(undefined);
    });

    it('round-trips an array of sized varchars', () => {
      const prop: AuroraProperty = {
        arrayOptions: { maxLength: 64, type: 'varchar' },
        name: 'tags',
        nullable: true,
        type: 'array',
      };
      const row = propertyToSheetRow(prop);
      const back = sheetRowToProperty(
        makeRow({
          'maxLength/length': row['maxLength/length'],
          name: 'tags',
          nullable: row.nullable,
          subtype: row.subtype,
          type: 'array',
        }),
      );
      expect(back.arrayOptions).to.deep.equal(prop.arrayOptions);
    });

    it('leaves the length column to the property itself when it is not an array', () => {
      expect(
        propertyToSheetRow({ maxLength: 255, name: 'email', type: 'varchar' })[
          'maxLength/length'
        ],
      ).to.equal('255');
      expect(
        propertyToSheetRow({ length: 2, name: 'iso', type: 'char' })['maxLength/length'],
      ).to.equal('2');

      const varchar = sheetRowToProperty(
        makeRow({ 'maxLength/length': '255', name: 'email', type: 'varchar' }),
      );
      expect(varchar.maxLength).to.equal(255);

      const char = sheetRowToProperty(
        makeRow({ 'maxLength/length': '2', name: 'iso', type: 'char' }),
      );
      expect(char.length).to.equal(2);
    });

    // `rel.type` is the renamed `relationship` column, so it holds the short form.
    it('writes the short form of the relation type', () => {
      const row = propertyToSheetRow({
        name: 'roleId',
        relationship: {
          aggregateName: 'IamRole',
          modulePath: 'iam/role',
          type: 'many-to-one',
        },
        type: 'relationship',
      });
      expect(row['rel.type']).to.equal('N:1');
    });

    it('reads the short form from the renamed column', () => {
      const back = sheetRowToProperty(
        makeRow({
          name: 'roleId',
          'rel.aggregateName': 'IamRole',
          'rel.modulePath': 'iam/role',
          'rel.type': 'N:1',
          type: 'relationship',
        }),
      );
      expect(back.relationship?.type).to.equal('many-to-one');
    });

    // A sheet the push has not renamed yet still holds the long form there.
    it('still reads the long form from an un-renamed sheet', () => {
      const back = sheetRowToProperty(
        makeRow({
          name: 'roleId',
          'rel.aggregateName': 'IamRole',
          'rel.modulePath': 'iam/role',
          'rel.type': 'many-to-many',
          type: 'relationship',
        }),
      );
      expect(back.relationship?.type).to.equal('many-to-many');
    });

    // Precision and scale ARE a length: how many digits the SQL column holds and
    // how many of them are decimals. `values` is for a list of allowed values.
    it('writes precision and scale in the length column', () => {
      const row = propertyToSheetRow({
        decimals: [10, 4],
        name: 'quantity',
        type: 'decimal',
      });
      expect(row.length).to.equal('10,4');
      expect(row.values).to.equal('');
    });

    it('reads precision and scale back from the length column', () => {
      const back = sheetRowToProperty(
        makeRow({ length: '10,4', name: 'quantity', type: 'decimal' }),
      );
      expect(back.decimals).to.deep.equal([10, 4]);
      expect(back.maxLength).to.equal(undefined);
    });

    it('round-trips a decimal', () => {
      const prop: AuroraProperty = {
        decimals: [12, 2],
        name: 'unitPrice',
        nullable: false,
        type: 'decimal',
      };
      const row = propertyToSheetRow(prop);
      const back = sheetRowToProperty(
        makeRow({ length: row.length, name: 'unitPrice', type: 'decimal' }),
      );
      expect(back.decimals).to.deep.equal([12, 2]);
    });

    // A sheet the push has not migrated yet still holds the pair in `values`.
    it('still reads precision and scale from the values column', () => {
      const back = sheetRowToProperty(
        makeRow({ name: 'quantity', type: 'decimal', values: '10, 4' }),
      );
      expect(back.decimals).to.deep.equal([10, 4]);
    });

    it('writes the widget type', () => {
      const row = propertyToSheetRow({
        name: 'status',
        type: 'enum',
        widget: { type: 'select' },
      });
      expect(row['widget.type']).to.equal('select');
    });

    // A free-text cell on purpose: `monaco-editor` and
    // `async-search-multiple-select` are in use and are NOT in the enum the
    // published JSON schema lists.
    it('writes a widget type the published enum does not list', () => {
      const row = propertyToSheetRow({
        name: 'script',
        type: 'text',
        widget: { type: 'monaco-editor' },
      });
      expect(row['widget.type']).to.equal('monaco-editor');
    });

    it('reads the widget type back', () => {
      const back = sheetRowToProperty(
        makeRow({ name: 'status', type: 'enum', 'widget.type': 'select' }),
      );
      expect(back.widget).to.deep.equal({ type: 'select' });
    });

    it('builds no widget from an empty cell', () => {
      const back = sheetRowToProperty(makeRow({ name: 'status', type: 'enum' }));
      expect(back.widget).to.equal(undefined);
    });

    it('survives a full round trip', () => {
      const prop: AuroraProperty = {
        indexFields: ['tenantId', 'code'],
        indexName: 'production_order_code_uq',
        name: 'code',
        nullable: false,
        readOnly: true,
        type: 'varchar',
        unsigned: true,
      };
      const back = sheetRowToProperty(propertyToSheetRow(prop));
      expect(back.readOnly).to.equal(true);
      expect(back.unsigned).to.equal(true);
      expect(back.indexName).to.equal(prop.indexName);
      expect(back.indexFields).to.deep.equal(prop.indexFields);
    });
  });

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
      // The pair lives in the length column now. `decimals` is the retired
      // column, still written for a sheet the push has not migrated yet.
      expect(row.length).to.equal('10,2');
      expect(row.decimals).to.equal('10,2');
      expect(row.values).to.equal('');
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
      // Both hold the short form now: `rel.type` is the renamed `relationship`
      // column, and the old name stays filled for sheets not yet renamed.
      expect(row.relationship).to.equal('N:1');
      expect(row['rel.type']).to.equal('N:1');
      expect(row['rel.aggregateName']).to.equal('User');
      expect(row['rel.modulePath']).to.equal('iam/user');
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

  describe('normalizeDeprecatedReadonlyKey (add-create-only-property-semantics)', () => {
    // The sheets sync parses YAML directly with `jsYaml.load` and never calls
    // `loadSchema`, so a raw property object here can still carry the
    // deprecated `readonly` key even though `AuroraProperty` only declares
    // `readOnly` — this is the boundary that normalizes it before anything
    // else (propertyToSheetRow, mergeProperties) reads the property.
    it('moves a property-only "readonly" key to the canonical "readOnly" and deletes the legacy one', () => {
      const properties = [
        { name: 'code', readonly: true, type: 'varchar' } as unknown as AuroraProperty,
      ];

      normalizeDeprecatedReadonlyKey(properties);

      expect(properties[0].readOnly).to.equal(true);
      expect((properties[0] as unknown as Record<string, unknown>).readonly).to.equal(undefined);
    });

    it('leaves a property already using the canonical "readOnly" key untouched', () => {
      const properties: AuroraProperty[] = [
        { name: 'code', readOnly: true, type: 'varchar' },
      ];

      normalizeDeprecatedReadonlyKey(properties);

      expect(properties[0].readOnly).to.equal(true);
    });

    it('leaves a property with neither key untouched', () => {
      const properties: AuroraProperty[] = [{ name: 'code', type: 'varchar' }];

      normalizeDeprecatedReadonlyKey(properties);

      expect(properties[0].readOnly).to.equal(undefined);
    });

    it('is a no-op when called with no properties (a schema with no aggregateProperties)', () => {
      expect(() => normalizeDeprecatedReadonlyKey()).to.not.throw();
    });

    // Round 4: a property declaring BOTH spellings with disagreeing values
    // must fail CLOSED — the STRICTER (true) value wins, same as the
    // runtime's own `sanitizeRecord` ("Effective readOnly value" comment,
    // `sanitize-record.function.ts`). Letting the canonical key win
    // unconditionally (the round-3 shape) silently drops a write guard the
    // author declared under the deprecated spelling.
    it('fails closed when BOTH spellings disagree: "readOnly: false" + "readonly: true" resolves to true (the stricter value)', () => {
      const properties = [
        {
          name: 'code',
          readOnly: false,
          readonly: true,
          type: 'varchar',
        } as unknown as AuroraProperty,
      ];

      normalizeDeprecatedReadonlyKey(properties);

      expect(properties[0].readOnly).to.equal(true);
      expect((properties[0] as unknown as Record<string, unknown>).readonly).to.equal(undefined);
    });

    it('fails closed the other way too: "readOnly: true" + "readonly: false" still resolves to true', () => {
      const properties = [
        {
          name: 'code',
          readOnly: true,
          readonly: false,
          type: 'varchar',
        } as unknown as AuroraProperty,
      ];

      normalizeDeprecatedReadonlyKey(properties);

      expect(properties[0].readOnly).to.equal(true);
    });

    // PUSH direction: without normalization, propertyToSheetRow only reads
    // `property.readOnly`, so a property still declared `readonly: true`
    // would render an EMPTY (unchecked) cell — reporting a read-only field as
    // writable, with no warning anywhere.
    it('push composition: after normalizing, propertyToSheetRow renders a checkmark for a property declared with the deprecated key', () => {
      const properties = [
        { name: 'code', readonly: true, type: 'varchar' } as unknown as AuroraProperty,
      ];

      normalizeDeprecatedReadonlyKey(properties);
      const row = propertyToSheetRow(properties[0]);

      expect(row.readonly).to.equal(CHECKMARK);
    });

    // PUSH direction, PIVOT property: a many-to-many property's pivot is its
    // own generated module — without recursing into
    // `relationship.pivot.aggregateProperties`, a pivot property still
    // spelled `readonly: true` renders an EMPTY (unchecked) cell, reporting a
    // frozen pivot column as writable.
    it('recurses into a many-to-many pivot and normalizes a legacy-spelled pivot property', () => {
      const properties = [
        {
          name: 'tags',
          relationship: {
            aggregateName: 'Tag',
            modulePath: 'common/tag',
            pivot: {
              aggregateName: 'IamUserTag',
              aggregateProperties: [
                { name: 'id', type: 'id' },
                {
                  name: 'assignedBy',
                  readonly: true,
                  type: 'varchar',
                } as unknown as AuroraProperty,
              ],
              boundedContextName: 'iam',
              moduleName: 'userTag',
              moduleNames: 'usersTag',
            },
            type: 'many-to-many',
          },
          type: 'relationship',
        } as unknown as AuroraProperty,
      ];

      normalizeDeprecatedReadonlyKey(properties);

      const pivotProperty = properties[0].relationship!.pivot!.aggregateProperties[1];
      expect(pivotProperty.readOnly).to.equal(true);
      expect((pivotProperty as unknown as Record<string, unknown>).readonly).to.equal(
        undefined,
      );

      const row = propertyToSheetRow(pivotProperty);
      expect(row.readonly).to.equal(CHECKMARK);
    });
  });
});
