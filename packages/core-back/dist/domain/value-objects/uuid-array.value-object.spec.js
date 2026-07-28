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
const uuid_array_value_object_1 = require("./uuid-array.value-object");
class MockUuidArrayValueObject extends uuid_array_value_object_1.UuidArrayValueObject {
    constructor(value, validationRules = {}) {
        super(value, validationRules);
        this.type = 'MockUuidArrayValueObject';
    }
}
describe('UuidArrayValueObject', () => {
    describe('main', () => {
        test('MockUuidArrayValueObject should be defined with array value', () => {
            const uuids = [
                '550e8400-e29b-41d4-a716-446655440000',
                '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
            ];
            const vo = new MockUuidArrayValueObject(uuids, {
                name: 'MockUuidArrayValueObject',
            });
            expect(vo.value).toEqual(uuids);
        });
        test('MockUuidArrayValueObject should parse JSON string array', () => {
            const vo = new MockUuidArrayValueObject('["550e8400-e29b-41d4-a716-446655440000"]', {
                name: 'MockUuidArrayValueObject',
            });
            expect(vo.value).toEqual(['550e8400-e29b-41d4-a716-446655440000']);
        });
        test('MockUuidArrayValueObject should return correct length', () => {
            const uuids = [
                '550e8400-e29b-41d4-a716-446655440000',
                '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
            ];
            const vo = new MockUuidArrayValueObject(uuids, {
                name: 'MockUuidArrayValueObject',
            });
            expect(vo.length).toBe(2);
        });
        test('MockUuidArrayValueObject should return true for isArray', () => {
            const vo = new MockUuidArrayValueObject(['550e8400-e29b-41d4-a716-446655440000'], {
                name: 'MockUuidArrayValueObject',
            });
            expect(vo.isArray()).toBe(true);
        });
        test('MockUuidArrayValueObject should return false for isArray with JSON string value', () => {
            const vo = new MockUuidArrayValueObject('"550e8400-e29b-41d4-a716-446655440000"', {
                name: 'MockUuidArrayValueObject',
            });
            expect(vo.isArray()).toBe(false);
        });
        test('MockUuidArrayValueObject should be defined with null value', () => {
            const vo = new MockUuidArrayValueObject(null, {
                name: 'MockUuidArrayValueObject',
                nullable: true,
            });
            expect(vo.value).toBe(null);
        });
        test('MockUuidArrayValueObject should be defined with undefined value', () => {
            const vo = new MockUuidArrayValueObject(undefined, {
                name: 'MockUuidArrayValueObject',
                undefinable: true,
            });
            expect(vo.value).toBe(undefined);
        });
    });
});
//# sourceMappingURL=uuid-array.value-object.spec.js.map