"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SmallintTypeHandler = void 0;
exports.SmallintTypeHandler = {
    validate(value, options) {
        if (options?.nullable && (value === null || value === undefined))
            return;
        if (typeof value !== 'number' || !Number.isInteger(value)) {
            throw new Error(`${options?.fieldName ?? 'Field'}: expected integer, got ${typeof value}`);
        }
    },
};
//# sourceMappingURL=smallint.type-handler.js.map