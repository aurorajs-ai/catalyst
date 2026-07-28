"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
jest.mock('../shared', () => ({
    DateTime: { nowDate: jest.fn(() => '2026-02-16') },
}));
const date_value_object_1 = require("./date.value-object");
class MockDateValueObject extends date_value_object_1.DateValueObject {
    constructor(value, validationRules = {}, data = {}) {
        super(value, validationRules, data);
        this.type = 'MockDateValueObject';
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
            const vo = new MockDateValueObject(undefined, { name: 'MockDateValueObject', undefinable: true }, { currentDate: true });
            expect(vo.value).toBe('2026-02-16');
        });
        test('MockDateValueObject should auto-generate current date when currentDate is true and value is null', () => {
            const vo = new MockDateValueObject(null, { name: 'MockDateValueObject', nullable: true }, { currentDate: true });
            expect(vo.value).toBe('2026-02-16');
        });
        test('MockDateValueObject should catch error: invalid date', () => {
            expect(() => new MockDateValueObject('not-a-date', {
                name: 'MockDateValueObject',
            })).toThrow('Value for MockDateValueObject has to be a date value');
        });
        test('MockDateValueObject should catch error: can not be null', () => {
            expect(() => new MockDateValueObject(null, {
                name: 'MockDateValueObject',
                nullable: false,
            })).toThrow('Value for MockDateValueObject must be defined, can not be null');
        });
        test('MockDateValueObject should catch error: can not be undefined', () => {
            expect(() => new MockDateValueObject(undefined, {
                name: 'MockDateValueObject',
                undefinable: false,
            })).toThrow('Value for MockDateValueObject must be defined, can not be undefined');
        });
    });
});
//# sourceMappingURL=date.value-object.spec.js.map