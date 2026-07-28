"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VarcharTypeHandler = void 0;
exports.VarcharTypeHandler = {
    validate(value, options) {
        if (options?.nullable && (value === null || value === undefined))
            return;
        if (typeof value !== 'string') {
            throw new Error(`${options?.fieldName ?? 'Field'}: expected string, got ${typeof value}`);
        }
        if (options?.maxLength && value.length > options.maxLength) {
            throw new Error(`${options?.fieldName ?? 'Field'}: max length is ${options.maxLength}, got ${value.length}`);
        }
        const minLength = options?.rules?.minLength;
        if (minLength !== undefined && value.length < minLength) {
            throw new Error(`${options?.fieldName ?? 'Field'}: min length is ${minLength}, got ${value.length}`);
        }
    },
    sanitize(value) {
        if (typeof value === 'string')
            return value.trim();
        return value;
    },
};
//# sourceMappingURL=varchar.type-handler.js.map