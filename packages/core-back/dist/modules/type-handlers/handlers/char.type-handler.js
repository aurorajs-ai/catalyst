"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CharTypeHandler = void 0;
exports.CharTypeHandler = {
    validate(value, options) {
        if (options?.nullable && (value === null || value === undefined))
            return;
        if (typeof value !== 'string') {
            throw new Error(`${options?.fieldName ?? 'Field'}: expected string, got ${typeof value}`);
        }
        if (options?.maxLength && value.length !== options.maxLength) {
            throw new Error(`${options?.fieldName ?? 'Field'}: expected exactly ${options.maxLength} characters, got ${value.length}`);
        }
    },
    sanitize(value) {
        if (typeof value === 'string')
            return value.trim();
        return value;
    },
};
//# sourceMappingURL=char.type-handler.js.map