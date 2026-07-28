"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DecimalTypeHandler = void 0;
exports.DecimalTypeHandler = {
    validate(value, options) {
        if (options?.nullable && (value === null || value === undefined))
            return;
        if (typeof value !== 'number' || isNaN(value)) {
            throw new Error(`${options?.fieldName ?? 'Field'}: expected number, got ${typeof value}`);
        }
        if (options?.decimals) {
            const [precision, scale] = options.decimals;
            const parts = value.toString().split('.');
            const integerDigits = parts[0].replace('-', '').length;
            const decimalDigits = parts[1]?.length ?? 0;
            if (integerDigits + decimalDigits > precision) {
                throw new Error(`${options?.fieldName ?? 'Field'}: exceeds precision of ${precision} digits`);
            }
            if (decimalDigits > scale) {
                throw new Error(`${options?.fieldName ?? 'Field'}: exceeds scale of ${scale} decimal places`);
            }
        }
    },
};
//# sourceMappingURL=decimal.type-handler.js.map