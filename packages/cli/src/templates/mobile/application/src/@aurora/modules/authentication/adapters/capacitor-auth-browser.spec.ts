import {
  CapacitorAuthBrowser,
  type AppPluginPort,
  type BrowserPluginPort,
} from './capacitor-auth-browser';

type Listener = (event: { url?: string }) => void;

function createPlugins(options: { retained?: string; openFails?: boolean } = {}) {
  const listeners = new Map<string, Set<Listener>>();
  const removed: string[] = [];
  const add = async (event: string, listener: Listener) => {
    const set = listeners.get(event) ?? new Set<Listener>();
    set.add(listener);
    listeners.set(event, set);
    // `@capacitor/app` on Android keeps the last `appUrlOpen` until the first listener is added. The
    // bridge delivers it in a later task, AFTER the promise of `addListener` resolved.
    const { retained } = options;
    if (event === 'appUrlOpen' && retained) setTimeout(() => listener({ url: retained }));
    return {
      remove: async () => {
        removed.push(event);
        set.delete(listener);
      },
    };
  };
  const calls: string[] = [];
  const browser: BrowserPluginPort = {
    addListener: add as BrowserPluginPort['addListener'],
    open: async ({ url }) => {
      if (options.openFails) throw new Error('no browser');
      calls.push(`open ${url}`);
    },
    close: async () => void calls.push('close'),
  };
  const app: AppPluginPort = { addListener: add as AppPluginPort['addListener'] };
  const emit = (event: string, payload: { url?: string } = {}) =>
    listeners.get(event)?.forEach((l) => l(payload));
  return { browser, app, emit, calls, removed, listeners };
}

const BASE = 'http://localhost:8299/auth/';
const RETURN = `${BASE}callback`;

