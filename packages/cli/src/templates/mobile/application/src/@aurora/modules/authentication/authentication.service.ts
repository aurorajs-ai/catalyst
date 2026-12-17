import { deriveCodeChallenge, generateCodeVerifier, generateState } from '@aurorajs.dev/core-front';
import { AuthBrowser, AuthBrowserResult } from './ports/auth-browser';
import { SessionStorage } from './ports/session-storage';
import { SessionStore, Tokens } from './session-store';

export interface AuthenticationConfig {
  /** REST base of the backend, with its `/api` prefix. */
  restUrl: string;
  /** The `client_id` of this public client. */
  applicationCode: string;
  /** Registered redirect of the OAuth client. */
  returnAddress: string;
}

export interface AuthenticationDeps {
  config: AuthenticationConfig;
  session: SessionStore;
  storage: SessionStorage;
  browser: AuthBrowser;
  fetch: typeof fetch;
  goToSignIn: () => void;
}

export type SignInOutcome =
  | { kind: 'signed-in' }
  | { kind: 'cancelled' }
  /** The callback or the server refused the request: nothing was stored. */
  | { kind: 'rejected' }
  /** The server could not be reached: the user can try again. */
  | { kind: 'unavailable' };

interface PendingAuthorization {
  state: string;
  codeVerifier: string;
  redirectUri: string;
}

export type RenewalOutcome = 'renewed' | 'rejected' | 'unavailable';

/**
 * Bound of an OAuth form request. A network that accepts the connection and never answers would
 * otherwise leave a sign-out waiting for ever; it ends as `unreachable`, which every caller handles.
 */
const REQUEST_TIMEOUT_MS = 15_000;

const PENDING_KEY = 'pending-authorization';
/**
 * Set before the logout page opens and removed only when it comes back. The hub cookie of the
 * browser outlives a logout the user cancelled, and the backend has no `prompt=login`, so the next
 * sign-in must finish that logout first.
 */
const LOGOUT_PENDING_KEY = 'logout-pending';

/**
 * Sign-in with the authorization code and PKCE through the system browser. A public client: it
 * sends its client id and the PKCE verifier, never a secret. Tokens go only to `SessionStore`.
 */
export class AuthenticationService {
  /** One in-memory promise: a device has one instance of the application, so no cross-tab lock. */
  private renewal: Promise<RenewalOutcome> | null = null;

  constructor(private readonly deps: AuthenticationDeps) {}

  accessToken(): string | null {
    return this.deps.session.tokens()?.accessToken ?? null;
  }

  /**
   * Exchanges the refresh token for a new pair. Callers that arrive while a renewal runs share it.
   * The server refusing the refresh token ends the session; a missing connection or a server
   * failure never does.
   */
  renew(): Promise<RenewalOutcome> {
    this.renewal ??= this.runRenewal().finally(() => {
      this.renewal = null;
    });
    return this.renewal;
  }

  /**
   * Only the OAuth server refusing the grant (`400 invalid_grant`) ends the session; any other
   * answer (a proxy's 429, a captive portal's HTML, a 5xx) leaves it as it is. When the session
   * changed while the server was answering (a sign-out, another sign-in), the answer belongs to a
   * session that no longer exists: nothing is stored, nothing is cleared, and a new pair is revoked.
   */
  private async runRenewal(): Promise<RenewalOutcome> {
    const { config, session, goToSignIn } = this.deps;
    const sent = session.tokens()?.refreshToken;
    if (!sent) return 'rejected';

    const response = await this.postForm('/o-auth/token', {
      grant_type: 'refresh_token',
      refresh_token: sent,
      client_id: config.applicationCode,
    });
    if (response === 'unreachable') return 'unavailable';

    const body = await readJson(response);
    const stillCurrent = (): boolean => session.tokens()?.refreshToken === sent;

    if (response.ok) {
      const tokens = toTokens(body);
      if (tokens === null) return 'unavailable';
      if (!stillCurrent()) {
        await this.revokePair(tokens);
        return 'rejected';
      }
      await session.save(tokens);
      return 'renewed';
    }

    if (response.status === 400 && isRecord(body) && body['error'] === 'invalid_grant') {
      if (stillCurrent()) {
        await session.clear();
        goToSignIn();
      }
      return 'rejected';
    }
    return 'unavailable';
  }

