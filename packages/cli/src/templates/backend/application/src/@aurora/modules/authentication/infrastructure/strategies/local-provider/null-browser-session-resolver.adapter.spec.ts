import { NullBrowserSessionResolverAdapter } from './null-browser-session-resolver.adapter.js';

describe('NullBrowserSessionResolverAdapter', () => {
  it('gives no session, whatever cookie the request carries', async () => {
    const request = { headers: { cookie: '__Host-Http-aurora-session-aurora=abc' } };

    await expect(new NullBrowserSessionResolverAdapter().resolve(request)).resolves.toEqual({
      kind: 'none',
    });
  });

  it('reports no session cookie, so the request is answered as one without a credential', () => {
    const request = { headers: { cookie: '__Host-Http-aurora-session-aurora=abc' } };

    expect(new NullBrowserSessionResolverAdapter().hasSessionCookie(request)).toBe(false);
  });
});
