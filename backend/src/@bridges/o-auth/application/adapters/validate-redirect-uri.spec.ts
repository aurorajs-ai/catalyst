// TDD — RED phase for validateRedirectUri
// Tests written BEFORE the implementation exists.

import { validateRedirectUri } from './validate-redirect-uri';

describe('validateRedirectUri', () => {
  // Accepted: absolute http(s) URLs
  const validCases = [
    'https://example.com/callback',
    'https://app.example.com/auth/callback',
    'http://localhost:3000/callback',
    'https://sub.domain.example.com/oauth/callback',
    'http://192.168.1.100/callback',
    'https://example.com/callback?foo=bar',
  ];

  // Rejected cases
  const invalidCases = [
    // Relative URLs
    '/callback',
    'callback',
    './callback',
    '../callback',
    // Non-http(s) schemes
    'ftp://example.com/callback',
    'ws://example.com/callback',
    'file:///etc/passwd',
    'javascript:alert(1)',
    // Empty / null / undefined
    '',
    // Fragment-only (no scheme)
    '#callback',
    // With fragment (not allowed — BR-OAUTH-AUTHCODE-005)
    'https://example.com/callback#fragment',
  ];

  test.each(validCases)('accepts %s', (uri) => {
    expect(() => validateRedirectUri(uri)).not.toThrow();
  });

  test.each(invalidCases)('rejects %s', (uri) => {
    expect(() => validateRedirectUri(uri)).toThrow();
  });
});
