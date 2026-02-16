jest.mock('../shared', () => ({
  Crypt: {
    hash: jest.fn((value: string) => `hashed_${value}`),
  },
}));

import { ValidationRules, DataValueObject } from '../types';
import { PasswordValueObject } from './password.value-object';

class MockPasswordValueObject extends PasswordValueObject {
  public readonly type: string = 'MockPasswordValueObject';

  constructor(
    value: string | null | undefined,
    validationRules: ValidationRules = {},
    data: DataValueObject = {},
  ) {
    super(value as string, validationRules, data);
  }
}

describe('PasswordValueObject', () => {
  describe('main', () => {
    test('MockPasswordValueObject should store value without encryption when haveToEncrypt is false', () => {
      const vo = new MockPasswordValueObject('myPassword123', {
        name: 'MockPasswordValueObject',
      });
      expect(vo.value).toBe('myPassword123');
    });

    test('MockPasswordValueObject should hash value when haveToEncrypt is true', () => {
      const vo = new MockPasswordValueObject(
        'myPassword123',
        { name: 'MockPasswordValueObject' },
        { haveToEncrypt: true },
      );
      expect(vo.value).toBe('hashed_myPassword123');
    });

    test('MockPasswordValueObject should be defined with null value', () => {
      const vo = new MockPasswordValueObject(null, {
        name: 'MockPasswordValueObject',
        nullable: true,
      });
      expect(vo.value).toBe(null);
    });

    test('MockPasswordValueObject should be defined with undefined value', () => {
      const vo = new MockPasswordValueObject(undefined, {
        name: 'MockPasswordValueObject',
        undefinable: true,
      });
      expect(vo.value).toBe(undefined);
    });

    test('MockPasswordValueObject should not hash null value even with haveToEncrypt', () => {
      const vo = new MockPasswordValueObject(
        null,
        { name: 'MockPasswordValueObject', nullable: true },
        { haveToEncrypt: true },
      );
      expect(vo.value).toBe(null);
    });

    test('MockPasswordValueObject should catch error: can not be null', () => {
      expect(
        () =>
          new MockPasswordValueObject(null, {
            name: 'MockPasswordValueObject',
            nullable: false,
          }),
      ).toThrow(
        'Value for MockPasswordValueObject must be defined, can not be null',
      );
    });

    test('MockPasswordValueObject should catch error: can not be undefined', () => {
      expect(
        () =>
          new MockPasswordValueObject(undefined, {
            name: 'MockPasswordValueObject',
            undefinable: false,
          }),
      ).toThrow(
        'Value for MockPasswordValueObject must be defined, can not be undefined',
      );
    });
  });
});
