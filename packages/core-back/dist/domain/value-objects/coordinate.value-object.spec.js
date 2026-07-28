"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const coordinate_value_object_1 = require("./coordinate.value-object");
class MockCoordinateValueObject extends coordinate_value_object_1.CoordinateValueObject {
    constructor(value, validationRules = {}) {
        super(value, validationRules);
        this.type = 'MockCoordinateValueObject';
    }
}
describe('CoordinateValueObject', () => {
    describe('main', () => {
        test('MockCoordinateValueObject should catch error: invalid coordinate for plain number', () => {
            expect(() => new MockCoordinateValueObject(40.7128, {
                name: 'MockCoordinateValueObject',
                decimals: [20, 10],
            })).toThrow('Value for MockCoordinateValueObject has to be a coordinate value');
        });
        test('MockCoordinateValueObject should catch error: invalid coordinate string', () => {
            expect(() => new MockCoordinateValueObject('999, 999', {
                name: 'MockCoordinateValueObject',
                decimals: [20, 10],
            })).toThrow();
        });
        test('MockCoordinateValueObject should have toString method', () => {
            // toString with null returns empty string
            const vo = new MockCoordinateValueObject(null, {
                name: 'MockCoordinateValueObject',
                nullable: true,
                decimals: [20, 10],
            });
            expect(vo.toString()).toBe('');
        });
    });
});
//# sourceMappingURL=coordinate.value-object.spec.js.map