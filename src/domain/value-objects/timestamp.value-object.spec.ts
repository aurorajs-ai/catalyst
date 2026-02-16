jest.mock('@aurorajs.dev/core-common', () => ({
  DateTime: { nowTimestamp: jest.fn(() => '2026-02-16 12:00:00') },
}));

import { ValidationRules, DataValueObject } from '../types';
import { TimestampValueObject } from './timestamp.value-object';

class MockTimestampValueObject extends TimestampValueObject {
  public readonly type: string = 'MockTimestampValueObject';

  constructor(
    value: string | null | undefined,
    validationRules: ValidationRules = {},
    data: DataValueObject = {},
  ) {
    super(value as string, validationRules, data);
  }
}

describe('TimestampValueObject', () => {
  describe('main', () => {
    test('MockTimestampValueObject should be defined with valid timestamp', () => {
      const vo = new MockTimestampValueObject('2025-06-15 14:30:00', {
        name: 'MockTimestampValueObject',
      });
      expect(vo.value).toBe('2025-06-15 14:30:00');
    });

    test('MockTimestampValueObject should be defined with null value', () => {
      const vo = new MockTimestampValueObject(null, {
        name: 'MockTimestampValueObject',
        nullable: true,
      });
      expect(vo.value).toBe(null);
    });

    test('MockTimestampValueObject should be defined with undefined value', () => {
      const vo = new MockTimestampValueObject(undefined, {
        name: 'MockTimestampValueObject',
        undefinable: true,
      });
      expect(vo.value).toBe(undefined);
    });

    test('MockTimestampValueObject should auto-generate current timestamp when currentTimestamp is true and value is undefined', () => {
      const vo = new MockTimestampValueObject(
        undefined,
        { name: 'MockTimestampValueObject', undefinable: true },
        { currentTimestamp: true },
      );
      expect(vo.value).toBe('2026-02-16 12:00:00');
    });

    test('MockTimestampValueObject should auto-generate current timestamp when currentTimestamp is true and value is null', () => {
      const vo = new MockTimestampValueObject(
        null,
        { name: 'MockTimestampValueObject', nullable: true },
        { currentTimestamp: true },
      );
      expect(vo.value).toBe('2026-02-16 12:00:00');
    });

    test('MockTimestampValueObject should catch error: invalid timestamp', () => {
      expect(
        () =>
          new MockTimestampValueObject('not-a-timestamp', {
            name: 'MockTimestampValueObject',
          }),
      ).toThrow(
        'Value for MockTimestampValueObject has to be a timestamp value',
      );
    });

    test('MockTimestampValueObject should catch error: can not be null', () => {
      expect(
        () =>
          new MockTimestampValueObject(null, {
            name: 'MockTimestampValueObject',
            nullable: false,
          }),
      ).toThrow(
        'Value for MockTimestampValueObject must be defined, can not be null',
      );
    });

    test('MockTimestampValueObject should catch error: can not be undefined', () => {
      expect(
        () =>
          new MockTimestampValueObject(undefined, {
            name: 'MockTimestampValueObject',
            undefinable: false,
          }),
      ).toThrow(
        'Value for MockTimestampValueObject must be defined, can not be undefined',
      );
    });
  });
});
