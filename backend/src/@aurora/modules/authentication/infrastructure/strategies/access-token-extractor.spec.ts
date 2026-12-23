import type { Request } from 'express';
import { extractAccessToken, keepSessionAccessToken } from './access-token-extractor.js';

const request = (authorization?: string): Request =>
  ({ headers: authorization === undefined ? {} : { authorization } }) as unknown as Request;

describe('extractAccessToken', () => {
  it('reads the bearer token of the header', () => {
    expect(extractAccessToken(request('Bearer from-header'))).toBe('from-header');
  });

  it('gives nothing without a header and without a resolved session', () => {
    expect(extractAccessToken(request())).toBeNull();
  });

  it('reads the token of the session when the request has no header', () => {
    const req = request();
    keepSessionAccessToken(req, 'from-session');

    expect(extractAccessToken(req)).toBe('from-session');
    expect(req.headers).toEqual({});
  });

  it.each(['Bearer from-header', 'Basic abc', 'Bearer', ''])(
    'never reads the session of a request with the header %j',
    (authorization) => {
      const req = request(authorization);
      keepSessionAccessToken(req, 'from-session');

      expect(extractAccessToken(req)).not.toBe('from-session');
    },
  );
});
