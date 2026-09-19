import { BadRequestException } from '@nestjs/common';
import { sanitizeRecord } from '../functions/sanitize-record.function.js';
import { FieldSchema } from '../shared/type-handler.types.js';
import { DateTypeHandler } from './date.type-handler.js';

describe('DateTypeHandler', () => {
  describe('validate', () => {
    it('accepts a real calendar day', () => {
      expect(() => DateTypeHandler.validate!('2026-09-17')).not.toThrow();
    });

    it('accepts the first and last day of the year', () => {
      expect(() => DateTypeHandler.validate!('2026-01-01')).not.toThrow();
      expect(() => DateTypeHandler.validate!('2026-12-31')).not.toThrow();
    });

    it('accepts the last day of a 30-day month and rejects the day after it', () => {
      expect(() => DateTypeHandler.validate!('2026-04-30')).not.toThrow();
      expect(() => DateTypeHandler.validate!('2026-04-31')).toThrow(/not a valid date/);
    });

    it('rejects days that do not exist in February (2026-02-30, 2026-02-31)', () => {
      expect(() => DateTypeHandler.validate!('2026-02-30')).toThrow(/not a valid date/);
      expect(() => DateTypeHandler.validate!('2026-02-31')).toThrow(/not a valid date/);
    });

    it('rejects February 29 in a common year (2026)', () => {
      expect(() => DateTypeHandler.validate!('2026-02-29')).toThrow(/not a valid date/);
    });

    it('accepts February 29 in a year divisible by 4 (2024)', () => {
      expect(() => DateTypeHandler.validate!('2024-02-29')).not.toThrow();
    });

    it('rejects February 29 in a century year not divisible by 400 (1900)', () => {
      expect(() => DateTypeHandler.validate!('1900-02-29')).toThrow(/not a valid date/);
    });

    it('accepts February 29 in a century year divisible by 400 (2000)', () => {
      expect(() => DateTypeHandler.validate!('2000-02-29')).not.toThrow();
    });

    it('rejects month 13, month 00 and day 00', () => {
      expect(() => DateTypeHandler.validate!('2026-13-01')).toThrow(/not a valid date/);
      expect(() => DateTypeHandler.validate!('2026-00-10')).toThrow(/not a valid date/);
      expect(() => DateTypeHandler.validate!('2026-09-00')).toThrow(/not a valid date/);
    });

    // Postgres `date` starts at year 1; year 0000 does not exist in the Gregorian calendar.
    it('rejects year 0000 and accepts year 0001', () => {
      expect(() => DateTypeHandler.validate!('0000-01-01')).toThrow(/not a valid date/);
      expect(() => DateTypeHandler.validate!('0001-01-01')).not.toThrow();
    });

    it('rejects a datetime string', () => {
      expect(() => DateTypeHandler.validate!('2026-09-16T22:30:00.000Z')).toThrow(
        /not a valid date/,
      );
    });

    it('rejects strings that are not exactly YYYY-MM-DD', () => {
      expect(() => DateTypeHandler.validate!('2026-9-17')).toThrow(/not a valid date/);
      expect(() => DateTypeHandler.validate!('17/09/2026')).toThrow(/not a valid date/);
      expect(() => DateTypeHandler.validate!('2026-09-17\n')).toThrow(/not a valid date/);
      expect(() => DateTypeHandler.validate!('')).toThrow(/not a valid date/);
    });

    it('rejects a non-string value, including a Date instance', () => {
      expect(() => DateTypeHandler.validate!(20260917)).toThrow(/not a valid date/);
      expect(() => DateTypeHandler.validate!(new Date(Date.UTC(2026, 8, 17)))).toThrow(
        /not a valid date/,
      );
    });

    it('passes null/undefined through when nullable', () => {
      expect(() => DateTypeHandler.validate!(null, { nullable: true })).not.toThrow();
      expect(() => DateTypeHandler.validate!(undefined, { nullable: true })).not.toThrow();
    });

    it('rejects null/undefined when not nullable', () => {
      expect(() => DateTypeHandler.validate!(null)).toThrow(/not a valid date/);
      expect(() => DateTypeHandler.validate!(undefined, { nullable: false })).toThrow(
        /not a valid date/,
      );
    });

    it('names the field and the rejected value in the error message', () => {
      expect(() => DateTypeHandler.validate!('2026-02-30', { fieldName: 'birthday' })).toThrow(
        'birthday: "2026-02-30" is not a valid date (expected YYYY-MM-DD)',
      );
    });
  });

  /**
   * A `date` is a calendar day with no timezone, so the write path has nothing
   * to normalise: the value that passed `validate` is persisted as written.
   */
  describe('sanitize', () => {
    const schema: FieldSchema[] = [{ name: 'day', type: 'date' }];

    it('declares no sanitize(): a date never goes through Date/UTC', () => {
      expect(DateTypeHandler.sanitize).toBeUndefined();
    });

    it.each([
      '2026-09-17',
      '2026-01-01',
      '2026-12-31',
      '2024-02-29',
      '2000-02-29',
      '0001-01-01',
      '9999-12-31',
    ])('persists %s exactly as written', (day) => {
      expect(sanitizeRecord({ day }, schema).day).toBe(day);
    });

    it('rejects a non-existent day with its original value instead of rolling it over', () => {
      let caught: unknown;
      try {
        sanitizeRecord({ day: '2026-02-30' }, schema);
      } catch (error) {
        caught = error;
      }

      expect(caught).toBeInstanceOf(BadRequestException);
      expect((caught as BadRequestException).getResponse()).toEqual(
        expect.objectContaining({
          message: ['day: "2026-02-30" is not a valid date (expected YYYY-MM-DD)'],
        }),
      );
    });
  });
});
