jest.mock('@aurorajs.dev/core-common', () => ({
  DateTime: { nowDate: jest.fn(() => '2026-02-16') },
}));

import { ValidationRules, DataValueObject } from '../types';
import { DateValueObject } from './date.value-object';

class MockDateValueObject extends DateValueObject {
  public readonly type: string = 'MockDateValueObject';

  constructor(
    value: string | null | undefined,
    validationRules: ValidationRules = {},
    data: DataValueObject = {},
  ) {
    super(value as string, validationRules, data);
  }
}

describe('DateValueObject', () => {
  describe('main', () => {
    test('MockDateValueObject should be defined with valid date', () => {
      const vo = new MockDateValueObject('2025-06-15', {
        name: 'MockDateValueObject',
      });
      expect(vo.value).toBe('2025-06-15');
    });

    test('MockDateValueObject should be defined with null value', () => {
      const vo = new MockDateValueObject(null, {
        name: 'MockDateValueObject',
        nullable: true,
      });
      expect(vo.value).toBe(null);
    });

    test('MockDateValueObject should be defined with undefined value', () => {
      const vo = new MockDateValueObject(undefined, {
        name: 'MockDateValueObject',
        undefinable: true,
      });
      expect(vo.value).toBe(undefined);
    });

    test('MockDateValueObject should auto-generate current date when currentDate is true and value is undefined', () => {
      const vo = new MockDateValueObject(
        undefined,
        { name: 'MockDateValueObject', undefinable: true },
        { currentDate: true },
      );
      expect(vo.value).toBe('2026-02-16');
    });

    test('MockDateValueObject should auto-generate current date when currentDate is true and value is null', () => {
      const vo = new MockDateValueObject(
        null,
        { name: 'MockDateValueObject', nullable: true },
        { currentDate: true },
      );
      expect(vo.value).toBe('2026-02-16');
    });

    test('MockDateValueObject should catch error: invalid date', () => {
      expect(
        () =>
          new MockDateValueObject('not-a-date', {
            name: 'MockDateValueObject',
          }),
      ).toThrow(
        'Value for MockDateValueObject has to be a date value',
      );
    });

    test('MockDateValueObject should catch error: can not be null', () => {
      expect(
        () =>
          new MockDateValueObject(null, {
            name: 'MockDateValueObject',
            nullable: false,
          }),
      ).toThrow(
        'Value for MockDateValueObject must be defined, can not be null',
      );
    });

    test('MockDateValueObject should catch error: can not be undefined', () => {
      expect(
        () =>
          new MockDateValueObject(undefined, {
            name: 'MockDateValueObject',
            undefinable: false,
          }),
      ).toThrow(
        'Value for MockDateValueObject must be defined, can not be undefined',
      );
    });
  });
});
