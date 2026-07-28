"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JsonbTypeHandler = exports.JsonTypeHandler = void 0;
exports.JsonTypeHandler = {
    validate(value, options) {
        if (options?.nullable && (value === null || value === undefined))
            return;
        if (typeof value !== 'object') {
            throw new Error(`${options?.fieldName ?? 'Field'}: expected object or array, got ${typeof value}`);
        }
    },
};
exports.JsonbTypeHandler = {
    validate(value, options) {
        if (options?.nullable && (value === null || value === undefined))
            return;
        if (typeof value !== 'object') {
            throw new Error(`${options?.fieldName ?? 'Field'}: expected object or array, got ${typeof value}`);
        }
    },
};
//# sourceMappingURL=json.type-handler.js.map