import { Encrypt } from './encrypt';

describe('Encrypt', () => {
  describe('sha1', () => {
    test('returns a 40-character hex string', () => {
      const result = Encrypt.sha1('hello');
      expect(result).toMatch(/^[a-f0-9]{40}$/);
    });

    test('produces known SHA-1 digest for "hello"', () => {
      expect(Encrypt.sha1('hello')).toBe(
        'aaf4c61ddcc5e8a2dabede0f3b482cd9aea9434d',
      );
    });

    test('is deterministic for the same input', () => {
      expect(Encrypt.sha1('test')).toBe(Encrypt.sha1('test'));
    });

    test('produces different hashes for different inputs', () => {
      expect(Encrypt.sha1('abc')).not.toBe(Encrypt.sha1('xyz'));
    });

    test('handles empty string', () => {
      const result = Encrypt.sha1('');
      expect(result).toMatch(/^[a-f0-9]{40}$/);
      expect(result).toBe('da39a3ee5e6b4b0d3255bfef95601890afd80709');
    });
  });

  describe('base64Encode', () => {
    test('encodes a simple string', () => {
      expect(Encrypt.base64Encode('hello')).toBe('aGVsbG8=');
    });

    test('encodes an empty string', () => {
      expect(Encrypt.base64Encode('')).toBe('');
    });

    test('encodes unicode characters', () => {
      const encoded = Encrypt.base64Encode('¡Hola!');
      expect(typeof encoded).toBe('string');
      expect(encoded.length).toBeGreaterThan(0);
    });

    test('encodes special characters', () => {
      const encoded = Encrypt.base64Encode('foo=bar&baz=qux');
      expect(typeof encoded).toBe('string');
      expect(encoded).not.toContain('&');
    });
  });

  describe('base64Decode', () => {
    test('decodes a simple base64 string', () => {
      expect(Encrypt.base64Decode('aGVsbG8=')).toBe('hello');
    });

    test('decodes an empty string', () => {
      expect(Encrypt.base64Decode('')).toBe('');
    });

    test('decodes unicode content', () => {
      const original = '¡Hola!';
      const encoded = Encrypt.base64Encode(original);
      expect(Encrypt.base64Decode(encoded)).toBe(original);
    });
  });

  describe('base64 round-trip', () => {
    test('encode then decode returns original string', () => {
      const original = 'Hello World 123!@#';
      expect(Encrypt.base64Decode(Encrypt.base64Encode(original))).toBe(
        original,
      );
    });

    test('round-trip preserves unicode', () => {
      const original = '日本語テスト 🌍';
      expect(Encrypt.base64Decode(Encrypt.base64Encode(original))).toBe(
        original,
      );
    });

    test('round-trip preserves multiline content', () => {
      const original = 'line1\nline2\nline3';
      expect(Encrypt.base64Decode(Encrypt.base64Encode(original))).toBe(
        original,
      );
    });
  });
});
