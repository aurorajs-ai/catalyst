import { ForbiddenException } from '@nestjs/common';
import { oAuthAssertAllowedOrigin } from './o-auth-assert-allowed-origin.function.js';

const makeReq = (origin: string | undefined) => ({
  headers: origin === undefined ? {} : { origin },
  protocol: 'https',
  get: (name: string) => (name.toLowerCase() === 'host' ? 'api.example.com' : undefined),
});

describe('oAuthAssertAllowedOrigin', () => {
  it('returns for an Origin in the allowlist', () => {
    expect(() =>
      oAuthAssertAllowedOrigin(makeReq('https://app.example.com'), 'https://app.example.com'),
    ).not.toThrow();
  });

  it('throws 403 access_denied, with statusCode and description, for a foreign Origin', () => {
    const error = (() => {
      try {
        oAuthAssertAllowedOrigin(makeReq('https://evil.example'), 'https://app.example.com');
      } catch (e) {
        return e;
      }
    })();

    expect(error).toBeInstanceOf(ForbiddenException);
    expect((error as ForbiddenException).getResponse()).toEqual({
      error: 'access_denied',
      statusCode: 403,
      error_description: 'The request Origin is missing or not allowed.',
    });
  });

  it('throws for a missing Origin', () => {
    expect(() => oAuthAssertAllowedOrigin(makeReq(undefined), 'https://app.example.com')).toThrow(
      ForbiddenException,
    );
  });

  it('falls back to the backend own origin (protocol + Host) when the allowlist is unset', () => {
    expect(() =>
      oAuthAssertAllowedOrigin(makeReq('https://api.example.com'), undefined),
    ).not.toThrow();
    expect(() => oAuthAssertAllowedOrigin(makeReq('https://app.example.com'), undefined)).toThrow(
      ForbiddenException,
    );
  });
});