describe('CapacitorAuthBrowser', () => {
  it('resolves with the callback that arrives at the return address and never calls Browser.close()', async () => {
    const plugins = createPlugins();
    const adapter = new CapacitorAuthBrowser(plugins.browser, plugins.app);

    const pending = adapter.open({ url: 'https://server/authorize', returnAddress: RETURN });
    await vi.waitFor(() => expect(plugins.calls).toContain('open https://server/authorize'));
    plugins.emit('appUrlOpen', { url: `${BASE}callback?code=c&state=s` });

    expect(await pending).toEqual({ kind: 'callback', url: `${BASE}callback?code=c&state=s` });
    // Measured on Android 15 (2 of 20 runs after an immediate redirect): by the time the callback
    // arrives the operating system has already finished the Custom Tab and the plugin activity, so
    // close() starts a NEW BrowserControllerActivity that nothing finishes and that stays on top.
    expect(plugins.calls.filter((call) => call === 'close')).toEqual([]);
  });

  it('ignores a URL that is not the return address', async () => {
    const plugins = createPlugins();
    const adapter = new CapacitorAuthBrowser(plugins.browser, plugins.app);
    const pending = adapter.open({ url: 'https://server/authorize', returnAddress: RETURN });
    await vi.waitFor(() => expect(plugins.calls.length).toBeGreaterThan(0));

    plugins.emit('appUrlOpen', { url: 'http://localhost:8299/other?code=c' });
    plugins.emit('appUrlOpen', { url: 'https://evil.example/auth/callback?code=c' });
    plugins.emit('appUrlOpen', { url: `${BASE}callback?code=ok&state=s` });

    expect(await pending).toEqual({ kind: 'callback', url: `${BASE}callback?code=ok&state=s` });
  });

  it('resolves with a cancellation when the user closes the browser first', async () => {
    const plugins = createPlugins();
    const adapter = new CapacitorAuthBrowser(plugins.browser, plugins.app, 20);
    const pending = adapter.open({ url: 'https://server/authorize', returnAddress: RETURN });
    await vi.waitFor(() => expect(plugins.calls.length).toBeGreaterThan(0));

    plugins.emit('browserFinished');

    expect(await pending).toEqual({ kind: 'cancelled' });
  });

  it('keeps the callback when the browser reports it finished just before it arrived', async () => {
    // Measured on Android 15 with a redirect that answers at once: `browserFinished` came 21 ms
    // BEFORE the `appUrlOpen` of the same session, and cancelled a logout that had worked.
    const plugins = createPlugins();
    const adapter = new CapacitorAuthBrowser(plugins.browser, plugins.app, 100);
    const pending = adapter.open({ url: 'https://server/logout', returnAddress: RETURN });
    await vi.waitFor(() => expect(plugins.calls.length).toBeGreaterThan(0));

    plugins.emit('browserFinished');
    plugins.emit('appUrlOpen', { url: `${BASE}callback` });

    expect((await pending).kind).toBe('callback');

    // The tab is already gone, so the next session has nothing to wait for
    void adapter.open({ url: 'https://server/authorize', returnAddress: RETURN });
    await vi.waitFor(() => expect(plugins.calls).toContain('open https://server/authorize'), {
      timeout: 500,
    });
  });

  describe('a second session opened right after a callback', () => {
    // Measured on Android 15: the Custom Tab of the first session reports `browserFinished` about
    // 100 ms AFTER its `appUrlOpen`, which is after the next session registered its listeners.
    // Without waiting for it, that stale event cancelled the new session.
    const open = (adapter: CapacitorAuthBrowser, url: string) =>
      adapter.open({ url, returnAddress: RETURN });

    it('does not take the finish of the previous tab as its own cancellation', async () => {
      const plugins = createPlugins();
      const adapter = new CapacitorAuthBrowser(plugins.browser, plugins.app, 0);
      const first = open(adapter, 'https://server/logout');
      await vi.waitFor(() => expect(plugins.calls).toContain('open https://server/logout'));
      plugins.emit('appUrlOpen', { url: `${BASE}callback` });
      await first;

      const second = open(adapter, 'https://server/authorize');
      let result: unknown;
      void second.then((value) => (result = value));
      plugins.emit('browserFinished'); // the previous tab closing
      await vi.waitFor(() => expect(plugins.calls).toContain('open https://server/authorize'));
      await Promise.resolve();

      expect(result).toBeUndefined();
      plugins.emit('browserFinished'); // the user closing the new tab
      expect(await second).toEqual({ kind: 'cancelled' });
    });

    it('opens the second session anyway when the previous tab never reports it finished', async () => {
      const plugins = createPlugins();
      const adapter = new CapacitorAuthBrowser(plugins.browser, plugins.app, 0, 20);
      const first = open(adapter, 'https://server/logout');
      await vi.waitFor(() => expect(plugins.calls).toContain('open https://server/logout'));
      plugins.emit('appUrlOpen', { url: `${BASE}callback` });
      await first;

      void open(adapter, 'https://server/authorize');

      await vi.waitFor(() => expect(plugins.calls).toContain('open https://server/authorize'));
    });
  });

  it('removes its listeners when the session ends', async () => {
    const plugins = createPlugins();
    const adapter = new CapacitorAuthBrowser(plugins.browser, plugins.app);
    const pending = adapter.open({ url: 'https://server/authorize', returnAddress: RETURN });
    await vi.waitFor(() => expect(plugins.calls.length).toBeGreaterThan(0));
    plugins.emit('appUrlOpen', { url: `${BASE}callback?code=c&state=s` });
    await pending;
    plugins.emit('browserFinished'); // the tab of the session closing after its callback

    await vi.waitFor(() =>
      expect(plugins.removed.sort()).toEqual(['appUrlOpen', 'browserFinished']),
    );
  });

  describe('a callback that answers another request', () => {
    // The system killed the process while a Custom Tab was in front: the callback cold-started the
    // application, nobody consumed it, and the plugin hands it to the next first listener.
    it('never settles the session, which waits for its own callback', async () => {
      const plugins = createPlugins({ retained: `${BASE}callback?code=stale&state=old` });
      const adapter = new CapacitorAuthBrowser(plugins.browser, plugins.app);
      let settled: unknown = null;
      const url = 'https://server/authorize?state=new';
      const pending = adapter
        .open({ url, returnAddress: RETURN })
        .then((result) => (settled = result));
      await vi.waitFor(() => expect(plugins.calls).toContain(`open ${url}`));
      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(settled).toBeNull();
      plugins.emit('appUrlOpen', { url: `${BASE}callback?code=fresh&state=new` });

      await pending;
      expect(settled).toEqual({ kind: 'callback', url: `${BASE}callback?code=fresh&state=new` });
    });
  });

  it('removes both listeners and rejects when the browser cannot be opened', async () => {
    const plugins = createPlugins({ openFails: true });
    const adapter = new CapacitorAuthBrowser(plugins.browser, plugins.app);

    await expect(
      adapter.open({ url: 'https://server/authorize', returnAddress: RETURN }),
    ).rejects.toThrow('no browser');

    await vi.waitFor(() =>
      expect(plugins.removed.sort()).toEqual(['appUrlOpen', 'browserFinished']),
    );
  });
});