  /**
   * Builds the authorization request and opens it in the system browser.
   *
   * @rule BR-OAUTH-AUTHCODE-008 `redirect_uri` is the registered address, absolute `http(s)`; the
   *   backend ignores the port only for a loopback `http` registration, so this value is never
   *   altered per environment at run time.
   * @rule BR-OAUTH-AUTHCODE-004 the request carries a PKCE S256 challenge; the verifier stays here
   *   until the code is redeemed.
   */
  async signIn(): Promise<SignInOutcome> {
    const { config, browser, storage } = this.deps;
    if ((await storage.get(LOGOUT_PENDING_KEY)) !== null) {
      const ended = await this.endBrowserSession();
      if (ended !== 'ended') return { kind: ended === 'cancelled' ? 'cancelled' : 'unavailable' };
    }

    const pending: PendingAuthorization = {
      state: generateState(),
      codeVerifier: generateCodeVerifier(),
      redirectUri: config.returnAddress,
    };
    await storage.set(PENDING_KEY, JSON.stringify(pending));

    const query = new URLSearchParams({
      response_type: 'code',
      client_id: config.applicationCode,
      redirect_uri: pending.redirectUri,
      state: pending.state,
      code_challenge: await deriveCodeChallenge(pending.codeVerifier),
      code_challenge_method: 'S256',
    });

    let result: AuthBrowserResult;
    try {
      result = await browser.open({
        url: `${config.restUrl}/o-auth/authorize?${query}`,
        returnAddress: config.returnAddress,
      });
    } catch {
      await storage.remove(PENDING_KEY);
      return { kind: 'unavailable' };
    }
    if (result.kind === 'cancelled') {
      await storage.remove(PENDING_KEY);
      return { kind: 'cancelled' };
    }
    return this.completeSignIn(result.url);
  }

  /**
   * Finishes a sign-in from the URL the browser came back with. The pending request is consumed
   * first, so a callback can be used once; the state is checked before the code is redeemed.
   */
  async completeSignIn(callbackUrl: string): Promise<SignInOutcome> {
    const pending = await this.consumePending();
    if (pending === null) return { kind: 'rejected' };

    const callback = parseUrl(callbackUrl);
    if (callback === null || !isReturnAddress(callback, pending.redirectUri))
      return { kind: 'rejected' };
    if (callback.searchParams.get('state') !== pending.state) return { kind: 'rejected' };
    const code = callback.searchParams.get('code');
    if (callback.searchParams.has('error') || !code) return { kind: 'rejected' };

    return this.redeem(code, pending);
  }

  /**
   * @rule BR-OAUTH-AUTHCODE-003 the exchange repeats the `client_id` and the `redirect_uri` of the
   *   authorization request, exactly; the server binds the code to both.
   * @rule BR-OAUTH-AUTHCODE-004 the exchange carries the PKCE verifier and no client secret.
   */
  private async redeem(code: string, pending: PendingAuthorization): Promise<SignInOutcome> {
    const { config, session } = this.deps;
    const response = await this.postForm('/o-auth/token', {
      grant_type: 'authorization_code',
      code,
      redirect_uri: pending.redirectUri,
      code_verifier: pending.codeVerifier,
      client_id: config.applicationCode,
    });
    if (response === 'unreachable') return { kind: 'unavailable' };
    if (!response.ok) return { kind: response.status >= 500 ? 'unavailable' : 'rejected' };

    const body = await readJson(response);
    if (body === null) return { kind: 'unavailable' };
    const tokens = toTokens(body);
    if (tokens === null) return { kind: 'rejected' };
    await session.save(tokens);
    return { kind: 'signed-in' };
  }

