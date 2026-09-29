import { formatRecord } from '../functions/format-record.functions.js';
import { SANITIZE_OPERATION, sanitizeRecord } from '../functions/sanitize-record.function.js';
import { FieldSchema } from '../shared/type-handler.types.js';
import { DecimalTypeHandler } from './decimal.type-handler.js';

describe('DecimalTypeHandler', () => {
  describe('format (schema-pipeline: read produces the shape write accepts)', () => {
    // Same shape as the fiscalUpdateTaxById incident: edit a record without touching the decimal.
    it('regression: a record read and re-sent unchanged passes write validation', () => {
      const schema: FieldSchema[] = [
        { name: 'percentage', type: 'decimal', nullable: false, decimals: [5, 2] },
      ];
      const stored = { percentage: '21.00' };

      const formatted = formatRecord(stored, schema);
      expect(formatted.percentage).toBe(21);

      expect(() =>
        sanitizeRecord(formatted, schema, undefined, '', [], SANITIZE_OPERATION.UPDATE),
      ).not.toThrow();
    });

    it('converts a Postgres numeric string to the number it denotes', () => {
      expect(DecimalTypeHandler.format!('40.4167754')).toBe(40.4167754);
    });

    it('converts a negative Postgres numeric string to the number it denotes', () => {
      expect(DecimalTypeHandler.format!('-74.0060000')).toBe(-74.006);
    });

    it('passes a finite number through unchanged', () => {
      expect(DecimalTypeHandler.format!(12.5)).toBe(12.5);
    });

    it('passes null and undefined through unchanged', () => {
      expect(DecimalTypeHandler.format!(null)).toBeNull();
      expect(DecimalTypeHandler.format!(undefined)).toBeUndefined();
    });

    it.each(['abc', '', ' ', 'NaN', 'Infinity', '0x1A', '1e3'])(
      'fails loudly, naming the field and the received value, for %j',
      (value) => {
        expect(() => DecimalTypeHandler.format!(value, { fieldName: 'percentage' })).toThrow(
          `percentage: expected a numeric value, got ${JSON.stringify(value)}`,
        );
      },
    );

    it.each([Number.NaN, Number.POSITIVE_INFINITY])(
      'fails loudly for the non-finite number %s',
      (value) => {
        expect(() => DecimalTypeHandler.format!(value, { fieldName: 'percentage' })).toThrow(
          /percentage: expected a numeric value, got/,
        );
      },
    );

    it('fails loudly for a non-string, non-number value (an object)', () => {
      expect(() => DecimalTypeHandler.format!({ a: 1 }, { fieldName: 'percentage' })).toThrow(
        'percentage: expected a numeric value, got {"a":1}',
      );
    });
  });

  // Pins the unchanged write side, which had no test at all before this change.
  describe('validate', () => {
    it('accepts a value within the declared precision and scale', () => {
      expect(() => DecimalTypeHandler.validate!(123.45, { decimals: [5, 2] })).not.toThrow();
    });

    // The check compares integer + decimal digits against precision, so 1234.5 (4 + 1) passes [5, 2].
    it('rejects a value exceeding the declared precision', () => {
      expect(() => DecimalTypeHandler.validate!(12345.6, { decimals: [5, 2] })).toThrow(
        /exceeds precision of 5 digits/,
      );
    });

    it('rejects a value exceeding the declared scale', () => {
      expect(() => DecimalTypeHandler.validate!(1.234, { decimals: [5, 2] })).toThrow(
        /exceeds scale of 2 decimal places/,
      );
    });

    it('rejects a numeric string on write', () => {
      expect(() => DecimalTypeHandler.validate!('21.00', { fieldName: 'percentage' })).toThrow(
        'percentage: expected number, got string',
      );
    });

    it('accepts null when nullable', () => {
      expect(() => DecimalTypeHandler.validate!(null, { nullable: true })).not.toThrow();
    });

    it('rejects null when not nullable', () => {
      expect(() => DecimalTypeHandler.validate!(null)).toThrow(/expected number/);
    });
  });
});
