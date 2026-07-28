"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Json = void 0;
class Json {
    /**
     * Determines whether a string is valid JSON.
     *
     * Attempts to parse the given string using `JSON.parse`.
     * Returns `true` if parsing succeeds, `false` otherwise.
     *
     * @param value - The string to validate as JSON.
     * @returns `true` if the string is valid JSON, `false` otherwise.
     *
     * @example
     * ```ts
     * Json.isValid('{"key":"value"}'); // true
     * Json.isValid('not json');        // false
     * ```
     */
    static isValid(value) {
        try {
            JSON.parse(value);
            return true;
        }
        catch {
            return false;
        }
    }
}
exports.Json = Json;
//# sourceMappingURL=json.js.map