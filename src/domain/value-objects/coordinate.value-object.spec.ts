import { ValidationRules } from '../types';
import { CoordinateValueObject } from './coordinate.value-object';

class MockCoordinateValueObject extends CoordinateValueObject {
  public readonly type: string = 'MockCoordinateValueObject';

  constructor(
    value: number | string | null | undefined,
    validationRules: ValidationRules = {},
  ) {
    super(value as number, validationRules);
  }
}

describe('CoordinateValueObject', () => {
  describe('main', () => {
    test('MockCoordinateValueObject should catch error: invalid coordinate for plain number', () => {
      expect(
        () =>
          new MockCoordinateValueObject(40.7128, {
            name: 'MockCoordinateValueObject',
            decimals: [20, 10],
          }),
      ).toThrow(
        'Value for MockCoordinateValueObject has to be a coordinate value',
      );
    });

    test('MockCoordinateValueObject should catch error: invalid coordinate string', () => {
      expect(
        () =>
          new MockCoordinateValueObject(
            '999, 999' as unknown as number,
            {
              name: 'MockCoordinateValueObject',
              decimals: [20, 10],
            },
          ),
      ).toThrow();
    });

    test('MockCoordinateValueObject should have toString method', () => {
      // toString with null returns empty string
      const vo = new MockCoordinateValueObject(null, {
        name: 'MockCoordinateValueObject',
        nullable: true,
        decimals: [20, 10],
      });
      expect(vo.toString()).toBe('');
    });
  });
});
