"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IdTypeHandler = void 0;
// Accepts any RFC 4122 UUID v1–v5. v4 (random) remains the dominant case in user
// input; v5 (name-based, deterministic) is required for idempotent seed data.
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
exports.IdTypeHandler = {
    validate(value, options) {
        if (options?.nullable && (value === null || value === undefined))
            return;
        if (typeof value !== 'string' || !UUID_REGEX.test(value)) {
            throw new Error(`${options?.fieldName ?? 'Field'}: value "${String(value)}" is not a valid UUID`);
        }
    },
    sanitize(value) {
        if (typeof value === 'string')
            return value.toLowerCase().trim();
        return value;
    },
};
//# sourceMappingURL=id.type-handler.js.map