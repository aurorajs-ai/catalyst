"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const encrypt_1 = require("./encrypt");
describe('Encrypt', () => {
    describe('sha1', () => {
        test('returns a 40-character hex string', () => {
            const result = encrypt_1.Encrypt.sha1('hello');
            expect(result).toMatch(/^[a-f0-9]{40}$/);
        });
        test('produces known SHA-1 digest for "hello"', () => {
            expect(encrypt_1.Encrypt.sha1('hello')).toBe('aaf4c61ddcc5e8a2dabede0f3b482cd9aea9434d');
        });
        test('is deterministic for the same input', () => {
            expect(encrypt_1.Encrypt.sha1('test')).toBe(encrypt_1.Encrypt.sha1('test'));
        });
        test('produces different hashes for different inputs', () => {
            expect(encrypt_1.Encrypt.sha1('abc')).not.toBe(encrypt_1.Encrypt.sha1('xyz'));
        });
        test('handles empty string', () => {
            const result = encrypt_1.Encrypt.sha1('');
            expect(result).toMatch(/^[a-f0-9]{40}$/);
            expect(result).toBe('da39a3ee5e6b4b0d3255bfef95601890afd80709');
        });
    });
    describe('base64Encode', () => {
        test('encodes a simple string', () => {
            expect(encrypt_1.Encrypt.base64Encode('hello')).toBe('aGVsbG8=');
        });
        test('encodes an empty string', () => {
            expect(encrypt_1.Encrypt.base64Encode('')).toBe('');
        });
        test('encodes unicode characters', () => {
            const encoded = encrypt_1.Encrypt.base64Encode('¡Hola!');
            expect(typeof encoded).toBe('string');
            expect(encoded.length).toBeGreaterThan(0);
        });
        test('encodes special characters', () => {
            const encoded = encrypt_1.Encrypt.base64Encode('foo=bar&baz=qux');
            expect(typeof encoded).toBe('string');
            expect(encoded).not.toContain('&');
        });
    });
    describe('base64Decode', () => {
        test('decodes a simple base64 string', () => {
            expect(encrypt_1.Encrypt.base64Decode('aGVsbG8=')).toBe('hello');
        });
        test('decodes an empty string', () => {
            expect(encrypt_1.Encrypt.base64Decode('')).toBe('');
        });
        test('decodes unicode content', () => {
            const original = '¡Hola!';
            const encoded = encrypt_1.Encrypt.base64Encode(original);
            expect(encrypt_1.Encrypt.base64Decode(encoded)).toBe(original);
        });
    });
    describe('base64 round-trip', () => {
        test('encode then decode returns original string', () => {
            const original = 'Hello World 123!@#';
            expect(encrypt_1.Encrypt.base64Decode(encrypt_1.Encrypt.base64Encode(original))).toBe(original);
        });
        test('round-trip preserves unicode', () => {
            const original = '日本語テスト 🌍';
            expect(encrypt_1.Encrypt.base64Decode(encrypt_1.Encrypt.base64Encode(original))).toBe(original);
        });
        test('round-trip preserves multiline content', () => {
            const original = 'line1\nline2\nline3';
            expect(encrypt_1.Encrypt.base64Decode(encrypt_1.Encrypt.base64Encode(original))).toBe(original);
        });
    });
});
//# sourceMappingURL=encrypt.spec.js.map