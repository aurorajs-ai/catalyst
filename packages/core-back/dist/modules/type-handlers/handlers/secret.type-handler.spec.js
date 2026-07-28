"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const secret_type_handler_1 = require("./secret.type-handler");
describe('SecretTypeHandler', () => {
    describe('validate', () => {
        it('accepts a string', () => {
            expect(() => secret_type_handler_1.SecretTypeHandler.validate('JBSWY3DPEHPK3PXP')).not.toThrow();
        });
        it('throws on non-string', () => {
            expect(() => secret_type_handler_1.SecretTypeHandler.validate(12345)).toThrow(/expected string/);
        });
        it('passes null/undefined through when nullable', () => {
            expect(() => secret_type_handler_1.SecretTypeHandler.validate(null, { nullable: true })).not.toThrow();
            expect(() => secret_type_handler_1.SecretTypeHandler.validate(undefined, { nullable: true })).not.toThrow();
        });
        it('throws on null/undefined when not nullable', () => {
            expect(() => secret_type_handler_1.SecretTypeHandler.validate(null)).toThrow(/expected string/);
        });
        it('throws when maxLength is exceeded', () => {
            expect(() => secret_type_handler_1.SecretTypeHandler.validate('a'.repeat(300), { maxLength: 255 })).toThrow(/max length is 255/);
        });
        it('does not enforce an implicit minLength floor (unlike password)', () => {
            expect(() => secret_type_handler_1.SecretTypeHandler.validate('ab')).not.toThrow();
        });
        it('honors an optional rules.minLength when provided', () => {
            expect(() => secret_type_handler_1.SecretTypeHandler.validate('ab', { rules: { minLength: 4 } })).toThrow(/min length is 4/);
        });
    });
    describe('sanitize', () => {
        it('defines no sanitize transform — value persists verbatim', () => {
            expect(secret_type_handler_1.SecretTypeHandler.sanitize).toBeUndefined();
        });
    });
    describe('format', () => {
        it('returns undefined for a string input', () => {
            expect(secret_type_handler_1.SecretTypeHandler.format('JBSWY3DPEHPK3PXP')).toBeUndefined();
        });
        it('returns undefined for null', () => {
            expect(secret_type_handler_1.SecretTypeHandler.format(null)).toBeUndefined();
        });
        it('returns undefined for undefined', () => {
            expect(secret_type_handler_1.SecretTypeHandler.format(undefined)).toBeUndefined();
        });
    });
});
//# sourceMappingURL=secret.type-handler.spec.js.map