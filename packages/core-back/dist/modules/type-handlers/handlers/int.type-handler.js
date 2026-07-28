"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IntTypeHandler = void 0;
exports.IntTypeHandler = {
    validate(value, options) {
        if (options?.nullable && (value === null || value === undefined))
            return;
        if (typeof value !== 'number' || !Number.isInteger(value)) {
            throw new Error(`${options?.fieldName ?? 'Field'}: expected integer, got ${typeof value}`);
        }
    },
};
//# sourceMappingURL=int.type-handler.js.map