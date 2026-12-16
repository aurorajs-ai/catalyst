import { AuthBrowser, AuthBrowserRequest, AuthBrowserResult } from '../ports/auth-browser';

/**
 * Development in a desktop browser: a full-page redirect, as in the web application. The page is
 * replaced, so this promise never settles; the callback route finishes the sign-in.
 */
export class RedirectAuthBrowser extends AuthBrowser {
  override open({ url }: AuthBrowserRequest): Promise<AuthBrowserResult> {
    window.location.assign(url);
    return new Promise<AuthBrowserResult>(() => undefined);
  }
}
