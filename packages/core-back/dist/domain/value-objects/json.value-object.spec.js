"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
jest.mock('../shared', () => ({
    Json: {
        isValid: (value) => {
            try {
                JSON.parse(value);
                return true;
            }
            catch {
                return false;
            }
        },
    },
}));
const json_value_object_1 = require("./json.value-object");
class MockJsonValueObject extends json_value_object_1.JsonValueObject {
    constructor(value, validationRules = {}) {
        super(value, validationRules);
        this.type = 'MockJsonValueObject';
    }
}
describe('JsonValueObject', () => {
    describe('main', () => {
        test('MockJsonValueObject should parse valid JSON string', () => {
            const vo = new MockJsonValueObject('{"key":"value"}', {
                name: 'MockJsonValueObject',
            });
            expect(vo.value).toEqual({ key: 'value' });
        });
        test('MockJsonValueObject should accept object directly', () => {
            const obj = { key: 'value' };
            const vo = new MockJsonValueObject(obj, {
                name: 'MockJsonValueObject',
            });
            expect(vo.value).toEqual(obj);
        });
        test('MockJsonValueObject should accept array directly', () => {
            const arr = [1, 2, 3];
            const vo = new MockJsonValueObject(arr, {
                name: 'MockJsonValueObject',
            });
            expect(vo.value).toEqual(arr);
        });
        test('MockJsonValueObject should parse JSON array string', () => {
            const vo = new MockJsonValueObject('[1,2,3]', {
                name: 'MockJsonValueObject',
            });
            expect(vo.value).toEqual([1, 2, 3]);
        });
        test('MockJsonValueObject should convert empty string to null', () => {
            const vo = new MockJsonValueObject('', {
                name: 'MockJsonValueObject',
                nullable: true,
            });
            expect(vo.value).toBe(null);
        });
        test('MockJsonValueObject should return JSON string from toString', () => {
            const vo = new MockJsonValueObject({ key: 'value' }, {
                name: 'MockJsonValueObject',
            });
            expect(vo.toString()).toBe('{"key":"value"}');
        });
        test('MockJsonValueObject should be defined with null value', () => {
            const vo = new MockJsonValueObject(null, {
                name: 'MockJsonValueObject',
                nullable: true,
            });
            expect(vo.value).toBe(null);
        });
        test('MockJsonValueObject should be defined with undefined value', () => {
            const vo = new MockJsonValueObject(undefined, {
                name: 'MockJsonValueObject',
                undefinable: true,
            });
            expect(vo.value).toBe(undefined);
        });
        test('MockJsonValueObject should catch error: invalid JSON', () => {
            expect(() => new MockJsonValueObject('{invalid json}', {
                name: 'MockJsonValueObject',
            })).toThrow('Value for MockJsonValueObject has to be a valid JSON');
        });
        test('MockJsonValueObject should catch error: can not be null', () => {
            expect(() => new MockJsonValueObject(null, {
                name: 'MockJsonValueObject',
                nullable: false,
            })).toThrow('Value for MockJsonValueObject must be defined, can not be null');
        });
    });
});
//# sourceMappingURL=json.value-object.spec.js.map