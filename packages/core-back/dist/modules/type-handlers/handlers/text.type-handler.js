"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TextTypeHandler = void 0;
exports.TextTypeHandler = {
    validate(value, options) {
        if (options?.nullable && (value === null || value === undefined))
            return;
        if (typeof value !== 'string') {
            throw new Error(`${options?.fieldName ?? 'Field'}: expected string, got ${typeof value}`);
        }
    },
    sanitize(value) {
        if (typeof value === 'string')
            return value.trim();
        return value;
    },
};
//# sourceMappingURL=text.type-handler.js.map