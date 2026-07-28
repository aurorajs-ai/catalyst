"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const type_handler_types_1 = require("../shared/type-handler.types");
const array_type_handler_1 = require("./array.type-handler");
describe('ArrayTypeHandler', () => {
    describe('validate — baseline (unchanged)', () => {
        it('accepts an array value', () => {
            expect(() => array_type_handler_1.ArrayTypeHandler.validate(['a', 'b'])).not.toThrow();
        });
        it('throws a plain Error when the value is not an array', () => {
            expect(() => array_type_handler_1.ArrayTypeHandler.validate('not-an-array')).toThrow(/expected array/);
        });
        it('passes null/undefined through when nullable', () => {
            expect(() => array_type_handler_1.ArrayTypeHandler.validate(null, { nullable: true })).not.toThrow();
            expect(() => array_type_handler_1.ArrayTypeHandler.validate(undefined, { nullable: true })).not.toThrow();
        });
    });
    describe('validate — rules.minLength (enforce-required-many-to-many-relationships, design.md D3)', () => {
        it('throws a STRUCTURED error carrying the translationKey when the array violates minLength', () => {
            expect.assertions(3);
            try {
                array_type_handler_1.ArrayTypeHandler.validate([], {
                    fieldName: 'roleIds',
                    rules: { minLength: 1, translationKey: 'iam.error.userRolesRequired' },
                });
            }
            catch (error) {
                expect((0, type_handler_types_1.isStructuredHandlerError)(error)).toBe(true);
                expect(error.translation).toBe('iam.error.userRolesRequired');
                expect(error.message).toMatch(/roleIds/);
            }
        });
        it('passes when the array has at least minLength elements', () => {
            expect(() => array_type_handler_1.ArrayTypeHandler.validate(['role-1'], {
                rules: { minLength: 1, translationKey: 'iam.error.userRolesRequired' },
            })).not.toThrow();
        });
        it('passes for null/undefined when nullable — minLength does not apply to an absent value', () => {
            expect(() => array_type_handler_1.ArrayTypeHandler.validate(null, {
                nullable: true,
                rules: { minLength: 1, translationKey: 'iam.error.userRolesRequired' },
            })).not.toThrow();
            expect(() => array_type_handler_1.ArrayTypeHandler.validate(undefined, {
                nullable: true,
                rules: { minLength: 1, translationKey: 'iam.error.userRolesRequired' },
            })).not.toThrow();
        });
        it('preserves the pre-existing isArray-only behaviour when rules.minLength is absent', () => {
            expect(() => array_type_handler_1.ArrayTypeHandler.validate([])).not.toThrow();
            expect(() => array_type_handler_1.ArrayTypeHandler.validate([], { rules: {} })).not.toThrow();
        });
        // F4b (Judgment Day round 1, hardening, user-approved): the structured-error shape is
        // reserved for the case a translation actually exists. Without a translationKey there is
        // nothing for the frontend to translate, so this falls back to a plain Error(string) —
        // identical to every other handler's failure mode — instead of a StructuredHandlerError
        // carrying an empty `translation: ''`.
        it('throws a PLAIN Error (not structured) when minLength is violated but translationKey is absent', () => {
            expect.assertions(3);
            try {
                array_type_handler_1.ArrayTypeHandler.validate([], {
                    fieldName: 'roleIds',
                    rules: { minLength: 1 },
                });
            }
            catch (error) {
                expect((0, type_handler_types_1.isStructuredHandlerError)(error)).toBe(false);
                expect(error).toBeInstanceOf(Error);
                expect(error.message).toMatch(/roleIds/);
            }
        });
    });
});
//# sourceMappingURL=array.type-handler.spec.js.map