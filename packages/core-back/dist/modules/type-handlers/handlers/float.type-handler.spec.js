"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const float_type_handler_1 = require("./float.type-handler");
describe('FloatTypeHandler', () => {
    describe('validate', () => {
        it('accepts a number', () => {
            expect(() => float_type_handler_1.FloatTypeHandler.validate(3.14)).not.toThrow();
        });
        it('accepts an integer-valued number (float has no fractional requirement)', () => {
            expect(() => float_type_handler_1.FloatTypeHandler.validate(42)).not.toThrow();
        });
        it('throws on non-number', () => {
            expect(() => float_type_handler_1.FloatTypeHandler.validate('3.14')).toThrow(/expected number/);
        });
        it('throws on NaN', () => {
            expect(() => float_type_handler_1.FloatTypeHandler.validate(NaN)).toThrow(/expected number/);
        });
        it('passes null/undefined through when nullable', () => {
            expect(() => float_type_handler_1.FloatTypeHandler.validate(null, { nullable: true })).not.toThrow();
            expect(() => float_type_handler_1.FloatTypeHandler.validate(undefined, { nullable: true })).not.toThrow();
        });
        it('throws on null/undefined when not nullable', () => {
            expect(() => float_type_handler_1.FloatTypeHandler.validate(null)).toThrow(/expected number/);
        });
        it('does not enforce precision/scale (unlike decimal — float has no `decimals` option)', () => {
            expect(() => float_type_handler_1.FloatTypeHandler.validate(3.14159265358979, { decimals: [2, 1] })).not.toThrow();
        });
    });
    describe('sanitize / format', () => {
        it('defines no sanitize transform — value persists verbatim, mirroring decimal/int', () => {
            expect(float_type_handler_1.FloatTypeHandler.sanitize).toBeUndefined();
        });
        it('defines no format transform', () => {
            expect(float_type_handler_1.FloatTypeHandler.format).toBeUndefined();
        });
    });
});
//# sourceMappingURL=float.type-handler.spec.js.map