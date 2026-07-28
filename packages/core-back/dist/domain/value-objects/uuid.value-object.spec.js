"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
jest.mock('../shared', () => ({
    Uuid: {
        validate: (uuid) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(uuid),
    },
}));
const uuid_value_object_1 = require("./uuid.value-object");
class MockUuidValueObject extends uuid_value_object_1.UuidValueObject {
    constructor(value, validationRules = {}) {
        super(value, validationRules);
        this.type = 'MockUuidValueObject';
    }
}
describe('UuidValueObject', () => {
    describe('main', () => {
        test('MockUuidValueObject should be defined with valid UUID', () => {
            const uuid = '550e8400-e29b-41d4-a716-446655440000';
            const vo = new MockUuidValueObject(uuid, {
                name: 'MockUuidValueObject',
                length: 36,
            });
            expect(vo.value).toBe(uuid);
        });
        test('MockUuidValueObject should be defined with null value', () => {
            const vo = new MockUuidValueObject(null, {
                name: 'MockUuidValueObject',
                nullable: true,
            });
            expect(vo.value).toBe(null);
        });
        test('MockUuidValueObject should be defined with undefined value', () => {
            const vo = new MockUuidValueObject(undefined, {
                name: 'MockUuidValueObject',
                undefinable: true,
            });
            expect(vo.value).toBe(undefined);
        });
        test('MockUuidValueObject should catch error: invalid UUID format', () => {
            expect(() => new MockUuidValueObject('550e8400-e29b-41d4-0716-446655440000', // invalid variant
            { name: 'MockUuidValueObject', length: 36 })).toThrow('Value for MockUuidValueObject has value: 550e8400-e29b-41d4-0716-446655440000, not allowed for uuid');
        });
        test('MockUuidValueObject should catch error: can not be null', () => {
            expect(() => new MockUuidValueObject(null, {
                name: 'MockUuidValueObject',
                nullable: false,
            })).toThrow('Value for MockUuidValueObject must be defined, can not be null');
        });
        test('MockUuidValueObject should catch error: can not be undefined', () => {
            expect(() => new MockUuidValueObject(undefined, {
                name: 'MockUuidValueObject',
                undefinable: false,
            })).toThrow('Value for MockUuidValueObject must be defined, can not be undefined');
        });
    });
});
//# sourceMappingURL=uuid.value-object.spec.js.map