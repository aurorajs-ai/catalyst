"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const blob_value_object_1 = require("./blob.value-object");
class MockBlobValueObject extends blob_value_object_1.BlobValueObject {
    constructor(value, validationRules = {}) {
        super(value, validationRules);
        this.type = 'MockBlobValueObject';
    }
}
describe('BlobValueObject', () => {
    describe('main', () => {
        test('MockBlobValueObject should be defined with base64 string value', () => {
            const base64 = Buffer.from('hello world').toString('base64');
            const vo = new MockBlobValueObject(base64, {
                name: 'MockBlobValueObject',
            });
            expect(vo.value).toBe(base64);
        });
        test('MockBlobValueObject should convert Buffer to base64 string', () => {
            const buf = Buffer.from('hello world');
            const vo = new MockBlobValueObject(buf, {
                name: 'MockBlobValueObject',
            });
            expect(vo.value).toBe(buf.toString('base64'));
        });
        test('MockBlobValueObject should return Buffer from buffer getter', () => {
            const original = 'hello world';
            const base64 = Buffer.from(original).toString('base64');
            const vo = new MockBlobValueObject(base64, {
                name: 'MockBlobValueObject',
            });
            expect(vo.buffer.toString('utf8')).toBe(original);
        });
        test('MockBlobValueObject should return null for nullable value', () => {
            const vo = new MockBlobValueObject(null, {
                name: 'MockBlobValueObject',
                nullable: true,
            });
            expect(vo.value).toBe(null);
        });
        test('MockBlobValueObject should return null buffer for nullable value', () => {
            const vo = new MockBlobValueObject(null, {
                name: 'MockBlobValueObject',
                nullable: true,
            });
            expect(vo.buffer).toBe(null);
        });
        test('MockBlobValueObject should return undefined for undefinable value', () => {
            const vo = new MockBlobValueObject(undefined, {
                name: 'MockBlobValueObject',
                undefinable: true,
            });
            expect(vo.value).toBe(undefined);
        });
        test('MockBlobValueObject should return undefined buffer for undefinable value', () => {
            const vo = new MockBlobValueObject(undefined, {
                name: 'MockBlobValueObject',
                undefinable: true,
            });
            expect(vo.buffer).toBe(undefined);
        });
        test('MockBlobValueObject should catch error: can not be null', () => {
            expect(() => new MockBlobValueObject(null, {
                name: 'MockBlobValueObject',
                nullable: false,
            })).toThrow('Value for MockBlobValueObject must be defined, can not be null');
        });
    });
});
//# sourceMappingURL=blob.value-object.spec.js.map