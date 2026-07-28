"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const bigint_value_object_1 = require("./bigint.value-object");
class MockBigintValueObject extends bigint_value_object_1.BigintValueObject {
    constructor(value, validationRules = {}) {
        super(value, validationRules);
        this.type = 'MockBigintValueObject';
    }
}
describe('BigintValueObject', () => {
    describe('main', () => {
        test('MockBigintValueObject should be defined with 100 value', () => {
            const vo = new MockBigintValueObject(100, {
                name: 'MockBigintValueObject',
            });
            expect(vo.value).toBe(100);
        });
        test('MockBigintValueObject should convert string value to number', () => {
            const vo = new MockBigintValueObject('12345', {
                name: 'MockBigintValueObject',
            });
            expect(vo.value).toBe(12345);
        });
        test('MockBigintValueObject should convert empty string to null', () => {
            const vo = new MockBigintValueObject('', {
                name: 'MockBigintValueObject',
                nullable: true,
            });
            expect(vo.value).toBe(null);
        });
        test('MockBigintValueObject should be defined with null value', () => {
            const vo = new MockBigintValueObject(null, {
                name: 'MockBigintValueObject',
                nullable: true,
            });
            expect(vo.value).toBe(null);
        });
        test('MockBigintValueObject should be defined with undefined value', () => {
            const vo = new MockBigintValueObject(undefined, {
                name: 'MockBigintValueObject',
                undefinable: true,
            });
            expect(vo.value).toBe(undefined);
        });
        test('MockBigintValueObject should catch error: can not be null', () => {
            expect(() => new MockBigintValueObject(null, {
                name: 'MockBigintValueObject',
                nullable: false,
            })).toThrow('Value for MockBigintValueObject must be defined, can not be null');
        });
        test('MockBigintValueObject should catch error: can not be undefined', () => {
            expect(() => new MockBigintValueObject(undefined, {
                name: 'MockBigintValueObject',
                undefinable: false,
            })).toThrow('Value for MockBigintValueObject must be defined, can not be undefined');
        });
    });
});
//# sourceMappingURL=bigint.value-object.spec.js.map