import { ValidationRules } from '../types';
import { BooleanValueObject } from './boolean.value-object';

class MockBooleanValueObject extends BooleanValueObject {
  public readonly type: string = 'MockBooleanValueObject';

  constructor(
    value: boolean | null | undefined,
    validationRules: ValidationRules = {},
  ) {
    super(value as boolean, validationRules);
  }
}

describe('BooleanValueObject', () => {
  describe('main', () => {
    test('MockBooleanValueObject should be defined with true value', () => {
      const vo = new MockBooleanValueObject(true, {
        name: 'MockBooleanValueObject',
      });
      expect(vo.value).toBe(true);
    });

    test('MockBooleanValueObject should be defined with false value', () => {
      const vo = new MockBooleanValueObject(false, {
        name: 'MockBooleanValueObject',
      });
      expect(vo.value).toBe(false);
    });

    test('MockBooleanValueObject should be defined with toString method', () => {
      const vo = new MockBooleanValueObject(true, {
        name: 'MockBooleanValueObject',
      });
      expect(vo.toString()).toBe('true');
    });

    test('MockBooleanValueObject should convert empty string to null', () => {
      const vo = new MockBooleanValueObject(
        '' as unknown as boolean,
        { name: 'MockBooleanValueObject', nullable: true },
      );
      expect(vo.value).toBe(null);
    });

    test('MockBooleanValueObject should be defined with null value', () => {
      const vo = new MockBooleanValueObject(null, {
        name: 'MockBooleanValueObject',
        nullable: true,
      });
      expect(vo.value).toBe(null);
    });

    test('MockBooleanValueObject should be defined with undefined value', () => {
      const vo = new MockBooleanValueObject(undefined, {
        name: 'MockBooleanValueObject',
        undefinable: true,
      });
      expect(vo.value).toBe(undefined);
    });

    test('MockBooleanValueObject should catch error: has to be a boolean value', () => {
      expect(
        () =>
          new MockBooleanValueObject(
            'notBoolean' as unknown as boolean,
            { name: 'MockBooleanValueObject' },
          ),
      ).toThrow(
        'Value for MockBooleanValueObject has to be a boolean value',
      );
    });

    test('MockBooleanValueObject should catch error: can not be null', () => {
      expect(
        () =>
          new MockBooleanValueObject(null, {
            name: 'MockBooleanValueObject',
            nullable: false,
          }),
      ).toThrow(
        'Value for MockBooleanValueObject must be defined, can not be null',
      );
    });

    test('MockBooleanValueObject should catch error: can not be undefined', () => {
      expect(
        () =>
          new MockBooleanValueObject(undefined, {
            name: 'MockBooleanValueObject',
            undefinable: false,
          }),
      ).toThrow(
        'Value for MockBooleanValueObject must be defined, can not be undefined',
      );
    });
  });
});
