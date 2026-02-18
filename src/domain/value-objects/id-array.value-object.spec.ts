jest.mock(
  '@aurorajs.dev/core-common',
  () => ({
    Json: {
      isValid: (value: string): boolean => {
        try {
          JSON.parse(value);
          return true;
        } catch {
          return false;
        }
      },
    },
  }),
  { virtual: true },
);

import { ValidationRules } from '../types';
import { IdArrayValueObject } from './id-array.value-object';

class MockIdArrayValueObject extends IdArrayValueObject {
  public readonly type: string = 'MockIdArrayValueObject';

  constructor(value: any, validationRules: ValidationRules = {}) {
    super(value, validationRules);
  }
}

describe('IdArrayValueObject', () => {
  describe('main', () => {
    test('MockIdArrayValueObject should be defined with array value', () => {
      const ids = ['id1', 'id2', 'id3'];
      const vo = new MockIdArrayValueObject(ids, {
        name: 'MockIdArrayValueObject',
      });
      expect(vo.value).toEqual(ids);
    });

    test('MockIdArrayValueObject should parse JSON string array', () => {
      const vo = new MockIdArrayValueObject('["id1","id2"]', {
        name: 'MockIdArrayValueObject',
      });
      expect(vo.value).toEqual(['id1', 'id2']);
    });

    test('MockIdArrayValueObject should return correct length', () => {
      const ids = ['id1', 'id2', 'id3'];
      const vo = new MockIdArrayValueObject(ids, {
        name: 'MockIdArrayValueObject',
      });
      expect(vo.length).toBe(3);
    });

    test('MockIdArrayValueObject should return true for isArray', () => {
      const ids = ['id1', 'id2'];
      const vo = new MockIdArrayValueObject(ids, {
        name: 'MockIdArrayValueObject',
      });
      expect(vo.isArray()).toBe(true);
    });

    test('MockIdArrayValueObject should return false for isArray with JSON string value', () => {
      const vo = new MockIdArrayValueObject('"single-id"', {
        name: 'MockIdArrayValueObject',
      });
      expect(vo.isArray()).toBe(false);
    });

    test('MockIdArrayValueObject should be defined with null value', () => {
      const vo = new MockIdArrayValueObject(null, {
        name: 'MockIdArrayValueObject',
        nullable: true,
      });
      expect(vo.value).toBe(null);
    });

    test('MockIdArrayValueObject should be defined with undefined value', () => {
      const vo = new MockIdArrayValueObject(undefined, {
        name: 'MockIdArrayValueObject',
        undefinable: true,
      });
      expect(vo.value).toBe(undefined);
    });
  });
});
