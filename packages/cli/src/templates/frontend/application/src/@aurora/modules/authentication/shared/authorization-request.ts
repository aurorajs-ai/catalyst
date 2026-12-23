import { environment } from 'environments/environment';

/** `sessionStorage` key of the route to open once the sign-in completes. */
export const REDIRECT_URL_KEY = 'redirectURL';

/**
 * Starts the sign-in: a navigation to the backend, which creates the `state` and the PKCE values
 * and redirects to the authorization endpoint.
 *
 * @param redirectURL - The route to come back to; without one, a pending route is kept.
 * `/sign-out` is never a destination.
 */
export function startSignIn(redirectURL?: string): void {
  if (redirectURL === '/sign-out') sessionStorage.removeItem(REDIRECT_URL_KEY);
  else if (redirectURL) sessionStorage.setItem(REDIRECT_URL_KEY, redirectURL);

  window.location.href = `${environment.api.rest}/auth/login`;
}

/** The pending route, read once. The landing resolution validates it. */
export function takeRedirectURL(): string | null {
  const redirectURL = sessionStorage.getItem(REDIRECT_URL_KEY);
  sessionStorage.removeItem(REDIRECT_URL_KEY);
  return redirectURL;
}
