import { AuthBrowser, AuthBrowserRequest, AuthBrowserResult } from '../ports/auth-browser';

interface ListenerHandle {
  remove(): Promise<void>;
}

/** The part of `@capacitor/browser` this adapter uses. */
export interface BrowserPluginPort {
  open(options: { url: string }): Promise<void>;
  /** Declared so the spec can prove the adapter never calls it. */
  close(): Promise<void>;
  addListener(event: 'browserFinished', listener: () => void): Promise<ListenerHandle>;
}

/** The part of `@capacitor/app` this adapter uses. */
export interface AppPluginPort {
  addListener(
    event: 'appUrlOpen',
    listener: (event: { url: string }) => void,
  ): Promise<ListenerHandle>;
}

/**
 * Android: Custom Tabs through `@capacitor/browser`; the operating system hands the return
 * address to the application as `appUrlOpen`.
 *
 * It never calls `Browser.close()`: the redirect to the return address already finishes the Custom
 * Tab and the plugin activity, and a `close()` that arrives after that starts a new, unfinishable
 * `BrowserControllerActivity` that stays in front of the application.
 */
export class CapacitorAuthBrowser extends AuthBrowser {
  /** Settles once the tab of the last callback reported `browserFinished`, or after a timeout. */
  private previousTab: Promise<void> = Promise.resolve();

  constructor(
    private readonly browser: BrowserPluginPort,
    private readonly app: AppPluginPort,
    /**
     * `browserFinished` can come just BEFORE the `appUrlOpen` of the same session (21 ms before,
     * measured on Android 15), so a cancellation waits this long for a callback.
     */
    private readonly cancellationGraceMs = 300,
    /** Only a bound, so a tab that never reports it finished cannot block the next session. */
    private readonly previousTabTimeoutMs = 1500,
  ) {
    super();
  }

  override async open(request: AuthBrowserRequest): Promise<AuthBrowserResult> {
    // The Custom Tab of a session that ended with a callback reports `browserFinished` AFTER its
    // `appUrlOpen` (measured on Android 15, about 100 ms later). A session opened in between would
    // take that stale event for its own cancellation, so it waits for it.
    await this.previousTab;
    return this.openSession(request);
  }

  private openSession({ url, returnAddress }: AuthBrowserRequest): Promise<AuthBrowserResult> {
    return new Promise<AuthBrowserResult>((resolve, reject) => {
      const handles: Promise<ListenerHandle>[] = [];
      let settled = false;

      let releaseTab: (() => void) | undefined;
      let tabFinished = false;
      let cancellation: ReturnType<typeof setTimeout> | undefined;

      const removeListeners = (): void =>
        void Promise.all(handles).then((all) => Promise.all(all.map((handle) => handle.remove())));

      const finish = (result: AuthBrowserResult): void => {
        if (settled) return;
        settled = true;
        clearTimeout(cancellation);
        if (result.kind === 'callback' && !tabFinished) {
          // Keeps the listeners until the tab of this session reports it finished, so that event
          // is consumed here and never reaches the next session.
          this.previousTab = new Promise<void>((done) => {
            const timer = setTimeout(() => releaseTab?.(), this.previousTabTimeoutMs);
            releaseTab = () => {
              clearTimeout(timer);
              removeListeners();
              done();
            };
          });
        } else removeListeners();
        resolve(result);
      };

      handles.push(
        this.app.addListener('appUrlOpen', ({ url: opened }) => {
          if (isReturnAddress(opened, returnAddress) && answersRequest(opened, url))
            finish({ kind: 'callback', url: opened });
        }),
        this.browser.addListener('browserFinished', () => {
          if (settled) return releaseTab?.();
          tabFinished = true;
          cancellation = setTimeout(() => finish({ kind: 'cancelled' }), this.cancellationGraceMs);
        }),
      );

      void Promise.all(handles)
        .then(() => this.browser.open({ url }))
        .catch((error: unknown) => {
          settled = true;
          clearTimeout(cancellation);
          removeListeners();
          reject(error);
        });
    });
  }
}

function isReturnAddress(opened: string, returnAddress: string): boolean {
  try {
    const actual = new URL(opened);
    const expected = new URL(returnAddress);
    return actual.origin === expected.origin && actual.pathname === expected.pathname;
  } catch {
    return false;
  }
}

/**
 * `@capacitor/app` on Android keeps the last `appUrlOpen` until a listener is added. The callback of
 * a sign-in that died with the process (the system killed it while the Custom Tab was in front) is
 * then delivered to the next one, at any moment after `addListener` resolved: only the `state` of
 * the request tells them apart. The logout page carries none, and nothing is compared.
 */
function answersRequest(opened: string, requestUrl: string): boolean {
  const expected = new URL(requestUrl).searchParams.get('state');
  return expected === null || new URL(opened).searchParams.get('state') === expected;
}
