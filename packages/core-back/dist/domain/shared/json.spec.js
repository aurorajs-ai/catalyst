"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const json_1 = require("./json");
describe('Json', () => {
    describe('isValid', () => {
        it('should return true for a valid JSON object', () => {
            expect(json_1.Json.isValid('{"key":"value"}')).toBe(true);
        });
        it('should return true for a valid JSON array', () => {
            expect(json_1.Json.isValid('[1, 2, 3]')).toBe(true);
        });
        it('should return true for a valid JSON string', () => {
            expect(json_1.Json.isValid('"hello"')).toBe(true);
        });
        it('should return true for a valid JSON number', () => {
            expect(json_1.Json.isValid('42')).toBe(true);
        });
        it('should return true for a valid JSON boolean', () => {
            expect(json_1.Json.isValid('true')).toBe(true);
            expect(json_1.Json.isValid('false')).toBe(true);
        });
        it('should return true for valid JSON null', () => {
            expect(json_1.Json.isValid('null')).toBe(true);
        });
        it('should return true for a nested JSON object', () => {
            expect(json_1.Json.isValid('{"a":{"b":{"c":1}}}')).toBe(true);
        });
        it('should return false for an invalid JSON string', () => {
            expect(json_1.Json.isValid('not json')).toBe(false);
        });
        it('should return false for a malformed JSON object', () => {
            expect(json_1.Json.isValid('{key: value}')).toBe(false);
        });
        it('should return false for a trailing comma', () => {
            expect(json_1.Json.isValid('{"key":"value",}')).toBe(false);
        });
        it('should return false for single quotes', () => {
            expect(json_1.Json.isValid("{'key':'value'}")).toBe(false);
        });
        it('should return false for an empty string', () => {
            expect(json_1.Json.isValid('')).toBe(false);
        });
        it('should return true for an empty JSON object', () => {
            expect(json_1.Json.isValid('{}')).toBe(true);
        });
        it('should return true for an empty JSON array', () => {
            expect(json_1.Json.isValid('[]')).toBe(true);
        });
    });
});
//# sourceMappingURL=json.spec.js.map