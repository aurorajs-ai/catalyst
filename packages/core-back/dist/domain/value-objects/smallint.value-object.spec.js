"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// custom items
const smallint_value_object_1 = require("./smallint.value-object");
class MockSmallintValueObject extends smallint_value_object_1.SmallintValueObject {
    constructor(value, validationRules = {}) {
        super(value, validationRules);
        this.type = 'MockSmallintValueObject';
    }
}
describe('SmallintValueObject', () => {
    describe('main', () => {
        test('MockSmallintValueObject should be defined with 10 value', () => {
            const mockNumberValueObject = new MockSmallintValueObject(10, {
                name: 'MockSmallintValueObject',
            });
            expect(mockNumberValueObject.value).toBe(10);
        });
        test('MockSmallintValueObject should be defined with toString method, 10 value', () => {
            const mockNumberValueObject = new MockSmallintValueObject(10, {
                name: 'MockSmallintValueObject',
            });
            expect(mockNumberValueObject.toString()).toBe('10');
        });
        test('MockSmallintValueObject should be defined with 0 value', () => {
            const mockNumberValueObject = new MockSmallintValueObject(0, {
                name: 'MockSmallintValueObject',
            });
            expect(mockNumberValueObject.value).toBe(0);
        });
        test('MockSmallintValueObject should be have max length of 5 digits', () => {
            expect(() => new MockSmallintValueObject(100000, {
                name: 'MockSmallintValueObject',
                nullable: false,
                undefinable: false,
                maxLength: 5,
                unsigned: true,
            })).toThrow('Value for MockSmallintValueObject is too large, has a maximum length of 5');
        });
    });
});
//# sourceMappingURL=smallint.value-object.spec.js.map