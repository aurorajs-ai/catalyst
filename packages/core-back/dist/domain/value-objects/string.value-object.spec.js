"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// custom items
const string_value_object_1 = require("./string.value-object");
class MockStringValueObject extends string_value_object_1.StringValueObject {
    constructor(value, validationRules = {}) {
        super(value, validationRules);
        this.type = 'MockStringValueObject';
    }
}
describe('StringValueObject', () => {
    describe('main', () => {
        test('MockStringValueObject should be defined with Hello World value', () => {
            const mockStringValueObject = new MockStringValueObject('Hello World', {
                name: 'MockStringValueObject',
                nullable: false,
            });
            expect(mockStringValueObject.value).toBe('Hello World');
        });
        test('MockStringValueObject should be defined with toString method, Hello World value', () => {
            const mockStringValueObject = new MockStringValueObject('Hello World', {
                name: 'MockStringValueObject',
                nullable: false,
            });
            expect(mockStringValueObject.toString()).toBe('Hello World');
        });
        test('MockStringValueObject should be null with empty value', () => {
            const mockStringValueObject = new MockStringValueObject('', {
                name: 'MockStringValueObject',
                nullable: true,
            });
            expect(mockStringValueObject.value).toBe(null);
        });
        test('MockStringValueObject should be undefined with undefined value', () => {
            const mockStringValueObject = new MockStringValueObject(undefined, {
                name: 'MockStringValueObject',
                nullable: true,
            });
            expect(mockStringValueObject.value).toBe(undefined);
        });
        test('MockStringValueObject should be defined, with null value and length defined', () => {
            expect(new MockStringValueObject(null, {
                name: 'MockStringValueObject',
                nullable: true,
                length: 5,
            })).toBeInstanceOf(MockStringValueObject);
        });
        test('MockStringValueObject should be defined, with null value and length defined', () => {
            expect(new MockStringValueObject(undefined, {
                name: 'MockStringValueObject',
                nullable: true,
                undefinable: true,
                length: 5,
            })).toBeInstanceOf(MockStringValueObject);
        });
        test('MockStringValueObject should catch error: must be defined, BadRequestException: can not be null, when value is empty and nullable validation rule to false', () => {
            expect(() => new MockStringValueObject('', {
                name: 'MockStringValueObject',
                nullable: false,
            })).toThrow('Value for MockStringValueObject must be defined, can not be null');
        });
        test('MockStringValueObject should catch error: must be defined, BadRequestException: can not be null', () => {
            expect(() => new MockStringValueObject(null, {
                name: 'MockStringValueObject',
                nullable: false,
            })).toThrow('Value for MockStringValueObject must be defined, can not be null');
        });
        test('MockStringValueObject should catch error: must be defined, BadRequestException: can not be undefined', () => {
            expect(() => new MockStringValueObject(undefined, {
                name: 'MockStringValueObject',
                nullable: false,
                undefinable: false,
            })).toThrow('Value for MockStringValueObject must be defined, can not be undefined');
        });
        test('MockStringValueObject should catch error: must be defined, BadRequestException: has a minimum length', () => {
            expect(() => new MockStringValueObject('1234', {
                name: 'MockStringValueObject',
                nullable: false,
                minLength: 5,
            })).toThrow('Value for MockStringValueObject is too short, has a minimum length of 5');
        });
        test('MockStringValueObject should catch error: must be defined, BadRequestException: has a maximum length', () => {
            expect(() => new MockStringValueObject('123456', {
                name: 'MockStringValueObject',
                nullable: false,
                maxLength: 5,
            })).toThrow('Value for MockStringValueObject is too large, has a maximum length of 5');
        });
        test('MockStringValueObject should catch error: must be defined, BadRequestException: has a length, pass more characters', () => {
            expect(() => new MockStringValueObject('123456', {
                name: 'MockStringValueObject',
                nullable: false,
                length: 5,
            })).toThrow('Value for MockStringValueObject is not allowed, must be a length of 5');
        });
        test('MockStringValueObject should catch error: must be defined, BadRequestException: has a length, pass less characters', () => {
            expect(() => new MockStringValueObject('1234', {
                name: 'MockStringValueObject',
                nullable: false,
                length: 5,
            })).toThrow('Value for MockStringValueObject is not allowed, must be a length of 5');
        });
    });
});
//# sourceMappingURL=string.value-object.spec.js.map