import { Json } from './json.js';

describe('Json', () => {
  describe('isValid', () => {
    it('should return true for a valid JSON object', () => {
      expect(Json.isValid('{"key":"value"}')).toBe(true);
    });

    it('should return true for a valid JSON array', () => {
      expect(Json.isValid('[1, 2, 3]')).toBe(true);
    });

    it('should return true for a valid JSON string', () => {
      expect(Json.isValid('"hello"')).toBe(true);
    });

    it('should return true for a valid JSON number', () => {
      expect(Json.isValid('42')).toBe(true);
    });

    it('should return true for a valid JSON boolean', () => {
      expect(Json.isValid('true')).toBe(true);
      expect(Json.isValid('false')).toBe(true);
    });

    it('should return true for valid JSON null', () => {
      expect(Json.isValid('null')).toBe(true);
    });

    it('should return true for a nested JSON object', () => {
      expect(Json.isValid('{"a":{"b":{"c":1}}}')).toBe(true);
    });

    it('should return false for an invalid JSON string', () => {
      expect(Json.isValid('not json')).toBe(false);
    });

    it('should return false for a malformed JSON object', () => {
      expect(Json.isValid('{key: value}')).toBe(false);
    });

    it('should return false for a trailing comma', () => {
      expect(Json.isValid('{"key":"value",}')).toBe(false);
    });

    it('should return false for single quotes', () => {
      expect(Json.isValid("{'key':'value'}")).toBe(false);
    });

    it('should return false for an empty string', () => {
      expect(Json.isValid('')).toBe(false);
    });

    it('should return true for an empty JSON object', () => {
      expect(Json.isValid('{}')).toBe(true);
    });

    it('should return true for an empty JSON array', () => {
      expect(Json.isValid('[]')).toBe(true);
    });
  });
});
