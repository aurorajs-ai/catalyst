import { expect } from 'chai';

import type { AuroraProperty } from '../../../src/sheets/domain/types.js';

import { CHECKMARK } from '../../../src/sheets/domain/types.js';
import { mergeProperties } from '../../../src/sheets/sync/sheet-to-yaml.js';
import { sheetRowToProperty } from '../../../src/sheets/transformers/property-transformer.js';

function fromSheet(cells: Record<string, string>): AuroraProperty {
  return sheetRowToProperty({
    ...(Object.fromEntries(
      Object.entries(cells),
    ) as unknown as Parameters<typeof sheetRowToProperty>[0]),
  });
}

describe('sheet-to-yaml', () => {
  describe('mergeProperties', () => {
    const existing: AuroraProperty = {
      indexName: 'production_order_code_uq',
      name: 'code',
      readonly: true,
      type: 'varchar',
      unsigned: true,
    };

    it('keeps a flag the sheet still ticks', () => {
      const merged = mergeProperties(
        existing,
        fromSheet({ name: 'code', readonly: CHECKMARK, type: 'varchar' }),
        ['name', 'type', 'readonly'],
      );
      expect(merged.readonly).to.equal(true);
    });

    // Un-ticking a checkbox is an edit, not silence: if the column exists and the
    // cell is empty, the user removed the flag and the YAML must follow. Without
    // this the sheet can only ever ADD these keys, never remove them.
    it('drops a flag the sheet cleared', () => {
      const merged = mergeProperties(
        existing,
        fromSheet({ name: 'code', type: 'varchar' }),
        ['name', 'type', 'readonly', 'unsigned'],
      );
      expect(merged.readonly).to.equal(undefined);
      expect(merged.unsigned).to.equal(undefined);
    });

    it('drops an indexName the sheet cleared', () => {
      const merged = mergeProperties(
        existing,
        fromSheet({ name: 'code', type: 'varchar' }),
        ['name', 'type', 'indexName'],
      );
      expect(merged.indexName).to.equal(undefined);
    });

    // The sheet cannot speak about a column it does not have: silence there means
    // "not my business", so the YAML value survives untouched.
    it('preserves keys whose column the sheet lacks', () => {
      const merged = mergeProperties(
        existing,
        fromSheet({ name: 'code', type: 'varchar' }),
        ['name', 'type'],
      );
      expect(merged.readonly).to.equal(true);
      expect(merged.unsigned).to.equal(true);
      expect(merged.indexName).to.equal('production_order_code_uq');
    });


    // A column controls EVERY field it can carry, or the edit is silently lost.
    // `values` carries enum options AND a decimal's precision/scale; the length
    // column carries a varchar's maxLength, a char's length, and an array
    // element's maxLength. The map used to name one field per header, and the
    // header key for the length column ('maxLength') did not even match the
    // column name ('maxLength/length'), so no length edit ever reached the YAML.
    it('applies an edited precision and scale from the values column', () => {
      const merged = mergeProperties(
        { decimals: [10, 2], name: 'price', type: 'decimal' },
        fromSheet({ name: 'price', type: 'decimal', values: '12, 4' }),
        ['name', 'type', 'values'],
      );
      expect(merged.decimals).to.deep.equal([12, 4]);
    });

    it('applies an edited maxLength from the length column', () => {
      const merged = mergeProperties(
        { maxLength: 128, name: 'email', type: 'varchar' },
        fromSheet({ 'maxLength/length': '255', name: 'email', type: 'varchar' }),
        ['name', 'type', 'maxLength/length'],
      );
      expect(merged.maxLength).to.equal(255);
    });

    it('applies an edited length from the length column for a char', () => {
      const merged = mergeProperties(
        { length: 2, name: 'iso', type: 'char' },
        fromSheet({ 'maxLength/length': '3', name: 'iso', type: 'char' }),
        ['name', 'type', 'maxLength/length'],
      );
      expect(merged.length).to.equal(3);
    });

    it('applies an edited element length for an array', () => {
      const merged = mergeProperties(
        {
          arrayOptions: { maxLength: 64, type: 'varchar' },
          name: 'tags',
          type: 'array',
        },
        fromSheet({
          'maxLength/length': '128',
          name: 'tags',
          subtype: 'varchar',
          type: 'array',
        }),
        ['name', 'type', 'subtype', 'maxLength/length'],
      );
      expect(merged.arrayOptions).to.deep.equal({ maxLength: 128, type: 'varchar' });
    });

    it('takes a new indexFields list from the sheet', () => {
      const merged = mergeProperties(
        existing,
        fromSheet({ indexFields: 'tenantId,code', name: 'code', type: 'varchar' }),
        ['name', 'type', 'indexFields'],
      );
      expect(merged.indexFields).to.deep.equal(['tenantId', 'code']);
    });
  });
});
