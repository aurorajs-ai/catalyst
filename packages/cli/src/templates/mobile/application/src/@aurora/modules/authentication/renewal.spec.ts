import {
  callbackFor,
  createHarness,
  Responder,
  tokenResponse,
} from './testing/authentication-harness';

async function signedIn(respond: Responder) {
  const harness = createHarness({ browser: callbackFor(), respond });
  await harness.service.signIn();
  harness.requests.length = 0;
  return harness;
}

const isRefresh = (body: URLSearchParams) => body.get('grant_type') === 'refresh_token';

describe('AuthenticationService.renew', () => {
  it('exchanges the refresh token as a public client and stores the rotated pair', async () => {
    const harness = await signedIn(({ body }) =>
      isRefresh(body)
        ? { status: 200, body: tokenResponse('access-2', 'refresh-2') }
        : { status: 200, body: tokenResponse('access-1', 'refresh-1') },
    );

    expect(await harness.service.renew()).toBe('renewed');

    const [request] = harness.requests;
    expect(request.body.get('refresh_token')).toBe('refresh-1');
    expect(request.body.get('client_id')).toBe('aurora-mobile');
    expect(request.body.has('client_secret')).toBe(false);
    expect(harness.session.tokens()).toEqual({
      accessToken: 'access-2',
      refreshToken: 'refresh-2',
    });
  });

  it('shares one renewal among concurrent callers', async () => {
    const harness = await signedIn(({ body }) =>
      isRefresh(body)
        ? { status: 200, body: tokenResponse('access-2', 'refresh-2') }
        : { status: 200, body: tokenResponse('access-1', 'refresh-1') },
    );

    const outcomes = await Promise.all([
      harness.service.renew(),
      harness.service.renew(),
      harness.service.renew(),
    ]);

    expect(outcomes).toEqual(['renewed', 'renewed', 'renewed']);
    expect(harness.requests.filter(({ body }) => isRefresh(body))).toHaveLength(1);
  });

  it('can renew again once the shared renewal has finished', async () => {
    let generation = 1;
    const harness = await signedIn(({ body }) =>
      isRefresh(body)
        ? { status: 200, body: tokenResponse(`access-${++generation}`, `refresh-${generation}`) }
        : { status: 200, body: tokenResponse('access-1', 'refresh-1') },
    );

    await harness.service.renew();
    await harness.service.renew();

    expect(harness.requests.filter(({ body }) => isRefresh(body))).toHaveLength(2);
  });

  it('ends the session and returns to sign-in when the server rejects the renewal', async () => {
    const harness = await signedIn(({ body }) =>
      isRefresh(body)
        ? { status: 400, body: { error: 'invalid_grant' } }
        : { status: 200, body: tokenResponse('a1', 'r1') },
    );

    expect(await harness.service.renew()).toBe('rejected');

    expect(harness.session.tokens()).toBeNull();
    expect(harness.storage.entries.has('session')).toBe(false);
    expect(harness.signInRedirects).toHaveLength(1);
  });

  it('keeps the session when there is no connection', async () => {
    let offline = false;
    const harness = await signedIn(({ body }) => {
      if (isRefresh(body) && offline) return 'network-error';
      return { status: 200, body: tokenResponse('a1', 'r1') };
    });
    offline = true;

    expect(await harness.service.renew()).toBe('unavailable');

    expect(harness.session.tokens()).toEqual({ accessToken: 'a1', refreshToken: 'r1' });
    expect(harness.signInRedirects).toHaveLength(0);
  });

  it('keeps the session when the server fails with a 5xx', async () => {
    const harness = await signedIn(({ body }) =>
      isRefresh(body) ? { status: 503 } : { status: 200, body: tokenResponse('a1', 'r1') },
    );

    expect(await harness.service.renew()).toBe('unavailable');
    expect(harness.session.tokens()).not.toBeNull();
  });

  it('reports a rejection when there is no session to renew', async () => {
    const harness = createHarness();
    expect(await harness.service.renew()).toBe('rejected');
    expect(harness.requests).toHaveLength(0);
  });

  it.each([
    [429, {}],
    [408, {}],
    [401, { error: 'invalid_client' }],
    [403, {}],
    [404, {}],
    [400, { error: 'invalid_request' }],
  ])(
    'keeps the session when the answer is a %i that is not a refused grant',
    async (status, body) => {
      const harness = await signedIn(({ body: form }) =>
        isRefresh(form) ? { status, body } : { status: 200, body: tokenResponse('a1', 'r1') },
      );

      expect(await harness.service.renew()).toBe('unavailable');

      expect(harness.session.tokens()).not.toBeNull();
      expect(harness.signInRedirects).toHaveLength(0);
    },
  );

  it('keeps the session when a 400 does not carry an OAuth error', async () => {
    const harness = await signedIn(({ body }) =>
      isRefresh(body)
        ? { status: 400, raw: '<html>proxy</html>' }
        : { status: 200, body: tokenResponse('a1', 'r1') },
    );

    expect(await harness.service.renew()).toBe('unavailable');
    expect(harness.session.tokens()).not.toBeNull();
  });

  it('keeps the session when a 200 answer is not JSON, as a captive portal sends', async () => {
    const harness = await signedIn(({ body }) =>
      isRefresh(body)
        ? { status: 200, raw: '<html>log in to the wifi</html>' }
        : { status: 200, body: tokenResponse('a1', 'r1') },
    );

    expect(await harness.service.renew()).toBe('unavailable');

    expect(harness.session.tokens()).toEqual({ accessToken: 'a1', refreshToken: 'r1' });
    expect(harness.signInRedirects).toHaveLength(0);
  });

  describe('when the session changes while the server is answering', () => {
    async function renewing(answer: { status: number; body?: unknown }) {
      let release!: () => void;
      const gate = new Promise<void>((resolve) => (release = resolve));
      const harness = createHarness({
        browser: callbackFor(),
        respond: ({ body }) =>
          isRefresh(body) ? answer : { status: 200, body: tokenResponse('access-1', 'refresh-1') },
        hold: ({ body }) => (isRefresh(body) ? gate : undefined),
      });
      await harness.service.signIn();
      harness.requests.length = 0;
      const outcome = harness.service.renew();
      await vi.waitFor(() => expect(harness.requests).toHaveLength(1));
      return { harness, outcome, release };
    }

    const revoked = (harness: Awaited<ReturnType<typeof renewing>>['harness']) =>
      harness.requests
        .filter((request) => request.url.endsWith('/o-auth/revoke'))
        .map((request) => request.body.get('token'));

    it('does not bring back a session that was signed out meanwhile, and revokes the new pair', async () => {
      const { harness, outcome, release } = await renewing({
        status: 200,
        body: tokenResponse('access-2', 'refresh-2'),
      });

      await harness.service.signOut();
      harness.signInRedirects.length = 0;
      release();

      expect(await outcome).toBe('rejected');
      expect(harness.session.tokens()).toBeNull();
      expect(harness.storage.entries.has('session')).toBe(false);
      expect(revoked(harness)).toEqual(expect.arrayContaining(['access-2', 'refresh-2']));
      expect(harness.signInRedirects).toHaveLength(0);
    });

    it('does not replace a session created meanwhile, and revokes the new pair', async () => {
      const { harness, outcome, release } = await renewing({
        status: 200,
        body: tokenResponse('access-2', 'refresh-2'),
      });

      await harness.session.save({ accessToken: 'other-access', refreshToken: 'other-refresh' });
      release();

      expect(await outcome).toBe('rejected');
      expect(harness.session.tokens()).toEqual({
        accessToken: 'other-access',
        refreshToken: 'other-refresh',
      });
      expect(revoked(harness)).toEqual(expect.arrayContaining(['access-2', 'refresh-2']));
      expect(harness.signInRedirects).toHaveLength(0);
    });

    it('does not end a session created meanwhile when the old refresh token is refused', async () => {
      const { harness, outcome, release } = await renewing({
        status: 400,
        body: { error: 'invalid_grant' },
      });

      await harness.session.save({ accessToken: 'other-access', refreshToken: 'other-refresh' });
      release();

      expect(await outcome).toBe('rejected');
      expect(harness.session.tokens()).toEqual({
        accessToken: 'other-access',
        refreshToken: 'other-refresh',
      });
      expect(harness.signInRedirects).toHaveLength(0);
    });
  });
});
