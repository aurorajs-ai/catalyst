import {
  callbackFor,
  CONFIG,
  createHarness,
  tokenResponse,
} from './testing/authentication-harness';

async function signedIn(options: Parameters<typeof createHarness>[0] = {}) {
  const harness = createHarness({
    respond: () => ({ status: 200, body: tokenResponse('access-1', 'refresh-1') }),
    ...options,
    browser: callbackFor(),
  });
  await harness.service.signIn();
  harness.requests.length = 0;
  harness.browser.opened.length = 0;
  return harness;
}

describe('AuthenticationService.signOut', () => {
  it('revokes the refresh token and the access token on the server as a public client', async () => {
    const harness = await signedIn();
    await harness.service.signOut();

    const revocations = harness.requests.filter((request) =>
      request.url.endsWith('/o-auth/revoke'),
    );
    expect(revocations.map((request) => request.body.get('token')).sort()).toEqual([
      'access-1',
      'refresh-1',
    ]);
    for (const request of revocations) {
      expect(request.method).toBe('POST');
      expect(request.body.get('client_id')).toBe(CONFIG.applicationCode);
      expect(request.body.has('client_secret')).toBe(false);
    }
  });

  it('deletes the local session, also from storage', async () => {
    const harness = await signedIn();
    await harness.service.signOut();

    expect(harness.session.tokens()).toBeNull();
    expect(harness.storage.entries.has('session')).toBe(false);
  });

  it('ends the browser session through the logout endpoint, returning to the origin of the registered address', async () => {
    const harness = await signedIn();
    await harness.service.signOut();

    expect(harness.browser.opened).toHaveLength(1);
    const logout = new URL(harness.browser.opened[0].url);
    expect(`${logout.origin}${logout.pathname}`).toBe(`${CONFIG.restUrl}/o-auth/logout`);
    expect(logout.searchParams.get('client_id')).toBe(CONFIG.applicationCode);
    const postLogout = new URL(logout.searchParams.get('post_logout_redirect_uri') ?? '');
    expect(postLogout.origin).toBe(new URL(CONFIG.returnAddress).origin);
    expect(harness.browser.opened[0].returnAddress).toBe(postLogout.href);
  });

  it('deletes the local session when the server cannot be reached', async () => {
    const harness = await signedIn({ respond: () => 'network-error' });
    await expect(harness.service.signOut()).resolves.toBeUndefined();

    expect(harness.session.tokens()).toBeNull();
    expect(harness.storage.entries.has('session')).toBe(false);
  });

  it('deletes the local session even when the browser cannot be opened', async () => {
    const harness = await signedIn();
    harness.browser.open = async () => {
      throw new Error('no browser');
    };

    await expect(harness.service.signOut()).resolves.toBeUndefined();
    expect(harness.session.tokens()).toBeNull();
  });

  it('sends a state with the logout, so only the answer to this request can complete it', async () => {
    const harness = await signedIn();
    await harness.service.signOut();
    await harness.service.signOut();

    const [first, second] = harness.browser.opened.map(({ url }) =>
      new URL(url).searchParams.get('state'),
    );
    expect(first).toBeTruthy();
    expect(second).toBeTruthy();
    expect(second).not.toBe(first);
  });

  describe('when the storage of the device fails', () => {
    const revocations = (harness: Awaited<ReturnType<typeof signedIn>>) =>
      harness.requests.filter(({ url }) => url.endsWith('/o-auth/revoke'));

    it('signs out even if the pending logout cannot be marked', async () => {
      const harness = await signedIn();
      harness.storage.set = async () => {
        throw new Error('keystore');
      };

      await expect(harness.service.signOut()).resolves.toBeUndefined();

      expect(harness.session.tokens()).toBeNull();
      expect(harness.storage.entries.has('session')).toBe(false);
      expect(revocations(harness)).toHaveLength(2);
      expect(harness.browser.opened).toHaveLength(1);
      expect(harness.signInRedirects).toHaveLength(1);
    });

    it('revokes the tokens and leaves the screen even if nothing can be deleted', async () => {
      const harness = await signedIn();
      harness.storage.remove = async () => {
        throw new Error('keystore');
      };

      await expect(harness.service.signOut()).resolves.toBeUndefined();

      expect(harness.session.tokens()).toBeNull();
      expect(revocations(harness)).toHaveLength(2);
      expect(harness.signInRedirects).toHaveLength(1);
    });
  });

  describe('on a network that never answers', () => {
    afterEach(() => vi.useRealTimers());

    it('gives up on the revocation after a while and still ends the browser session and goes to sign-in', async () => {
      const harness = await signedIn({
        respond: ({ url }) =>
          url.endsWith('/o-auth/revoke')
            ? 'hang'
            : { status: 200, body: tokenResponse('access-1', 'refresh-1') },
      });
      vi.useFakeTimers();

      const done = harness.service.signOut();
      await vi.advanceTimersByTimeAsync(60_000);
      await done;

      expect(harness.session.tokens()).toBeNull();
      expect(harness.browser.opened).toHaveLength(1);
      expect(harness.signInRedirects).toHaveLength(1);
    });

    it('does not cut a request that answers in time', async () => {
      const harness = await signedIn();
      vi.useFakeTimers();

      const done = harness.service.signOut();
      await vi.advanceTimersByTimeAsync(60_000);
      await done;

      expect(harness.requests.filter((r) => r.url.endsWith('/o-auth/revoke'))).toHaveLength(2);
    });
  });

  it('returns to the sign-in entry point', async () => {
    const harness = await signedIn();
    await harness.service.signOut();

    expect(harness.signInRedirects).toHaveLength(1);
  });

  describe('the browser logout that must complete before the next sign-in', () => {
    const MARK = 'logout-pending';
    const isLogout = (url: string) => url.includes('/o-auth/logout');

    it('marks the logout as pending before the browser opens, and clears the mark when it comes back', async () => {
      const harness = await signedIn();
      let markedWhileOpen: boolean | null = null;
      const open = harness.browser.open.bind(harness.browser);
      harness.browser.open = async (request) => {
        markedWhileOpen = harness.storage.entries.has(MARK);
        return open(request);
      };

      await harness.service.signOut();

      expect(markedWhileOpen).toBe(true);
      expect(harness.storage.entries.has(MARK)).toBe(false);
    });

    it('marks the logout before the server calls, so a closed application still owes it', async () => {
      let markedDuringRevocation = false;
      const harness = await signedIn({
        respond: ({ url }) => {
          if (url.endsWith('/o-auth/revoke'))
            markedDuringRevocation ||= harness.storage.entries.has(MARK);
          return { status: 200, body: tokenResponse('access-1', 'refresh-1') };
        },
      });
      await harness.service.signOut();
      expect(markedDuringRevocation).toBe(true);
    });

    it('leaves the mark when the user cancels the logout', async () => {
      const harness = await signedIn();
      harness.browser.open = async () => ({ kind: 'cancelled' });

      await harness.service.signOut();

      expect(harness.storage.entries.has(MARK)).toBe(true);
      expect(harness.session.tokens()).toBeNull();
    });

    it('leaves the mark when the browser cannot be opened', async () => {
      const harness = await signedIn();
      harness.browser.open = async () => {
        throw new Error('no browser');
      };

      await harness.service.signOut();

      expect(harness.storage.entries.has(MARK)).toBe(true);
    });

    it('completes the pending logout before it sends the user to authorize', async () => {
      const harness = await signedIn();
      harness.storage.entries.set(MARK, '1');

      expect((await harness.service.signIn()).kind).toBe('signed-in');

      expect(harness.browser.opened.map(({ url }) => isLogout(url))).toEqual([true, false]);
      expect(harness.storage.entries.has(MARK)).toBe(false);
    });

    it('does not open the authorization when the pending logout is cancelled', async () => {
      const harness = await signedIn();
      harness.storage.entries.set(MARK, '1');
      harness.browser.open = async (request) => {
        harness.browser.opened.push(request);
        return { kind: 'cancelled' };
      };

      expect((await harness.service.signIn()).kind).toBe('cancelled');

      expect(harness.browser.opened.map(({ url }) => isLogout(url))).toEqual([true]);
      expect(harness.storage.entries.has(MARK)).toBe(true);
      expect(harness.requests).toHaveLength(0);
    });

    it('does not open the authorization when the pending logout fails', async () => {
      const harness = await signedIn();
      harness.storage.entries.set(MARK, '1');
      harness.browser.open = async (request) => {
        harness.browser.opened.push(request);
        throw new Error('no connection');
      };

      expect((await harness.service.signIn()).kind).toBe('unavailable');

      expect(harness.browser.opened.map(({ url }) => isLogout(url))).toEqual([true]);
      expect(harness.storage.entries.has(MARK)).toBe(true);
    });

    it('clears the mark when the logout page returns to the application', async () => {
      const harness = await signedIn();
      harness.storage.entries.set(MARK, '1');

      await harness.service.completeSignOut();

      expect(harness.storage.entries.has(MARK)).toBe(false);
    });

    it('reports a browser that cannot open the authorization as unavailable and keeps nothing pending', async () => {
      const harness = await signedIn();
      harness.browser.open = async () => {
        throw new Error('no browser');
      };

      expect((await harness.service.signIn()).kind).toBe('unavailable');
      expect(harness.storage.entries.has('pending-authorization')).toBe(false);
    });
  });
});
