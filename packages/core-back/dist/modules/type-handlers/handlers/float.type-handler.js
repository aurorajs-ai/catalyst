"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FloatTypeHandler = void 0;
/**
 * Mirrors `DecimalTypeHandler.validate` minus the `options.decimals`
 * precision/scale check — `float` (aurora-2.0.json `type` enum) has no
 * `decimals` option, it's an unconstrained floating-point number. No
 * `sanitize`/`format`, same as `decimal`/`int`/`bigint`.
 */
exports.FloatTypeHandler = {
    validate(value, options) {
        if (options?.nullable && (value === null || value === undefined))
            return;
        if (typeof value !== 'number' || isNaN(value)) {
            throw new Error(`${options?.fieldName ?? 'Field'}: expected number, got ${typeof value}`);
        }
    },
};
//# sourceMappingURL=float.type-handler.js.map