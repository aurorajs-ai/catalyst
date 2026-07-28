"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BooleanTypeHandler = void 0;
exports.BooleanTypeHandler = {
    validate(value, options) {
        if (options?.nullable && (value === null || value === undefined))
            return;
        if (typeof value !== 'boolean') {
            throw new Error(`${options?.fieldName ?? 'Field'}: expected boolean, got ${typeof value}`);
        }
    },
};
//# sourceMappingURL=boolean.type-handler.js.map