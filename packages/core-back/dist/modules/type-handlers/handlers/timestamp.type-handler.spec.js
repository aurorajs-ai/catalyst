"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const timestamp_type_handler_1 = require("./timestamp.type-handler");
describe('TimestampTypeHandler', () => {
    describe('validate', () => {
        it('accepts a numeric epoch', () => {
            expect(() => timestamp_type_handler_1.TimestampTypeHandler.validate(1_775_000_000_000)).not.toThrow();
        });
        it('throws on a non-parseable string', () => {
            expect(() => timestamp_type_handler_1.TimestampTypeHandler.validate('nope')).toThrow('is not a valid timestamp');
        });
        it('passes null through when nullable', () => {
            expect(() => timestamp_type_handler_1.TimestampTypeHandler.validate(null, { nullable: true })).not.toThrow();
        });
    });
    describe('sanitize', () => {
        it('leaves a numeric epoch untouched — the canonical shape of this type', () => {
            expect(timestamp_type_handler_1.TimestampTypeHandler.sanitize(1_775_000_000_000)).toBe(1_775_000_000_000);
        });
        it('returns null untouched', () => {
            expect(timestamp_type_handler_1.TimestampTypeHandler.sanitize(null)).toBeNull();
        });
    });
    /**
     * The server never adds or subtracts a timezone on a date field. The retired
     * `format()` was a copy of the `dateTime` one — `toLocaleString('en-US')` —
     * and was already inert for this type, whose runtime value is a NUMBER and so
     * never entered its `string | Date` branch. It is removed so it cannot wake up
     * if a caller ever passes a string.
     */
    describe('format', () => {
        it('declares no format(): the server applies no timezone to a timestamp', () => {
            expect(timestamp_type_handler_1.TimestampTypeHandler.format).toBeUndefined();
        });
    });
});
//# sourceMappingURL=timestamp.type-handler.spec.js.map