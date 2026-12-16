export type AuthBrowserResult = { kind: 'callback'; url: string } | { kind: 'cancelled' };

export interface AuthBrowserRequest {
  /** The page to show: the authorization or the logout endpoint. */
  url: string;
  /**
   * The only address the browser session may come back to. The adapter resolves with a callback
   * only for a URL with this origin and path; the query is the answer.
   */
  returnAddress: string;
}

/**
 * One operation: open a URL in the system browser and resolve with the URL the browser comes back
 * with, or with a cancellation when the user closes it first.
 */
export abstract class AuthBrowser {
  abstract open(request: AuthBrowserRequest): Promise<AuthBrowserResult>;
}
