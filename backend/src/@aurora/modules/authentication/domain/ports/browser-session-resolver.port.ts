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
  | { kind: Exclude<BrowserSessionResolutionKind, 'resolved'> };

/** Turns the session cookie of a request into the access token that the session holds. */
export interface IBrowserSessionResolver {
  resolve(request: BrowserSessionRequest): Promise<BrowserSessionResolution>;
}
