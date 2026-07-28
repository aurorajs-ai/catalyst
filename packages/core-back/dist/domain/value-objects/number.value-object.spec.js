"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// custom items
const number_value_object_1 = require("./number.value-object");
class MockNumberValueObject extends number_value_object_1.NumberValueObject {
    constructor(value, validationRules = {}) {
        super(value, validationRules);
        this.type = 'MockNumberValueObject';
    }
}
describe('NumberValueObject', () => {
    describe('main', () => {
        test('MockNumberValueObject should be defined with 10 value', () => {
            const mockNumberValueObject = new MockNumberValueObject(10, {
                name: 'MockNumberValueObject',
            });
            expect(mockNumberValueObject.value).toBe(10);
        });
        test('MockNumberValueObject should be defined with toString method, 10 value', () => {
            const mockNumberValueObject = new MockNumberValueObject(10, {
                name: 'MockNumberValueObject',
            });
            expect(mockNumberValueObject.toString()).toBe('10');
        });
        test('MockNumberValueObject should catch error: must be defined, BadRequestException: can not be null', () => {
            expect(() => new MockNumberValueObject(null, {
                name: 'MockNumberValueObject',
                nullable: false,
            })).toThrow('Value for MockNumberValueObject must be defined, can not be null');
        });
        test('MockNumberValueObject should catch error: must be defined, BadRequestException: can not be undefined', () => {
            expect(() => new MockNumberValueObject(undefined, {
                name: 'MockNumberValueObject',
                undefinable: false,
            })).toThrow('Value for MockNumberValueObject must be defined, can not be undefined');
        });
        test('MockNumberValueObject should catch error: must be defined, BadRequestException: can not be empty value', () => {
            expect(() => new MockNumberValueObject('', {
                name: 'MockNumberValueObject',
                nullable: false,
            })).toThrow('Value for MockNumberValueObject must be defined, can not be null');
        });
        test('MockNumberValueObject should catch error: must be defined, BadRequestException: has a maximum length', () => {
            expect(() => new MockNumberValueObject(123456, {
                name: 'MockNumberValueObject',
                maxLength: 5,
            })).toThrow('Value for MockNumberValueObject is too large, has a maximum length of 5');
        });
        test('MockNumberValueObject should catch error: must be defined, BadRequestException: must have a positive sign', () => {
            expect(() => new MockNumberValueObject(-1, {
                name: 'MockNumberValueObject',
                unsigned: true,
            })).toThrow('The numerical value for MockNumberValueObject must have a positive sign, this field does not accept negative values');
        });
    });
});
//# sourceMappingURL=number.value-object.spec.js.map