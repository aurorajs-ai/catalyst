"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const id_value_object_1 = require("./id.value-object");
class MockIdValueObject extends id_value_object_1.IdValueObject {
    constructor(value, validationRules = {}) {
        super(value, validationRules);
        this.type = 'MockIdValueObject';
    }
}
describe('IdValueObject', () => {
    const validId = 'abcdefghijklmnopqrstu'; // 21 chars
    describe('main', () => {
        test('MockIdValueObject should be defined with valid 21-char id', () => {
            const vo = new MockIdValueObject(validId, {
                name: 'MockIdValueObject',
            });
            expect(vo.value).toBe(validId);
        });
        test('MockIdValueObject should be defined with null value', () => {
            const vo = new MockIdValueObject(null, {
                name: 'MockIdValueObject',
                nullable: true,
            });
            expect(vo.value).toBe(null);
        });
        test('MockIdValueObject should be defined with undefined value', () => {
            const vo = new MockIdValueObject(undefined, {
                name: 'MockIdValueObject',
                undefinable: true,
            });
            expect(vo.value).toBe(undefined);
        });
        test('MockIdValueObject should catch error: invalid id length (too short)', () => {
            expect(() => new MockIdValueObject('short', {
                name: 'MockIdValueObject',
            })).toThrow('Value for MockIdValueObject has value: short, not allowed for id, has length: 5');
        });
        test('MockIdValueObject should catch error: invalid id length (too long)', () => {
            const longId = 'abcdefghijklmnopqrstuv'; // 22 chars
            expect(() => new MockIdValueObject(longId, {
                name: 'MockIdValueObject',
            })).toThrow(`Value for MockIdValueObject has value: ${longId}, not allowed for id, has length: 22`);
        });
        test('MockIdValueObject should catch error: can not be null', () => {
            expect(() => new MockIdValueObject(null, {
                name: 'MockIdValueObject',
                nullable: false,
            })).toThrow('Value for MockIdValueObject must be defined, can not be null');
        });
        test('MockIdValueObject should catch error: can not be undefined', () => {
            expect(() => new MockIdValueObject(undefined, {
                name: 'MockIdValueObject',
                undefinable: false,
            })).toThrow('Value for MockIdValueObject must be defined, can not be undefined');
        });
    });
});
//# sourceMappingURL=id.value-object.spec.js.map