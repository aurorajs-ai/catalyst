import {
  callbackFor,
  CONFIG,
  createHarness,
  tokenResponse,
} from './testing/authentication-harness';

describe('AuthenticationService.signIn', () => {
  it('opens the authorization endpoint with PKCE S256 and no secret', async () => {
    const { service, browser } = createHarness({ browser: callbackFor() });
    await service.signIn();

    const url = new URL(browser.opened[0].url);
    expect(`${url.origin}${url.pathname}`).toBe(`${CONFIG.restUrl}/o-auth/authorize`);
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('client_id')).toBe(CONFIG.applicationCode);
    expect(url.searchParams.get('redirect_uri')).toBe(CONFIG.returnAddress);
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('code_challenge')).toBeTruthy();
    expect(url.searchParams.get('state')).toBeTruthy();
    expect(url.searchParams.has('client_secret')).toBe(false);
    expect(browser.opened[0].returnAddress).toBe(CONFIG.returnAddress);
  });

  it('redeems the code as a public client and keeps the session', async () => {
    const { service, session, requests, browser } = createHarness({
      browser: callbackFor(),
      respond: () => ({ status: 200, body: tokenResponse('access-1', 'refresh-1') }),
    });

    const outcome = await service.signIn();

    expect(outcome).toEqual({ kind: 'signed-in' });
    expect(requests).toHaveLength(1);
    const [redeem] = requests;
    expect(redeem.url).toBe(`${CONFIG.restUrl}/o-auth/token`);
    expect(redeem.method).toBe('POST');
    expect(redeem.body.get('grant_type')).toBe('authorization_code');
    expect(redeem.body.get('code')).toBe('the-code');
    expect(redeem.body.get('client_id')).toBe(CONFIG.applicationCode);
    expect(redeem.body.get('redirect_uri')).toBe(CONFIG.returnAddress);
    expect(redeem.body.has('client_secret')).toBe(false);
    expect(JSON.stringify(redeem.headers).toLowerCase()).not.toContain('authorization');

    // the verifier sent matches the challenge that the authorization request carried
    const challenge = new URL(browser.opened[0].url).searchParams.get('code_challenge');
    const { challengeOf } = await import('./testing/authentication-harness');
    expect(await challengeOf(redeem.body.get('code_verifier') ?? '')).toBe(challenge);

    expect(session.tokens()).toEqual({ accessToken: 'access-1', refreshToken: 'refresh-1' });
  });

  it('returns to the entry point without a session when the user closes the browser', async () => {
    const { service, session, requests } = createHarness({
      browser: () => ({ kind: 'cancelled' }),
    });

    expect(await service.signIn()).toEqual({ kind: 'cancelled' });
    expect(requests).toHaveLength(0);
    expect(session.tokens()).toBeNull();
  });

  it('can start again after a cancellation', async () => {
    let attempt = 0;
    const { service, session } = createHarness({
      browser: (request) => (++attempt === 1 ? { kind: 'cancelled' } : callbackFor()(request)),
    });

    await service.signIn();
    expect(await service.signIn()).toEqual({ kind: 'signed-in' });
    expect(session.tokens()).not.toBeNull();
  });

  it('rejects a callback whose state is not the pending one and redeems nothing', async () => {
    const { service, session, requests } = createHarness({
      browser: callbackFor({ state: 'forged' }),
    });

    const outcome = await service.signIn();

    expect(outcome.kind).toBe('rejected');
    expect(requests).toHaveLength(0);
    expect(session.tokens()).toBeNull();
  });

  it('rejects a callback that arrives at another address than the return address', async () => {
    const { service, requests } = createHarness({
      browser: callbackFor({ base: 'http://localhost:8299/elsewhere' }),
    });
    expect((await service.signIn()).kind).toBe('rejected');
    expect(requests).toHaveLength(0);

    const other = createHarness({
      browser: callbackFor({ base: 'https://evil.example/auth/callback' }),
    });
    expect((await other.service.signIn()).kind).toBe('rejected');
    expect(other.requests).toHaveLength(0);
  });

  it('rejects a callback that carries an authorization error', async () => {
    const { service, requests } = createHarness({
      browser: (request) => {
        const callback = new URL(CONFIG.returnAddress);
        callback.searchParams.set('error', 'access_denied');
        callback.searchParams.set('state', new URL(request.url).searchParams.get('state') ?? '');
        return { kind: 'callback', url: callback.toString() };
      },
    });

    expect((await service.signIn()).kind).toBe('rejected');
    expect(requests).toHaveLength(0);
  });

  it('rejects a callback when no request is pending, and a callback used twice', async () => {
    const { service, requests } = createHarness({ browser: callbackFor() });
    const stray = `${CONFIG.returnAddress}?code=c&state=s`;

    expect((await service.completeSignIn(stray)).kind).toBe('rejected');

    let captured = '';
    const replay = createHarness({
      browser: (request) => {
        const answer = callbackFor()(request);
        if (answer.kind === 'callback') captured = answer.url;
        return answer;
      },
    });
    await replay.service.signIn();
    expect((await replay.service.completeSignIn(captured)).kind).toBe('rejected');
    expect(replay.requests).toHaveLength(1);
    expect(requests).toHaveLength(0);
  });

  it('creates no session when the server refuses the code', async () => {
    const { service, session } = createHarness({
      browser: callbackFor(),
      respond: () => ({ status: 400, body: { error: 'invalid_grant' } }),
    });

    expect((await service.signIn()).kind).toBe('rejected');
    expect(session.tokens()).toBeNull();
  });

  it('reports a server that cannot be reached as unavailable, not as a refusal', async () => {
    const { service, session } = createHarness({
      browser: callbackFor(),
      respond: () => 'network-error',
    });

    expect((await service.signIn()).kind).toBe('unavailable');
    expect(session.tokens()).toBeNull();
  });

  it('reports a 200 answer that is not JSON as unavailable and stores nothing', async () => {
    const { service, session, storage } = createHarness({
      browser: callbackFor(),
      respond: () => ({ status: 200, raw: '<html>log in to the wifi</html>' }),
    });

    expect((await service.signIn()).kind).toBe('unavailable');
    expect(session.tokens()).toBeNull();
    expect(storage.entries.has('session')).toBe(false);
  });
});
