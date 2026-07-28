"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BigintTypeHandler = void 0;
exports.BigintTypeHandler = {
    validate(value, options) {
        if (options?.nullable && (value === null || value === undefined))
            return;
        if (typeof value !== 'number' || !Number.isInteger(value)) {
            throw new Error(`${options?.fieldName ?? 'Field'}: expected integer, got ${typeof value}`);
        }
    },
};
//# sourceMappingURL=bigint.type-handler.js.map