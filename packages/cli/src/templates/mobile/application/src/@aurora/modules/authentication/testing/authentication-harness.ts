import { deriveCodeChallenge } from '@aurorajs.dev/core-front';
import { AuthenticationConfig, AuthenticationService } from '../authentication.service';
import { AuthBrowser, AuthBrowserRequest, AuthBrowserResult } from '../ports/auth-browser';
import { SessionStore } from '../session-store';
import { InMemorySessionStorage } from './in-memory-session-storage';

export const CONFIG: AuthenticationConfig = {
  restUrl: 'https://api.example.test/api',
  applicationCode: 'aurora-mobile',
  returnAddress: 'http://localhost:8299/auth/callback',
};

export interface RecordedRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: URLSearchParams;
}

/**
 * Lets a test decide, per request, what the server answers: a status and a JSON body, a network
 * failure, or no answer at all (`hang`: the request ends only when its signal aborts).
 */
export type Responder = (
  request: RecordedRequest,
) => { status: number; body?: unknown; raw?: string } | 'network-error' | 'hang';

export class ScriptedAuthBrowser extends AuthBrowser {
  readonly opened: AuthBrowserRequest[] = [];
  constructor(private readonly answer: (request: AuthBrowserRequest) => AuthBrowserResult) {
    super();
  }
  override async open(request: AuthBrowserRequest): Promise<AuthBrowserResult> {
    this.opened.push(request);
    return this.answer(request);
  }
}

export function createHarness(
  options: {
    browser?: (request: AuthBrowserRequest) => AuthBrowserResult;
    respond?: Responder;
    /** Delays the answer to a request until the returned promise settles. */
    hold?: (request: RecordedRequest) => Promise<void> | undefined;
    storage?: InMemorySessionStorage;
  } = {},
) {
  const storage = options.storage ?? new InMemorySessionStorage();
  const session = new SessionStore(storage, { run: async () => undefined });
  const requests: RecordedRequest[] = [];
  const signInRedirects: number[] = [];
  const respond: Responder =
    options.respond ?? (() => ({ status: 200, body: tokenResponse('a1', 'r1') }));

  const fetchFake = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const request: RecordedRequest = {
      url: String(input),
      method: init?.method ?? 'GET',
      headers: (init?.headers ?? {}) as Record<string, string>,
      body: new URLSearchParams(String(init?.body ?? '')),
    };
    requests.push(request);
    const outcome = respond(request);
    await options.hold?.(request);
    if (outcome === 'network-error') throw new TypeError('Failed to fetch');
    if (outcome === 'hang') {
      return new Promise<Response>((_resolve, reject) =>
        init?.signal?.addEventListener('abort', () =>
          reject(new DOMException('Aborted', 'AbortError')),
        ),
      );
    }
    return new Response(outcome.raw ?? JSON.stringify(outcome.body ?? {}), {
      status: outcome.status,
      headers: { 'content-type': 'application/json' },
    });
  }) as typeof fetch;

  const browser = new ScriptedAuthBrowser(options.browser ?? (() => ({ kind: 'cancelled' })));
  const service = new AuthenticationService({
    config: CONFIG,
    session,
    storage,
    browser,
    fetch: fetchFake,
    goToSignIn: () => void signInRedirects.push(Date.now()),
  });
  return { service, session, storage, browser, requests, signInRedirects };
}

export const tokenResponse = (accessToken: string, refreshToken: string) => ({
  access_token: accessToken,
  refresh_token: refreshToken,
  token_type: 'Bearer',
  expires_in: 3600,
});

/** Answers the browser the way the server would: the code and the state the request carried. */
export const callbackFor =
  (overrides: { state?: string; base?: string; query?: Record<string, string> } = {}) =>
  (request: AuthBrowserRequest): AuthBrowserResult => {
    const authorization = new URL(request.url);
    const callback = new URL(overrides.base ?? CONFIG.returnAddress);
    callback.searchParams.set('code', 'the-code');
    callback.searchParams.set(
      'state',
      overrides.state ?? authorization.searchParams.get('state') ?? '',
    );
    for (const [key, value] of Object.entries(overrides.query ?? {}))
      callback.searchParams.set(key, value);
    return { kind: 'callback', url: callback.toString() };
  };

export const challengeOf = (verifier: string): Promise<string> => deriveCodeChallenge(verifier);
