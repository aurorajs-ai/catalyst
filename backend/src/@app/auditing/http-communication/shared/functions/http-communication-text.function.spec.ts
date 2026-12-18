import {
  HTTP_COMMUNICATION_URL_MAX_LENGTH,
  cutToLength,
  normalizeHeaders,
  replaceNul,
} from './http-communication-text.function.js';

describe('normalizeHeaders', () => {
  it('lower-cases names and joins array values', () => {
    expect(normalizeHeaders({ 'X-Request-Id': 'r1', Accept: ['a', 'b'] })).toEqual({
      'x-request-id': 'r1',
      accept: 'a, b',
    });
  });

  it.each([
    'authorization',
    'Authorization',
    'AUTHORIZATION',
    'Proxy-Authorization',
    'Cookie',
    'Set-Cookie',
    'X-API-Key',
    'x-api-key',
  ])('always masks %s', (name) => {
    const out = normalizeHeaders({ [name]: 'Bearer abc', 'X-Request-Id': 'r1' });
    expect(out[name.toLowerCase()]).toBe('[masked]');
    expect(out['x-request-id']).toBe('r1');
  });

  it('reads a fetch Headers instance, joining repeated names', () => {
    const headers = new Headers();
    headers.append('X-A', '1');
    headers.append('X-A', '2');
    headers.append('Authorization', 'Bearer abc');
    expect(normalizeHeaders(headers)).toEqual({ 'x-a': '1, 2', authorization: '[masked]' });
  });

  it('skips nullish values and stringifies numbers', () => {
    expect(normalizeHeaders({ a: undefined, b: null, 'content-length': 12 })).toEqual({
      'content-length': '12',
    });
  });

  it('returns an empty object for a non-object input', () => {
    expect(normalizeHeaders(undefined)).toEqual({});
    expect(normalizeHeaders('x')).toEqual({});
  });
});

describe('cutToLength', () => {
  it('keeps a short value', () => {
    expect(cutToLength('abc', 10)).toBe('abc');
  });

  it('cuts the URL to the column length', () => {
    const url = 'https://h/' + 'a'.repeat(3000);
    expect(cutToLength(url, HTTP_COMMUNICATION_URL_MAX_LENGTH)).toHaveLength(2046);
  });

  it('does not leave half a surrogate pair at the cut', () => {
    const out = cutToLength('a' + '😀', 2);
    expect(out).toBe('a');
  });
});

describe('replaceNul', () => {
  it('replaces every U+0000 with U+FFFD, which Postgres text and jsonb accept', () => {
    expect(replaceNul('a\u0000b\u0000')).toBe('a\uFFFDb\uFFFD');
  });

  it('returns a text without U+0000 unchanged', () => {
    expect(replaceNul('plain')).toBe('plain');
  });
});

describe('normalizeHeaders with U+0000', () => {
  it('replaces U+0000 in names and values', () => {
    expect(normalizeHeaders({ 'x-a\u0000': 'v\u0000' })).toEqual({ 'x-a\uFFFD': 'v\uFFFD' });
  });
});