  /**
   * Ends the session on the server and on the device, and ends the browser session so the next
   * person to sign in on this device must enter credentials.
   *
   * The local session is deleted first and whatever happens to the server calls: signing out must
   * never depend on the network, nor on the storage of the device.
   *
   * @rule BR-OAUTH-HUBSESSION-006 the post-logout address is on the origin of the registered
   *   redirect (a loopback `http` registration ignores only the port); the backend rejects any
   *   other destination without redirecting to it.
   */
  async signOut(): Promise<void> {
    const { session, goToSignIn } = this.deps;
    try {
      await this.deps.storage.set(LOGOUT_PENDING_KEY, '1');
    } catch {
      // Without the mark, a browser logout that does not complete is not retried at the next sign-in
    }
    // Read after the write: a renewal may have replaced the pair meanwhile
    const tokens = session.tokens();
    try {
      await session.clear();
    } catch {
      // Memory is already empty; the pair left in storage is useless once the revocation below arrives
    }

    if (tokens !== null) {
      await this.revokePair(tokens);
    }

    await this.endBrowserSession();
    goToSignIn();
  }

  /** In a desktop browser the page is replaced, so the `signed-out` route finishes the logout. */
  async completeSignOut(): Promise<void> {
    await this.deps.storage.remove(LOGOUT_PENDING_KEY);
  }

  /** The mark is already set by `signOut`; only a completed logout removes it. */
  private async endBrowserSession(): Promise<'ended' | 'cancelled' | 'failed'> {
    const { config, browser, storage } = this.deps;
    const postLogoutAddress = new URL('signed-out', new URL('./', config.returnAddress)).href;
    const query = new URLSearchParams({
      client_id: config.applicationCode,
      post_logout_redirect_uri: postLogoutAddress,
      state: generateState(),
    });
    try {
      const result = await browser.open({
        url: `${config.restUrl}/o-auth/logout?${query}`,
        returnAddress: postLogoutAddress,
      });
      if (result.kind === 'cancelled') return 'cancelled';
      await storage.remove(LOGOUT_PENDING_KEY);
      return 'ended';
    } catch {
      return 'failed';
    }
  }

  private async revokePair(tokens: Tokens): Promise<void> {
    await Promise.all([
      this.revoke(tokens.refreshToken, 'refresh_token'),
      this.revoke(tokens.accessToken, 'access_token'),
    ]);
  }

  private async revoke(token: string, hint: 'refresh_token' | 'access_token'): Promise<void> {
    await this.postForm('/o-auth/revoke', {
      token,
      token_type_hint: hint,
      client_id: this.deps.config.applicationCode,
    });
  }

  private async consumePending(): Promise<PendingAuthorization | null> {
    const raw = await this.deps.storage.get(PENDING_KEY);
    await this.deps.storage.remove(PENDING_KEY);
    if (raw === null) return null;
    try {
      return JSON.parse(raw) as PendingAuthorization;
    } catch {
      return null;
    }
  }

  private async postForm(
    path: string,
    fields: Record<string, string>,
  ): Promise<Response | 'unreachable'> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      return await this.deps.fetch(`${this.deps.config.restUrl}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(fields).toString(),
        signal: controller.signal,
      });
    } catch {
      return 'unreachable';
    } finally {
      clearTimeout(timer);
    }
  }
}

function parseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

/** Same origin and path as the address the request was made with; the query is the answer. */
function isReturnAddress(callback: URL, returnAddress: string): boolean {
  const expected = new URL(returnAddress);
  return callback.origin === expected.origin && callback.pathname === expected.pathname;
}

function toTokens(body: unknown): Tokens | null {
  if (!isRecord(body)) return null;
  const { access_token: accessToken, refresh_token: refreshToken } = body;
  return typeof accessToken === 'string' && typeof refreshToken === 'string'
    ? { accessToken, refreshToken }
    : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** `null` when the body is not JSON: a captive portal answers 200 with a page. */
async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}
