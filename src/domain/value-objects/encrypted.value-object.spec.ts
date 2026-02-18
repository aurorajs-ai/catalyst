jest.mock('../shared', () => ({
  Crypt: {
    encryptWithAuroraPublicKey: jest.fn(
      (value: string) => `encrypted_${value}`,
    ),
    decryptWithAuroraPrivateKey: jest.fn((value: string) =>
      value.startsWith('encrypted_') ? value.replace('encrypted_', '') : value,
    ),
  },
}));

import { DataValueObject, ValidationRules } from '../types';
import { EncryptedValueObject } from './encrypted.value-object';

class MockEncryptedValueObject extends EncryptedValueObject {
  public readonly type: string = 'MockEncryptedValueObject';

  constructor(
    value: string | null | undefined,
    validationRules: ValidationRules = {},
    data: DataValueObject = {},
  ) {
    super(value as string, validationRules, data);
  }
}

describe('EncryptedValueObject', () => {
  describe('main', () => {
    test('MockEncryptedValueObject should store value without encryption when haveToEncrypt is false', () => {
      const vo = new MockEncryptedValueObject('plaintext', {
        name: 'MockEncryptedValueObject',
      });
      expect(vo.value).toBe('plaintext');
    });

    test('MockEncryptedValueObject should encrypt value when haveToEncrypt is true', () => {
      const vo = new MockEncryptedValueObject(
        'plaintext',
        { name: 'MockEncryptedValueObject' },
        { haveToEncrypt: true },
      );
      expect(vo.value).toBe('encrypted_plaintext');
    });

    test('MockEncryptedValueObject should decrypt value when haveToDecrypt is true', () => {
      const vo = new MockEncryptedValueObject(
        'plaintext',
        { name: 'MockEncryptedValueObject' },
        { haveToEncrypt: true, haveToDecrypt: true },
      );
      expect(vo.value).toBe('plaintext');
    });

    test('MockEncryptedValueObject should not encrypt null value', () => {
      const vo = new MockEncryptedValueObject(
        null,
        { name: 'MockEncryptedValueObject', nullable: true },
        { haveToEncrypt: true },
      );
      expect(vo.value).toBe(null);
    });

    test('MockEncryptedValueObject should be defined with undefined value', () => {
      const vo = new MockEncryptedValueObject(undefined, {
        name: 'MockEncryptedValueObject',
        undefinable: true,
      });
      expect(vo.value).toBe(undefined);
    });

    test('MockEncryptedValueObject should catch error: can not be null', () => {
      expect(
        () =>
          new MockEncryptedValueObject(null, {
            name: 'MockEncryptedValueObject',
            nullable: false,
          }),
      ).toThrow(
        'Value for MockEncryptedValueObject must be defined, can not be null',
      );
    });

    test('MockEncryptedValueObject should catch error: can not be undefined', () => {
      expect(
        () =>
          new MockEncryptedValueObject(undefined, {
            name: 'MockEncryptedValueObject',
            undefinable: false,
          }),
      ).toThrow(
        'Value for MockEncryptedValueObject must be defined, can not be undefined',
      );
    });
  });
});
