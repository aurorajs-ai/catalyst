/** The parts of an HTTP request (or of a socket handshake) that a session resolution reads. */
export interface BrowserSessionRequest {
  headers: { cookie?: string; 'user-agent'?: string };
  ip?: string;
}

export interface BrowserSession {
  accessToken: string;
  accountId: string;
  identityKey: string;
}

export const BROWSER_SESSION_RESOLUTION_KIND = {
  RESOLVED: 'resolved',
  /** The request carries no session cookie. */
  NONE: 'none',
  /** The cookie names no live session. */
  ENDED: 'ended',
  /** The session is kept, but its tokens cannot be renewed now. */
  UNAVAILABLE: 'unavailable',
} as const;

export type BrowserSessionResolutionKind =
  (typeof BROWSER_SESSION_RESOLUTION_KIND)[keyof typeof BROWSER_SESSION_RESOLUTION_KIND];

export type BrowserSessionResolution =
  | { kind: typeof BROWSER_SESSION_RESOLUTION_KIND.RESOLVED; session: BrowserSession }
  | {
      kind: typeof BROWSER_SESSION_RESOLUTION_KIND.ENDED;
      /**
       * `Set-Cookie` value that deletes the session cookie, when this resolution is the one that
       * ended the session. Null when the session was already over: by then the browser can hold
       * the cookie of a newer sign-in, which a late answer must not delete.
       */
      expiredCookie: string | null;
    }
  | { kind: Exclude<BrowserSessionResolutionKind, 'resolved' | 'ended'> };

/** Header that carries the identity key of the session with every cookie-authenticated request. */
export const BROWSER_SESSION_KEY_HEADER = 'x-aurora-session';

/** Turns the session cookie of a request into the access token that the session holds. */
export interface IBrowserSessionResolver {
  /**
   * Whether the request carries the session cookie at all. It reads no session, so a forged
   * request can be refused before it causes a renewal.
   */
  hasSessionCookie(request: BrowserSessionRequest): boolean;
  /**
   * `refusedAccessToken` is the token of an earlier resolution of the same request that the
   * authentication refused, so the session can give up an impersonation that was revoked.
   */
  resolve(
    request: BrowserSessionRequest,
    refusedAccessToken?: string,
  ): Promise<BrowserSessionResolution>;
}
