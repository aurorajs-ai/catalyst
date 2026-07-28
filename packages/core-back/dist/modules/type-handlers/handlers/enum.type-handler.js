"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EnumTypeHandler = void 0;
exports.EnumTypeHandler = {
    validate(value, options) {
        if (options?.nullable && (value === null || value === undefined))
            return;
        if (typeof value !== 'string') {
            throw new Error(`${options?.fieldName ?? 'Field'}: expected string, got ${typeof value}`);
        }
        if (options?.enumOptions && !options.enumOptions.includes(value)) {
            throw new Error(`${options?.fieldName ?? 'Field'}: "${value}" is not a valid option. Valid: ${options.enumOptions.join(', ')}`);
        }
    },
};
//# sourceMappingURL=enum.type-handler.js.map