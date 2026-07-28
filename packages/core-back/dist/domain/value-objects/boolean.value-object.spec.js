"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const boolean_value_object_1 = require("./boolean.value-object");
class MockBooleanValueObject extends boolean_value_object_1.BooleanValueObject {
    constructor(value, validationRules = {}) {
        super(value, validationRules);
        this.type = 'MockBooleanValueObject';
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
            const vo = new MockBooleanValueObject('', {
                name: 'MockBooleanValueObject',
                nullable: true,
            });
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
            expect(() => new MockBooleanValueObject('notBoolean', {
                name: 'MockBooleanValueObject',
            })).toThrow('Value for MockBooleanValueObject has to be a boolean value');
        });
        test('MockBooleanValueObject should catch error: can not be null', () => {
            expect(() => new MockBooleanValueObject(null, {
                name: 'MockBooleanValueObject',
                nullable: false,
            })).toThrow('Value for MockBooleanValueObject must be defined, can not be null');
        });
        test('MockBooleanValueObject should catch error: can not be undefined', () => {
            expect(() => new MockBooleanValueObject(undefined, {
                name: 'MockBooleanValueObject',
                undefinable: false,
            })).toThrow('Value for MockBooleanValueObject must be defined, can not be undefined');
        });
    });
});
//# sourceMappingURL=boolean.value-object.spec.js.map