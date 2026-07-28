"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Format = Format;
const format_record_functions_1 = require("../functions/format-record.functions");
/**
 * Method decorator that formats the return value through the
 * type handler pipeline after the method executes.
 *
 * Automatically detects the return shape:
 *   - Single object  → formats the object
 *   - Array          → formats each element
 *   - Pagination     → formats each element in .rows
 *
 * Reads timezone from the last argument (HandlerMeta).
 *
 * @example
 * @Format(IamTagFieldSchema)
 * async main(query?, constraint?, meta?: HandlerMeta): Promise<IamTag[]> { }
 */
function Format(schema) {
    return function (_target, _propertyKey, descriptor) {
        const originalMethod = descriptor.value;
        descriptor.value = async function (...args) {
            const meta = args[args.length - 1];
            const result = await originalMethod.apply(this, args);
            if (result === null || result === undefined)
                return result;
            // Pagination: { total, count, rows }
            if (isPagination(result)) {
                return {
                    ...result,
                    rows: result.rows.map((row) => (0, format_record_functions_1.formatRecord)(row, schema, meta?.timezone)),
                };
            }
            // Array
            if (Array.isArray(result)) {
                return result.map((item) => (0, format_record_functions_1.formatRecord)(item, schema, meta?.timezone));
            }
            // Primitive return values (e.g. boolean from bulk-create handlers
            // that return `true` to signal success) are not record-shaped — return
            // them as-is. Without this, `formatRecord` would attempt
            // `field.name in result` against a primitive and throw TypeError.
            if (typeof result !== 'object')
                return result;
            // Single object
            return (0, format_record_functions_1.formatRecord)(result, schema, meta?.timezone);
        };
        return descriptor;
    };
}
function isPagination(value) {
    return (typeof value === 'object' &&
        value !== null &&
        'rows' in value &&
        'total' in value &&
        Array.isArray(value.rows));
}
//# sourceMappingURL=format.decorator.js.map