"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TimestampTypeHandler = void 0;
exports.TimestampTypeHandler = {
    validate(value, options) {
        if (options?.nullable && (value === null || value === undefined))
            return;
        if (typeof value === 'string' && isNaN(Date.parse(value))) {
            throw new Error(`${options?.fieldName ?? 'Field'}: "${value}" is not a valid timestamp`);
        }
    },
    /**
     * Sanitize: normalize to UTC ISO string before persisting.
     */
    sanitize(value) {
        if (value === null || value === undefined)
            return value;
        if (typeof value === 'string' || value instanceof Date) {
            const date = new Date(value);
            if (isNaN(date.getTime()))
                return value;
            return date.toISOString();
        }
        return value;
    },
    /**
     * Format: apply timezone when returning data to the consumer.
     */
    format(value, options) {
        if (value === null || value === undefined)
            return value;
        if (!options?.timezone)
            return value;
        if (typeof value === 'string' || value instanceof Date) {
            const date = new Date(value);
            if (isNaN(date.getTime()))
                return value;
            return date.toLocaleString('en-US', { timeZone: options.timezone });
        }
        return value;
    },
};
//# sourceMappingURL=timestamp.type-handler.js.map