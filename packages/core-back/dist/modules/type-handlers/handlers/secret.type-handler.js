"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SecretTypeHandler = void 0;
/**
 * `secret`: a masked-on-read varchar. Stored and validated exactly like `varchar`,
 * persisted VERBATIM (no sanitize transform — a two-way secret such as a Base32 TOTP
 * seed must survive intact for RFC 6238 HMAC verification), and never returned on
 * read (`format` unconditionally drops it, identical to `password`).
 */
exports.SecretTypeHandler = {
    validate(value, options) {
        if (options?.nullable && (value === null || value === undefined))
            return;
        if (typeof value !== 'string') {
            throw new Error(`${options?.fieldName ?? 'Field'}: expected string, got ${typeof value}`);
        }
        if (options?.maxLength && value.length > options.maxLength) {
            throw new Error(`${options?.fieldName ?? 'Field'}: max length is ${options.maxLength}, got ${value.length}`);
        }
        const minLength = options?.rules?.minLength;
        if (minLength !== undefined && value.length < minLength) {
            throw new Error(`${options?.fieldName ?? 'Field'}: min length is ${minLength}, got ${value.length}`);
        }
    },
    // NO sanitize: the value MUST persist exactly as written (verbatim contract).
    format() {
        // never return secret values
        return undefined;
    },
};
//# sourceMappingURL=secret.type-handler.js.map