"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const enum_value_object_1 = require("./enum.value-object");
class MockEnumValueObject extends enum_value_object_1.EnumValueObject {
    constructor(value, validationRules = {}) {
        super(value, validationRules);
        this.type = 'MockEnumValueObject';
    }
}
describe('EnumValueObject', () => {
    const enumOptions = ['ACTIVE', 'INACTIVE', 'PENDING'];
    describe('main', () => {
        test('MockEnumValueObject should be defined with valid option', () => {
            const vo = new MockEnumValueObject('ACTIVE', {
                name: 'MockEnumValueObject',
                enumOptions,
            });
            expect(vo.value).toBe('ACTIVE');
        });
        test('MockEnumValueObject should accept all valid options', () => {
            for (const option of enumOptions) {
                const vo = new MockEnumValueObject(option, {
                    name: 'MockEnumValueObject',
                    enumOptions,
                });
                expect(vo.value).toBe(option);
            }
        });
        test('MockEnumValueObject should be defined with null value', () => {
            const vo = new MockEnumValueObject(null, {
                name: 'MockEnumValueObject',
                nullable: true,
                enumOptions,
            });
            expect(vo.value).toBe(null);
        });
        test('MockEnumValueObject should be defined with undefined value', () => {
            const vo = new MockEnumValueObject(undefined, {
                name: 'MockEnumValueObject',
                undefinable: true,
                enumOptions,
            });
            expect(vo.value).toBe(undefined);
        });
        test('MockEnumValueObject should catch error: invalid option', () => {
            expect(() => new MockEnumValueObject('INVALID', {
                name: 'MockEnumValueObject',
                enumOptions,
            })).toThrow('Value for MockEnumValueObject has to be any of this options: ACTIVE, INACTIVE, PENDING');
        });
        test('MockEnumValueObject should catch error: can not be null', () => {
            expect(() => new MockEnumValueObject(null, {
                name: 'MockEnumValueObject',
                nullable: false,
                enumOptions,
            })).toThrow('Value for MockEnumValueObject must be defined, can not be null');
        });
        test('MockEnumValueObject should catch error: can not be undefined', () => {
            expect(() => new MockEnumValueObject(undefined, {
                name: 'MockEnumValueObject',
                undefinable: false,
                enumOptions,
            })).toThrow('Value for MockEnumValueObject must be defined, can not be undefined');
        });
    });
});
//# sourceMappingURL=enum.value-object.spec.js.map